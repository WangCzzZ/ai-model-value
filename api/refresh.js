'use strict';

const fs = require('fs');
const path = require('path');
const { refreshFromAA } = require('../fetcher');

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
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800');

  try {
    const result = await refreshFromAA();
    if (result && result.data) {
      return res.status(200).json({
        ok: true,
        ...result.data,
        partial: result.partial || false,
        warning: result.warning || null
      });
    }
  } catch {}

  const seed = loadSeed();
  if (seed) {
    return res.status(200).json({
      ok: true,
      ...seed,
      warning: '官网暂时连接较慢，已先为你展示最新内置数据。'
    });
  }
  return res.status(200).json({ ok: false, error: '暂时无法连接官网，请稍后再试。' });
};
