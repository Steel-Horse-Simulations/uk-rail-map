// Makes Golden Ticket scenes 2, 3 and 4 (bronze, silver, gold) from scene 1, so ONLY the medals differ from the base.
// ChatGPT redraws a little of the whole picture each time (a slightly lighter sky, softer grass), which showed as a band where two
// scenes meet. The ChatGPT originals are kept in reference/badges/original/; the medal shapes are cut out of them wherever they
// differ strongly from the empty scene 1, and pasted onto scene 1 with a soft edge.
//   node scripts/build-golden-scenes.mjs   -> reference/badges/golden-ticket-2.png .. -4.png
import sharp from 'sharp';
import { existsSync } from 'node:fs';
const dir = 'reference/badges/';
const W = 1672, H = 941;
// The band of the picture that holds the three medals and their cushions.
const band = { left: 180, top: 490, width: 1300, height: 190 };
const base = await sharp(dir + 'golden-ticket-1.png').resize({ width: W, height: H, fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const baseBand = await sharp(base.data, { raw: { width: W, height: H, channels: 4 } }).extract(band).raw().toBuffer();
for (const n of [2, 3, 4]) {
  const original = dir + `original/golden-ticket-${n}.png`;
  if (!existsSync(original)) { console.log('missing', original); continue; }
  const scene = await sharp(original).resize({ width: W, height: H, fit: 'fill' }).ensureAlpha().raw().toBuffer();
  const sceneBand = await sharp(scene, { raw: { width: W, height: H, channels: 4 } }).extract(band).raw().toBuffer();
  const mask = Buffer.alloc(band.width * band.height);
  for (let i = 0; i < mask.length; i++) {
    const d = Math.abs(sceneBand[i * 4] - baseBand[i * 4]) + Math.abs(sceneBand[i * 4 + 1] - baseBand[i * 4 + 1]) + Math.abs(sceneBand[i * 4 + 2] - baseBand[i * 4 + 2]);
    mask[i] = d > 60 ? 255 : 0;                                   // clearly different from the empty cushion: part of a medal
  }
  // Grow the shape a little and soften the edge so no rim of the old picture is left.
  const soft = await sharp(mask, { raw: { width: band.width, height: band.height, channels: 1 } })
    .blur(4).threshold(40).blur(3).png().toBuffer();
  const piece = await sharp(scene, { raw: { width: W, height: H, channels: 4 } }).extract(band).png().toBuffer();
  const cut = await sharp(piece).ensureAlpha().composite([{ input: soft, blend: 'dest-in' }]).png().toBuffer();
  const out = await sharp(base.data, { raw: { width: W, height: H, channels: 4 } }).composite([{ input: cut, left: band.left, top: band.top }]).png().toFile(dir + `golden-ticket-${n}.png`);
  let covered = 0; for (const v of mask) if (v) covered++;
  console.log('scene', n, 'medal pixels', covered, '->', dir + `golden-ticket-${n}.png`, out.width + 'x' + out.height);
}
