import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { BULK } from './bulk-venues-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'src/data/curated/regions');

const REGION_FILE = {
  north: 'expansion-north.ts',
  center: 'expansion-center.ts',
  jerusalem: 'expansion-jerusalem.ts',
  south: 'expansion-south.ts',
  shomron: 'expansion-shomron.ts',
};

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function block(v) {
  const lines = [
    `  venue({`,
    `    id: ${v.id}, lat: ${v.lat}, lng: ${v.lng}, name: '${esc(v.name)}', en: '${esc(v.en)}'`,
    `    type: '${v.type}', city: '${esc(v.city)}', region: '${v.region}'`,
  ];
  for (const k of ['wikidata', 'website', 'phone', 'kosherNote', 'price', 'openingHours']) {
    if (v[k]) lines.push(`    ${k}: '${esc(v[k])}'`);
  }
  for (const k of ['outdoor', 'indoor', 'water', 'offroad', 'free', 'rainy', 'hot', 'accessible', 'coffeeCart']) {
    if (v[k]) lines.push(`    ${k}: true`);
  }
  if (v.kosher === true) lines.push(`    kosher: true`);
  if (v.kosher === false) lines.push(`    kosher: false`);
  if (v.quality) lines.push(`    quality: ${v.quality}`);
  if (v.reservation) lines.push(`    reservation: '${v.reservation}'`);
  lines.push(`    vibe: '${esc(v.vibe)}'`);
  lines.push(`    bestTime: '${esc(v.bestTime)}'`);
  lines.push(`    why: '${esc(v.why)}'`);
  lines.push(`    tip: '${esc(v.tip)}'`);
  lines.push(`  }),`);
  return lines.join('\n');
}

const byRegion = {};
const FOOD_TYPES = new Set(['restaurant', 'cafe', 'bakery', 'dessert', 'ice_cream', 'bar', 'market']);
const FUN_TYPES = new Set(['cinema', 'shop', 'sports', 'nightclub']);

for (const v of BULK) {
  let file = REGION_FILE[v.region];
  if (v.id <= -80850 && v.id > -81050) file = 'expansion-food.ts';
  else if (v.id <= -81050) file = 'expansion-fun.ts';
  else if (!file && (v.coffeeCart || FOOD_TYPES.has(v.type))) file = 'expansion-food.ts';
  else if (!file && FUN_TYPES.has(v.type)) file = 'expansion-fun.ts';
  else if (!file) file = 'expansion-center.ts';
  if (!byRegion[file]) byRegion[file] = [];
  byRegion[file].push(v);
}

for (const [file, venues] of Object.entries(byRegion)) {
  const fullPath = path.join(outDir, file);
  const existing = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
  const append = venues.map(block).join('\n');
  if (existing.includes('export const VENUES')) {
    const updated = existing.replace(/\];\s*$/, append + '\n];\n');
    fs.writeFileSync(fullPath, updated);
  } else {
    fs.writeFileSync(
      fullPath,
      `import { venue } from '../core';\nimport type { OsmVenue } from '../../../types';\n\nexport const VENUES: OsmVenue[] = [\n${append}\n];\n`,
    );
  }
  console.log(`${file}: +${venues.length}`);
}

console.log('Bulk total:', BULK.length);
