// The map cut up by area, and what differs between two copies of an area.
import { lengthMetres, metres, type LonLat } from '../import/geo.ts';

export interface LineFeature { type: 'Feature'; properties: { k: string; s: string; n?: number; g?: string }; geometry: { type: 'LineString'; coordinates: LonLat[] } }
export interface StationFeature { type: 'Feature'; properties: { name: string; k: string; s: string; extra?: string; twin?: number }; geometry: { type: 'Point'; coordinates: LonLat } }
export interface AreaData { lines: LineFeature[]; stations: StationFeature[] }

/**
 * Splits lines where they cross from one area into the next, and sorts stations
 * into areas. The same map always comes out the same, so unchanged areas match.
 */
export function splitByArea(lines: LineFeature[], stations: StationFeature[],
  find: (at: LonLat) => string | undefined): Record<string, AreaData> {
  const out: Record<string, AreaData> = {};
  const area = (id: string) => (out[id] ??= { lines: [], stations: [] });
  for (const line of lines) {
    const all = line.geometry.coordinates;
    const found = all.map(find);
    // Points at sea go with the last land passed, or the first one reached. A line
    // that reaches no land the map knows belongs to no area, so it is left out.
    let current = found.find((a) => a)!;
    if (!current) continue;
    let from = 0;
    const cut = (to: number) => {
      area(current).lines.push({ ...line, geometry: { type: 'LineString', coordinates: all.slice(from, to + 1) } });
      from = to;
    };
    for (let i = 1; i < all.length; i++) {
      const next = found[i] ?? current;
      if (next === current) continue;
      if (i < all.length - 1) { cut(i); current = next; }
    }
    cut(all.length - 1);
  }
  for (const station of stations) {
    const id = find(station.geometry.coordinates);
    if (id) area(id).stations.push(station);
  }

  const order = <T>(list: T[]) => list.map((f) => [JSON.stringify(f), f] as const)
    .sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, f]) => f);
  for (const data of Object.values(out)) { data.lines = order(data.lines); data.stations = order(data.stations); }
  return out;
}

export interface Item { text: string; at: LonLat }
export interface Difference { summary: string; items: Item[] }

const named = (data: AreaData) => data.stations.filter((s) => !s.properties.extra);
const label = (s: StationFeature) => `${s.properties.name}${s.properties.s === 'open' ? '' : ` (${s.properties.s})`}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Track pieces of `a` that `b` does not have, and their length. */
function trackOnlyIn(a: AreaData, b: AreaData) {
  const key = (l: LineFeature, p: LonLat, q: LonLat) => {
    const ends = [String(p), String(q)].sort();
    return `${l.properties.k}/${l.properties.s}/${l.properties.n ?? ''}/${ends[0]}/${ends[1]}`;
  };
  const have = new Set(b.lines.flatMap((l) => l.geometry.coordinates.slice(1).map((q, i) => key(l, l.geometry.coordinates[i], q))));
  let total = 0, longest = 0, at: LonLat | undefined;
  for (const line of a.lines) {
    let run: LonLat[] = [];
    const end = () => {
      const length = lengthMetres(run);
      total += length;
      if (length > longest) { longest = length; at = run[run.length >> 1]; }
      run = [];
    };
    for (let i = 1; i < line.geometry.coordinates.length; i++) {
      const p = line.geometry.coordinates[i - 1], q = line.geometry.coordinates[i];
      if (have.has(key(line, p, q))) end();
      else run.push(...(run.length ? [q] : [p, q]));
    }
    end();
  }
  return { km: total / 1000, at };
}

/** What publishing `after` over `before` would change, in words and places. */
export function difference(before: AreaData | undefined, after: AreaData): Difference {
  if (!before) {
    const stations = named(after);
    const km = after.lines.reduce((sum, l) => sum + lengthMetres(l.geometry.coordinates), 0) / 1000;
    const middle = stations[stations.length >> 1]?.geometry.coordinates ?? after.lines[0]?.geometry.coordinates[0];
    const summary = `New: ${plural(stations.length, 'station')}, ${Math.round(km).toLocaleString('en-GB')} km of line`;
    return { summary, items: middle ? [{ text: 'Show on the map', at: middle }] : [] };
  }
  const key = (s: StationFeature) => `${s.properties.name}|${s.properties.k}|${s.properties.s}`;
  const without = (a: AreaData, b: AreaData) => {
    const there = new Map<string, LonLat[]>();
    for (const s of named(b)) there.set(key(s), [...(there.get(key(s)) ?? []), s.geometry.coordinates]);
    // A station that has only been nudged is the same station.
    return named(a).filter((s) => !there.get(key(s))?.some((at) => metres(at, s.geometry.coordinates) < 100));
  };
  const added = without(after, before), removed = without(before, after);
  const renamed: [StationFeature, StationFeature][] = [];
  for (const old of [...removed]) {
    const i = added.findIndex((s) => s.properties.k === old.properties.k && metres(s.geometry.coordinates, old.geometry.coordinates) < 60);
    if (i < 0) continue;
    renamed.push([old, added.splice(i, 1)[0]]);
    removed.splice(removed.indexOf(old), 1);
  }
  const drawn = trackOnlyIn(after, before), gone = trackOnlyIn(before, after);
  const distance = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`);

  const parts: string[] = [];
  if (added.length) parts.push(`${plural(added.length, 'station')} added`);
  if (removed.length) parts.push(`${plural(removed.length, 'station')} removed`);
  if (renamed.length) parts.push(`${renamed.length} renamed`);
  if (drawn.km >= 0.01) parts.push(`${distance(drawn.km)} of line new or changed`);
  if (gone.km >= 0.01) parts.push(`${distance(gone.km)} of line taken off`);

  const items: Item[] = [
    ...added.map((s) => ({ text: `Added: ${label(s)}`, at: s.geometry.coordinates })),
    ...removed.map((s) => ({ text: `Removed: ${label(s)}`, at: s.geometry.coordinates })),
    ...renamed.map(([old, now]) => ({ text: `${label(old)} is now ${label(now)}`, at: now.geometry.coordinates })),
  ];
  if (drawn.at && drawn.km >= 0.01) items.push({ text: 'New or changed line', at: drawn.at });
  if (gone.at && gone.km >= 0.01) items.push({ text: 'Line taken off', at: gone.at });
  return { summary: parts.join(', ') || 'Small adjustments', items: items.slice(0, 200) };
}
