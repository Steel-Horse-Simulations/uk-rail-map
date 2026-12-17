// One-off: builds assets/land/*.geojson. Countries are drawn from their boundary
// relations (which include territorial waters), with the sea painted on top.
//
//   node scripts/make-land.ts <folder of .osm.pbf extracts> <water_polygons.shp>
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, fstatSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPbf, type Member, type Tags } from '../src/import/pbf.ts';
import { BOUNDS, groundScale, grow, project, round, simplify, unproject, type LonLat } from '../src/import/geo.ts';
import { EXTRACTS } from '../src/import/download.ts';

const [downloads, waterShp] = process.argv.slice(2);
if (!downloads || !waterShp) throw new Error('usage: make-land <downloads folder> <water_polygons.shp>');

const thin = (line: LonLat[], tolerance: number): LonLat[] => {
  if (line.length < 3) return line;
  const t = tolerance / groundScale(line[0][1]);
  const xy = line.map(project) as [number, number][];
  // A closed ring is simplified as two halves, or it would collapse to its start.
  const closed = line[0][0] === line.at(-1)![0] && line[0][1] === line.at(-1)![1];
  const mid = Math.floor(xy.length / 2);
  const out = closed ? [...simplify(xy.slice(0, mid + 1), t), ...simplify(xy.slice(mid), t).slice(1)] : simplify(xy, t);
  return out.map(unproject).map(round);
};

const REGIONS = ['North East England', 'North West England', 'Yorkshire and the Humber', 'East Midlands',
  'West Midlands', 'East of England', 'South East England', 'South West England'];

/** Which country or English region a boundary relation stands for. */
function countryOf(t: Tags): string | null {
  // England's regions are mapped as statistical areas; London is only an administrative one.
  if (t.boundary === 'statistical' && REGIONS.includes(t.name ?? '')) return `region:${t.name}`;
  if (t.boundary === 'administrative' && t.admin_level === '5' && t.name === 'Greater London') return 'region:London';
  if (t.boundary !== 'administrative') return null;
  const iso = t['ISO3166-2'], level = t.admin_level;
  if (iso === 'GB-ENG') return 'england';
  if (iso === 'GB-SCT') return 'scotland';
  if (iso === 'GB-WLS') return 'wales';
  if (iso === 'GB-NIR') return 'northern-ireland';
  if (level === '2' && t['ISO3166-1'] === 'IE') return 'ireland';
  if (t['ISO3166-1'] === 'IM') return 'isle-of-man';
  if (t['ISO3166-1'] === 'JE' || t['ISO3166-1'] === 'GG') return 'channel-islands';
  if (level === '6' && t['ref:INSEE']) return 'france';
  if (level === '4' && iso?.startsWith('BE-')) return 'belgium';
  if (level === '4' && iso?.startsWith('NL-')) return 'netherlands';
  if (level === '4' && iso?.startsWith('DE-')) return 'germany';
  if (level === '4' && iso?.startsWith('NO-')) return 'norway';
  if (level === '4' && iso?.startsWith('DK-')) return 'denmark';
  if (level === '2' && t['ISO3166-1'] === 'LU') return 'luxembourg';
  if (level === '4' && iso?.startsWith('CH-')) return 'switzerland';
  if (level === '4' && iso?.startsWith('AT-')) return 'austria';
  if (level === '2' && t['ISO3166-1'] === 'LI') return 'liechtenstein';
  return null;
}

/** Joins ways end to end into closed rings. */
function rings(ways: number[][]): number[][] {
  const left = new Set(ways.filter((w) => w.length > 1));
  const out: number[][] = [];
  const ends = new Map<number, number[][]>();
  for (const w of left) for (const n of [w[0], w.at(-1)!]) (ends.get(n) ?? ends.set(n, []).get(n)!).push(w);
  for (const first of left) {
    left.delete(first);
    const ring = [...first];
    while (ring[0] !== ring.at(-1)) {
      const next = ends.get(ring.at(-1)!)?.find((w) => left.has(w));
      if (!next) break;
      left.delete(next);
      ring.push(...(next[0] === ring.at(-1) ? next : [...next].reverse()).slice(1));
    }
    if (ring[0] === ring.at(-1) && ring.length > 3) out.push(ring);
  }
  return out;
}

const features: unknown[] = [];
/** How far, in metres, an outline country is grown under its neighbours. */
const OVERLAP = 2000;

// Neighbours shown as land only, so their railway extracts are not needed: just
// the outline, from OpenStreetMap's search service. Added first, so that the
// countries with railways are drawn over any sliver where the two overlap.
// Monaco is drawn as part of France. Saxony-Anhalt is here because its extract
// has lacked a piece of its own border, which would leave a hole in Germany.
for (const [country, code, drawnAs = country, search = `country=${country}`] of [['italy', 'it'], ['spain', 'es'], ['andorra', 'ad'], ['sweden', 'se'],
  ['czechia', 'cz'], ['poland', 'pl'], ['slovenia', 'si'], ['croatia', 'hr'], ['monaco', 'mc', 'france'],
  ['sachsen-anhalt', 'de', 'germany', 'state=Sachsen-Anhalt']]) {
  const saved = join(downloads, `${country}-outline.geojson`);
  if (!existsSync(saved)) {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${search}&countrycodes=${code}&format=geojson&polygon_geojson=1&polygon_threshold=0.002&limit=1`,
      { headers: { 'User-Agent': 'rail-map-importer/1.0' } });
    if (!response.ok) throw new Error(`Could not get the outline of ${country} (${response.status})`);
    writeFileSync(saved, await response.text());
    await new Promise((r) => setTimeout(r, 1500)); // the service allows one request a second
  }
  const { type, coordinates } = JSON.parse(readFileSync(saved, 'utf8')).features[0].geometry;
  const polygons = (type === 'Polygon' ? [coordinates] : coordinates) as LonLat[][][];
  // Outer rings only: the small states inside Italy would otherwise look like sea.
  const outer = polygons.map(([ring]) => ring)
    .filter((ring) => ring.some(([x, y]) => x >= BOUNDS[0] - 1 && x <= BOUNDS[2] + 1 && y >= BOUNDS[1] - 1 && y <= BOUNDS[3] + 1))
    .map((ring) => thin(ring, 150)).filter((ring) => ring.length > 3)
    // Grown a little: the neighbours come from other data and are drawn after, covering the overlap, so no gap is left between.
    .map((ring) => grow(ring, OVERLAP));
  features.push({ type: 'Feature', properties: { country: drawnAs }, geometry: { type: 'MultiPolygon', coordinates: outer.map((o) => [o]) } });
}

const done = new Set<number>();
for (const { name } of EXTRACTS) {
  const path = join(downloads, `${name}.osm.pbf`);
  const found: { id: number; country: string; members: Member[] }[] = [];
  readPbf(path, {
    relation: (id, tags, members) => {
      const country = countryOf(tags);
      if (country && !done.has(id)) found.push({ id, country, members: members() });
    },
  });
  const wanted = new Set(found.flatMap((f) => f.members.filter((m) => m.type === 'way').map((m) => m.ref)));
  const ways = new Map<number, number[]>(), needed = new Set<number>();
  readPbf(path, {
    way: (id, _, refs) => {
      if (!wanted.has(id)) return;
      const r = refs();
      ways.set(id, r);
      for (const n of r) needed.add(n);
    },
  });
  const nodes = new Map<number, LonLat>();
  readPbf(path, { node: (id, lon, lat) => { if (needed.has(id)) nodes.set(id, [lon, lat]); } });

  // Each way is thinned once, so neighbouring countries keep an identical border.
  const thinned = new Map<number, number[]>();
  const at = new Map<number, LonLat>();
  for (const [id, refs] of ways) {
    const pts = refs.filter((n) => nodes.has(n)).map((n) => nodes.get(n)!);
    if (pts.length < 2) continue;
    const t = 150 / groundScale(pts[0][1]);
    const xy = pts.map(project).map((p, i) => Object.assign(p, { ref: refs[i] }));
    const mid = Math.floor(xy.length / 2);
    const kept = refs[0] === refs.at(-1)
      ? [...simplify(xy.slice(0, mid + 1), t), ...simplify(xy.slice(mid), t).slice(1)]
      : simplify(xy, t);
    thinned.set(id, kept.map((p) => p.ref));
    for (const p of kept) at.set(p.ref, nodes.get(p.ref)!);
  }

  for (const { id, country, members } of found) {
    // Neighbouring areas are only partly inside an extract; they are built from their own.
    // Jersey's extract is clipped among its reefs, so draw whatever rings do close there.
    if (country !== 'channel-islands' && members.some((m) => m.type === 'way' && m.role !== 'inner' && !ways.has(m.ref))) continue;
    const part = (role: string) =>
      rings(members.filter((m) => m.type === 'way' && (m.role === 'inner') === (role === 'inner'))
        .map((m) => thinned.get(m.ref) ?? []));
    const inner = part('inner').map((r) => r.map((n) => round(at.get(n)!)));
    const outer = part('outer').map((r) => r.map((n) => round(at.get(n)!)));
    if (!outer.length) { console.warn(`${name}: a ${country} boundary would not close`); continue; }
    // Holes go with whichever outer ring surrounds them.
    const inside = ([x, y]: LonLat, ring: LonLat[]) => ring.reduce((odd, a, i) => {
      const b = ring[(i + 1) % ring.length];
      return (a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd;
    }, false);
    done.add(id);
    // Areas wholly off the map (northern Norway) are not needed.
    const onMap = (ring: LonLat[]) => ring.some(([x, y]) =>
      x >= BOUNDS[0] - 1 && x <= BOUNDS[2] + 1 && y >= BOUNDS[1] - 1 && y <= BOUNDS[3] + 1);
    if (!outer.some(onMap)) continue;
    features.push({
      type: 'Feature', properties: { country },
      geometry: { type: 'MultiPolygon', coordinates: outer.map((o) => [o, ...inner.filter((h) => inside(h[0], o))]) },
    });
    console.log(`${name}: ${country}`);
  }
}

// Jersey's boundary is incomplete in the extract. The sea is painted on top, so a box
// round the island is enough to give it the right coastline.
features.push({
  type: 'Feature', properties: { country: 'channel-islands' },
  geometry: { type: 'MultiPolygon', coordinates: [[[[-2.3, 49.14], [-1.98, 49.14], [-1.98, 49.29], [-2.3, 49.29], [-2.3, 49.14]]]] },
});

/** Sea polygons from the shapefile that touch the map. */
function sea(path: string): unknown[] {
  const fd = openSync(path, 'r');
  const size = fstatSync(fd).size;
  const out: unknown[] = [];
  const head = Buffer.alloc(52);
  for (let pos = 100; pos < size;) {
    readSync(fd, head, 0, 52, pos);
    const length = head.readInt32BE(4) * 2;
    const box = [12, 20, 28, 36].map((o) => head.readDoubleLE(o));
    if (head.readInt32LE(8) === 5 && box[0] < 16.5 &&box[2] > -14 && box[1] < 65 && box[3] > 42) {
      const body = Buffer.alloc(length);
      readSync(fd, body, 0, length, pos + 8);
      const parts = body.readInt32LE(36), points = body.readInt32LE(40);
      const starts = Array.from({ length: parts }, (_, i) => body.readInt32LE(44 + i * 4));
      const base = 44 + parts * 4;
      const all: LonLat[] = Array.from({ length: points }, (_, i) =>
        [body.readDoubleLE(base + i * 16), body.readDoubleLE(base + i * 16 + 8)]);
      // Outer rings run clockwise in a shapefile; the holes that follow are islands.
      const polygons: LonLat[][][] = [];
      starts.forEach((start, i) => {
        const raw = all.slice(start, starts[i + 1] ?? points);
        let area = 0;
        for (let j = 1; j < raw.length; j++) area += (raw[j][0] - raw[j - 1][0]) * (raw[j][1] + raw[j - 1][1]);
        const ring = thin(raw, 40);
        if (ring.length < 4) return;
        if (area > 0 || !polygons.length) polygons.push([ring]); else polygons[polygons.length - 1].push(ring);
      });
      if (polygons.length) {
        out.push({ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: polygons } });
      }
    }
    pos += 8 + length;
  }
  closeSync(fd);
  return out;
}

mkdirSync('assets/land', { recursive: true });
const write = (file: string, list: unknown[]) => {
  const text = JSON.stringify({ type: 'FeatureCollection', features: list });
  writeFileSync(join('assets/land', file), text);
  console.log(`${file}: ${(text.length / 1e6).toFixed(1)} MB, ${list.length} features`);
};
for (const wanted of ['england', 'scotland', 'wales', 'northern-ireland', 'ireland', 'isle-of-man', 'channel-islands', 'france',
  'belgium', 'netherlands', 'germany', 'luxembourg', 'norway', 'denmark', 'switzerland', 'austria', 'liechtenstein', 'italy', 'spain', 'andorra', 'sweden', 'czechia', 'poland', 'slovenia', 'croatia']) {
  if (!features.some((f) => (f as { properties: { country: string } }).properties.country === wanted)) console.warn('MISSING ' + wanted);
}
const isRegion = (f: unknown) => (f as { properties: { country: string } }).properties.country.startsWith('region:');
const regions = (features.filter(isRegion) as { properties: { country: string }; geometry: unknown }[])
  .map((f) => ({ type: 'Feature', properties: { region: f.properties.country.slice(7) }, geometry: f.geometry }));
if (regions.length !== 9) console.warn(`expected 9 English regions, found ${regions.map((r) => r.properties.region).join(', ')}`);
write('regions.geojson', regions);
write('countries.geojson', features.filter((f) => !isRegion(f)));
write('sea.geojson', sea(waterShp));
