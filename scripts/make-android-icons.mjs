// Makes the Android launcher icons from the owner's pictures: reference/badges/app-icon.png for the
// real app and app-icon-dev.png (the same picture with a DEV banner) for the dev app.
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

const DENSITY = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
// Android shows only the middle two thirds of an adaptive icon, so the picture is drawn at 80% of
// the icon square: the train and pin stay in the middle and the coo at the edge is only just trimmed.
const FILL = 0.8;
const BACKGROUND = '#15293A';

for (const dev of [false, true]) {
  const picture = dev ? 'reference/badges/app-icon-dev.png' : 'reference/badges/app-icon.png';
  const dir = `android/app/src/${dev ? 'dev' : 'main'}`;
  for (const [name, scale] of Object.entries(DENSITY)) {
    const out = `${dir}/res/mipmap-${name}`;
    mkdirSync(out, { recursive: true });
    const size = Math.round(48 * scale), big = Math.round(108 * scale);
    const rounded = await sharp(picture).resize(size, size).png().toBuffer();
    const corners = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.2}" fill="#fff"/></svg>`);
    await sharp(rounded).composite([{ input: corners, blend: 'dest-in' }]).png().toFile(`${out}/ic_launcher.png`);
    const circle = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`);
    await sharp(rounded).composite([{ input: circle, blend: 'dest-in' }]).png().toFile(`${out}/ic_launcher_round.png`);
    const inner = Math.round(big * FILL);
    const art = await sharp(picture).resize(inner, inner).png().toBuffer();
    await sharp({ create: { width: big, height: big, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: art, left: Math.round((big - inner) / 2), top: Math.round((big - inner) / 2) }]).png().toFile(`${out}/ic_launcher_foreground.png`);
  }
  mkdirSync(`${dir}/res/values`, { recursive: true });
  writeFileSync(`${dir}/res/values/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BACKGROUND}</color>\n</resources>\n`);
}
console.log('icons done');
