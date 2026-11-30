'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(ROOT, 'dist-cn');
const CACHE_PATH = path.join(ROOT, 'data', 'cache.json');
const SEED_PATH = path.join(ROOT, 'data', 'seed.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const file of ['index.html', 'style.css', 'client.js']) {
  fs.copyFileSync(path.join(PUBLIC_DIR, file), path.join(OUT_DIR, file));
}

const dataSrc = fs.existsSync(CACHE_PATH) ? CACHE_PATH : SEED_PATH;
fs.copyFileSync(dataSrc, path.join(OUT_DIR, 'data.json'));

console.log(`Built pure-static China mirror bundle in ${OUT_DIR}`);
