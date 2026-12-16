// Builds Golden Ticket scene 5 (all gold, plus the extras) from the ORIGINAL plain gold picture (scene 4), because every ChatGPT
// edit loses a little picture quality. Small patches with soft edges are cut from the approved edit pictures and pasted on.
//   node scripts/build-golden-scene-5.mjs   -> reference/badges/golden-scene-5-build.png (no train yet)
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
const dir = 'reference/badges/';
const base = dir + 'golden-ticket-4.png';
// [source picture, left, top, width, height, feather in px]: positions are in the 1672 x 941 pictures.
const patches = [
  [dir + 'golden-ticket-5-add3b.png', 105, 420, 310, 100, 14],  // the two Highland cows on the left grass
  [dir + 'golden-ticket-5-add4b.png', 85, 785, 125, 100, 14],   // the haggis hidden in the heather
];
mkdirSync(dir + 'stages', { recursive: true });   // the picture after each extra, so make-golden-extras.mjs can cut each extra out on its own
const { width, height } = await sharp(base).metadata();
let out = await sharp(base).png().toBuffer();
for (const [file, left, top, w, h, feather] of patches) {
  if (!existsSync(file)) { console.log('missing', file); continue; }
  const piece = await sharp(file).resize({ width, height, fit: 'fill' }).extract({ left, top, width: w, height: h }).png().toBuffer();
  // The edit pictures are a touch lighter or darker than the base: match each patch to the base around its edge.
  const frame = async (buffer) => { const m = [0, 0, 0]; let count = 0; const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (x < feather || y < feather || x >= info.width - feather || y >= info.height - feather) { const i = (y * info.width + x) * 3; m[0] += data[i]; m[1] += data[i + 1]; m[2] += data[i + 2]; count++; } return m.map((v) => v / count); };
  const under = await frame(await sharp(out).extract({ left, top, width: w, height: h }).png().toBuffer());
  const own = await frame(piece);
  const matched = await sharp(piece).linear(under.map((v, i) => v / own[i]), [0, 0, 0]).png().toBuffer();
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${feather}" y="${feather}" width="${w - 2 * feather}" height="${h - 2 * feather}" fill="#fff"/></svg>`))
    .blur(feather / 2).png().toBuffer();
  const soft = await sharp(matched).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  out = await sharp(out).composite([{ input: soft, left, top }]).png().toBuffer();
  console.log('patched', file.replace(dir, ''), left, top, w, h);
  await sharp(out).toFile(dir + 'stages/' + (file.includes('add3b') ? 'coos' : 'haggis') + '.png');
}
// The unicorn: drawn big on flat green (reference/badges/unicorn.png), cut out, shrunk and set behind the low stone wall to the LEFT of the
// cottage (the ticket's punched-out notch hides the right-hand edge of the picture, where it was first drawn). The wall is put back in front.
{
  const U = { height: 54, centreX: 1360, bottom: 472 };
  const { data, info } = await sharp(dir + 'unicorn.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {                       // key out the flat green, with a soft edge and no green fringe
    const g = data[i + 1], other = Math.max(data[i], data[i + 2]), greenness = g - other;
    const a = greenness <= 40 ? 1 : greenness >= 120 ? 0 : 1 - (greenness - 40) / 80;
    data[i + 3] = Math.round(a * 255);
    if (a > 0 && greenness > 0) data[i + 1] = other;
  }
  const cutout = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  const trimmed = await sharp(cutout).trim({ threshold: 1 }).png().toBuffer();
  const small = await sharp(trimmed).resize({ height: U.height, kernel: 'lanczos3' }).png().toBuffer({ resolveWithObject: true });
  const left = Math.round(U.centreX - small.info.width / 2), top = U.bottom - small.info.height;
  const before = await sharp(out).png().toBuffer();
  out = await sharp(before).composite([{ input: small.data, left, top }]).png().toBuffer();
  // Put the stone wall back in front: the grey stones of the original wall (rows 452 to 482), copied over the unicorn's lower edge.
  const region = { left: 1300, top: 452, width: 125, height: 30 };
  const raw = await sharp(before).extract(region).removeAlpha().raw().toBuffer();
  const wall = Buffer.alloc(region.width * region.height * 4);
  for (let k = 0; k < region.width * region.height; k++) {
    const r = raw[k * 3], g = raw[k * 3 + 1], b = raw[k * 3 + 2], lum = (r + g + b) / 3;
    const grey = Math.abs(r - g) < 28 && Math.abs(g - b) < 34 && lum > 85 && lum < 195;
    wall[k * 4] = r; wall[k * 4 + 1] = g; wall[k * 4 + 2] = b; wall[k * 4 + 3] = grey ? 255 : 0;
  }
  const wallSoft = await sharp(wall, { raw: { width: region.width, height: region.height, channels: 4 } }).blur(0.6).png().toBuffer();
  out = await sharp(out).composite([{ input: wallSoft, left: region.left, top: region.top }]).png().toBuffer();
  console.log('unicorn placed behind the wall left of the cottage', small.info.width + 'x' + small.info.height);
}
await sharp(out).toFile(dir + 'stages/unicorn.png');
await sharp(out).toFile(dir + 'golden-scene-5-build.png');
console.log('written', dir + 'golden-scene-5-build.png');
