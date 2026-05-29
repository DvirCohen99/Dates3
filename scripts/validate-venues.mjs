import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const regionsDir = path.join(root, 'src/data/curated/regions');

const ids = new Set();
const names = new Set();
let errors = 0;

for (const file of fs.readdirSync(regionsDir)) {
  if (!file.endsWith('.ts')) continue;
  const c = fs.readFileSync(path.join(regionsDir, file), 'utf8');
  const re = /id:\s*(-?\d+).*?lat:\s*([\d.]+).*?lng:\s*([\d.]+).*?name:\s*'([^']+)'.*?city:\s*'([^']+)'/gs;
  let m;
  while ((m = re.exec(c)) !== null) {
    const [, id, lat, lng, name, city] = m;
    const numId = parseInt(id, 10);
    if (ids.has(numId)) {
      console.error(`Duplicate ID ${id} in ${file}`);
      errors++;
    }
    ids.add(numId);
    const key = `${city}::${name}`;
    if (names.has(key)) {
      console.error(`Duplicate name ${key}`);
      errors++;
    }
    names.add(key);
    const la = parseFloat(lat);
    const ln = parseFloat(lng);
    if (la < 29.4 || la > 33.6 || ln < 34.2 || ln > 35.95) {
      console.error(`Out of bbox: ${name} ${lat},${lng}`);
      errors++;
    }
  }
}

console.log(`Venues: ${ids.size}, errors: ${errors}`);
process.exit(errors > 0 ? 1 : 0);
