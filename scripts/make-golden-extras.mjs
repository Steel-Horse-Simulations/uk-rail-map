// Cuts the Golden Ticket's extras out of the finished picture, one at a time, as small see-through pictures the website draws over the
// scenery when the ticket reaches the right level (owner, 2026-12-16): the unicorn and the Highland coos at silver, the haggis and
// the Black 5 train at gold. Each extra is what changed between one build stage and the one before it, so nothing else is cut out.
//   node scripts/build-golden-scene-5.mjs && node scripts/build-golden-train.mjs 520 241 340 1.0 234 && node scripts/make-golden-extras.mjs
// Writes web/site/badges/golden-extra-<name>.webp and src/profile/golden-extras.json (positions as fractions of the picture width).
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
const dir = 'reference/badges/';
const WEB_WIDTH = 1300; // the scene pictures on the website are this wide
// [name, level it appears at, picture after the extra, picture before it]
const stages = [
  ['coos', 'silver', dir + 'stages/coos.png', dir + 'golden-ticket-4.png'],
  ['haggis', 'gold', dir + 'stages/haggis.png', dir + 'stages/coos.png'],
  ['unicorn', 'silver', dir + 'stages/unicorn.png', dir + 'stages/haggis.png'],
  ['train', 'gold', dir + 'golden-ticket-5.png', dir + 'stages/unicorn.png'],
];
const list = [];
for (const [name, from, after, before] of stages) {
  const a = await sharp(after).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(before).ensureAlpha().raw().toBuffer();
  const { width, height } = a.info;
  const px = a.data;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const diff = Math.abs(px[i] - b[i]) + Math.abs(px[i + 1] - b[i + 1]) + Math.abs(px[i + 2] - b[i + 2]);
    const alpha = Math.min(1, Math.max(0, (diff - 4) / 12));   // unchanged pixels stay see-through, changed ones show the finished colour
    px[i + 3] = Math.round(alpha * 255);
    if (alpha > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  const margin = 2;
  x0 = Math.max(0, x0 - margin); y0 = Math.max(0, y0 - margin); x1 = Math.min(width - 1, x1 + margin); y1 = Math.min(height - 1, y1 + margin);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const cut = await sharp(px, { raw: { width, height, channels: 4 } }).extract({ left: x0, top: y0, width: w, height: h }).png().toBuffer();
  const scale = WEB_WIDTH / width;
  const file = `golden-extra-${name}`;
  const info = await sharp(cut).resize({ width: Math.round(w * scale), kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 100 }).toFile(`web/site/badges/${file}.webp`);
  list.push({ name, from, file, x: +(x0 / width).toFixed(5), y: +(y0 / width).toFixed(5), w: +(w / width).toFixed(5), h: +(h / width).toFixed(5) });
  console.log(name, 'at', from, `${w}x${h} at ${x0},${y0}`, Math.round(info.size / 1024), 'KB');
}
writeFileSync('src/profile/golden-extras.json', JSON.stringify(list, null, 2) + '\n');
