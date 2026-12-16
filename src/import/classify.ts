// Turns OpenStreetMap tags into the map's own categories.
import type { Tags } from './pbf.ts';

export type Kind = 'national' | 'heritage' | 'metro' | 'tram' | 'miniature';
export type Status = 'open' | 'construction' | 'disused' | 'removed';
export type StationStatus = 'open' | 'construction' | 'closed';

/** `main`: an open main line, the only track read in "light" areas. `narrow`: narrow gauge, drawn thinner. */
export interface LineClass { kind: Kind; status: Status; main: boolean; narrow?: boolean }

const TRACK: Record<string, Kind> = {
  rail: 'national', narrow_gauge: 'national', preserved: 'heritage', funicular: 'heritage',
  miniature: 'miniature', subway: 'metro', light_rail: 'metro', monorail: 'metro', tram: 'tram',
};

// "Disused" keeps its track; everything further gone counts as removed.
const LIFECYCLE: [string, Status][] = [
  ['construction', 'construction'], ['disused', 'disused'],
  ['abandoned', 'removed'], ['razed', 'removed'], ['dismantled', 'removed'],
];

export const RAIL_KEYS = ['railway', ...LIFECYCLE.map(([k]) => `${k}:railway`)];

// Not the "heritage" tag: that marks listed bridges, viaducts and station buildings.
// `scheduled`: usage=tourism alone does not make a narrow line heritage (see classifyLine).
const isHeritage = (t: Tags, scheduled = false) =>
  (t.usage === 'tourism' && !scheduled) || t['railway:preserved'] === 'yes' || t.railway === 'preserved';

/** Metre gauge and the like. Dual gauge counts as standard. */
const isNarrowGauge = (value: string, t: Tags) =>
  value === 'narrow_gauge' || (!!t.gauge && t.gauge.split(';').every((g) => Number(g) < 1400));

/** The railway value and lifecycle stage a set of tags describes, if any. */
function stage(t: Tags): { value: string; status: Status } | null {
  const r = t.railway;
  for (const [key, status] of LIFECYCLE) {
    if (r === key) return { value: t[key] ?? t[`${key}:railway`] ?? 'rail', status };
  }
  if (r && r !== 'proposed' && r !== 'platform') return { value: r, status: 'open' };
  for (const [key, status] of LIFECYCLE) {
    const value = t[`${key}:railway`];
    if (value) return { value, status };
  }
  return null;
}

/** Track of some kind, whether or not it is drawn. */
export function isTrack(t: Tags) {
  const s = stage(t);
  return !!s && (s.value === 'yes' || s.value in TRACK);
}

/** An open passenger line of any importance, standard or narrow gauge. */
export const isPassenger = (c: LineClass, t: Tags) =>
  c.kind === 'national' && c.status === 'open' && !['industrial', 'military', 'freight', 'test'].includes(t.usage);

/**
 * An open narrow-gauge heritage line (Furka steam railway, Blonay-Chamby and the like): also a railway people
 * ride, so wanted in the same areas as passenger lines. Funiculars are cable-hauled and are not.
 */
export const isNarrowHeritage = (c: LineClass, t: Tags) =>
  c.kind === 'heritage' && c.status === 'open' && !['industrial', 'military', 'freight', 'test'].includes(t.usage) &&
  (t.railway === 'narrow_gauge' || ((t.railway === 'rail' || t.railway === 'preserved') && isNarrowGauge(t.railway, t)));

/**
 * `scheduled` is for areas where every passenger line is wanted (Switzerland). There the rack and mountain
 * railways (Gornergrat, Jungfrau, Pilatus, Brienz Rothorn, Wengernalp and the like) run a timetable but carry
 * usage=tourism; they stay ordinary narrow-gauge lines unless they are also marked preserved.
 */
export function classifyLine(t: Tags, scheduled = false): LineClass | null {
  const s = stage(t);
  if (!s) return null;
  // Lifecycle values are often just "yes"; treat that as ordinary rail.
  let kind: Kind | undefined = TRACK[s.value === 'yes' ? 'rail' : s.value];
  if (!kind) return null;
  const narrowTrack = kind === 'national' && isNarrowGauge(s.value, t);
  if ((kind === 'national' || kind === 'metro') && isHeritage(t, scheduled && narrowTrack)) kind = 'heritage';
  // Yards, sidings, spurs, crossovers and works railways are left off the map.
  if (t.service || (s.value === 'narrow_gauge' && (t.usage === 'industrial' || t.usage === 'military'))) return null;
  const main = kind === 'national' && s.status === 'open' && (t.usage === 'main' || t.highspeed === 'yes');
  // Metre gauge and the like. Dual gauge counts as standard.
  const narrow = kind === 'national' && narrowTrack;
  return { kind, status: s.status, main, ...(narrow ? { narrow } : {}) };
}

export interface StationClass { kind: Kind; status: StationStatus; halt: boolean; funicular?: boolean }

const STATION_VALUES = new Set(['station', 'halt', 'tram_stop']);

export function classifyStation(t: Tags): StationClass | null {
  const s = stage(t);
  if (!s) return null;
  const value = STATION_VALUES.has(s.value) ? s.value : STATION_VALUES.has(t.station) ? 'station' : null;
  if (!value) return null;
  let kind: Kind = 'national';
  if (value === 'tram_stop') kind = 'tram';
  else if (t.station === 'subway' || t.station === 'light_rail' || t.station === 'monorail' ||
    (t.train !== 'yes' && (t.subway === 'yes' || t.light_rail === 'yes'))) kind = 'metro';
  else if (t.station === 'miniature' || t.miniature === 'yes') kind = 'miniature';
  else if (t.station === 'funicular' || isHeritage(t)) kind = 'heritage';
  const status: StationStatus = s.status === 'open' ? 'open' : s.status === 'construction' ? 'construction' : 'closed';
  return { kind, status, halt: value === 'halt', ...(t.station === 'funicular' ? { funicular: true } : {}) };
}
