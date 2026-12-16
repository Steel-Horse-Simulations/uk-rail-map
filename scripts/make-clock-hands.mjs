// Cuts the three clock pieces (hour hand, minute hand, centre cap) out of the flat-green picture reference/badges/clock-hands.png
// into small transparent PNGs, each with its pivot at the exact centre so the page can turn it about that point.
//   node scripts/make-clock-hands.mjs
import sharp from 'sharp';
const src = 'reference/badges/clock-hands.png';
// Pivot centres in the 1255 x 1254 picture: the two pivot discs and the loose centre cap.
const pieces = [
  { name: 'clock-minute', cx: 795, cy: 718, halfW: 70, halfH: 623 },
  { name: 'clock-hour', cx: 470, cy: 718, halfW: 70, halfH: 368 },
  { name: 'clock-cap', cx: 627, cy: 1045, halfW: 60, halfH: 60 },
];
const k = 120 / 623;                                   // the minute hand's half length becomes 120 px
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const g = data[i + 1], other = Math.max(data[i], data[i + 2]);
  const greenness = g - other;
  const a = greenness <= 40 ? 1 : greenness >= 120 ? 0 : 1 - (greenness - 40) / 80;
  data[i + 3] = Math.round(a * 255);
  if (a > 0 && greenness > 0) data[i + 1] = other;
}
const keyed = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
for (const p of pieces) {
  const left = p.cx - p.halfW, top = Math.max(0, p.cy - p.halfH);
  const height = p.cy + p.halfH > info.height ? info.height - top : 2 * p.halfH;
  // Pad where the picture ends so the pivot stays at the centre.
  const piece = await sharp(keyed).extract({ left, top, width: 2 * p.halfW, height: Math.min(2 * p.halfH, info.height - top) }).extend({ top: Math.max(0, p.halfH - p.cy), bottom: Math.max(0, p.cy + p.halfH - info.height), background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const w = Math.round(2 * p.halfW * k), h = Math.round(2 * p.halfH * k);
  const out = await sharp(piece).resize({ width: w, height: h, fit: 'fill', kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(`web/site/badges/${p.name}.png`);
  console.log(p.name, out.width, 'x', out.height, Math.round(out.size / 1024), 'KB');
}
