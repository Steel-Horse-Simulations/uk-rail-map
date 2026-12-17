// Draws the Android launcher icons: the site's icon (a curved line and a dot) on navy for the
// real app, and on dark orange with DEV for the owner's dev app.
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

const DENSITY = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const glyph = (dev) => `<path d="M8 48 C24 48 28 18 56 18" stroke="${dev ? '#FFD9A8' : '#9AAAB8'}" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="31" cy="33" r="10" fill="#fff" stroke="${dev ? '#FF8A00' : '#2F6FE0'}" stroke-width="5"/>${dev ? '<text x="32" y="62" font-family="Arial" font-weight="bold" font-size="13" text-anchor="middle" fill="#fff">DEV</text>' : ''}`;
const bg = (dev) => (dev ? '#5A2A00' : '#15293A');

for (const [name, scale] of Object.entries(DENSITY)) {
  for (const dev of [false, true]) {
    const dir = `android/app/src/${dev ? 'dev' : 'main'}/res/mipmap-${name}`;
    mkdirSync(dir, { recursive: true });
    const size = Math.round(48 * scale), big = Math.round(108 * scale);
    const full = (s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${s}" height="${s}"><rect width="64" height="64" fill="${bg(dev)}"/>${glyph(dev)}</svg>`;
    await sharp(Buffer.from(full(size))).png().toFile(`${dir}/ic_launcher.png`);
    const round = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`);
    await sharp(await sharp(Buffer.from(full(size))).png().toBuffer()).composite([{ input: round, blend: 'dest-in' }]).png().toFile(`${dir}/ic_launcher_round.png`);
    // The adaptive icon's foreground: the glyph in the middle two thirds of a transparent square.
    const fg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 104 104" width="${big}" height="${big}">${glyph(dev)}</svg>`;
    await sharp(Buffer.from(fg)).png().toFile(`${dir}/ic_launcher_foreground.png`);
  }
}
for (const dev of [false, true]) {
  const dir = `android/app/src/${dev ? 'dev' : 'main'}/res/values`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${bg(dev)}</color>\n</resources>\n`);
}
console.log('icons done');
