// Puts the Black 5 and four coaches (drawn big on flat green) onto the viaduct of Golden Ticket scene 5.
//   node scripts/build-golden-train.mjs [frontX] [wheelY] [length] [tilt] [parapetTopY]   -> reference/badges/golden-ticket-5.png
import sharp from 'sharp';
const dir = 'reference/badges/';
const [frontX, wheelY, length] = [Number(process.argv[2] ?? 600), Number(process.argv[3] ?? 241), Number(process.argv[4] ?? 470)];

// Remove the flat green (also the green seen between spokes and windows): soft edge, green fringe removed.
async function key(file, fill) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  for (const [x0, y0, x1, y1, rgb] of fill ?? []) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * width + x) * 4; data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; }
  }
  for (let i = 0; i < data.length; i += 4) {
    const g = data[i + 1], other = Math.max(data[i], data[i + 2]);
    const greenness = g - other;
    const a = greenness <= 40 ? 1 : greenness >= 120 ? 0 : 1 - (greenness - 40) / 80;
    data[i + 3] = Math.round(a * 255);
    if (a > 0 && greenness > 0) data[i + 1] = other;            // despill: no green tint on the edge
  }
  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
}
const loco = await sharp(await key(dir + 'golden-train-loco.png', [[622, 366, 668, 428, [143, 167, 179]]])).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
const coaches = await sharp(await key(dir + 'golden-train-coaches.png')).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
// Coaches are drawn smaller than the engine: scale them so their roofs sit just under the cab roof (the engine body is 430 px tall, a coach 148 px).
const cs = 430 * 0.78 / 148;
const cw = Math.round(coaches.info.width * cs), ch = Math.round(coaches.info.height * cs);
const coachBuf = await sharp(coaches.data).resize({ width: cw, height: ch }).png().toBuffer();
const locoH = loco.info.height, locoW = loco.info.width;     // includes the steam above the boiler
const steamAbove = locoH - 430 - 0;                          // trimmed height minus the cab-roof-to-wheels height
const gap = 6;
const totalW = cw + gap + locoW, totalH = locoH;
const train = await sharp({ create: { width: totalW, height: totalH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: coachBuf, left: 0, top: totalH - ch }, { input: loco.data, left: cw + gap, top: 0 }]).png().toBuffer();
const scale = length / totalW;
const small = await sharp(train).resize({ width: Math.round(totalW * scale), kernel: 'lanczos3' }).png().toBuffer({ resolveWithObject: true });
// The viaduct deck rises a little to the right (about 1 degree), so the whole train is tilted to match.
const tilt = Number(process.argv[5] ?? 1.0);
const rotated = await sharp(small.data).rotate(-tilt, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer({ resolveWithObject: true });
const base = dir + 'golden-scene-5-build.png';
const slope = Math.tan((tilt * Math.PI) / 180);
// frontX, wheelY is where the bottom of the front wheel sits; the rest of the wheel line falls away to the left.
const left = Math.round(frontX - rotated.info.width + Math.sin((tilt * Math.PI) / 180) * small.info.height * 0.5);
const top = Math.round(wheelY - rotated.info.height + Math.cos((tilt * Math.PI) / 180) * 0 + 2);
let scene = await sharp(base).composite([{ input: rotated.data, left, top }]).png().toBuffer();
// The viaduct's low parapet wall is in FRONT of the train: copy the original picture back below the (tilted) wheel line.
const edgeY = Number(process.argv[6] ?? 234);          // the top of the parapet wall at frontX
const line = (x) => edgeY + (frontX - x) * slope;
const pts = [[0, line(0)], [1672, line(1672)], [1672, line(1672) + 14], [0, line(0) + 14]].map((p) => p.join(',')).join(' ');
const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="941"><polygon points="${pts}" fill="#fff"/></svg>`);
const orig = await sharp(base).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
scene = await sharp(scene).composite([{ input: orig }]).png().toBuffer();
await sharp(scene).toFile(dir + 'golden-ticket-5.png');
console.log('train', small.info.width, 'x', small.info.height, 'tilt', tilt, 'at', left, top);
