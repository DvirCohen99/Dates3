/**
 * Build expansion TS from JSON batches.
 * node scripts/build-expansion.mjs north scripts/venue-data/north-batch1.json
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const region = process.argv[2];
const jsonPath = process.argv[3];
if (!region || !jsonPath) {
  console.error('Usage: node scripts/build-expansion.mjs <region> <json-file>');
  process.exit(1);
}

const items = JSON.parse(fs.readFileSync(path.resolve(jsonPath), 'utf8'));
function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

const lines = items.map(v => {
  const parts = [
    `  venue({`,
    `    id: ${v.id}, lat: ${v.lat}, lng: ${v.lng}, name: '${esc(v.name)}', en: '${esc(v.en)}',`,
    `    type: '${v.type}', city: '${esc(v.city)}', region: '${v.region || region}',`,
  ];
  if (v.wikidata) parts.push(`    wikidata: '${v.wikidata}',`);
  if (v.website) parts.push(`    website: '${v.website}',`);
  if (v.phone) parts.push(`    phone: '${v.phone}',`);
  if (v.address) parts.push(`    address: '${esc(v.address)}',`);
  if (v.outdoor) parts.push(`    outdoor: true,`);
  if (v.indoor) parts.push(`    indoor: true,`);
  if (v.water) parts.push(`    water: true,`);
  if (v.offroad) parts.push(`    offroad: true,`);
  if (v.free) parts.push(`    free: true,`);
  if (v.rainy) parts.push(`    rainy: true,`);
  if (v.hot) parts.push(`    hot: true,`);
  if (v.quality) parts.push(`    quality: ${v.quality},`);
  if (v.price) parts.push(`    price: '${v.price}',`);
  if (v.kosher === true) parts.push(`    kosher: true,`);
  if (v.kosher === false) parts.push(`    kosher: false,`);
  if (v.kosherNote) parts.push(`    kosherNote: '${esc(v.kosherNote)}',`);
  if (v.coffeeCart) parts.push(`    coffeeCart: true,`);
  if (v.openingHours) parts.push(`    openingHours: '${v.openingHours}',`);
  parts.push(`    vibe: '${esc(v.vibe)}',`);
  parts.push(`    bestTime: '${esc(v.bestTime)}',`);
  parts.push(`    why: '${esc(v.why)}',`);
  parts.push(`    tip: '${esc(v.tip)}',`);
  parts.push(`  }),`);
  return parts.join('\n');
});

const outFile = path.join(__dirname, '..', 'src/data/curated/regions', `expansion-${region}.ts`);
let existing = '';
if (fs.existsSync(outFile)) {
  existing = fs.readFileSync(outFile, 'utf8');
}
const header = `import { venue } from '../core';
import type { OsmVenue } from '../../../types';

export const VENUES: OsmVenue[] = [
`;
const footer = `];
`;
let body = '';
if (existing.includes('export const VENUES')) {
  const m = existing.match(/export const VENUES: OsmVenue\[\] = \[([\s\S]*?)\];/);
  body = (m?.[1] ?? '').trim();
  if (body) body += '\n';
}
body += lines.join('\n') + '\n';
fs.writeFileSync(outFile, header + body + footer);
console.log(`Wrote ${items.length} venues to ${outFile}`);
