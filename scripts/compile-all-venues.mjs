/**
 * Rebuild all expansion-*.ts from JSON batches (clean syntax).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'venue-data');
const outDir = path.join(__dirname, '..', 'src/data/curated/regions');

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function block(v) {
  const lines = [
    `  venue({`,
    `    id: ${v.id}, lat: ${v.lat}, lng: ${v.lng}, name: '${esc(v.name)}', en: '${esc(v.en)}',`,
    `    type: '${v.type}', city: '${esc(v.city)}', region: '${v.region}',`,
  ];
  for (const k of ['wikidata', 'website', 'phone', 'address', 'openingHours', 'price', 'kosherNote']) {
    if (v[k]) lines.push(`    ${k}: '${esc(v[k])}',`);
  }
  for (const k of ['outdoor', 'indoor', 'water', 'offroad', 'free', 'rainy', 'hot', 'accessible', 'coffeeCart']) {
    if (v[k]) lines.push(`    ${k}: true,`);
  }
  if (v.kosher === true) lines.push(`    kosher: true,`);
  if (v.kosher === false) lines.push(`    kosher: false,`);
  if (v.quality) lines.push(`    quality: ${v.quality},`);
  if (v.reservation) lines.push(`    reservation: '${v.reservation}',`);
  if (v.romantic) lines.push(`    romantic: ${v.romantic},`);
  lines.push(`    vibe: '${esc(v.vibe)}',`);
  lines.push(`    bestTime: '${esc(v.bestTime)}',`);
  lines.push(`    why: '${esc(v.why)}',`);
  lines.push(`    tip: '${esc(v.tip)}',`);
  lines.push(`  }),`);
  return lines.join('\n');
}

function targetFile(v) {
  if (v.id <= -81050) return 'expansion-fun.ts';
  if (v.id <= -80850) return 'expansion-food.ts';
  const map = {
    north: 'expansion-north.ts',
    center: 'expansion-center.ts',
    jerusalem: 'expansion-jerusalem.ts',
    south: 'expansion-south.ts',
    shomron: 'expansion-shomron.ts',
  };
  if (['cinema', 'shop', 'sports', 'nightclub'].includes(v.type)) return 'expansion-fun.ts';
  if (['restaurant', 'cafe', 'bakery', 'dessert', 'ice_cream', 'bar', 'market'].includes(v.type)) {
    return 'expansion-food.ts';
  }
  return map[v.region] || 'expansion-center.ts';
}

const all = [];
for (const f of fs.readdirSync(dataDir)) {
  if (!f.endsWith('.json')) continue;
  const arr = JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
  all.push(...arr);
}

const seen = new Set();
const unique = [];
for (const v of all) {
  if (seen.has(v.id)) continue;
  seen.add(v.id);
  unique.push(v);
}

const byFile = {};
for (const v of unique) {
  const file = targetFile(v);
  if (!byFile[file]) byFile[file] = [];
  byFile[file].push(v);
}

const header = `import { venue } from '../core';\nimport type { OsmVenue } from '../../../types';\n\nexport const VENUES: OsmVenue[] = [\n`;
const footer = `];\n`;

for (const [file, venues] of Object.entries(byFile)) {
  fs.writeFileSync(path.join(outDir, file), header + venues.map(block).join('\n') + '\n' + footer);
  console.log(file, venues.length);
}
console.log('Total unique expansion:', unique.length);
