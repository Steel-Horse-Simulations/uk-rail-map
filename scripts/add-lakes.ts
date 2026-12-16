// One-off: adds big inland lakes to assets/land/sea.geojson as water.
// The sea outline comes from OpenStreetMap's ocean polygons, which leave out inland lakes, so
// they were drawn as land. The lakes are taken from the country extracts, and any extract that is
// not in the folder is skipped with a warning (its lakes are left as they were).
// Safe to run again: it replaces every lake it added before.
//
//   node --max-old-space-size=8192 scripts/add-lakes.ts <downloads folder> [--new-only] [--only=key,key]
//
// --new-only  only the lakes that are not in sea.geojson yet (the others are left as they are)
// --only=...  only the lakes with these keys
// A lake is added only if it lies in the mapped area and is not already water in the sea shapes, and
// its area is compared with the real figure (a warning if more than 5% out).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPbf, type Member } from '../src/import/pbf.ts';
import { groundScale, inBounds, project, round, simplify, unproject, type LonLat } from '../src/import/geo.ts';

const [downloads, ...flags] = process.argv.slice(2);
if (!downloads) throw new Error('usage: add-lakes <downloads folder> [--new-only] [--only=key,key]');
const newOnly = flags.includes('--new-only');
const only = flags.find((f) => f.startsWith('--only='))?.slice(7).split(',');

// real: the real surface area in km2 (left out where it varies too much, as in reservoirs).
interface Lake { key: string; names: string[]; extracts: string[]; real?: number }
// Names as OpenStreetMap spells them (accents and capitals do not matter), and the extracts the
// lake lies in. A lake on a border is put together from every extract it touches.
const LAKES: Lake[] = [
  { key: 'ijsselmeer', names: ['IJsselmeer'], extracts: ['netherlands'] },
  { key: 'markermeer', names: ['Markermeer'], extracts: ['netherlands'] },
  { key: 'ijmeer', names: ['IJmeer'], extracts: ['netherlands'] },
  { key: 'bodensee', names: ['Bodensee', 'Obersee', 'Untersee', 'Überlinger See'], extracts: ['baden-wuerttemberg', 'bayern', 'switzerland', 'austria'] },
  { key: 'geneva', names: ['Lac Léman', 'Lac de Genève', 'Genfersee', 'Lake Geneva'], extracts: ['switzerland', 'rhone_alpes'] },
  { key: 'maggiore', names: ['Lago Maggiore'], extracts: ['nord-ovest', 'switzerland'] },
  { key: 'lugano', names: ['Lago di Lugano', 'Ceresio', 'Lago Ceresio'], extracts: ['nord-ovest', 'switzerland'] },
  { key: 'como', names: ['Lago di Como', 'Lario'], extracts: ['nord-ovest'] },
  { key: 'zurich', names: ['Zürichsee', 'Obersee (Zürichsee)'], extracts: ['switzerland'] },
  { key: 'lucerne', names: ['Vierwaldstättersee', 'Urnersee', 'Luzerner Bucht', 'Alpnachersee', 'Küssnachtersee', 'Gersauer Becken', 'Vitznauer Becken', 'Kreuztrichter'], extracts: ['switzerland'] },
  { key: 'mjosa', names: ['Mjøsa'], extracts: ['norway'] },
  { key: 'vanern', names: ['Vänern'], extracts: ['vastra_gotaland', 'varmland'] },
  { key: 'vattern', names: ['Vättern'], extracts: ['jonkoping', 'vastra_gotaland', 'orebro', 'ostergotland'], real: 1856 },
  // Switzerland
  { key: 'neuchatel', names: ['Lac de Neuchâtel', 'Neuenburgersee', 'Lake Neuchâtel'], extracts: ['switzerland'], real: 218 },
  { key: 'thun', names: ['Thunersee', 'Lac de Thoune'], extracts: ['switzerland'], real: 48 },
  { key: 'brienz', names: ['Brienzersee'], extracts: ['switzerland'], real: 30 },
  { key: 'biel', names: ['Bielersee', 'Lac de Bienne', 'Bielersee / Lac de Bienne', 'Lake Bienne'], extracts: ['switzerland'], real: 39 },
  { key: 'murten', names: ['Murtensee', 'Lac de Morat', 'Lac de Morat / Murtensee', 'Lake Morat'], extracts: ['switzerland'], real: 23 },
  { key: 'zug', names: ['Zugersee'], extracts: ['switzerland'], real: 38 },
  { key: 'walen', names: ['Walensee'], extracts: ['switzerland'], real: 24 },
  { key: 'sempach', names: ['Sempachersee'], extracts: ['switzerland'], real: 14.4 },
  // Italy
  { key: 'garda', names: ['Lago di Garda', 'Benaco', 'Gardasee', 'Lake Garda'], extracts: ['nord-ovest', 'veneto', 'trentino_alto_adige'], real: 368 },
  { key: 'iseo', names: ["Lago d'Iseo", 'Sebino', 'Lago di Iseo'], extracts: ['nord-ovest'], real: 65 },
  { key: 'orta', names: ["Lago d'Orta", 'Lago di Orta'], extracts: ['nord-ovest'], real: 18 },
  { key: 'varese', names: ['Lago di Varese'], extracts: ['nord-ovest'], real: 15 },
  { key: 'trasimeno', names: ['Lago Trasimeno', 'Trasimeno'], extracts: ['umbria'], real: 124 },
  // France
  { key: 'annecy', names: ["Lac d'Annecy"], extracts: ['rhone_alpes'], real: 27.6 },
  { key: 'bourget', names: ['Lac du Bourget'], extracts: ['rhone_alpes'], real: 44.5 },
  { key: 'serre-poncon', names: ['Lac de Serre-Ponçon'], extracts: ['provence_alpes_cote_d_azur'], real: 28 },
  { key: 'der', names: ['Lac du Der-Chantecoq', 'Lac du Der'], extracts: ['champagne_ardenne'] },
  { key: 'orient', names: ["Lac d'Orient"], extracts: ['champagne_ardenne'] },
  // Germany
  { key: 'muritz', names: ['Müritz'], extracts: ['mecklenburg-vorpommern'], real: 112 },
  { key: 'schwerin', names: ['Schweriner See', 'Schweriner See (Innensee)', 'Schweriner See (Außensee)'], extracts: ['mecklenburg-vorpommern'], real: 61.5 },
  { key: 'plau', names: ['Plauer See'], extracts: ['mecklenburg-vorpommern'], real: 38 },
  { key: 'kummerow', names: ['Kummerower See'], extracts: ['mecklenburg-vorpommern'], real: 32.5 },
  { key: 'chiemsee', names: ['Chiemsee'], extracts: ['bayern'], real: 80 },
  { key: 'starnberg', names: ['Starnberger See', 'Würmsee'], extracts: ['bayern'], real: 56 },
  { key: 'ammersee', names: ['Ammersee'], extracts: ['bayern'], real: 46.6 },
  { key: 'steinhuder', names: ['Steinhuder Meer'], extracts: ['niedersachsen'], real: 29 },
  { key: 'duemmer', names: ['Dümmer', 'Dümmer See'], extracts: ['niedersachsen'], real: 12.5 },
  { key: 'ploen', names: ['Großer Plöner See'], extracts: ['schleswig-holstein'], real: 28.5 },
  { key: 'eder', names: ['Edersee'], extracts: ['hessen'], real: 11.8 },
  // Austria
  { key: 'attersee', names: ['Attersee'], extracts: ['austria'], real: 46 },
  { key: 'traunsee', names: ['Traunsee'], extracts: ['austria'], real: 24.5 },
  { key: 'woerthersee', names: ['Wörthersee'], extracts: ['austria'], real: 19.4 },
  { key: 'mondsee', names: ['Mondsee'], extracts: ['austria'], real: 14.2 },
  { key: 'wolfgangsee', names: ['Wolfgangsee'], extracts: ['austria'], real: 13 },
  { key: 'millstatt', names: ['Millstätter See'], extracts: ['austria'], real: 13.3 },
  { key: 'ossiach', names: ['Ossiacher See'], extracts: ['austria'], real: 10.8 },
  // Norway, Denmark, Sweden
  { key: 'randsfjorden', names: ['Randsfjorden'], extracts: ['norway'], real: 139 },
  { key: 'tyrifjorden', names: ['Tyrifjorden'], extracts: ['norway'], real: 136 },
  { key: 'oyeren', names: ['Øyeren'], extracts: ['norway'], real: 85 },
  { key: 'tinnsjo', names: ['Tinnsjø', 'Tinnsjå'], extracts: ['norway'], real: 51 },
  { key: 'norsjo', names: ['Norsjø'], extracts: ['norway'], real: 55 },
  { key: 'arreso', names: ['Arresø'], extracts: ['denmark'], real: 40.6 },
  { key: 'furesoe', names: ['Furesø'], extracts: ['denmark'], real: 9.4 },
  { key: 'mosso', names: ['Mossø'], extracts: ['denmark'], real: 16.3 },
  { key: 'esrum', names: ['Esrum Sø'], extracts: ['denmark'], real: 17.3 },
  { key: 'tisso', names: ['Tissø'], extracts: ['denmark'], real: 12.5 },
  { key: 'ringkobing', names: ['Ringkøbing Fjord'], extracts: ['denmark'], real: 300 },
  { key: 'bolmen', names: ['Bolmen'], extracts: ['kronoberg', 'jonkoping', 'halland'], real: 184 },
  { key: 'skagern', names: ['Skagern'], extracts: ['vastra_gotaland', 'varmland', 'orebro'], real: 134 },
  { key: 'ivosjon', names: ['Ivösjön'], extracts: ['skane'], real: 54 },
  { key: 'ringsjon', names: ['Ringsjön', 'Sjön Ringsjön'], extracts: ['skane'], real: 40 },
  // Great Britain
  { key: 'windermere', names: ['Windermere'], extracts: ['united_kingdom'], real: 14.7 },
  { key: 'ullswater', names: ['Ullswater'], extracts: ['united_kingdom'], real: 8.9 },
  { key: 'derwentwater', names: ['Derwent Water', 'Derwentwater'], extracts: ['united_kingdom'], real: 5.3 },
  { key: 'bassenthwaite', names: ['Bassenthwaite Lake'], extracts: ['united_kingdom'], real: 5.3 },
  { key: 'coniston', names: ['Coniston Water'], extracts: ['united_kingdom'], real: 4.9 },
  { key: 'kielder', names: ['Kielder Water'], extracts: ['united_kingdom'], real: 10.9 },
  { key: 'rutland', names: ['Rutland Water'], extracts: ['united_kingdom'], real: 12.6 },
  { key: 'bala', names: ['Llyn Tegid', 'Bala Lake'], extracts: ['united_kingdom'], real: 4.8 },
  { key: 'vyrnwy', names: ['Llyn Efyrnwy', 'Lake Vyrnwy'], extracts: ['united_kingdom'], real: 4.5 },
  { key: 'trawsfynydd', names: ['Llyn Trawsfynydd'], extracts: ['united_kingdom'], real: 4.8 },
  { key: 'lomond', names: ['Loch Lomond'], extracts: ['united_kingdom'], real: 71 },
  { key: 'ness', names: ['Loch Ness'], extracts: ['united_kingdom'], real: 56.4 },
  { key: 'awe', names: ['Loch Awe'], extracts: ['united_kingdom'], real: 38.5 },
  { key: 'maree', names: ['Loch Maree'], extracts: ['united_kingdom'], real: 28.6 },
  { key: 'morar', names: ['Loch Morar'], extracts: ['united_kingdom'], real: 26.7 },
  { key: 'tay', names: ['Loch Tay'], extracts: ['united_kingdom'], real: 26.4 },
  { key: 'shiel', names: ['Loch Shiel'], extracts: ['united_kingdom'], real: 19.5 },
  // Loch Shin: no real area given. Wikipedia gives 22.5 km2, possibly from before the 1950s Lairg Dam raised the
  // loch by about 9 m (not confirmed); the OSM outline (OS OpenMap Local) is one ring, about 27.9 km long like the loch, and 30 km2.
  { key: 'shin', names: ['Loch Shin'], extracts: ['united_kingdom'] },
  { key: 'rannoch', names: ['Loch Rannoch'], extracts: ['united_kingdom'], real: 19 },
  { key: 'ericht', names: ['Loch Ericht'], extracts: ['united_kingdom'] },
  { key: 'lochy', names: ['Loch Lochy'], extracts: ['united_kingdom'], real: 16 },
  { key: 'arkaig', names: ['Loch Arkaig'], extracts: ['united_kingdom'], real: 16 },
  { key: 'earn', names: ['Loch Earn'], extracts: ['united_kingdom'], real: 10 },
  { key: 'katrine', names: ['Loch Katrine'], extracts: ['united_kingdom'], real: 12.4 },
  { key: 'fannich', names: ['Loch Fannich'], extracts: ['united_kingdom'] },
  // Ireland and Northern Ireland
  { key: 'neagh', names: ['Lough Neagh'], extracts: ['united_kingdom'], real: 392 },
  { key: 'erne', names: ['Upper Lough Erne', 'Lower Lough Erne', 'Lough Erne'], extracts: ['united_kingdom', 'ireland'], real: 139 },
  { key: 'corrib', names: ['Lough Corrib'], extracts: ['ireland'], real: 176 },
  { key: 'derg', names: ['Lough Derg'], extracts: ['ireland'] },
  { key: 'ree', names: ['Lough Ree'], extracts: ['ireland'], real: 105 },
  { key: 'mask', names: ['Lough Mask'], extracts: ['ireland'], real: 82 },
  { key: 'conn', names: ['Lough Conn'], extracts: ['ireland'], real: 47 },
  { key: 'allen', names: ['Lough Allen'], extracts: ['ireland'], real: 35 },
  { key: 'sheelin', names: ['Lough Sheelin'], extracts: ['ireland'], real: 17.5 },
  { key: 'melvin', names: ['Lough Melvin'], extracts: ['ireland'], real: 22 },
  { key: 'leane', names: ['Lough Leane'], extracts: ['ireland'], real: 19 },
];
const existing = new Set<string>();
{
  const sea = JSON.parse(readFileSync('assets/land/sea.geojson', 'utf8')) as { features: { properties: { lake?: string } }[] };
  for (const f of sea.features) if (f.properties?.lake) existing.add(f.properties.lake);
}
const todo = LAKES.filter((l) => (only ? only.includes(l.key) : newOnly ? !existing.has(l.key) : true));
if (!todo.length) { console.log('nothing to do'); process.exit(0); }
const TOLERANCE = 40; // metres, the same as the sea outline
const MIN_ISLAND = 50_000; // square metres: smaller islands are not cut out of the water

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const wantedNames = new Map<string, string>();
for (const lake of todo) for (const n of lake.names) wantedNames.set(plain(n), lake.key);
const lakeOf = (tags: Record<string, string>): string | undefined => {
  for (const k of ['name', 'name:en', 'int_name']) {
    const found = tags[k] && wantedNames.get(plain(tags[k]));
    if (found) return found;
  }
  return undefined;
};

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

// Everything is gathered across the extracts, then put together once.
const relations = new Map<string, Map<string, Member>>(); // lake -> its members, one of each
const ways = new Map<number, number[]>();
const closedWays = new Map<string, number[][]>(); // lake -> closed ways named like the lake
const nodes = new Map<number, LonLat>();
const skipped = new Set<string>();

const extracts = [...new Set(todo.flatMap((l) => l.extracts))];
for (const extract of extracts) {
  const path = join(downloads, `${extract}.osm.pbf`);
  if (!existsSync(path)) {
    console.warn(`MISSING extract ${extract}: skipped`);
    for (const l of todo) if (l.extracts.includes(extract)) skipped.add(l.key);
    continue;
  }
  const here = new Set(todo.filter((l) => l.extracts.includes(extract)).map((l) => l.key));
  console.log(`reading ${extract}`);
  const wanted = new Set<number>();
  const rels: { lake: string; members: Member[] }[] = [];
  const named: { lake: string; id: number }[] = [];
  readPbf(path, {
    way: (id, tags) => {
      const lake = tags.natural === 'water' ? lakeOf(tags) : undefined;
      if (lake && here.has(lake)) named.push({ lake, id });
    },
    relation: (_id, tags, members) => {
      const lake = tags.type === 'multipolygon' && tags.natural === 'water' ? lakeOf(tags) : undefined;
      if (lake && here.has(lake)) rels.push({ lake, members: members() });
    },
  });
  for (const r of rels) {
    const known = relations.get(r.lake) ?? relations.set(r.lake, new Map()).get(r.lake)!;
    for (const m of r.members) if (m.type === 'way') { known.set(`${m.ref}:${m.role}`, m); wanted.add(m.ref); }
  }
  const namedIds = new Set(named.map((n) => n.id));
  readPbf(path, {
    way: (id, _tags, refs) => {
      if (!wanted.has(id) && !namedIds.has(id)) return;
      const r = refs();
      if (r.length > (ways.get(id)?.length ?? 0)) ways.set(id, r);
    },
  });
  for (const n of named) {
    const refs = ways.get(n.id);
    if (refs && refs[0] === refs.at(-1)) (closedWays.get(n.lake) ?? closedWays.set(n.lake, []).get(n.lake)!).push(refs);
  }
  const needed = new Set<number>();
  for (const r of ways.values()) for (const n of r) if (!nodes.has(n)) needed.add(n);
  readPbf(path, { node: (id, lon, lat) => { if (needed.has(id)) nodes.set(id, [lon, lat]); } });
}

const thin = (refs: number[]): LonLat[] => {
  const pts = refs.filter((n) => nodes.has(n)).map((n) => nodes.get(n)!);
  if (pts.length < 4) return pts;
  const t = TOLERANCE / groundScale(pts[0][1]);
  const xy = pts.map(project) as [number, number][];
  const mid = Math.floor(xy.length / 2);
  return [...simplify(xy.slice(0, mid + 1), t), ...simplify(xy.slice(mid), t).slice(1)].map(unproject).map(round);
};
/** Area in square metres. */
const area = (ring: LonLat[]): number => {
  const xy = ring.map(project);
  let a = 0;
  for (let i = 1; i < xy.length; i++) a += xy[i - 1][0] * xy[i][1] - xy[i][0] * xy[i - 1][1];
  return Math.abs(a / 2) * groundScale(ring[0][1]) ** 2;
};
const inside = ([x, y]: LonLat, ring: LonLat[]) => ring.reduce((odd, a, i) => {
  const b = ring[(i + 1) % ring.length];
  return (a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd;
}, false);

const file = 'assets/land/sea.geojson';
const sea = JSON.parse(readFileSync(file, 'utf8')) as { type: string; features: { properties: { lake?: string }; geometry: { type: string; coordinates: any } }[] };
const seaShapes = sea.features.filter((f) => !f.properties?.lake);

/** A point well inside a lake: the middle of the longest stretch of water along its middle row. */
function interiorPoint(outer: LonLat[], holes: LonLat[][]): LonLat {
  const ys = outer.map((p) => p[1]);
  const y = (Math.min(...ys) + Math.max(...ys)) / 2;
  const xs: number[] = [];
  for (const ring of [outer, ...holes]) for (let i = 1; i < ring.length; i++) {
    const [a, b] = [ring[i - 1], ring[i]];
    if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
  }
  xs.sort((p, q) => p - q);
  let best: LonLat = outer[0], width = -1;
  for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > width) { width = xs[i + 1] - xs[i]; best = [(xs[i] + xs[i + 1]) / 2, y]; }
  return best;
}
const alreadyWater = (p: LonLat) => seaShapes.some((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
  .some((poly: LonLat[][]) => poly.reduce((n, r) => n + (inside(p, r) ? 1 : 0), 0) % 2 === 1));

const features: { properties: { lake: string } }[] = [];
const report: string[] = [];
for (const lake of todo) {
  if (skipped.has(lake.key)) { console.warn(`${lake.key}: skipped, an extract is missing`); report.push(`${lake.key}: SKIPPED (extract missing)`); continue; }
  const members = [...(relations.get(lake.key)?.values() ?? [])];
  const missing = members.filter((m) => !ways.has(m.ref)).length;
  if (missing) console.warn(`${lake.key}: ${missing} of ${members.length} ways are not in the extracts`);
  const part = (inner: boolean) => rings(members.filter((m) => (m.role === 'inner') === inner)
    .map((m) => ways.get(m.ref) ?? [])).map(thin).filter((r) => r.length >= 4);
  let outer = part(false);
  const holes = part(true).filter((h) => area(h) >= MIN_ISLAND);
  // Lakes drawn as a single closed way instead of a relation.
  for (const refs of closedWays.get(lake.key) ?? []) {
    const ring = thin(refs);
    if (ring.length >= 4 && !outer.some((o) => inside(ring[0], o))) outer.push(ring);
  }
  outer = outer.filter((o) => area(o) >= MIN_ISLAND);
  if (!outer.length) { console.warn(`${lake.key}: no outline closed (found ${members.length} members)`); report.push(`${lake.key}: NOT FOUND`); continue; }
  const km2 = outer.reduce((n, r) => n + area(r), 0) / 1e6;
  const water = km2 - holes.reduce((n, h) => n + area(h), 0) / 1e6;
  const pts = outer.reduce((n, r) => n + r.length, 0);
  let note = '';
  if (lake.real) {
    const off = Math.min(Math.abs(km2 - lake.real), Math.abs(water - lake.real)) / lake.real * 100;
    note = `, real ${lake.real} km2 (${off.toFixed(1)}% out${off > 5 ? ', CHECK' : ''})`;
  }
  const line = `${lake.key}: ${outer.length} outline(s), ${holes.length} island(s), ${pts} points, ${km2.toFixed(1)} km2 (water ${water.toFixed(1)})${note}`;
  const big = outer.reduce((b, r) => (area(r) > area(b) ? r : b), outer[0]);
  if (!outer.some((o) => o.some(inBounds))) { report.push(`${line}: OUTSIDE the mapped area, not added`); console.log(report.at(-1)); continue; }
  const at = interiorPoint(big, holes.filter((h) => inside(h[0], big)));
  if (alreadyWater(at)) { report.push(`${line}: already water in the sea shapes, not added`); console.log(report.at(-1)); continue; }
  features.push({
    type: 'Feature', properties: { lake: lake.key },
    geometry: { type: 'MultiPolygon', coordinates: outer.map((o) => [o, ...holes.filter((h) => inside(h[0], o))]) },
  } as never);
  report.push(`${line}: ADDED`);
  console.log(report.at(-1));
}

// A lake that is built again replaces its old shape. The others are left as they were.
const made = new Set(features.map((f) => f.properties.lake));
const kept = sea.features.filter((f) => !f.properties?.lake || !made.has(f.properties.lake));
sea.features = [...kept, ...features] as typeof sea.features;
const text = JSON.stringify(sea);
writeFileSync(file, text);
console.log(`${file}: ${(text.length / 1e6).toFixed(2)} MB, ${seaShapes.length} sea shapes + ${sea.features.length - seaShapes.length} lakes (${features.length} built now)`);
console.log('\nSUMMARY\n' + report.join('\n'));
