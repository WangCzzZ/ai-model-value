'use strict';

const crypto = require('crypto');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const CACHE_PATH = path.join(DATA_DIR, 'cache.json');
const SEED_PATH = path.join(DATA_DIR, 'seed.json');
const PREFS_PATH = path.join(DATA_DIR, 'prefs.json');

// AA 官网抓取入口（新版清单入口 + 全量评测 JSON 接口）
const AA_LEADERBOARD_URL = 'https://artificialanalysis.ai/leaderboards/models';
const AA_MODELS_URL = 'https://artificialanalysis.ai/models';
const AA_EVAL_API_BASE = 'https://artificialanalysis.ai/api/evaluations';

// ModelDial 官方编程榜数据入口
const MODELDIAL_OVERVIEW_URL = 'https://modeldial.com/data/overview.json';

// AA 全量带成本评测榜单（42 个分榜 + 综合智商总榜/单任务/输出效率 = 45 个图表）
const AA_EVAL_SPECS = [
  // —— 核心主榜 ——
  { key: 'tb41', evalSlug: 'terminalbench-4-1', taskCount: 66, isPct: true, digits: 2 },
  { key: 'fc20', evalSlug: 'frontiercode-2-0', taskCount: 132, isPct: true, digits: 2 },
  { key: 'omni', evalSlug: 'omniscience', taskCount: 3000, isPct: false, digits: 2 },
  { key: 'auto', evalSlug: 'automationbench-aa', taskCount: 657, isPct: true, digits: 2 },
  { key: 'brief', evalSlug: 'aa-briefcase', taskCount: 91, isPct: false, digits: 1 },
  // —— 编程与开发扩展榜 ——
  { key: 'scicode', evalSlug: 'scicode', taskCount: 288, isPct: true, digits: 2 },
  { key: 'fc11', evalSlug: 'frontiercode', taskCount: 100, isPct: true, digits: 2 },
  { key: 'tbHard', evalSlug: 'terminalbench-hard', taskCount: 44, isPct: true, digits: 2 },
  { key: 'tb40', evalSlug: 'terminalbench-4-0', taskCount: 66, isPct: true, digits: 2 },
  { key: 'tb21', evalSlug: 'terminalbench-2-1', taskCount: 89, isPct: true, digits: 2 },
  { key: 'itbench', evalSlug: 'itbench-aa', taskCount: 59, isPct: true, digits: 2 },
  { key: 'code2video', evalSlug: 'code2video-aa', taskCount: 114, isPct: false, digits: 1 },
  // —— 办公交付、长文档与智能体 ——
  { key: 'gdpval', evalSlug: 'gdpval-aa', taskCount: 220, isPct: false, digits: 1 },
  { key: 'gdpPdf', evalSlug: 'gdp-pdf', taskCount: 100, isPct: true, digits: 2 },
  { key: 'lcr', evalSlug: 'artificial-analysis-long-context-reasoning', taskCount: 100, isPct: true, digits: 2 },
  { key: 'mlcr', evalSlug: 'mlcr-aa', taskCount: 60, isPct: true, digits: 2 },
  { key: 'mka', evalSlug: 'mka', taskCount: 200, isPct: true, digits: 2 },
  { key: 'analyst', evalSlug: 'aa-analyst-agent', taskCount: 80, isPct: true, digits: 2 },
  { key: 'calendar', evalSlug: 'aa-calendarbench', taskCount: 13, isPct: true, digits: 2 },
  { key: 'enterpriseOps', evalSlug: 'enterprise-ops-gym-aa', taskCount: 1117, isPct: true, digits: 2 },
  { key: 'apexAgents', evalSlug: 'apex-agents-aa', taskCount: 452, isPct: true, digits: 2 },
  { key: 'tau2', evalSlug: 'tau2-bench', taskCount: 114, isPct: true, digits: 2 },
  { key: 'tau3Bank', evalSlug: 'tau3-banking', taskCount: 97, isPct: true, digits: 2 },
  // —— 防瞎编与指令遵循 ——
  { key: 'ifbench', evalSlug: 'ifbench', taskCount: 294, isPct: true, digits: 2 },
  // —— 科研与硬核推理 ——
  { key: 'tbScience', evalSlug: 'terminal-bench-science', taskCount: 70, isPct: true, digits: 2 },
  { key: 'hleDiamond', evalSlug: 'hle-diamond', taskCount: 1000, isPct: true, digits: 2 },
  { key: 'critptHard', evalSlug: 'critpt-v2-hard', taskCount: 40, isPct: true, digits: 2 },
  { key: 'critptV2', evalSlug: 'critpt-v2', taskCount: 70, isPct: true, digits: 2 },
  { key: 'critpt', evalSlug: 'critpt', taskCount: 70, isPct: true, digits: 2 },
  { key: 'physics', evalSlug: 'frontierphysics', taskCount: 54, isPct: true, digits: 2 },
  { key: 'gpqa', evalSlug: 'gpqa-diamond', taskCount: 198, isPct: true, digits: 2 },
  { key: 'mmmuPro', evalSlug: 'mmmu-pro', taskCount: 1730, isPct: true, digits: 2 },
  { key: 'hle', evalSlug: 'humanitys-last-exam', taskCount: 2158, isPct: true, digits: 2 },
  // —— 网络安全与攻防 ——
  { key: 'cyberIndex', evalSlug: 'artificial-analysis-cyber-index', taskCount: 262, isPct: false, digits: 2 },
  { key: 'cweBench', evalSlug: 'cwe-bench-aa', taskCount: 120, isPct: true, digits: 2 },
  { key: 'cybergym', evalSlug: 'cybergym-e2e-aa', taskCount: 131, isPct: true, digits: 2 },
  { key: 'deepsec', evalSlug: 'deepsecbench-aa', taskCount: 11, isPct: true, digits: 2 },
  // —— 专业行业（医疗/法律/科研看图/3D） ——
  { key: 'harvey', evalSlug: 'harvey-lab-aa', taskCount: 120, isPct: true, digits: 2 },
  { key: 'healthPro', evalSlug: 'healthbench-professional', taskCount: 525, isPct: true, digits: 2 },
  { key: 'health', evalSlug: 'healthbench', taskCount: 5000, isPct: true, digits: 2 },
  { key: 'vials', evalSlug: 'vials-aa', taskCount: 161, isPct: true, digits: 2 },
  { key: 'aa3d', evalSlug: 'aa-3d', taskCount: 55, isPct: false, digits: 1 }
];

const INTELLIGENCE_INDEX_COMPONENTS = [
  { key: 'brief', taskCount: 91, taskWeight: 0.15 },
  { key: 'auto', taskCount: 657, taskWeight: 0.05 },
  { key: 'tb41', taskCount: 66, taskWeight: 0.10 },
  { key: 'fc20', taskCount: 132, taskWeight: 0.15 },
  { key: 'omni', taskCount: 3000, taskWeight: 0.15 },
  { key: 'gdpPdf', taskCount: 100, taskWeight: 0.05 },
  { key: 'hleDiamond', taskCount: 1000, taskWeight: 0.10 },
  { key: 'critptHard', taskCount: 40, taskWeight: 0.10 },
  { key: 'tbScience', taskCount: 70, taskWeight: 0.15 }
];

// 核心 8 家公司（国外御四家 + 国内 DeepSeek、智谱、Kimi、千问）
const BRAND_MAP = {
  'OpenAI': { label: 'OpenAI', order: 1, core: true },
  'Anthropic': { label: 'Anthropic', order: 2, core: true },
  'Google': { label: 'Google', order: 3, core: true },
  'SpaceXAI': { label: 'xAI (Grok)', order: 4, core: true },
  'xAI': { label: 'xAI (Grok)', order: 4, core: true },
  'DeepSeek': { label: 'DeepSeek', order: 5, core: true },
  'Z AI': { label: '智谱', order: 6, core: true },
  'Kimi': { label: 'Kimi', order: 7, core: true },
  'Alibaba': { label: '千问', order: 8, core: true },
  'Meta': { label: 'Meta', order: 20, core: false },
  'Mistral': { label: 'Mistral', order: 21, core: false },
  'MiniMax': { label: 'MiniMax', order: 22, core: false },
  'Tencent': { label: '腾讯', order: 23, core: false },
  'Xiaomi': { label: '小米', order: 24, core: false },
  'ByteDance Seed': { label: '字节豆包', order: 25, core: false },
  'ByteDance': { label: '字节豆包', order: 25, core: false },
  'StepFun': { label: '阶跃星辰', order: 26, core: false },
  'NVIDIA': { label: 'NVIDIA', order: 27, core: false },
  'Baidu': { label: '百度', order: 28, core: false },
  'Cohere': { label: 'Cohere', order: 29, core: false }
};

// 思考档位保留原厂英文名称与排序
const EFFORT_INFO = {
  'none': { zh: 'None', order: 0 },
  'minimal': { zh: 'Minimal', order: 10 },
  'low': { zh: 'Low', order: 20 },
  'medium': { zh: 'Medium', order: 30 },
  'default': { zh: 'Default', order: 32 },
  'default_reasoning': { zh: 'Reasoning', order: 35 },
  'high': { zh: 'High', order: 40 },
  'xhigh': { zh: 'Xhigh', order: 50 },
  'max': { zh: 'Max', order: 60 },
  'persistent': { zh: 'Persistent', order: 70 }
};

function getBrandInfo(rawName) {
  const name = rawName || '其他';
  if (BRAND_MAP[name]) return BRAND_MAP[name];
  return { label: name, order: 99, core: false };
}

function inferModelDialBrand(modelId, displayName) {
  const s = `${modelId || ''} ${displayName || ''}`.toLowerCase();
  if (s.includes('gpt-') || s.includes('openai')) return 'OpenAI';
  if (s.includes('claude') || s.includes('anthropic')) return 'Anthropic';
  if (s.includes('gemini') || s.includes('google/')) return 'Google';
  if (s.includes('grok')) return 'SpaceXAI';
  if (s.includes('deepseek')) return 'DeepSeek';
  if (s.includes('glm-')) return 'Z AI';
  if (s.includes('kimi') || /\bk3\b|\bk3\./.test(s)) return 'Kimi';
  if (s.includes('qwen')) return 'Alibaba';
  if (s.includes('meta/') || s.includes('muse')) return 'Meta';
  if (s.includes('minimax')) return 'MiniMax';
  if (s.includes('mimo')) return 'Xiaomi';
  if (s.includes('hy4') || s.includes('tencent')) return 'Tencent';
  if (s.includes('doubao') || s.includes('seed')) return 'ByteDance';
  if (s.includes('step-')) return 'StepFun';
  if (s.includes('nvidia') || s.includes('nemotron')) return 'NVIDIA';
  if (s.includes('baidu') || s.includes('ernie')) return 'Baidu';
  return '其他';
}

function normalizeEffortLabel(rawSlug) {
  const slug = String(rawSlug || 'default').toLowerCase().trim();
  if (EFFORT_INFO[slug]) return { slug, ...EFFORT_INFO[slug] };
  const cap = slug.charAt(0).toUpperCase() + slug.slice(1);
  return { slug, zh: cap, order: 35 };
}

function getAAEffortInfo(model) {
  if (model.effort && model.effort.slug) {
    return normalizeEffortLabel(model.effort.slug);
  }
  if (model.suffix) {
    const first = String(model.suffix).split(',')[0].trim().toLowerCase();
    if (EFFORT_INFO[first]) return { slug: first, ...EFFORT_INFO[first] };
  }
  if (model.isReasoning) {
    return { slug: 'default_reasoning', ...EFFORT_INFO.default_reasoning };
  }
  return { slug: 'none', ...EFFORT_INFO.none };
}

function roundNum(val, digits) {
  if (val == null || !Number.isFinite(val)) return null;
  const f = Math.pow(10, digits);
  return Math.round(val * f) / f;
}

// ============================================================
// AA 官网抓取与计算（新版清单 + 全量 43 个官方评测 JSON 接口）
// ============================================================
function extractNextF(html) {
  const chunks = [];
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    try { chunks.push(JSON.parse('"' + m[1] + '"')); } catch {}
  }
  return chunks.join('');
}

async function fetchWithTimeout(url, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'application/json,text/html,application/xhtml+xml,*/*;q=0.8'
      }
    });
    if (!res.ok) throw new Error(`返回状态异常（${res.status}）`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAAManifest(pageUrl) {
  const res = await fetchWithTimeout(pageUrl, 20000);
  const html = await res.text();
  const rsc = extractNextF(html);
  let match = rsc.match(/"manifest":\{"path":"([^"]+)","key":"([^"]+)"\}/);
  if (!match) match = html.match(/manifest\\":\{\\"path\\":\\"([^"\\]+)\\",\\"key\\":\\"([^"\\]+)\\"\}/);
  if (!match) throw new Error('AA 页面结构可能已调整，未找到数据包入口');
  const [, manifestPath, keyHex] = match;
  const dataUrl = manifestPath.startsWith('http') ? manifestPath : `https://artificialanalysis.ai${manifestPath}`;

  const dataRes = await fetchWithTimeout(dataUrl, 25000);
  const buf = Buffer.from(await dataRes.arrayBuffer());

  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.createHash('sha256').update(key).digest().subarray(0, 12);
  const tag = buf.subarray(buf.length - 16);
  const ciphertext = buf.subarray(0, buf.length - 16);

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const gz = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(zlib.gunzipSync(gz).toString('utf8'));
}

async function fetchEvalModels(evalSlug) {
  const url = `${AA_EVAL_API_BASE}/${evalSlug}/models`;
  const res = await fetchWithTimeout(url, 15000);
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let idx = 0;
  async function run() {
    while (idx < items.length) {
      const cur = idx++;
      try {
        results[cur] = await worker(items[cur], cur);
      } catch {
        results[cur] = null;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

async function fetchAARaw() {
  // 1) 并行拉取主排行榜清单 + 端点速度/总成本清单 + 全量 43 个官方评测 JSON
  const allSlugs = [
    { key: '_ii', evalSlug: 'artificial-analysis-intelligence-index' },
    ...AA_EVAL_SPECS.map(s => ({ key: s.key, evalSlug: s.evalSlug }))
  ];

  const [lbRes, modelsRes, evalArrList] = await Promise.all([
    fetchAAManifest(AA_LEADERBOARD_URL),
    fetchAAManifest(AA_MODELS_URL).catch(() => []),
    mapWithConcurrency(allSlugs, 12, item => fetchEvalModels(item.evalSlug))
  ]);

  const leaderboard = Array.isArray(lbRes) ? lbRes : (lbRes && Array.isArray(lbRes.models) ? lbRes.models : []);
  if (leaderboard.length < 10) {
    throw new Error('AA 主排行榜数据包为空');
  }

  const evalByKey = {};
  let validEvals = 0;
  for (let i = 0; i < allSlugs.length; i++) {
    const arr = evalArrList[i];
    if (Array.isArray(arr) && arr.length > 0) {
      evalByKey[allSlugs[i].key] = arr;
      validEvals++;
    }
  }
  if (validEvals < 5) {
    throw new Error('AA 评测分榜接口响应异常');
  }

  return {
    leaderboard,
    endpoints: Array.isArray(modelsRes) ? modelsRes : [],
    evalByKey
  };
}

function transformAAData(raw) {
  const leaderboard = raw.leaderboard || [];
  const endpoints = raw.endpoints || [];
  const evalByKey = raw.evalByKey || {};

  // 建立 modelId -> 端点汇总（用于补全 intelligenceIndexCost.total 与 modelSlug）
  const endpointByModelId = new Map();
  for (const ep of endpoints) {
    if (!ep || !ep.modelId) continue;
    const prev = endpointByModelId.get(ep.modelId);
    if (!prev || (ep.intelligenceIndexCost && !prev.intelligenceIndexCost)) {
      endpointByModelId.set(ep.modelId, ep);
    }
  }

  // 建立每个分榜的 modelId -> evalRecord 映射，同时收集 releaseDate / effort / slug / chartDefaultSelected
  const evalMapByKey = {};
  const metaByModelId = new Map();

  for (const [key, list] of Object.entries(evalByKey)) {
    const mMap = new Map();
    for (const rec of list) {
      if (!rec || !rec.id) continue;
      mMap.set(rec.id, rec);
      let meta = metaByModelId.get(rec.id);
      if (!meta) {
        meta = {};
        metaByModelId.set(rec.id, meta);
      }
      if (!meta.slug && rec.slug) meta.slug = rec.slug;
      if (!meta.releaseDate && rec.releaseDate) meta.releaseDate = rec.releaseDate;
      if (!meta.effort && rec.effort && rec.effort.slug) meta.effort = rec.effort;
      if (!meta.creator && rec.creator) meta.creator = rec.creator;
      if (rec.chartDefaultSelected) meta.chartDefaultSelected = true;
    }
    evalMapByKey[key] = mMap;
  }

  const iiMap = evalMapByKey._ii || new Map();
  const models = [];

  for (const m of leaderboard) {
    if (!m || !m.id) continue;
    const meta = metaByModelId.get(m.id) || {};
    const ep = endpointByModelId.get(m.id) || {};
    const iiRec = iiMap.get(m.id) || null;

    const outputSpeed = m.outputSpeed != null && Number.isFinite(m.outputSpeed) && m.outputSpeed > 0
      ? m.outputSpeed
      : null;

    const benchmarks = {};

    // 1) 42 个官方分榜（全部采用 AA 官方实测 score、evalCost.total / taskCount、evalTimePerTask）
    for (const spec of AA_EVAL_SPECS) {
      const rec = evalMapByKey[spec.key] && evalMapByKey[spec.key].get(m.id);
      if (!rec || rec.score == null || !Number.isFinite(rec.score)) {
        benchmarks[spec.key] = null;
        continue;
      }
      const totalCost = rec.evalCost && rec.evalCost.total != null && Number.isFinite(rec.evalCost.total)
        ? rec.evalCost.total
        : null;
      if (totalCost == null || totalCost < 0) {
        benchmarks[spec.key] = null;
        continue;
      }
      const x = roundNum(totalCost / spec.taskCount, 5);
      const y = roundNum(spec.isPct ? rec.score * 100 : rec.score, spec.digits);

      let timeSec = null;
      if (rec.evalTimePerTask != null && Number.isFinite(rec.evalTimePerTask) && rec.evalTimePerTask > 0) {
        timeSec = roundNum(rec.evalTimePerTask, 1);
      } else if (outputSpeed && rec.tokenCounts) {
        const outTok = rec.tokenCounts.outputTokens != null
          ? rec.tokenCounts.outputTokens
          : ((rec.tokenCounts.answerTokens || 0) + (rec.tokenCounts.reasoningTokens || 0));
        if (outTok > 0) {
          timeSec = roundNum((outTok / spec.taskCount) / outputSpeed, 1);
        }
      }

      const pt = { x, y, timeSec };
      if (spec.key === 'omni' && m.scores && m.scores['omniscience-non-hallucination'] != null) {
        const nh = m.scores['omniscience-non-hallucination'];
        if (Number.isFinite(nh)) pt.honestRate = roundNum(nh * 100, 1);
      }
      benchmarks[spec.key] = pt;
    }

    // 2) 综合智商单任务 (iiTask)、综合智商总任务 (iiTotal)、省字不烧额度 (tokens)
    const iiScore = m.intelligenceIndex != null && Number.isFinite(m.intelligenceIndex)
      ? roundNum(m.intelligenceIndex, 2)
      : (iiRec && iiRec.score != null && Number.isFinite(iiRec.score) ? roundNum(iiRec.score, 2) : null);

    const iiCostPerTask = m.intelligenceIndexCostPerTask != null && Number.isFinite(m.intelligenceIndexCostPerTask)
      ? roundNum(m.intelligenceIndexCostPerTask, 5)
      : null;

    const iiTimePerTask = m.intelligenceIndexTimePerTask != null && Number.isFinite(m.intelligenceIndexTimePerTask) && m.intelligenceIndexTimePerTask > 0
      ? roundNum(m.intelligenceIndexTimePerTask, 1)
      : null;

    const iiTotalCostRaw = (iiRec && iiRec.evalCost && Number.isFinite(iiRec.evalCost.total))
      ? iiRec.evalCost.total
      : (ep.intelligenceIndexCost && Number.isFinite(ep.intelligenceIndexCost.total) ? ep.intelligenceIndexCost.total : null);
    const iiTotalCost = iiTotalCostRaw != null ? roundNum(iiTotalCostRaw, 2) : null;

    // 综合智商总耗时 & 单任务加权平均输出字数（千字）
    let iiTotalTimeSec = null;
    if (outputSpeed && iiRec && iiRec.tokenCounts) {
      const outTok = iiRec.tokenCounts.outputTokens != null
        ? iiRec.tokenCounts.outputTokens
        : ((iiRec.tokenCounts.answerTokens || 0) + (iiRec.tokenCounts.reasoningTokens || 0));
      if (outTok > 0) iiTotalTimeSec = roundNum(outTok / outputSpeed, 0);
    }

    let iiOutputK = null;
    if (iiScore != null) {
      let weightedOut = 0;
      let complete = true;
      for (const comp of INTELLIGENCE_INDEX_COMPONENTS) {
        const rec = evalMapByKey[comp.key] && evalMapByKey[comp.key].get(m.id);
        const tc = rec && rec.tokenCounts;
        if (!tc) { complete = false; break; }
        const outTok = tc.outputTokens != null
          ? tc.outputTokens
          : ((tc.answerTokens || 0) + (tc.reasoningTokens || 0));
        weightedOut += (outTok / comp.taskCount) * comp.taskWeight;
      }
      if (complete && Number.isFinite(weightedOut) && weightedOut > 0) {
        iiOutputK = roundNum(weightedOut / 1000, 3);
      }
    }

    benchmarks.iiTask = iiScore != null && iiCostPerTask != null
      ? { x: iiCostPerTask, y: iiScore, timeSec: iiTimePerTask }
      : null;
    benchmarks.iiTotal = iiScore != null && iiTotalCost != null
      ? { x: iiTotalCost, y: iiScore, timeSec: iiTotalTimeSec }
      : null;
    benchmarks.tokens = iiScore != null && iiOutputK != null
      ? { x: iiOutputK, y: iiScore, timeSec: iiTimePerTask }
      : null;

    if (!Object.values(benchmarks).some(Boolean)) continue;

    const brandRaw = (meta.creator && meta.creator.name) || m.modelCreatorName || '其他';
    const brandInfo = getBrandInfo(brandRaw);
    const effortInfo = getAAEffortInfo({ effort: meta.effort, suffix: m.suffix, isReasoning: m.isReasoning });

    const slug = meta.slug || ep.modelSlug || m.id;
    const releaseSlug = (m.release && m.release.slug) ? m.release.slug : slug;
    const releaseName = (m.release && m.release.name) ? m.release.name : (m.shortName || m.name);

    models.push({
      id: m.id,
      slug,
      name: m.name,
      shortName: m.shortName || m.name,
      releaseSlug,
      releaseName,
      brandRaw,
      brandZh: brandInfo.label,
      brandOrder: brandInfo.order,
      isCoreBrand: brandInfo.core,
      brandColor: (meta.creator && meta.creator.color) || m.modelCreatorColor || '#64748b',
      effortSlug: effortInfo.slug,
      effortZh: effortInfo.zh,
      effortOrder: effortInfo.order,
      intelligenceIndex: iiScore,
      chartDefaultSelected: Boolean(meta.chartDefaultSelected),
      releaseDate: meta.releaseDate || null,
      deprecated: Boolean(m.deprecated),
      outputSpeed: outputSpeed != null ? roundNum(outputSpeed, 1) : null,
      benchmarks
    });
  }

  const benchKeys = ['iiTask', 'iiTotal', 'tokens', ...AA_EVAL_SPECS.map(s => s.key)];
  const benchCounts = {};
  for (const key of benchKeys) {
    benchCounts[key] = models.filter(m => m.benchmarks[key] != null).length;
  }

  return {
    source: 'Artificial Analysis (artificialanalysis.ai)',
    updatedAt: new Date().toISOString(),
    totalModels: models.length,
    benchCounts,
    models
  };
}

// ============================================================
// ModelDial 编程专榜抓取与转换（总分 + 5 个编程子榜 + 耗时/费用/速度）
// ============================================================
async function fetchModelDialRaw() {
  const res = await fetchWithTimeout(MODELDIAL_OVERVIEW_URL, 20000);
  const json = await res.json();
  if (!json || !json.snapshot || !Array.isArray(json.snapshot.entries) || json.snapshot.entries.length < 5) {
    throw new Error('ModelDial 数据包格式异常或为空');
  }
  return json;
}

function transformModelDialData(raw) {
  const entries = (raw.snapshot && raw.snapshot.entries) || [];
  const metricsMap = raw.metrics || {};
  const displayNames = raw.displayNames || {};
  const effortNames = raw.effortDisplayNames || {};
  const releaseDates = raw.modelReleaseDates || {};
  const hiddenSet = new Set(raw.hiddenModelIds || []);

  const models = [];

  for (const e of entries) {
    if (!e || !e.candidate_id || !e.model_id) continue;
    if (hiddenSet.has(e.model_id) || hiddenSet.has(e.candidate_id)) continue;

    const met = metricsMap[e.candidate_id] || {};
    const mOverall = met.overall || {};
    const mBackend = met.backend || {};
    const mFrontend = met.frontend || {};
    const mKnowledge = met.knowledge || {};

    // 输出速度（优先采用实测 frontend.output_speed.tokens_per_second）
    let speed = null;
    if (mFrontend.output_speed && mFrontend.output_speed.tokens_per_second > 0) {
      speed = roundNum(mFrontend.output_speed.tokens_per_second, 1);
    }

    const toSec = (ms) => (ms != null && Number.isFinite(ms) && ms > 0 ? roundNum(ms / 1000, 1) : null);
    const toCost = (usd) => (usd != null && Number.isFinite(usd) && usd >= 0 ? roundNum(usd, 4) : null);

    const makePoint = (score, metricObj) => {
      if (score == null || !Number.isFinite(score)) return null;
      const cost = toCost(metricObj.estimated_api_cost_usd);
      return {
        x: cost,
        y: roundNum(score, 2),
        timeSec: toSec(metricObj.elapsed_ms),
        costUnknown: cost == null
      };
    };

    const overallPt = makePoint(e.overall_score, mOverall);
    const backendPt = makePoint(e.backend_score, mBackend);
    const frontendPt = makePoint(e.frontend_score, mFrontend);
    // Aesthetic（界面审美）基于前端生成产物评分，费用与耗时取 frontend
    const aestheticPt = makePoint(e.aesthetic_score, mFrontend);
    // Maintainability（代码可维护性）基于后端/整体工程代码，优先取 backend，缺省回退 overall
    const maintMetric = mBackend.estimated_api_cost_usd != null ? mBackend : mOverall;
    const maintainPt = makePoint(e.maintainability_score, maintMetric);
    const knowledgePt = makePoint(e.knowledge_score, mKnowledge);

    const benchmarks = {
      mdOverall: overallPt,
      mdBackend: backendPt,
      mdFrontend: frontendPt,
      mdAesthetic: aestheticPt,
      mdMaintain: maintainPt,
      mdKnowledge: knowledgePt
    };

    if (!Object.values(benchmarks).some(Boolean)) continue;

    const releaseName = displayNames[e.model_id] || e.model_id;
    const rawEffort = (effortNames[e.model_id] && effortNames[e.model_id][e.reasoning_effort]) || e.reasoning_effort || 'default';
    const effortInfo = normalizeEffortLabel(rawEffort);
    const brandRaw = inferModelDialBrand(e.model_id, releaseName);
    const brandInfo = getBrandInfo(brandRaw);

    models.push({
      id: `md::${e.candidate_id}`,
      slug: e.candidate_id,
      name: `${releaseName} (${effortInfo.zh})`,
      shortName: `${releaseName} (${effortInfo.zh})`,
      releaseSlug: `md::${e.model_id}`,
      releaseName,
      brandRaw,
      brandZh: brandInfo.label,
      brandOrder: brandInfo.order,
      isCoreBrand: brandInfo.core,
      brandColor: '#475569',
      effortSlug: effortInfo.slug,
      effortZh: effortInfo.zh,
      effortOrder: effortInfo.order,
      intelligenceIndex: e.overall_score != null ? roundNum(e.overall_score, 1) : null,
      chartDefaultSelected: false,
      releaseDate: releaseDates[e.model_id] || null,
      deprecated: false,
      outputSpeed: speed,
      benchmarks
    });
  }

  const benchKeys = ['mdOverall', 'mdBackend', 'mdFrontend', 'mdAesthetic', 'mdMaintain', 'mdKnowledge'];
  const benchCounts = {};
  for (const key of benchKeys) {
    benchCounts[key] = models.filter(m => m.benchmarks[key] != null).length;
  }

  return {
    source: 'ModelDial Coding Leaderboard (modeldial.com)',
    updatedAt: (raw.snapshot && raw.snapshot.published_at) || new Date().toISOString(),
    fetchedAt: new Date().toISOString(),
    totalModels: models.length,
    benchCounts,
    models
  };
}

// ============================================================
// 缓存与双源更新（单个网站失败绝不清空另一个或旧缓存）
// ============================================================
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function saveAtomic(filePath, dataObj) {
  ensureDataDir();
  const tmpPath = filePath + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(dataObj, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function loadCachedData() {
  for (const fp of [CACHE_PATH, SEED_PATH]) {
    if (fs.existsSync(fp)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(fp, 'utf8'));
        if (parsed && parsed.version >= 3 && parsed.sources && parsed.sources.aa && parsed.sources.modeldial) {
          return { data: parsed, fromSeed: fp === SEED_PATH };
        }
      } catch {}
    }
  }
  return null;
}

function loadPrefs() {
  if (!fs.existsSync(PREFS_PATH)) return null;
  try { return JSON.parse(fs.readFileSync(PREFS_PATH, 'utf8')); } catch { return null; }
}

function savePrefs(prefsObj) {
  saveAtomic(PREFS_PATH, prefsObj);
}

function friendlyError(siteName, err) {
  const msg = String(err && err.message ? err.message : err);
  if (err && err.name === 'AbortError') return `${siteName} 连接超时`;
  if (/ENOTFOUND|ECONNREFUSED|ECONNRESET|fetch failed/i.test(msg)) return `${siteName} 网络无法连通`;
  return `${siteName} 抓取异常（${msg}）`;
}

async function refreshAllSources(options = {}) {
  const existing = loadCachedData();
  const prevSources = (existing && existing.data && existing.data.sources) || {};

  const [aaRes, mdRes] = await Promise.allSettled([
    fetchAARaw().then(transformAAData),
    fetchModelDialRaw().then(transformModelDialData)
  ]);

  const errors = [];
  const aaData = aaRes.status === 'fulfilled' ? aaRes.value : prevSources.aa;
  if (aaRes.status === 'rejected') errors.push(friendlyError('AA 官网', aaRes.reason));

  const mdData = mdRes.status === 'fulfilled' ? mdRes.value : prevSources.modeldial;
  if (mdRes.status === 'rejected') errors.push(friendlyError('ModelDial', mdRes.reason));

  if (!aaData && !mdData) {
    return { ok: false, error: `${errors.join('；')}，已为你保留上次缓存数据。` };
  }

  const combined = {
    version: 3,
    updatedAt: new Date().toISOString(),
    sources: {
      aa: aaData || null,
      modeldial: mdData || null
    }
  };

  if (!process.env.VERCEL) {
    try {
      saveAtomic(CACHE_PATH, combined);
      if (options.alsoWriteSeed) {
        saveAtomic(SEED_PATH, combined);
      }
    } catch {
      // 只读云端环境跳过本地写盘
    }
  }

  return {
    ok: errors.length === 0,
    partial: errors.length > 0,
    warning: errors.length > 0 ? `${errors.join('；')}（已保留旧缓存，另一数据源已更新）` : null,
    data: combined
  };
}

module.exports = {
  CACHE_PATH,
  SEED_PATH,
  loadCachedData,
  loadPrefs,
  savePrefs,
  refreshFromAA: refreshAllSources
};

if (require.main === module) {
  const alsoWriteSeed = process.argv.includes('--seed');
  refreshAllSources({ alsoWriteSeed }).then(res => {
    if (res.data) {
      const aa = res.data.sources.aa;
      const md = res.data.sources.modeldial;
      console.log('AA 抓取结果：', aa ? `${aa.totalModels} 个档位` : '失败', aa ? aa.benchCounts : '');
      console.log('ModelDial 抓取结果：', md ? `${md.totalModels} 个档位` : '失败', md ? md.benchCounts : '');
      if (res.warning) console.warn('提示：', res.warning);
    } else {
      console.error('抓取失败：', res.error);
      process.exit(1);
    }
  });
}
