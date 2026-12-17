// Turns a photo into a "technical drawing": white edge lines on a transparent
// background, so the page can lay it over a blueprint grid and then wipe to
// the real photo. Uses a Sobel edge filter.
//
//   node scripts/make-blueprint.mjs <source-image> <slug> [width]
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [, , src, slug, widthArg] = process.argv;
if (!src || !slug) {
  console.error('usage: node scripts/make-blueprint.mjs <source-image> <slug> [width]');
  process.exit(1);
}
const WIDTH = Number(widthArg) || 1920;

const base = sharp(path.resolve(root, src)).rotate().resize({ width: WIDTH });

// Photo, same crop/size as the drawing so they line up exactly.
await base.clone().webp({ quality: 80 }).toFile(path.join(root, 'public', 'img', `${slug}-photo.webp`));

const { data, info } = await base
  .clone()
  .greyscale()
  .blur(1.4) // soften texture (brick, leaves) so structural edges win
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width: w, height: h } = info;
const mag = new Float32Array(w * h);
let max = 0;
for (let y = 1; y < h - 1; y++) {
  for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const p = (dx, dy) => data[i + dy * w + dx];
    const gx = -p(-1, -1) - 2 * p(-1, 0) - p(-1, 1) + p(1, -1) + 2 * p(1, 0) + p(1, 1);
    const gy = -p(-1, -1) - 2 * p(0, -1) - p(1, -1) + p(-1, 1) + 2 * p(0, 1) + p(1, 1);
    const m = Math.hypot(gx, gy);
    mag[i] = m;
    if (m > max) max = m;
  }
}

// Map edge strength to alpha: drop faint texture, keep strong lines crisp.
const LOW = 0.1;
const HIGH = 0.38;
const out = Buffer.alloc(w * h * 4);
for (let i = 0; i < w * h; i++) {
  const t = Math.min(1, Math.max(0, (mag[i] / max - LOW) / (HIGH - LOW)));
  const a = Math.pow(t, 0.8) * 255;
  out[i * 4] = 222;
  out[i * 4 + 1] = 236;
  out[i * 4 + 2] = 250;
  out[i * 4 + 3] = a;
}

await sharp(out, { raw: { width: w, height: h, channels: 4 } })
  .webp({ quality: 85, alphaQuality: 90 })
  .toFile(path.join(root, 'public', 'img', `${slug}-drawing.webp`));

console.log(`✓ ${slug}: ${w}×${h} photo + drawing`);
