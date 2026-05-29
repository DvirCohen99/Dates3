import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const regionsDir = path.join(__dirname, '..', 'src/data/curated/regions');

function extractBlocks(text) {
  const blocks = [];
  const marker = 'venue({';
  let pos = 0;
  while (true) {
    const start = text.indexOf(marker, pos);
    if (start === -1) break;
    let i = start + marker.length - 1;
    let depth = 0;
    let end = -1;
    for (; i < text.length; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) break;
    let tail = end + 1;
    while (tail < text.length && /[\s,]/.test(text[tail])) tail++;
    if (text[tail] === ')') tail++;
    if (text[tail] === ',') tail++;
    blocks.push({ block: text.slice(start, tail).trim(), id: parseInt(text.slice(start, start + 200).match(/id:\s*(-?\d+)/)?.[1] || '0', 10) });
    pos = tail;
  }
  return blocks;
}

const globalSeen = new Set();
const seenNameCity = new Set();
const seenWikidata = new Set();
const seenByNormalizedName = new Map();

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/["'`׳״()\-_,./]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function extractField(block, pattern) {
  const match = block.match(pattern);
  return match?.[1]?.replace(/\\'/g, "'") ?? null;
}

function blockMeta(block, id) {
  const name = extractField(block, /name:\s*'((?:\\'|[^'])*)'/);
  const city = extractField(block, /city:\s*'((?:\\'|[^'])*)'/);
  const wikidata = extractField(block, /wikidata:\s*'((?:\\'|[^'])*)'/);
  const lat = Number(block.match(/lat:\s*([\d.]+)/)?.[1] ?? NaN);
  const lng = Number(block.match(/lng:\s*([\d.]+)/)?.[1] ?? NaN);
  return {
    id,
    name,
    city,
    wikidata,
    lat,
    lng,
    normalizedName: normalizeText(name),
    normalizedCity: normalizeText(city),
  };
}

function distanceKm(a, b) {
  if (!Number.isFinite(a.lat) || !Number.isFinite(a.lng) || !Number.isFinite(b.lat) || !Number.isFinite(b.lng)) {
    return Number.POSITIVE_INFINITY;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const deltaLat = toRad(b.lat - a.lat);
  const deltaLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}

function nameCityKey(block) {
  const name = block.match(/name:\s*'((?:\\'|[^'])*)'/)?.[1]?.replace(/\\'/g, "'");
  const city = block.match(/city:\s*'((?:\\'|[^'])*)'/)?.[1]?.replace(/\\'/g, "'");
  return name && city ? `${city}::${name}` : null;
}

function isDuplicate(meta) {
  if (globalSeen.has(meta.id)) return true;

  const exactNameCity = meta.name && meta.city ? `${meta.city}::${meta.name}` : null;
  if (exactNameCity && seenNameCity.has(exactNameCity)) return true;

  if (meta.wikidata && seenWikidata.has(meta.wikidata)) return true;

  if (!meta.normalizedName) return false;
  const candidates = seenByNormalizedName.get(meta.normalizedName) ?? [];
  for (const candidate of candidates) {
    if (meta.normalizedCity && candidate.normalizedCity && meta.normalizedCity === candidate.normalizedCity) {
      return true;
    }
    if (distanceKm(meta, candidate) <= 0.35) {
      return true;
    }
  }

  return false;
}

function remember(meta) {
  globalSeen.add(meta.id);
  if (meta.name && meta.city) seenNameCity.add(`${meta.city}::${meta.name}`);
  if (meta.wikidata) seenWikidata.add(meta.wikidata);
  if (meta.normalizedName) {
    if (!seenByNormalizedName.has(meta.normalizedName)) seenByNormalizedName.set(meta.normalizedName, []);
    seenByNormalizedName.get(meta.normalizedName).push(meta);
  }
}

const files = fs
  .readdirSync(regionsDir)
  .filter(f => f.endsWith('.ts'))
  .sort((a, b) => {
    const ae = a.startsWith('expansion');
    const be = b.startsWith('expansion');
    if (ae !== be) return ae ? 1 : -1;
    return a.localeCompare(b);
  });

for (const file of files) {
  const fullPath = path.join(regionsDir, file);
  const content = fs.readFileSync(fullPath, 'utf8');
  const blocks = extractBlocks(content);
  const kept = [];
  for (const b of blocks) {
    const meta = blockMeta(b.block, b.id);
    if (isDuplicate(meta)) continue;
    remember(meta);
    kept.push(b.block);
  }
  const header = content.includes("import { venue }")
    ? `import { venue } from '../core';\nimport type { OsmVenue } from '../../../types';\n\nexport const VENUES: OsmVenue[] = [\n`
    : content.startsWith('import type')
      ? `import type { OsmVenue } from '../../../types';\n\nexport const VENUES: OsmVenue[] = [\n`
      : `import { venue } from '../core';\nimport type { OsmVenue } from '../../../types';\n\nexport const VENUES: OsmVenue[] = [\n`;
  fs.writeFileSync(fullPath, header + kept.map(b => `  ${b}`).join('\n') + '\n];\n');
  console.log(`${file}: ${blocks.length} -> ${kept.length}`);
}
console.log('Unique IDs:', globalSeen.size, 'unique name+city:', seenNameCity.size);
