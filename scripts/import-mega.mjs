/**
 * @deprecated Prefer: node scripts/compile-all-venues.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
console.error('Use: node scripts/compile-all-venues.mjs');
process.exit(1);
