// Makes the small WebP copies of the badge pictures that the profile page uses.
//   node scripts/make-badge-pictures.mjs
// Reads the names from src/profile/badges.json and the PNGs in reference/badges; writes web/site/badges/*.webp,
// about 800 px wide. Run again when a picture changes.
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

const data = JSON.parse(readFileSync('src/profile/badges.json', 'utf8'));
const names = new Set([...data.milestones.map((m) => m.picture), ...data.places.map((p) => p.picture), ...data.totalsPictures]);
mkdirSync('web/site/badges', { recursive: true });
for (const name of names) {
  const from = `reference/badges/${name}.png`;
  if (!existsSync(from)) { console.log('missing', from); continue; }
  const info = await sharp(from).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`web/site/badges/${name}.webp`);
  console.log(name, info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
}
