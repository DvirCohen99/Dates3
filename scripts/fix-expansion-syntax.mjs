import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src/data/curated/regions');

for (const file of fs.readdirSync(dir)) {
  if (!file.startsWith('expansion-')) continue;
  let c = fs.readFileSync(path.join(dir, file), 'utf8');
  c = c.replace(/venue\(\{,/g, 'venue({');
  // Add missing commas between properties inside venue()
  c = c.replace(/(en: '[^']*')\n(\s+type:)/g, '$1,\n$2');
  c = c.replace(/(region: '[^']*')\n(\s+(?!why|tip|vibe|bestTime)[a-z])/g, '$1,\n$2');
  const props = ['outdoor', 'indoor', 'water', 'offroad', 'free', 'rainy', 'hot', 'accessible', 'coffeeCart', 'kosher', 'quality', 'price', 'website', 'wikidata', 'phone', 'reservation', 'openingHours', 'kosherNote'];
  for (const p of props) {
    const re = new RegExp(`(${p}: [^\\n]+)\\n(\\s+(?!${p}|why|tip|vibe|bestTime)[a-z])`, 'g');
    c = c.replace(re, '$1,\n$2');
  }
  c = c.replace(/(quality: \d+)\n(\s+vibe:)/g, '$1,\n$2');
  c = c.replace(/(vibe: '[^']*')\n(\s+bestTime:)/g, '$1,\n$2');
  c = c.replace(/(bestTime: '[^']*')\n(\s+why:)/g, '$1,\n$2');
  c = c.replace(/(why: '[^']*')\n(\s+tip:)/g, '$1,\n$2');
  fs.writeFileSync(path.join(dir, file), c);
  console.log('Fixed', file);
}
