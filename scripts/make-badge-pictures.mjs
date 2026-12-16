// Makes the small WebP copies of the badge pictures that the profile page uses.
//   node scripts/make-badge-pictures.mjs
// Reads the names from src/profile/badges.json and the PNGs in reference/badges; writes web/site/badges/*.webp,
// about 800 px wide. Tickets with no finished picture share ONE placeholder, web/site/badges/placeholder.webp: made from
// reference/badges/placeholder.png when the owner has made it, otherwise from a plain generated picture (no writing).
// To swap in a finished picture: save it as reference/badges/<id>.png and run this again; the ticket's "placeholder" flag is
// then removed from src/profile/badges.json. Run again when a picture changes.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

const file = 'src/profile/badges.json';
const data = JSON.parse(readFileSync(file, 'utf8'));
mkdirSync('web/site/badges', { recursive: true });

// A plain picture for tickets that have none yet: pale sky, hills, grass, a track and a generic train. No writing.
const placeholder = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d8f5"/><stop offset="1" stop-color="#e4f3fb"/></linearGradient></defs>
<rect width="800" height="450" fill="url(#s)"/>
<g fill="#fff"><ellipse cx="170" cy="90" rx="70" ry="22"/><ellipse cx="600" cy="70" rx="85" ry="24"/><ellipse cx="420" cy="130" rx="55" ry="16"/></g>
<path d="M0 290 Q120 215 260 270 T520 255 T800 275 V450 H0Z" fill="#9fd38a"/>
<path d="M0 330 Q200 290 420 320 T800 310 V450 H0Z" fill="#7cc56a"/>
<rect x="0" y="318" width="800" height="130" fill="#7cc56a"/>
<rect x="0" y="348" width="800" height="7" fill="#8a6a4a"/><rect x="0" y="362" width="800" height="5" fill="#8d97a1"/>
<g stroke="#33404d" stroke-width="4" stroke-linejoin="round">
<rect x="210" y="268" width="330" height="78" rx="10" fill="#c9d3dc"/>
<path d="M540 346 V292 Q540 268 566 268 H590 Q615 270 632 302 L640 346 Z" fill="#b5c1cc"/>
<rect x="230" y="284" width="290" height="26" rx="5" fill="#5b6d7e"/>
<path d="M572 284 H598 Q612 290 620 308 H572 Z" fill="#5b6d7e"/>
<rect x="210" y="326" width="430" height="14" fill="#44505c"/>
<circle cx="270" cy="352" r="13" fill="#2b3540"/><circle cx="330" cy="352" r="13" fill="#2b3540"/><circle cx="470" cy="352" r="13" fill="#2b3540"/><circle cx="590" cy="352" r="13" fill="#2b3540"/></g>
</svg>`);
const owners = 'reference/badges/placeholder.png';
const placeholderWebp = existsSync(owners)
  ? await sharp(owners).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  : await sharp(placeholder).webp({ quality: 70 }).toBuffer();
writeFileSync('web/site/badges/placeholder.webp', placeholderWebp);
console.log('placeholder', existsSync(owners) ? 'from reference/badges/placeholder.png' : 'generated (no writing)', Math.round(placeholderWebp.length / 1024), 'KB');

let changed = false;
const names = new Set([...data.milestones.map((m) => m.picture), ...data.places.map((p) => p.picture), ...data.totalsPictures]);
for (const name of names) {
  const from = `reference/badges/${name}.png`;
  const to = `web/site/badges/${name}.webp`;
  if (existsSync(from)) {
    const info = await sharp(from).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(to);
    console.log(name, info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
    const place = data.places.find((p) => p.picture === name);
    if (place?.placeholder) { delete place.placeholder; changed = true; console.log('  finished picture in:', name); }
  } else if (data.places.some((p) => p.picture === name)) {
    // No picture yet: the ticket uses the shared placeholder.
  } else {
    console.log('missing', from);
  }
}
// The Golden Ticket is five whole-scene pictures, reference/badges/golden-ticket-1.png to -5.png (1 empty stands, 2 bronze,
// 3 silver, 4 gold with no train, 5 gold with the train). The ticket shows the shared placeholder until ALL FIVE exist.
const golden = data.goldenTicket;
const scenes = Array.from({ length: golden.scenes }, (_, i) => golden.scenePicture + (i + 1));
for (const name of scenes) {
  const from = `reference/badges/${name}.png`;
  if (!existsSync(from)) continue;
  const info = await sharp(from).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`web/site/badges/${name}.webp`);
  console.log(name, info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
}
const have = scenes.filter((name) => existsSync(`reference/badges/${name}.png`));
const ticket = data.places.find((p) => p.id === golden.id);
if (have.length === scenes.length && ticket?.placeholder) { delete ticket.placeholder; changed = true; console.log('  all five Golden Ticket scenes in'); }
else if (have.length) console.log('Golden Ticket: ' + have.length + ' of ' + scenes.length + ' scene pictures so far; the placeholder stays until all five are in');

if (changed) {
  // Same layout as before: one line per ticket.
  const row = (o) => '    { ' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + ' }';
  writeFileSync(file, '{\n  "note": ' + JSON.stringify(data.note) + ',\n  "milestones": [\n' + data.milestones.map(row).join(',\n') + '\n  ],\n  "places": [\n'
    + data.places.map(row).join(',\n') + '\n  ],\n  "totalsPictures": ' + JSON.stringify(data.totalsPictures) + ',\n  "goldenTicket": ' + JSON.stringify(data.goldenTicket, null, 2).replace(/\n/g, '\n  ') + '\n}\n');
}
