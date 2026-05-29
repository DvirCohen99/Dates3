/**
 * generate-icons.mjs
 *
 * Generates all required app icons (PWA + Android) from a source PNG.
 *
 * Usage:
 *   node scripts/generate-icons.mjs <path-to-source-logo.png>
 *
 * Example:
 *   node scripts/generate-icons.mjs scripts/source-logo.png
 */

import sharp from 'sharp';
import { existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const sourceArg = process.argv[2];
if (!sourceArg) {
  console.error('Usage: node scripts/generate-icons.mjs <source-logo.png>');
  process.exit(1);
}

const SOURCE = resolve(sourceArg);
if (!existsSync(SOURCE)) {
  console.error(`Source file not found: ${SOURCE}`);
  process.exit(1);
}

function ensureDir(dir) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

// ── PWA icons ──────────────────────────────────────────────────────────────
const pwaIcons = [
  { size: 192, file: 'public/icons/icon-192.png' },
  { size: 512, file: 'public/icons/icon-512.png' },
];

// ── Android launcher icon densities ──────────────────────────────────────
// ic_launcher + ic_launcher_round: flat legacy icons
// ic_launcher_foreground: adaptive icon foreground layer (108dp canvas, 72dp safe zone)
//   canvas = size * (108/48), logo within center 72/108 ≈ 66.7% of canvas
const androidIcons = [
  { density: 'mipmap-mdpi',    size: 48,  fgCanvas: 108, fgLogo: 72  },
  { density: 'mipmap-hdpi',    size: 72,  fgCanvas: 162, fgLogo: 108 },
  { density: 'mipmap-xhdpi',   size: 96,  fgCanvas: 216, fgLogo: 144 },
  { density: 'mipmap-xxhdpi',  size: 144, fgCanvas: 324, fgLogo: 216 },
  { density: 'mipmap-xxxhdpi', size: 192, fgCanvas: 432, fgLogo: 288 },
];

async function roundedRect(inputBuffer, size) {
  const radius = Math.round(size * 0.22); // ~22% radius, matches standard adaptive icon shape
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="white"/></svg>`
  );
  return sharp(inputBuffer)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function circle(inputBuffer, size) {
  const r = Math.round(size / 2);
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r}" fill="white"/></svg>`
  );
  return sharp(inputBuffer)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function main() {
  console.log(`Source: ${SOURCE}\n`);

  const src = sharp(SOURCE);

  // ── PWA ──
  for (const { size, file } of pwaIcons) {
    const out = resolve(root, file);
    ensureDir(dirname(out));
    await src.clone().resize(size, size, { fit: 'cover' }).toFile(out);
    console.log(`✓ ${file} (${size}×${size})`);
  }

  // ── Android ──
  const resDir = resolve(root, 'android/app/src/main/res');
  const srcBuf = await src.clone().toBuffer();

  for (const { density, size, fgCanvas, fgLogo } of androidIcons) {
    const dir = resolve(resDir, density);
    ensureDir(dir);

    // Standard launcher icon (rounded rect)
    const launcher = await roundedRect(srcBuf, size);
    await sharp(launcher).toFile(resolve(dir, 'ic_launcher.png'));
    console.log(`✓ android/${density}/ic_launcher.png (${size}×${size})`);

    // Round icon (circle)
    const round = await circle(srcBuf, size);
    await sharp(round).toFile(resolve(dir, 'ic_launcher_round.png'));
    console.log(`✓ android/${density}/ic_launcher_round.png (${size}×${size})`);

    // Foreground layer for adaptive icons: logo centered in 108dp canvas with transparent bg
    const logoBuf = await sharp(srcBuf)
      .resize(fgLogo, fgLogo, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    await sharp({ create: { width: fgCanvas, height: fgCanvas, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: logoBuf, gravity: 'centre' }])
      .png()
      .toFile(resolve(dir, 'ic_launcher_foreground.png'));
    console.log(`✓ android/${density}/ic_launcher_foreground.png (${fgCanvas}×${fgCanvas}, logo ${fgLogo}×${fgLogo})`);
  }

  console.log('\nAll icons generated successfully!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
