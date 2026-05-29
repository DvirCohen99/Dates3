/**
 * Splits legacy curatedVenues.ts into regional files.
 * Run: node scripts/migrate-curated.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const src = path.join(root, 'src/data/curatedVenues.ts');
const outDir = path.join(root, 'src/data/curated/regions');

const SHOMRON = ['שומרון', 'שילה', 'אריאל', 'קרני', 'אלפי', 'עפרה', 'בית אל', 'תקוע', 'גוש עציון', 'אפרת', 'פסגות', 'גבעת זאב', 'כפר עציון', 'הרי יהודה', 'לבונה', 'עמק שילה', 'בית ח"ל'];
const JERUSALEM = ['ירושלים', 'מעלה אדומים', 'ים המלח', 'מבשרת', 'אבו גוש', 'מוצא', 'בית לחם'];
const NORTH = ['חיפה', 'נהריה', 'עכו', 'צפת', 'טבריה', 'גליל', 'גולן', 'כרמל', 'חולה', 'ראש הנקרה', 'זכרון', 'עפולה', 'נצרת', 'כרמיאל', 'מטולה', 'בית שאן', 'עמק', 'חוף הכרמל', 'עמק חפר'];
const SOUTH = ['אילת', 'באר שבע', 'אשדוד', 'אשקלון', 'נגב', 'מצפה רמון', 'ערד', 'דימונה', 'ירוחם', 'אופקים', 'שדרות'];

function inferRegion(block, id) {
  const cityM = block.match(/city:\s*'([^']+)'/);
  const latM = block.match(/lat:\s*([\d.]+)/);
  const lngM = block.match(/lng:\s*([\d.]+)/);
  const city = cityM?.[1] ?? '';
  const lat = latM ? parseFloat(latM[1]) : 32;
  const lng = lngM ? parseFloat(lngM[1]) : 35;

  if (id <= -70000 || (id >= -53000 && id < -52000)) return 'shomron';
  if (SHOMRON.some(c => city.includes(c))) return 'shomron';
  if (JERUSALEM.some(c => city.includes(c))) return 'jerusalem';
  if (SOUTH.some(c => city.includes(c))) return 'south';
  if (NORTH.some(c => city.includes(c))) return 'north';
  if (lat >= 32.75 && lng >= 34.95 && lng <= 35.95) return 'north';
  if (lat < 31.45) return 'south';
  if (lat >= 31.65 && lat <= 31.9 && lng >= 35.05 && lng <= 35.45) return 'jerusalem';
  if (lat >= 31.9 && lng >= 35.15) return 'shomron';
  return 'center';
}

function extractVenueBlocks(text) {
  const blocks = [];
  const marker = 'venue({';
  let pos = 0;
  while (true) {
    const start = text.indexOf(marker, pos);
    if (start === -1) break;
    let i = start + marker.length - 1; // at '{'
    let depth = 0;
    let end = -1;
    for (; i < text.length; i++) {
      const ch = text[i];
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) break;
    // include trailing ), if present
    let tail = end + 1;
    while (tail < text.length && /[\s,]/.test(text[tail])) tail++;
    if (text[tail] === ')') tail++;
    if (text[tail] === ',') tail++;
    blocks.push(text.slice(start, tail).trim());
    pos = tail;
  }
  return blocks;
}

const content = fs.readFileSync(src, 'utf8');
const arrayStart = content.indexOf('export const CURATED_VENUES');
const slice = content.slice(arrayStart);
const blocks = extractVenueBlocks(slice);

const byRegion = { north: [], center: [], jerusalem: [], south: [], shomron: [] };
const seenNames = new Map();

for (const block of blocks) {
  const idM = block.match(/id:\s*(-?\d+)/);
  const nameM = block.match(/name:\s*'([^']+)'/);
  const id = idM ? parseInt(idM[1], 10) : 0;
  const name = nameM?.[1] ?? '';
  const cityM = block.match(/city:\s*'([^']+)'/);
  const city = cityM?.[1] ?? '';
  const key = `${city}::${name}`;

  if (key === 'תל אביב::טיילת תל אביב' && id === -60001) continue;
  if (seenNames.has(key)) continue;
  seenNames.set(key, id);

  const region = inferRegion(block, id);
  byRegion[region].push(block);
}

fs.mkdirSync(outDir, { recursive: true });

const header = `import { venue } from '../core';
import type { OsmVenue } from '../../../types';

export const VENUES: OsmVenue[] = [
`;

const footer = `];
`;

for (const [region, items] of Object.entries(byRegion)) {
  const file = path.join(outDir, `${region}.ts`);
  const body = items.length ? items.map(b => `  ${b}`).join('\n') : '';
  fs.writeFileSync(file, header + body + (body ? '\n' : '') + footer, 'utf8');
  console.log(`${region}.ts: ${items.length} venues`);
}

console.log(`Total: ${blocks.length} parsed, ${Object.values(byRegion).flat().length} after dedupe`);
