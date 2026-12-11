'use strict';

const crypto = require('crypto');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const CACHE_PATH = path.join(DATA_DIR, 'cache.json');
const SEED_PATH = path.join(DATA_DIR, 'seed.json');
const PREFS_PATH = path.join(DATA_DIR, 'prefs.json');

// AA 官网抓取入口（主入口 + 备用入口）
const AA_ENTRY_URLS = [
  'https://artificialanalysis.ai/models',
  'https://artificialanalysis.ai/leaderboards/models',
  'https://artificialanalysis.ai/evaluations/terminalbench-4-1',
  'https://artificialanalysis.ai/evaluations/frontiercode-2-0',
  'https://artificialanalysis.ai/evaluations/omniscience',
  'https://artificialanalysis.ai/evaluations/aa-briefcase'
];

// ModelDial 官方编程榜数据入口
const MODELDIAL_OVERVIEW_URL = 'https://modeldial.com/data/overview.json';

// AA 各榜单官方任务数（8 个主榜 + 17 个可展开扩展分榜）
const EVAL_CONFIGS = {
  terminalBench41: { taskCount: 66, evalSlug: 'terminalbench-4-1', tokenKey: 'terminalBench41' },
  frontierCode20: { taskCount: 132, evalSlug: 'frontiercode-2-0', tokenKey: 'frontierCode20' },
  omniscience: { taskCount: 3000, evalSlug: 'omniscience', tokenKey: 'omniscience' },
  automationBench: { taskCount: 657, evalSlug: 'automationbench-aa', tokenKey: 'automationBench' },
  briefcase: { taskCount: 91, evalSlug: 'aa-briefcase', tokenKey: 'briefcase' },
  gdpPdf: { taskCount: 100, evalSlug: 'gdp-pdf', tokenKey: 'gdpPdf' },
  hleDiamond: { taskCount: 1000, evalSlug: 'hle-diamond', tokenKey: 'hleDiamond' },
  critptAgenticHard: { taskCount: 40, evalSlug: 'critpt-v2-hard', tokenKey: 'critptAgenticHard' },
  critptAgentic: { taskCount: 70, evalSlug: 'critpt-v2', tokenKey: 'critptAgentic' },
  terminalBenchScience: { taskCount: 70, evalSlug: 'terminal-bench-science', tokenKey: 'terminalBenchScience' },
  gdpval: { taskCount: 220, evalSlug: 'gdpval-aa', tokenKey: 'gdpval' },
  mlcr: { taskCount: 60, evalSlug: 'mlcr-aa', tokenKey: 'mlcr' },
  lcr: { taskCount: 100, evalSlug: 'artificial-analysis-long-context-reasoning', tokenKey: 'lcr' },
  scicode: { taskCount: 288, evalSlug: 'scicode', tokenKey: 'scicode' },
  frontierphysics: { taskCount: 54, evalSlug: 'frontierphysics', tokenKey: 'frontierphysics' },
  healthbench: { taskCount: 5000, evalSlug: 'healthbench', tokenKey: 'healthbench' },
  healthbenchProfessional: { taskCount: 525, evalSlug: 'healthbench-professional', tokenKey: 'healthbenchProfessional' },
  harveyLab: { taskCount: 120, evalSlug: 'harvey-lab-aa', tokenKey: 'harveyLab' },
  mka: { taskCount: 200, evalSlug: 'mka', tokenKey: 'mka' },
  vials: { taskCount: 161, evalSlug: 'vials-aa', tokenKey: 'vials' },
  aa3d: { taskCount: 55, evalSlug: 'aa-3d', tokenKey: 'aa3d' },
  hle: { taskCount: 2158, evalSlug: 'humanitys-last-exam', tokenKey: 'hle' }
};

const INTELLIGENCE_INDEX_COMPONENTS = [
  { evalKey: 'briefcase', tokenKey: 'briefcase', taskCount: 91, taskWeight: 0.15 },
  { evalKey: 'automationBench', tokenKey: 'automationBench', taskCount: 657, taskWeight: 0.05 },
  { evalKey: 'terminalBench41', tokenKey: 'terminalBench41', taskCount: 66, taskWeight: 0.10 },
  { evalKey: 'frontierCode20', tokenKey: 'frontierCode20', taskCount: 132, taskWeight: 0.15 },
  { evalKey: 'omniscience', tokenKey: 'omniscience', taskCount: 3000, taskWeight: 0.15 },
  { evalKey: 'gdpPdf', tokenKey: 'gdpPdf', taskCount: 100, taskWeight: 0.05 },
  { evalKey: 'hleDiamond', tokenKey: 'hleDiamond', taskCount: 1000, taskWeight: 0.10 },
  { evalKey: 'critptAgenticHard', tokenKey: 'critptAgenticHard', taskCount: 40, taskWeight: 0.10 },
  { evalKey: 'terminalBenchScience', tokenKey: 'terminalBenchScience', taskCount: 70, taskWeight: 0.15 }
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
  'max': { zh: 'Max', order: 60 }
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
// AA 官网抓取与计算
// ============================================================
function splitCacheTokens(rawCount, cacheHitRate) {
  if (!rawCount) return null;
  if (rawCount.cacheableInput == null) {
    return {
      nonCacheInput: rawCount.input || 0,
      cacheRead: 0,
      cacheWrite: 0,
      reasoning: rawCount.reasoning || 0,
      answer: rawCount.answer || 0
    };
  }
  if (cacheHitRate == null) return null;
  const cacheRead = rawCount.cacheableInput * cacheHitRate;
  return {
    nonCacheInput: 0,
    cacheRead,
    cacheWrite: (rawCount.input || 0) - cacheRead,
    reasoning: rawCount.reasoning || 0,
    answer: rawCount.answer || 0
  };
}

function calcTokenCost(split, price) {
  const inputPrice = price.input;
  const outputPrice = price.output;
  const cacheHitPrice = price.cacheHit != null ? price.cacheHit : inputPrice;
  const cacheWritePrice = price.cacheWrite != null ? price.cacheWrite : inputPrice;

  const nonCacheInput = (split.nonCacheInput / 1e6) * inputPrice;
  const cacheRead = (split.cacheRead / 1e6) * cacheHitPrice;
  const cacheWrite = (split.cacheWrite / 1e6) * cacheWritePrice;
  const reasoning = (split.reasoning / 1e6) * outputPrice;
  const answer = (split.answer / 1e6) * outputPrice;

  return {
    total: nonCacheInput + cacheRead + cacheWrite + reasoning + answer,
    nonCacheInput,
    cacheRead,
    cacheWrite,
    reasoning,
    answer
  };
}

function calcEvalTotalCost(model, evalKey, priceFallbackByModelId) {
  const cfg = EVAL_CONFIGS[evalKey];
  if (!cfg) return null;
  const tokens = model.canonicalEvalTokenCounts && model.canonicalEvalTokenCounts[cfg.tokenKey];
  if (!tokens) return null;
  if (model.price1mInputTokens == null || model.price1mOutputTokens == null) return null;

  const split = splitCacheTokens(tokens, model.cacheHitRate);
  if (!split) return null;

  const primaryPrice = {
    input: model.price1mInputTokens,
    output: model.price1mOutputTokens,
    cacheHit: model.cacheHitPrice,
    cacheWrite: model.cacheWritePrice
  };

  const primaryCost = calcTokenCost(split, primaryPrice);
  const fallbackEntry = priceFallbackByModelId && priceFallbackByModelId[model.id];
  const fallbackRate = fallbackEntry && fallbackEntry.rateByEval && fallbackEntry.rateByEval[cfg.evalSlug];

  let totalCost = primaryCost.total;
  if (fallbackRate && fallbackEntry.fallbackPrice) {
    const fbCost = calcTokenCost(split, fallbackEntry.fallbackPrice);
    const blend = (p, f, r) => p * (1 - (r || 0)) + f * (r || 0);
    totalCost =
      blend(primaryCost.nonCacheInput, fbCost.nonCacheInput, fallbackRate.input) +
      blend(primaryCost.cacheRead, fbCost.cacheRead, fallbackRate.input) +
      blend(primaryCost.cacheWrite, fbCost.cacheWrite, fallbackRate.input) +
      blend(primaryCost.reasoning, fbCost.reasoning, fallbackRate.reasoning) +
      blend(primaryCost.answer, fbCost.answer, fallbackRate.output);
  }

  return Number.isFinite(totalCost) && totalCost >= 0 ? totalCost : null;
}

function calcEvalCostPerTask(model, evalKey, priceFallbackByModelId) {
  const total = calcEvalTotalCost(model, evalKey, priceFallbackByModelId);
  if (total == null) return null;
  const perTask = total / EVAL_CONFIGS[evalKey].taskCount;
  return Number.isFinite(perTask) && perTask >= 0 ? roundNum(perTask, 5) : null;
}

function calcIntelligenceIndexCosts(model, priceFallbackByModelId) {
  let perTaskWeighted = 0;
  let totalAllEvals = 0;
  for (const comp of INTELLIGENCE_INDEX_COMPONENTS) {
    const evalTotal = calcEvalTotalCost(model, comp.evalKey, priceFallbackByModelId);
    if (evalTotal == null) return null;
    totalAllEvals += evalTotal;
    perTaskWeighted += (evalTotal / comp.taskCount) * comp.taskWeight;
  }
  return {
    perTask: roundNum(perTaskWeighted, 5),
    total: roundNum(totalAllEvals, 2)
  };
}

function calcEvalTimePerTask(model, evalKey) {
  const cfg = EVAL_CONFIGS[evalKey];
  if (!cfg || !model.outputSpeed || model.outputSpeed <= 0) return null;
  const raw = model.canonicalEvalTokenCounts && model.canonicalEvalTokenCounts[cfg.tokenKey];
  if (!raw) return null;
  let sec = ((raw.answer || 0) + (raw.reasoning || 0)) / cfg.taskCount / model.outputSpeed;
  if (evalKey === 'briefcase' && model.briefcaseBreakdown && model.briefcaseBreakdown.totalToolMs != null) {
    sec += (model.briefcaseBreakdown.totalToolMs / cfg.taskCount) / 1000;
  }
  return Number.isFinite(sec) && sec > 0 ? roundNum(sec, 1) : null;
}

function calcIntelligenceTimePerTask(model) {
  if (!model.outputSpeed || model.outputSpeed <= 0) return null;
  const counts = model.canonicalEvalTokenCounts;
  if (!counts) return null;
  let sec = 0;
  for (const comp of INTELLIGENCE_INDEX_COMPONENTS) {
    const raw = counts[comp.tokenKey];
    if (!raw) return null;
    sec += (((raw.answer || 0) + (raw.reasoning || 0)) / comp.taskCount / model.outputSpeed) * comp.taskWeight;
  }
  return Number.isFinite(sec) && sec > 0 ? roundNum(sec, 1) : null;
}

function calcIntelligenceTotalTimeSec(model) {
  if (!model.outputSpeed || model.outputSpeed <= 0) return null;
  const counts = model.canonicalEvalTokenCounts;
  if (!counts) return null;
  let sec = 0;
  for (const comp of INTELLIGENCE_INDEX_COMPONENTS) {
    const raw = counts[comp.tokenKey];
    if (!raw) return null;
    sec += ((raw.answer || 0) + (raw.reasoning || 0)) / model.outputSpeed;
  }
  return Number.isFinite(sec) && sec > 0 ? roundNum(sec, 0) : null;
}

function calcIntelligenceOutputTokensPerTask(model) {
  const counts = model.canonicalEvalTokenCounts;
  if (!counts) return null;
  let totalOutputPerTask = 0;
  for (const comp of INTELLIGENCE_INDEX_COMPONENTS) {
    const raw = counts[comp.tokenKey];
    if (!raw) return null;
    const outTokens = ((raw.reasoning || 0) + (raw.answer || 0)) / comp.taskCount;
    totalOutputPerTask += outTokens * comp.taskWeight;
  }
  if (!Number.isFinite(totalOutputPerTask) || totalOutputPerTask <= 0) return null;
  return roundNum(totalOutputPerTask / 1000, 3);
}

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

async function fetchAARaw() {
  let lastErr = null;
  for (const url of AA_ENTRY_URLS) {
    try {
      const res = await fetchWithTimeout(url, 20000);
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
      const parsed = JSON.parse(zlib.gunzipSync(gz).toString('utf8'));
      if (!parsed || !Array.isArray(parsed.models) || parsed.models.length < 10) {
        throw new Error('AA 数据包内容为空');
      }
      return parsed;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('无法连接 AA 官网');
}

function transformAAData(raw) {
  const rawModels = raw.models || [];
  const fallbacks = raw.priceFallbackByModelId || {};
  const models = [];

  for (const m of rawModels) {
    if (!m || !m.id || !m.creator) continue;

    const iiScore = m.intelligenceIndex != null ? roundNum(m.intelligenceIndex, 2) : null;
    const iiCosts = iiScore != null ? calcIntelligenceIndexCosts(m, fallbacks) : null;
    const iiOutputK = iiScore != null ? calcIntelligenceOutputTokensPerTask(m) : null;
    const iiTimeTask = iiScore != null ? calcIntelligenceTimePerTask(m) : null;
    const iiTimeTotal = iiScore != null ? calcIntelligenceTotalTimeSec(m) : null;

    const tb41Score = m.terminalBench41 != null ? roundNum(m.terminalBench41 * 100, 2) : null;
    const tb41Cost = tb41Score != null ? calcEvalCostPerTask(m, 'terminalBench41', fallbacks) : null;
    const tb41Time = tb41Score != null ? calcEvalTimePerTask(m, 'terminalBench41') : null;

    const fc20Score = m.frontierCode20 != null ? roundNum(m.frontierCode20 * 100, 2) : null;
    const fc20Cost = fc20Score != null ? calcEvalCostPerTask(m, 'frontierCode20', fallbacks) : null;
    const fc20Time = fc20Score != null ? calcEvalTimePerTask(m, 'frontierCode20') : null;

    const omniScore = m.omniscience != null ? roundNum(m.omniscience, 2) : null;
    const omniCost = omniScore != null ? calcEvalCostPerTask(m, 'omniscience', fallbacks) : null;
    const omniTime = omniScore != null ? calcEvalTimePerTask(m, 'omniscience') : null;
    const omniHallucRate = m.omniscienceBreakdown && m.omniscienceBreakdown.hallucinationRate != null
      ? m.omniscienceBreakdown.hallucinationRate
      : null;
    const omniHonestRate = omniHallucRate != null ? roundNum((1 - omniHallucRate) * 100, 1) : null;

    const autoScore = m.automationBenchPartialScore != null ? roundNum(m.automationBenchPartialScore * 100, 2) : null;
    const autoCost = autoScore != null ? calcEvalCostPerTask(m, 'automationBench', fallbacks) : null;
    const autoTime = autoScore != null ? calcEvalTimePerTask(m, 'automationBench') : null;

    const briefScore = m.briefcaseElo != null ? roundNum(m.briefcaseElo, 1) : null;
    const briefCost = briefScore != null ? calcEvalCostPerTask(m, 'briefcase', fallbacks) : null;
    const briefTime = briefScore != null ? calcEvalTimePerTask(m, 'briefcase') : null;

    const makeAAExtra = (rawScore, evalKey, isPct = true, digits = 2) => {
      if (rawScore == null || !Number.isFinite(rawScore)) return null;
      const cost = calcEvalCostPerTask(m, evalKey, fallbacks);
      if (cost == null) return null;
      const y = roundNum(isPct ? rawScore * 100 : rawScore, digits);
      return { x: cost, y, timeSec: calcEvalTimePerTask(m, evalKey) };
    };

    const benchmarks = {
      iiTask: iiScore != null && iiCosts != null ? { x: iiCosts.perTask, y: iiScore, timeSec: iiTimeTask } : null,
      iiTotal: iiScore != null && iiCosts != null ? { x: iiCosts.total, y: iiScore, timeSec: iiTimeTotal } : null,
      tb41: tb41Score != null && tb41Cost != null ? { x: tb41Cost, y: tb41Score, timeSec: tb41Time } : null,
      fc20: fc20Score != null && fc20Cost != null ? { x: fc20Cost, y: fc20Score, timeSec: fc20Time } : null,
      tokens: iiScore != null && iiOutputK != null ? { x: iiOutputK, y: iiScore, timeSec: iiTimeTask } : null,
      omni: omniScore != null && omniCost != null ? { x: omniCost, y: omniScore, honestRate: omniHonestRate, timeSec: omniTime } : null,
      auto: autoScore != null && autoCost != null ? { x: autoCost, y: autoScore, timeSec: autoTime } : null,
      brief: briefScore != null && briefCost != null ? { x: briefCost, y: briefScore, timeSec: briefTime } : null,
      // 17 个可展开 AA 扩展分榜
      tbScience: makeAAExtra(m.terminalBenchScience, 'terminalBenchScience', true, 2),
      hleDiamond: makeAAExtra(m.hleDiamond, 'hleDiamond', true, 2),
      critptHard: makeAAExtra(m.critptAgenticHard, 'critptAgenticHard', true, 2),
      critptV2: makeAAExtra(m.critptAgentic, 'critptAgentic', true, 2),
      gdpPdf: makeAAExtra(m.gdpPdfAllPass, 'gdpPdf', true, 2),
      gdpval: makeAAExtra(m.gdpval, 'gdpval', false, 1),
      mlcr: makeAAExtra(m.mlcrOverall, 'mlcr', true, 2),
      lcr: makeAAExtra(m.lcr, 'lcr', true, 2),
      scicode: makeAAExtra(m.scicode, 'scicode', true, 2),
      physics: makeAAExtra(m.frontierphysics, 'frontierphysics', true, 2),
      health: makeAAExtra(m.healthbench, 'healthbench', true, 2),
      healthPro: makeAAExtra(m.healthbenchProfessional, 'healthbenchProfessional', true, 2),
      harvey: makeAAExtra(m.harveyLab, 'harveyLab', true, 2),
      mka: makeAAExtra(m.mkaClimbWsr, 'mka', true, 2),
      vials: makeAAExtra(m.vials, 'vials', true, 2),
      aa3d: makeAAExtra(m.aa3dElo, 'aa3d', false, 1),
      hle: makeAAExtra(m.hle, 'hle', true, 2)
    };

    if (!Object.values(benchmarks).some(Boolean)) continue;

    const brandRaw = m.creator.name || '其他';
    const brandInfo = getBrandInfo(brandRaw);
    const effortInfo = getAAEffortInfo(m);

    const releaseSlug = (m.release && m.release.slug) ? m.release.slug : m.slug;
    const releaseName = (m.release && m.release.name) ? m.release.name : (m.shortName || m.name);

    models.push({
      id: m.id,
      slug: m.slug,
      name: m.name,
      shortName: m.shortName || m.name,
      releaseSlug,
      releaseName,
      brandRaw,
      brandZh: brandInfo.label,
      brandOrder: brandInfo.order,
      isCoreBrand: brandInfo.core,
      brandColor: m.creator.color || '#64748b',
      effortSlug: effortInfo.slug,
      effortZh: effortInfo.zh,
      effortOrder: effortInfo.order,
      intelligenceIndex: iiScore,
      chartDefaultSelected: Boolean(m.chartDefaultSelected),
      releaseDate: m.releaseDate || null,
      deprecated: Boolean(m.deprecated),
      outputSpeed: m.outputSpeed != null ? roundNum(m.outputSpeed, 1) : null,
      benchmarks
    });
  }

  const benchKeys = [
    'iiTask', 'iiTotal', 'tb41', 'fc20', 'tokens', 'omni', 'auto', 'brief',
    'tbScience', 'hleDiamond', 'critptHard', 'critptV2', 'gdpPdf', 'gdpval',
    'mlcr', 'lcr', 'scicode', 'physics', 'health', 'healthPro', 'harvey',
    'mka', 'vials', 'aa3d', 'hle'
  ];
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
