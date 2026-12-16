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
const flagged = new Set(data.places.filter((p) => p.flag).map((p) => p.picture));
for (const name of names) {
  if (flagged.has(name)) continue; // country pictures are made below, with the flag drawn on
  const from = `reference/badges/${name}.png`;
  const to = `web/site/badges/${name}.webp`;
  if (existsSync(from)) {
    let source = from;
    if (name === 'abroad') {
      // Until the real flag of the country reached is drawn in by the website, the blank flag shows a ring of twelve gold stars on blue.
      const cx = 298, cy = 177, stars = [...Array(12).keys()].map((i) => {
        const a = i * Math.PI / 6;
        return `<circle cx="${(cx + 62 * Math.sin(a)).toFixed(1)}" cy="${(cy - 62 * Math.cos(a)).toFixed(1)}" r="8" fill="#f2c200"/>`;
      }).join('');
      const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1642" height="958"><rect x="109" y="70" width="378" height="214" fill="#1f4fa3"/>${stars}</svg>`);
      source = await sharp(from).composite([{ input: svg }]).png().toBuffer();
    }
    const info = await sharp(source).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(to);
    console.log(name, info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
    const place = data.places.find((p) => p.picture === name);
    if (place?.placeholder) { delete place.placeholder; changed = true; console.log('  finished picture in:', name); }
  } else if (data.places.some((p) => p.picture === name)) {
    // No picture yet: the ticket uses the shared placeholder.
  } else {
    console.log('missing', from);
  }
}
// Country pictures: the owner's picture (or the shared placeholder until it is in) with the country's flag drawn by us in a gold frame
// between two wooden poles at the TOP CENTRE, the same place and size every time (800 px wide picture; the flag is 150 x 112).
{
  const W = 800, FW = 150, FH = 112, fx = (W - FW) / 2;
  const frame = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="450">`
    + `<rect x="${fx - 34}" y="0" width="12" height="${FH + 60}" fill="#6b4423" stroke="#3d2713" stroke-width="3"/>`
    + `<rect x="${fx + FW + 22}" y="0" width="12" height="${FH + 60}" fill="#6b4423" stroke="#3d2713" stroke-width="3"/>`
    + `<circle cx="${fx - 28}" cy="${FH + 62}" r="9" fill="#c9a227" stroke="#7a5f10" stroke-width="3"/>`
    + `<circle cx="${fx + FW + 28}" cy="${FH + 62}" r="9" fill="#c9a227" stroke="#7a5f10" stroke-width="3"/>`
    + `<rect x="${fx - 22}" y="4" width="${FW + 44}" height="${FH + 28}" fill="#c9a227" stroke="#7a5f10" stroke-width="4"/></svg>`;
  // The surround drawn by ChatGPT (reference/badges/flag-surround.png): curved pieces either side of a flat MAGENTA flag-shaped hole, on a flat
  // GREEN background, with the hole touching the top edge. Green is made see-through, the hole's box says where the flag goes, and the
  // whole thing is scaled so the flag is FLAG_WIDTH px wide and set against the top edge at the centre. Until it exists, a drawn frame is used.
  const SURROUND = 'reference/badges/flag-surround.png', FLAG_WIDTH = 100;
  let surround = null;
  if (existsSync(SURROUND)) {
    const { data: px, info } = await sharp(SURROUND).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let hx0 = info.width, hy0 = info.height, hx1 = -1, hy1 = -1, ax0 = info.width, ay0 = info.height, ax1 = -1, ay1 = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2];
      if (r > 170 && b > 170 && g < 120) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); hy0 = Math.min(hy0, y); hy1 = Math.max(hy1, y); px[i + 3] = 0; continue; }
      const greenness = g - Math.max(r, b);
      const a = greenness <= 40 ? 1 : greenness >= 120 ? 0 : 1 - (greenness - 40) / 80;
      px[i + 3] = Math.round(a * 255);
      if (a > 0 && greenness > 0) px[i + 1] = Math.max(r, b);
      if (a > 0.5) { ax0 = Math.min(ax0, x); ax1 = Math.max(ax1, x); ay0 = Math.min(ay0, y); ay1 = Math.max(ay1, y); }
    }
    if (hx1 < 0) throw new Error('no magenta flag hole found in ' + SURROUND);
    // Pad the hole outwards a little so no magenta edge shows; the flag is drawn under the surround.
    hx0 -= 2; hx1 += 2; hy0 -= 2; hy1 += 2;
    // The hole should be 4:3; if ChatGPT made it taller or wider, the whole holder is squashed or stretched up and down to make it so.
    const s = FLAG_WIDTH / (hx1 - hx0 + 1), sy = s * (0.75 * (hx1 - hx0 + 1)) / (hy1 - hy0 + 1);
    const cut = await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
      .extract({ left: ax0, top: ay0, width: ax1 - ax0 + 1, height: ay1 - ay0 + 1 }).png().toBuffer();
    const scaled = await sharp(cut).resize({ width: Math.round((ax1 - ax0 + 1) * s), height: Math.round((ay1 - ay0 + 1) * sy), fit: 'fill', kernel: 'lanczos3' }).png().toBuffer({ resolveWithObject: true });
    const hole = { x: (hx0 - ax0) * s, y: Math.max(0, (hy0 - ay0) * sy), w: (hx1 - hx0 + 1) * s, h: (hy1 - hy0 + 1) * sy };
    surround = { png: scaled.data, hole, left: Math.round(W / 2 - (hole.x + hole.w / 2)), width: scaled.info.width, height: scaled.info.height };
    console.log('flag surround', surround.width + 'x' + surround.height, 'flag', Math.round(hole.w) + 'x' + Math.round(hole.h));
  }
  for (const p of data.places.filter((q) => q.flag)) {
    const own = `reference/badges/${p.picture}.png`;
    const base = await sharp(existsSync(own) ? own : 'web/site/badges/placeholder.webp').resize({ width: W, height: 450, fit: 'fill' }).png().toBuffer();
    if (surround) {
      const hw = Math.round(surround.hole.w), hh = Math.round(surround.hole.h);
      const f = await sharp(`node_modules/flag-icons/flags/4x3/${p.flag}.svg`, { density: 300 }).resize({ width: hw, height: hh, fit: 'fill' }).png().toBuffer();
      const out = await sharp(base).composite([{ input: f, left: surround.left + Math.round(surround.hole.x), top: Math.round(surround.hole.y) }, { input: surround.png, left: surround.left, top: 0 }]).png().toBuffer();
      const info = await sharp(out).webp({ quality: 80 }).toFile(`web/site/badges/${p.picture}.webp`);
      if (existsSync(own) && p.placeholder) { delete p.placeholder; changed = true; console.log('  finished picture in:', p.picture); }
      console.log(p.picture, existsSync(own) ? 'owner picture' : 'placeholder', info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
      continue;
    }
    const flag = await sharp(`node_modules/flag-icons/flags/4x3/${p.flag}.svg`, { density: 300 }).resize({ width: FW, height: FH, fit: 'fill' }).png().toBuffer();
    const edge = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${FW}" height="${FH}"><rect x="1" y="1" width="${FW - 2}" height="${FH - 2}" fill="none" stroke="#1b2a3a" stroke-width="2"/></svg>`);
    const out = await sharp(base).composite([{ input: Buffer.from(frame) }, { input: flag, left: fx, top: 18 }, { input: edge, left: fx, top: 18 }]).png().toBuffer();
    const info = await sharp(out).webp({ quality: 80 }).toFile(`web/site/badges/${p.picture}.webp`);
    if (existsSync(own) && p.placeholder) { delete p.placeholder; changed = true; console.log('  finished picture in:', p.picture); }
    console.log(p.picture, existsSync(own) ? 'owner picture' : 'placeholder', info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
  }
}

// The Golden Ticket is five whole-scene pictures, reference/badges/golden-ticket-1.png to -5.png (1 empty stands, 2 bronze,
// 3 silver, 4 gold with no train, 5 gold with the train). The ticket shows the shared placeholder until ALL FIVE exist.
const golden = data.goldenTicket;

// ChatGPT draws each scene a touch lighter or darker than the others (the gold one is about 2 percent lighter), which shows as a band
// where two scenes meet. Each scene is brought to the average colour of scene 1 over areas that are the same in every scene
// (sky and platform).
const SAME = [[20, 10, 250, 80], [1380, 10, 250, 80], [40, 700, 150, 100], [780, 790, 150, 60], [1450, 700, 150, 80], [300, 860, 200, 60]];
async function meanColour(buffer) {
  const m = [0, 0, 0];
  for (const [left, top, width, height] of SAME) {
    const part = await sharp(buffer).extract({ left, top, width, height }).png().toBuffer();
    (await sharp(part).stats()).channels.slice(0, 3).forEach((c, i) => { m[i] += c.mean / SAME.length; });
  }
  return m;
}

/** The scene picture with scene 1's clock face (centre and radius from the settings) copied over its own clock. */
async function patchClock(sceneFile, firstFile, clock) {
  const first = sharp(firstFile);
  const { width, height } = await first.metadata();
  const scene = await sharp(sceneFile).resize({ width, height, fit: 'fill' }).png().toBuffer();
  const r = Math.round(clock.radius * width * 1.1);
  const left = Math.max(0, Math.round(clock.x * width) - r);
  const top = Math.max(0, Math.round(clock.y * height) - r);
  const size = r * 2;
  const disc = await first.clone().extract({ left, top, width: size, height: size }).png().toBuffer();
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`);
  const round = await sharp(disc).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  return sharp(scene).composite([{ input: round, left, top }]).png().toBuffer();
}
const scenes = Array.from({ length: golden.scenes }, (_, i) => golden.scenePicture + (i + 1));
for (const name of scenes) {
  const from = `reference/badges/${name}.png`;
  if (!existsSync(from)) continue;
  const first = `reference/badges/${scenes[0]}.png`;
  let picture = sharp(from);
  // The clock sits in the middle strip, which comes from a different scene at each level, so every scene must have the same clock
  // (the owner likes the printed 12). The clock face from scene 1 is copied over the other scenes, whatever ChatGPT drew there.
  if (name !== scenes[0] && existsSync(first)) picture = sharp(await patchClock(from, first, golden.clock));
  if (existsSync(first)) {
    const body = await picture.png().toBuffer();
    const own = await meanColour(body);
    const want = await meanColour(await sharp(first).png().toBuffer());
    const gain = want.map((v, i) => v / own[i]);
    console.log('  ', name, 'brightness gain', gain.map((v) => v.toFixed(3)).join(' '));
    picture = sharp(await sharp(body).linear(gain, [0, 0, 0]).png().toBuffer());
  }
  const info = await picture.resize({ width: 1300, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`web/site/badges/${name}.webp`);
  console.log(name, info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
}
const have = scenes.filter((name) => existsSync(`reference/badges/${name}.png`));
const ticket = data.places.find((p) => p.id === golden.id);
if (have.length === scenes.length && ticket?.placeholder) { delete ticket.placeholder; changed = true; console.log('  all Golden Ticket scenes in'); }
else if (have.length) console.log('Golden Ticket: ' + have.length + ' of ' + scenes.length + ' scene pictures so far; the placeholder stays until all are in');

if (changed) {
  // Same layout as before: one line per ticket.
  const row = (o) => '    { ' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + ' }';
  writeFileSync(file, '{\n  "note": ' + JSON.stringify(data.note) + ',\n  "milestones": [\n' + data.milestones.map(row).join(',\n') + '\n  ],\n  "places": [\n'
    + data.places.map(row).join(',\n') + '\n  ],\n  "totalsPictures": ' + JSON.stringify(data.totalsPictures) + ',\n  "goldenTicket": ' + JSON.stringify(data.goldenTicket, null, 2).replace(/\n/g, '\n  ') + '\n}\n');
}
