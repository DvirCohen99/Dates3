import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src/data/curated/regions');
let total = 0;
for (const f of fs.readdirSync(root)) {
  if (!f.endsWith('.ts')) continue;
  const c = fs.readFileSync(path.join(root, f), 'utf8');
  const n = (c.match(/venue\(\{/g) || []).length;
  console.log(f, n);
  total += n;
}
console.log('Total in regions:', total);
