'use strict';

const fs = require('fs');
const path = require('path');
const { refreshFromAA } = require('../fetcher');

let memoryCache = null;
let memoryFetchedAt = 0;
const TTL_MS = 10 * 60 * 1000; // 10 分钟内复用内存缓存，秒开不卡顿

function loadSeed() {
  try {
    const seedPath = path.join(process.cwd(), 'data', 'seed.json');
    if (fs.existsSync(seedPath)) {
      return JSON.parse(fs.readFileSync(seedPath, 'utf8'));
    }
  } catch {}
  return null;
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');

  if (memoryCache && Date.now() - memoryFetchedAt < TTL_MS) {
    return res.status(200).json({ ok: true, ...memoryCache });
  }

  try {
    const result = await refreshFromAA();
    if (result && result.data) {
      memoryCache = result.data;
      memoryFetchedAt = Date.now();
      return res.status(200).json({ ok: true, ...result.data, warning: result.warning || null });
    }
  } catch {}

  const seed = memoryCache || loadSeed();
  if (seed) {
    return res.status(200).json({ ok: true, ...seed, fromSeed: true });
  }
  return res.status(503).json({ ok: false, error: '暂时无法加载模型数据，请稍后刷新重试。' });
};
