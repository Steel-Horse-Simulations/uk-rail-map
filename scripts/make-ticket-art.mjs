// Builds the milestone ticket pictures and digit sheets the profile page draws numbers with.
// Run: node scripts/make-ticket-art.mjs   (inputs are in reference/badges, outputs in web/site/badges and src/profile/digit-sheets.json)
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const OUT = 'web/site/badges';
const read = async (file) => { const r = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: r.data, w: r.info.width, h: r.info.height }; };

/** Runs of columns or rows holding ink, allowing gaps of up to `gap` empty lines inside a run. */
const runs = (n, has, gap) => { const r = []; let s = -1, last = -1; for (let i = 0; i < n; i++) { if (has(i)) { if (s < 0) s = i; last = i; } else if (s >= 0 && i - last > gap) { r.push([s, last + 1]); s = -1; } } if (s >= 0) r.push([s, last + 1]); return r; };

/** One sheet: glyphs cut from a picture, given an alpha function, a flat colour, the glyph boxes, and a target height for the tallest row. */
async function sheet(name, img, alphaOf, colour, boxes, keys, scale) {
  const glyphs = [];
  for (const [i, [x0, y0, x1, y1]] of boxes.entries()) {
    const w = x1 - x0, h = y1 - y0, buf = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((y0 + y) * img.w + x0 + x) * 4, p = (y * w + x) * 4; buf[p] = colour[0]; buf[p+1] = colour[1]; buf[p+2] = colour[2]; buf[p+3] = alphaOf(img.d[o], img.d[o+1], img.d[o+2]); }
    const gw = Math.max(1, Math.round(w * scale)), gh = Math.max(1, Math.round(h * scale));
    glyphs.push({ key: keys[i], w: gw, h: gh, png: await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).resize(gw, gh).png().toBuffer() });
  }
  const pad = 4; let x = pad; const W = glyphs.reduce((t, g) => t + g.w + pad, pad), H = Math.max(...glyphs.map((g) => g.h)) + 2 * pad;
  const comp = glyphs.map((g) => { const c = { input: g.png, left: x, top: pad }; g.x = x; x += g.w + pad; return c; });
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comp).webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/${name}.webp`);
  return { file: `${name}.webp`, width: W, height: H, glyphs: Object.fromEntries(glyphs.map((g) => [g.key, { x: g.x, y: pad, w: g.w, h: g.h }])) };
}

const sheets = {};

// Stations: dark navy digits on green; alpha from how far the pixel is from the green.
{ const img = await read('reference/badges/digits-stations.webp');
  const ink = (r, g, b) => (255 - g) > 90;
  let top = img.h, bottom = 0; for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) { const o = (y*img.w+x)*4; if (ink(img.d[o], img.d[o+1], img.d[o+2])) { top = Math.min(top, y); bottom = Math.max(bottom, y + 1); } }
  const cols = runs(img.w, (x) => { for (let y = top; y < bottom; y++) { const o = (y*img.w+x)*4; if (ink(img.d[o], img.d[o+1], img.d[o+2])) return true; } return false; }, 3);
  if (cols.length !== 10) throw new Error(`stations digits: ${cols.length}`);
  const scale = 120 / (bottom - top);
  sheets.stations = await sheet('digits-stations', img, (r, g) => Math.max(0, Math.min(255, Math.round(((255 - g) / (255 - 40)) * 255))), [24, 40, 100], cols.map(([a, b]) => [a, top, b, bottom]), '0123456789'.split(''), scale); }

// Milepost: black digits, comma, MILES and KM on green.
{ const img = await read('reference/badges/digits-miles.webp');
  const ink = (r, g, b) => (255 - g) > 90;
  const has = (y0, y1, x0, x1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y*img.w+x)*4; if (ink(img.d[o], img.d[o+1], img.d[o+2])) return true; } return false; };
  const rows = runs(img.h, (y) => has(y, y + 1, 0, img.w), 4);
  if (rows.length !== 2) throw new Error(`miles rows: ${rows.length}`);
  const boxes = [], keys = [];
  const first = runs(img.w, (x) => has(rows[0][0], rows[0][1], x, x + 1), 6); if (first.length !== 10) throw new Error('miles digits');
  first.forEach(([a, b], i) => { boxes.push([a, rows[0][0], b, rows[0][1]]); keys.push(String(i)); });
  const second = runs(img.w, (x) => has(rows[1][0], rows[1][1], x, x + 1), 40); if (second.length !== 3) throw new Error('miles words');
  ['comma', 'MILES', 'KM'].forEach((k, i) => { keys.push(k); const [a, b] = second[i]; let y0 = rows[1][1], y1 = rows[1][0]; for (let y = rows[1][0]; y < rows[1][1]; y++) if (has(y, y + 1, a, b)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } boxes.push([a, y0, b, y1]); });
  const scale = 120 / (rows[0][1] - rows[0][0]);
  sheets.miles = await sheet('digits-miles', img, (r, g) => Math.max(0, Math.min(255, 255 - g)), [17, 17, 17], boxes, keys, scale);
  // the comma's dot sits on the baseline and its tail hangs below: about a third of its height
  sheets.miles.commaDrop = Math.round(0.35 * sheets.miles.glyphs.comma.h); }

// Operators: amber seven-segment digits (the lit yellow only), 0 to 9 and a colon.
{ const img = await read('reference/badges/digits.webp');
  const lit = (r, g, b) => r > 200 && g > 190 && b < 120;
  let top = img.h, bottom = 0; for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) { const o = (y*img.w+x)*4; if (lit(img.d[o], img.d[o+1], img.d[o+2])) { top = Math.min(top, y); bottom = Math.max(bottom, y + 1); } }
  const cols = runs(img.w, (x) => { for (let y = top; y < bottom; y++) { const o = (y*img.w+x)*4; if (lit(img.d[o], img.d[o+1], img.d[o+2])) return true; } return false; }, 3);
  if (cols.length !== 11) throw new Error(`amber digits: ${cols.length}`);
  const scale = 120 / (bottom - top);
  sheets.amber = await sheet('digits-amber', img, (r, g, b) => (lit(r, g, b) ? 255 : 0), [255, 165, 30], cols.map(([a, b]) => [Math.max(0, a - 2), top, b + 2, bottom]), [...'0123456789', 'colon'], scale); }

// Pictures at the size the page needs (the ticket crops them to 224 by 124 inside a 240 by 140 frame).
const picture = (file, name) => sharp(file).resize({ width: 1200 }).webp({ quality: 86 }).toFile(`${OUT}/${name}.webp`);
await picture('reference/badges/stations.png', 'stations');
await picture('reference/badges/distance-new.png', 'distance');
await picture('reference/badges/operators-ticket-final.png', 'operators');
await picture('reference/badges/operators-ticket-empty.png', 'operators-empty');

writeFileSync('src/profile/digit-sheets.json', JSON.stringify(sheets, null, 1) + '\n');
console.log(Object.entries(sheets).map(([k, v]) => `${k} ${v.width}x${v.height}`).join(', '));
