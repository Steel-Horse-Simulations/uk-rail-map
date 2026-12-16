// Builds the map's lines and stations from .osm.pbf extracts.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { readPbf, type Tags } from './pbf.ts';
import { classifyLine, classifyStation, isNarrowHeritage, isPassenger, isTrack, RAIL_KEYS, type Kind, type LineClass, type StationClass, type Status } from './classify.ts';
import { curve, inBounds, lengthMetres, metres, project, groundScale, round, simplify, unproject, type LonLat } from './geo.ts';
import { lowerPlatforms, type Link, type Stop } from './levels.ts';
import { EXTRACTS } from './download.ts';
import { countryAt, markTramways, type Country } from './trams.ts';
import { joinEnd, moveToEnds, reachStations } from './join.ts';
import { closeVs, joinTouching, mergeWays, SegmentIndex, type Way } from './merge.ts';
import { smallRailways, type Piece } from './small.ts';
import { singleBore } from './tunnel.ts';
import { easeIntoStation, singleThroughStation } from './station-fixes.ts';
import { follow, inLinkBox, LINKS, nearLink, type Track } from './borders.ts';

export interface StationFeature { name: string; k: Kind; s: StationClass['status']; at: LonLat; light?: boolean }
export interface Meta { fetched: string; km: Record<string, number>; stations: Record<string, number> }

interface Found {
  lines: Map<number, { cls: LineClass; refs: number[]; light: boolean }>;
  /** Sidings and the like, not drawn, but they still join track up. */
  links: number[][];
  /** Nodes where read track carries on along track that was not read. */
  continues: Set<number>;
  /** Lesser lines and stations near a border, wanted only if a link goes their way. */
  spare: Map<number, { cls: LineClass; refs: number[] }>;
  spareStations: Map<string, StationFeature>;
  stationWays: Map<number, { cls: StationClass; name: string; refs: number[] }>;
  stations: Map<string, StationFeature>;
  nodes: Map<number, LonLat>;
  /** Where mainline trains stop, used to find platforms on a second level. */
  stops: Stop[];
}

const nameOf = (t: Tags) => (t['name:en'] ?? t.name ?? t['disused:name'] ?? t.old_name ?? '').trim();

// In "light" areas: main lines, and open mainline stations that are not halts.
const mainStation = (s: StationClass) => s.kind === 'national' && s.status === 'open' && !s.halt;
// Abroad, stations keep their own names; "name:en" matters where English is one of the local ones.
const localName = (t: Tags) => (t.name ?? t['name:en'] ?? '').trim();

function readExtract(path: string, light: boolean, passenger: boolean, found: Found, progress: (fraction: number) => void) {
  const needed = new Set<number>();
  // Passenger lines left unread here, and their nodes, until it is known which are near a border.
  const spare = new Map<number, { cls: LineClass; refs: number[] }>();
  const spareNodes = new Set<number>(), spareAt = new Map<number, LonLat>();
  // Where every passenger line is wanted, halts and lesser stations are too.
  // (Narrow-gauge heritage railways are passenger railways too; funicular stations are dropped later, having no track.)
  const wanted = (s: StationClass) => !light || mainStation(s) ||
    (passenger && (s.kind === 'national' || (s.kind === 'heritage' && !s.funicular)) && s.status === 'open');
  readPbf(path, {
    way: (id, tags, refs) => {
      if (!RAIL_KEYS.some((k) => k in tags) || found.lines.has(id) || found.stationWays.has(id)) return;
      const station = classifyStation(tags);
      if (station) {
        const name = light ? localName(tags) : nameOf(tags);
        if (name && wanted(station)) found.stationWays.set(id, { cls: station, name, refs: refs() });
      } else {
        const cls = classifyLine(tags, passenger);
        if (!cls || (light && !cls.main && !(passenger && (isPassenger(cls, tags) || isNarrowHeritage(cls, tags))))) {
          if (!isTrack(tags)) return;
          const through = refs();
          if (light && !passenger && cls && isPassenger(cls, tags)) {
            spare.set(id, { cls, refs: through });
            for (const n of through) spareNodes.add(n);
          }
          // The full areas are read first, so their nodes are already known.
          if (!light || (passenger && tags.service)) found.links.push(through);
          else if (passenger || through.some((n) => found.nodes.has(n))) for (const n of through) found.continues.add(n);
          return;
        }
        found.lines.set(id, { cls, refs: refs(), light: light && !passenger });
      }
      for (const n of found.lines.get(id)?.refs ?? found.stationWays.get(id)?.refs ?? []) needed.add(n);
    },
    progress: (f) => progress(f * 0.4),
  });
  readPbf(path, {
    nodeKeys: RAIL_KEYS,
    node: (id, lon, lat, tags) => {
      if (needed.has(id)) found.nodes.set(id, [lon, lat]);
      if (spareNodes.has(id)) spareAt.set(id, [lon, lat]);
      if (!tags || !inBounds([lon, lat])) return;
      if (tags.railway === 'stop' && tags.subway !== 'yes' && tags.light_rail !== 'yes' && tags.tram !== 'yes' && nameOf(tags)) {
        found.stops.push({ name: nameOf(tags), at: [lon, lat] });
      }
      const cls = classifyStation(tags);
      const name = cls && (light ? localName(tags) : nameOf(tags));
      if (light && cls && name && !mainStation(cls) && cls.kind === 'national' && cls.status === 'open' && nearLink([lon, lat])) {
        found.spareStations.set(`n${id}`, { name, k: cls.kind, s: cls.status, at: [lon, lat], light });
      }
      // Extracts overlap at borders, and the full one, read first, wins.
      if (cls && name && wanted(cls) && !found.stations.has(`n${id}`)) {
        found.stations.set(`n${id}`, { name, k: cls.kind, s: cls.status, at: [lon, lat], ...(light ? { light } : {}) });
      }
    },
    progress: (f) => progress(0.4 + f * 0.6),
  });
  for (const [id, way] of spare) {
    if (!way.refs.some((n) => spareAt.has(n) && nearLink(spareAt.get(n)!))) continue;
    found.spare.set(id, way);
    for (const n of way.refs) {
      const at = spareAt.get(n);
      if (at) found.nodes.set(n, at);
    }
  }
}

/** Reads in the rest of each cross-border line, with its stations. Returns any that could not be. */
function completeLinks(found: Found): string[] {
  const track = (id: number, refs: number[], drawn: boolean): Track => {
    const nodes = refs.filter((n) => found.nodes.has(n));
    return { id, nodes, coords: nodes.map((n) => found.nodes.get(n)!), drawn };
  };
  const failed: string[] = [];
  const added: LonLat[] = [];
  for (const [name, from, to] of LINKS) {
    const tracks = [
      ...[...found.lines].filter(([, l]) => l.cls.kind === 'national' && l.cls.status === 'open')
        .map(([id, l]) => track(id, l.refs, true)),
      ...[...found.spare].filter(([id]) => !found.lines.has(id)).map(([id, l]) => track(id, l.refs, false)),
    ].filter((t) => t.coords.some((at) => inLinkBox(at, from, to)));
    const ways = follow(tracks, from, to);
    if (!ways) failed.push(name);
    for (const id of ways ?? []) {
      const way = found.spare.get(id)!;
      found.lines.set(id, { ...way, light: true });
      added.push(...way.refs.map((n) => found.nodes.get(n)).filter((p): p is LonLat => !!p));
    }
  }
  for (const [key, station] of found.spareStations) {
    if (!found.stations.has(key) && added.some((at) => metres(at, station.at) < 150)) found.stations.set(key, station);
  }
  return failed;
}

// Narrow gauge is merged apart from standard gauge, so that neither swallows the other.
type Group = `${Status}/${Kind}${'' | '/narrow'}`;
const ORDER: Status[] = ['open', 'construction', 'disused', 'removed'];
const KINDS: Kind[] = ['national', 'heritage', 'metro', 'tram', 'miniature'];

/** `small`: a short stand-alone piece of national track, shown with the miniature railways. */
interface Line { k: Kind; s: Status; coords: LonLat[]; narrow?: boolean; small?: boolean }

/** Whether a point (in projected metres) is within a few hundred metres of a mainline station. */
function nearStations(found: Found): (p: [number, number]) => boolean {
  const SIZE = 100, REACH = 400;
  const cells = new Set<string>();
  const key = (x: number, y: number) => `${Math.floor(x / SIZE)},${Math.floor(y / SIZE)}`;
  const stations = [...found.stations.values()].map((s) => ({ cls: s, at: s.at }));
  for (const { cls, refs } of found.stationWays.values()) {
    const at = refs.map((n) => found.nodes.get(n)).find((p) => p);
    if (at) stations.push({ cls: { name: '', k: cls.kind, s: cls.status, at }, at });
  }
  for (const { cls, at } of stations) {
    if (cls.k !== 'national' || cls.s !== 'open') continue;
    const [x, y] = project(at), r = REACH / groundScale(at[1]);
    for (let dx = -r; dx <= r; dx += SIZE) {
      for (let dy = -r; dy <= r; dy += SIZE) if (dx * dx + dy * dy <= r * r) cells.add(key(x + dx, y + dy));
    }
  }
  return ([x, y]) => cells.has(key(x, y));
}

export function buildLines(found: Found, progress: (message: string) => void): Line[] {
  const groups = new Map<Group, Way[]>();
  const miniature: Line[] = [];
  const pieces: (Piece & { kind: Kind; status: Status; narrow?: boolean })[] = [];
  for (const { cls, refs, light } of found.lines.values()) {
    const nodes: number[] = [], coords: LonLat[] = [];
    for (const n of refs) {
      const at = found.nodes.get(n);
      if (at) { nodes.push(n); coords.push(at); }
    }
    if (coords.length < 2 || !coords.some(inBounds)) continue;
    pieces.push({ kind: cls.kind, status: cls.status, narrow: cls.narrow, nodes, coords, light });
  }
  const stationsAt = [...[...found.stations.values()].map((s) => s.at),
    ...[...found.stationWays.values()].flatMap(({ refs }) => refs.map((n) => found.nodes.get(n)).filter((p): p is LonLat => !!p))];
  const small = smallRailways(pieces, found.links, found.continues, stationsAt);
  for (const piece of pieces) {
    const { nodes, coords, status } = piece;
    const kind = small.has(piece) ? 'miniature' : piece.kind;
    if (kind === 'miniature') {
      const xy = coords.map(project) as [number, number][];
      miniature.push({ k: kind, s: status, coords: simplify(xy, 3 / groundScale(coords[0][1])).map(unproject),
        small: small.has(piece) });
      continue;
    }
    const key: Group = `${status}/${kind}${piece.narrow ? '/narrow' : ''}`;
    const list = groups.get(key);
    if (list) list.push({ nodes, coords }); else groups.set(key, [{ nodes, coords }]);
  }

  const out: Line[] = [];
  const atStation = nearStations(found);
  // Open lines of different kinds may run side by side and both show. Anything
  // closed or unfinished gives way to whatever is already there.
  const earlier: SegmentIndex[] = [];
  for (const status of ORDER) {
    const added: SegmentIndex[] = [];
    for (const [kind, gauge] of KINDS.flatMap((k) => ([[k, ''], [k, '/narrow']] as const))) {
      const ways = groups.get(`${status}/${kind}${gauge}`);
      if (!ways) continue;
      progress(`Merging tracks: ${status} ${kind}`);
      const own = new SegmentIndex();
      for (const coords of mergeWays(ways, own, status === 'open' ? [] : [...earlier, ...added],
        kind === 'national' || kind === 'heritage' ? atStation : undefined)) {
        out.push({ k: kind, s: status, coords, ...(gauge ? { narrow: true } : {}) });
      }
      added.push(own);
    }
    earlier.push(...added);
  }
  // Curved before stations are placed, so they land on the line as drawn.
  return [...withoutStubs(out), ...miniature].map((l) => ({ ...l, coords: curve(l.coords) }));
}

/** Short pieces left hanging after merging, unless they join other line at both ends. */
function withoutStubs(lines: Line[]): Line[] {
  const joined = new SegmentIndex();
  const add = (line: Line) => joined.addLine(line.coords.map(project) as [number, number][]);
  // Very short heritage lines are real: cliff lifts and the like.
  const keep = lines.filter((l) => l.k === 'heritage' || lengthMetres(l.coords) >= 250);
  keep.forEach(add);
  let waiting = lines.filter((l) => !keep.includes(l));
  const touches = (at: LonLat) => !!joined.nearest(project(at), 8 / groundScale(at[1]));
  for (let found = true; found;) {
    found = false;
    waiting = waiting.filter((line) => {
      if (!touches(line.coords[0]) || !touches(line.coords[line.coords.length - 1])) return true;
      keep.push(line);
      add(line);
      found = true;
      return false;
    });
  }
  return keep;
}

/** Stations mapped more than once are folded together; heritage and miniature stations are spotted by their track. */
function buildStations(found: Found, lines: Line[]): StationFeature[] {
  const all = [...found.stations.values()];
  for (const { cls, name, refs } of found.stationWays.values()) {
    const pts = refs.map((n) => found.nodes.get(n)).filter((p): p is LonLat => !!p);
    if (!pts.length) continue;
    const at: LonLat = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    if (inBounds(at)) all.push({ name, k: cls.kind, s: cls.status, at });
  }

  const track: Partial<Record<Kind, SegmentIndex>> = {};
  for (const line of lines) {
    // A small railway takes its stations with it even when it is disused.
    if (line.s !== 'open' && !line.small) continue;
    (track[line.k] ??= new SegmentIndex()).addLine(line.coords.map(project) as [number, number][]);
  }
  for (const station of all) {
    if (station.k !== 'national') continue;
    const p = project(station.at), r = 120 / groundScale(station.at[1]);
    if (track.national?.nearest(p, r)) continue;
    if (track.heritage?.nearest(p, r)) station.k = 'heritage';
    else if (track.miniature?.nearest(p, r)) station.k = 'miniature';
    // An open station nowhere near any railway is a ride or an attraction.
    else if (station.s === 'open' && !Object.values(track).some((t) => t.nearest(p, r * 3))) station.k = 'miniature';
  }

  const rank = { open: 0, construction: 1, closed: 2 };
  all.sort((a, b) => rank[a.s] - rank[b.s] || KINDS.indexOf(a.k) - KINDS.indexOf(b.k));
  const byName = new Map<string, StationFeature[]>();
  const out: StationFeature[] = [];
  // In "light" areas a station has to sit on one of the lines drawn there (a narrow-gauge heritage railway counts).
  const onLine = (s: StationFeature) => !!track[s.k as 'national' | 'heritage']?.nearest(project(s.at), 150 / groundScale(s.at[1]));
  for (const station of all.filter((s) => !s.light || ((s.k === 'national' || s.k === 'heritage') && onLine(s)))) {
    const key = station.name.toLowerCase().replace(/\b(railway |train |tube )?(station|halt)\b/g, '').replace(/[^a-z0-9]+/g, '');
    const same = byName.get(key) ?? [];
    // A closed station beside an open one of the same name is usually its old site.
    if (same.some((o) => metres(o.at, station.at) < (o.s === station.s && o.k === station.k ? 500 : 250))) continue;
    const bare = (name: string) => name.toLowerCase().replace(/^london /, '').replace(/[^a-z0-9]+/g, '');
    if (station.k === 'national' && out.some((o) => o.k === 'national' && o.s === station.s &&
      bare(o.name) === bare(station.name) && metres(o.at, station.at) < 500)) continue;
    same.push(station);
    byName.set(key, same);
    out.push(station);
  }
  snapToLines(out, lines);
  return out;
}

/** Puts each station on the middle of its line: its own kind of railway first. */
function snapToLines(stations: StationFeature[], lines: Line[]) {
  const own = new Map<string, SegmentIndex>(), open = new SegmentIndex(), any = new SegmentIndex();
  for (const line of lines) {
    const xy = line.coords.map(project) as [number, number][];
    any.addLine(xy);
    if (line.s !== 'open') continue;
    open.addLine(xy);
    let index = own.get(line.k);
    if (!index) own.set(line.k, index = new SegmentIndex());
    index.addLine(xy);
  }
  for (const station of stations) {
    const p = project(station.at), r = 200 / groundScale(station.at[1]);
    const hit = own.get(station.k)?.nearest(p, r) ?? open.nearest(p, r) ??
      (station.s === 'open' ? null : any.nearest(p, r));
    if (hit) station.at = unproject(hit.point);
  }
}

/** Brings loose ends of heritage lines to the main line station they use. */
function shareStations(lines: Line[], stations: StationFeature[]) {
  const heritage = lines.filter((l) => l.s === 'open' && l.k === 'heritage');
  const open = stations.filter((s) => s.s === 'open');
  for (const line of heritage) {
    for (let end = 0; end < 2; end++) {
      const tip = line.coords[line.coords.length - 1];
      // A heritage station nearer the end than the main line one is the line's own.
      const nearest = open.reduce<{ s: StationFeature; d: number } | null>((best, s) => {
        const d = metres(s.at, tip);
        return d < 250 && (!best || d < best.d) ? { s, d } : best;
      }, null);
      const loose = !heritage.some((o) => o !== line && o.coords.some((c) => metres(c, tip) < 10));
      if (nearest?.s.k === 'national' && loose) line.coords = joinEnd(line.coords, nearest.s.at) ?? line.coords;
      line.coords = [...line.coords].reverse();
    }
  }
}

/**
 * Stations as map features. One with platforms on a second line gets an extra
 * dot there, and its name can sit halfway between the dots.
 */
function stationFeatures(stations: StationFeature[], links: Link[]) {
  const point = (at: LonLat, properties: object) =>
    ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: round(at) } });
  return stations.flatMap((s) => {
    const properties = { name: s.name, k: s.k, s: s.s };
    const others = links.filter((l) => l.name === s.name && metres(l.from, s.at) < 1).map((l) => l.to);
    if (!others.length) return [point(s.at, properties)];
    const dots = [s.at, ...others];
    const middle: LonLat = [dots.reduce((sum, p) => sum + p[0], 0) / dots.length,
      dots.reduce((sum, p) => sum + p[1], 0) / dots.length];
    return [
      point(s.at, { ...properties, twin: 1 }),
      ...others.map((at) => point(at, { ...properties, extra: 'dot' })),
      point(middle, { ...properties, extra: 'name' }),
    ];
  });
}

export function buildRail(paths: string[], outDir: string, progress: (message: string, fraction: number) => void,
  countriesFile?: string): Meta {
  const found: Found = { lines: new Map(), links: [], continues: new Set(), spare: new Map(), spareStations: new Map(), stationWays: new Map(), stations: new Map(), nodes: new Map(), stops: [] };
  paths.forEach((path, i) => {
    const extract = EXTRACTS.find((e) => basename(path) === `${e.name}.osm.pbf`);
    readExtract(path, !!extract?.light, !!extract?.passenger, found, (f) => progress(`Reading ${basename(path, '.osm.pbf')}`, (i + f) / paths.length));
  });

  progress('Following lines across borders', 1);
  const failed = completeLinks(found);
  if (failed.length) console.warn(`Could not follow across the border: ${failed.join(', ')}`);

  let lines = buildLines(found, (message) => progress(message, 1));
  progress('Sorting stations', 1);
  const stations = buildStations(found, lines);
  markTramways(lines.filter((l) => l.s === 'open'), stations.filter((s) => s.s === 'open'));
  shareStations(lines, stations);
  moveToEnds(lines.filter((l) => l.s === 'open').map((l) => l.coords), stations.filter((s) => s.s === 'open'));
  reachStations(lines.filter((l) => l.s === 'open' && l.k === 'national').map((l) => l.coords),
    stations.filter((s) => s.s === 'open' && s.k === 'national'));
  closeVs(lines.filter((l) => l.s === 'open' && l.k === 'national'), nearStations(found));

  const countries: Country[] = countriesFile ? JSON.parse(readFileSync(countriesFile, 'utf8')).features : [];
  const ground = (l: Line) => (l.k === 'tram' ? { g: countryAt(l.coords[l.coords.length >> 1], countries) } : {});

  const links = lowerPlatforms(stations.filter((s) => s.s === 'open' && s.k === 'national'), found.stops,
    lines.filter((l) => l.s === 'open' && l.k === 'national').map((l) => l.coords));
  // Last, so that the shared points it makes are not taken for crossings when platforms are placed.
  joinTouching(lines.filter((l) => l.s === 'open' && l.k === 'national'));
  // The Channel Tunnel is drawn as one line, not as its two bores.
  lines = singleBore(lines);
  // Waverley has one line through it; Inverness's two lines bend into each other before the station.
  lines = singleThroughStation(lines);
  lines = easeIntoStation(lines, stations);

  const meta: Meta = { fetched: new Date().toISOString(), km: {}, stations: {} };
  for (const l of lines) meta.km[`${l.s}/${l.k}`] = (meta.km[`${l.s}/${l.k}`] ?? 0) + lengthMetres(l.coords) / 1000;
  for (const k of Object.keys(meta.km)) meta.km[k] = Math.round(meta.km[k]);
  for (const s of stations) meta.stations[`${s.s}/${s.k}`] = (meta.stations[`${s.s}/${s.k}`] ?? 0) + 1;

  const collection = (features: unknown[]) => JSON.stringify({ type: 'FeatureCollection', features });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'lines.geojson'), collection(lines.map((l) => ({
    type: 'Feature', properties: { k: l.k, s: l.s, ...(l.narrow ? { n: 1 } : {}), ...ground(l) },
    geometry: { type: 'LineString', coordinates: l.coords.map(round) },
  }))));
  writeFileSync(join(outDir, 'stations.geojson'), collection(stationFeatures(stations, links)));
  writeFileSync(join(outDir, 'meta.json'), JSON.stringify(meta, null, 2));
  return meta;
}
