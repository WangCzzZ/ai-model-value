'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { loadCachedData, loadPrefs, savePrefs, refreshFromAA } = require('./fetcher');

const PORT = Number(process.env.PORT) || 3899;
const HOST = '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

let isRefreshing = false;
let isSyncingOnline = false;
let lastAutoCheckAt = 0;

function fingerprintData(data) {
  if (!data || !data.sources) return '';
  try {
    const slim = {
      aa: (data.sources.aa?.models || []).map(m => [m.id, m.intelligenceIndex, m.totalCostUsd, m.benchmarks]),
      md: (data.sources.modeldial?.models || []).map(m => [m.id, m.intelligenceIndex, m.totalCostUsd, m.benchmarks])
    };
    return crypto.createHash('sha256').update(JSON.stringify(slim)).digest('hex');
  } catch {
    return '';
  }
}

function triggerOnlineSyncInBackground() {
  if (isSyncingOnline) return;
  isSyncingOnline = true;
  console.log('[auto-sync] 检测到官网数据有更新，正在后台自动同步至国内版（EdgeOne）和海外版（Vercel）...');
  const child = spawn(process.execPath, [path.join(__dirname, 'sync-all.js'), '--publish-only'], {
    cwd: __dirname,
    env: { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:${process.env.PATH || ''}` },
    stdio: 'ignore',
    detached: true
  });
  child.on('exit', () => { isSyncingOnline = false; });
  child.on('error', () => { isSyncingOnline = false; });
  child.unref();
}

async function checkUpdatesOnOpen(prevHash) {
  const now = Date.now();
  if (isRefreshing || now - lastAutoCheckAt < 5 * 60 * 1000) return;
  lastAutoCheckAt = now;
  isRefreshing = true;
  try {
    const res = await refreshFromAA();
    if (res && res.data) {
      const nextHash = fingerprintData(res.data);
      if (prevHash && nextHash && prevHash !== nextHash) {
        triggerOnlineSyncInBackground();
      }
    }
  } catch (e) {
    console.warn('[auto-sync] 打开时检查更新失败：', e.message || e);
  } finally {
    isRefreshing = false;
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('数据过大'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, urlPath) {
  let cleanPath = urlPath === '/' ? '/index.html' : urlPath;
  cleanPath = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, cleanPath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('禁止访问');
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('找不到页面文件');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = urlObj.pathname;

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, pid: process.pid });
  }

  if (pathname === '/api/data' && req.method === 'GET') {
    const cached = loadCachedData();
    const prevHash = cached ? fingerprintData(cached.data) : '';
    if (cached && cached.data.version >= 3) {
      // 打开本地网页时，异步检查官网是否有新数据；有更新才自动同步国内版与海外版
      setTimeout(() => { checkUpdatesOnOpen(prevHash); }, 300);
      return sendJson(res, 200, { ok: true, ...cached.data, fromSeed: cached.fromSeed });
    }
    const result = await refreshFromAA();
    if (result.data) {
      const nextHash = fingerprintData(result.data);
      if (prevHash && nextHash && prevHash !== nextHash) triggerOnlineSyncInBackground();
      return sendJson(res, 200, { ok: true, ...result.data, fromSeed: false, warning: result.warning || null });
    }
    if (cached) {
      return sendJson(res, 200, { ok: true, ...cached.data, fromSeed: cached.fromSeed });
    }
    return sendJson(res, 503, { ok: false, error: result.error });
  }

  if (pathname === '/api/refresh' && req.method === 'POST') {
    if (isRefreshing) {
      return sendJson(res, 429, { ok: false, error: '正在联网更新中，请稍等几秒再试。' });
    }
    isRefreshing = true;
    try {
      const cached = loadCachedData();
      const prevHash = cached ? fingerprintData(cached.data) : '';
      const result = await refreshFromAA();
      if (result.data) {
        const nextHash = fingerprintData(result.data);
        const changed = Boolean(prevHash && nextHash && prevHash !== nextHash);
        if (changed) triggerOnlineSyncInBackground();
        return sendJson(res, 200, { ok: true, ...result.data, partial: result.partial, warning: result.warning, autoSyncTriggered: changed });
      }
      return sendJson(res, 200, { ok: false, error: result.error });
    } finally {
      isRefreshing = false;
    }
  }

  if (pathname === '/api/prefs' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, prefs: loadPrefs() });
  }

  if (pathname === '/api/prefs' && req.method === 'POST') {
    try {
      const data = await readJsonBody(req);
      savePrefs(data);
      return sendJson(res, 200, { ok: true });
    } catch {
      return sendJson(res, 400, { ok: false, error: '偏好保存失败' });
    }
  }

  if (pathname === '/api/shutdown' && req.method === 'POST') {
    sendJson(res, 200, { ok: true, message: '后台小助手已安全关闭' });
    setTimeout(() => process.exit(0), 200);
    return;
  }

  serveStatic(req, res, pathname);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`服务已在 http://${HOST}:${PORT} 运行中`);
    process.exit(0);
  }
  console.error('本地服务启动失败：', err.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`AI 模型实战性价比分析工具已启动：http://${HOST}:${PORT}`);
});
