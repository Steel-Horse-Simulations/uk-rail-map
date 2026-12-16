// Two fixes for stations the owner has looked at (16 December 2026). Both are narrow on purpose:
// they only act on the pattern found at that station, and leave everything else as it was.
import { groundScale, metres, project, unproject, type LonLat } from './geo.ts';

type XY = [number, number];
interface Track { k: string; s: string; coords: LonLat[] }

const same = (a: LonLat, b: LonLat) => a[0] === b[0] && a[1] === b[1];
const indexOf = (line: LonLat[], p: LonLat) => line.findIndex((q) => same(q, p));

/** Distance in ground metres from a point to a polyline. */
function distanceTo(p: LonLat, line: LonLat[]) {
  const scale = groundScale(p[1]);
  const at = project(p), xy = line.map(project);
  let best = Infinity;
  for (let i = 1; i < xy.length; i++) {
    const dx = xy[i][0] - xy[i - 1][0], dy = xy[i][1] - xy[i - 1][1], len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((at[0] - xy[i - 1][0]) * dx + (at[1] - xy[i - 1][1]) * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(at[0] - (xy[i - 1][0] + t * dx), at[1] - (xy[i - 1][1] + t * dy)));
  }
  return best * scale;
}

// ---------------------------------------------------------------------------------------------
// Edinburgh Waverley: one line through the station, not two.

/** Where Waverley lies: west, south, east, north. */
const WAVERLEY: [number, number, number, number] = [-3.196, 55.9500, -3.181, 55.9540];
/** A track this close to the line kept is its twin through the station. Ground metres. */
const TWIN = 80;
/** A stub past where the kept line leaves the station, shorter than this, is cut. Ground metres. */
const STUB = 100;

const inWaverley = ([x, y]: LonLat) => x >= WAVERLEY[0] && x <= WAVERLEY[2] && y >= WAVERLEY[1] && y <= WAVERLEY[3];
const pathLength = (line: LonLat[]) => line.reduce((sum, p, i) => (i ? sum + metres(line[i - 1], p) : 0), 0);

/**
 * Through Waverley OpenStreetMap has a pair of tracks that part west of the station and meet again
 * east of it. The map draws one. The pair is found by the points the lines share: a line (the loop)
 * lying wholly in the station area, leaving one line (west) and rejoining another (east) whose
 * first stretch runs beside the loop (and the west line before it) and starts on the west line too. That stretch is dropped, and
 * the short stub of the west line beyond where the loop leaves it is cut.
 * Lines are changed in place; the same lines come back.
 */
export function singleThroughStation<L extends Track>(lines: L[]): L[] {
  const open = lines.filter((l) => l.k === 'national' && l.s === 'open' && l.coords.length > 1);
  for (const loop of open) {
    if (!loop.coords.every(inWaverley)) continue;
    const start = loop.coords[0], end = loop.coords[loop.coords.length - 1];
    for (const west of open) {
      if (west === loop) continue;
      const leaves = indexOf(west.coords, start);
      if (leaves < 0) continue;
      for (const east of open) {
        if (east === loop || east === west) continue;
        const rejoins = indexOf(east.coords, end);
        if (rejoins < 1) continue;
        const parts = indexOf(west.coords, east.coords[0]);
        if (parts < 0 || parts >= leaves) continue;
        const twin = east.coords.slice(0, rejoins + 1);
        // The twin runs beside the loop, and beside the west line between where the pair part and where the loop leaves.
        const beside = [loop.coords, west.coords.slice(parts, leaves + 1)];
        if (!twin.every((p) => beside.some((line) => distanceTo(p, line) < TWIN))) continue;
        east.coords = east.coords.slice(rejoins);
        const tail = west.coords.slice(leaves);
        if (tail.length > 1 && pathLength(tail) < STUB) west.coords = west.coords.slice(0, leaves + 1);
        return lines;
      }
    }
  }
  return lines;
}

// ---------------------------------------------------------------------------------------------
// Inverness: the line from the east joins the line from the west just before the station. It
// came in at a sharp angle; here it bends into it, so the two run together into the station.

/** Stations where it is done. */
const EASED = new Set(['Inverness']);
/** Only a join within this of the station dot is eased. Ground metres. */
const NEAR_STATION = 80;
/** The bend starts this far back along the joining line. Ground metres. */
const BACK = 130;
/** Only a join sharper than this (degrees between the two lines) is eased. */
const SHARP = 25;
const SAMPLES = 14;

const unit = (v: XY): XY => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };

/**
 * For each station in EASED: a line that ends on another line's point within NEAR_STATION of the
 * dot has its last stretch replaced by a smooth curve that arrives along the other line. The join
 * point and the dot do not move. Lines are changed in place.
 */
export function easeIntoStation<L extends Track>(lines: L[], stations: { name: string; at: LonLat; k: string; s: string }[]): L[] {
  const open = lines.filter((l) => l.k === 'national' && l.s === 'open' && l.coords.length > 2);
  for (const station of stations.filter((s) => EASED.has(s.name) && s.k === 'national' && s.s === 'open')) {
    for (const joining of open) {
      const join = joining.coords[joining.coords.length - 1];
      if (metres(join, station.at) > NEAR_STATION) continue;
      const other = open.find((l) => l !== joining && indexOf(l.coords, join) > 0);
      if (!other) continue;
      const at = indexOf(other.coords, join);
      const heading = (a: LonLat, b: LonLat): XY => unit([project(b)[0] - project(a)[0], project(b)[1] - project(a)[1]]);
      // The other line's heading into the station, and the joining line's heading into the join.
      const along = at + 1 < other.coords.length ? heading(other.coords[at], other.coords[at + 1]) : heading(other.coords[at - 1], other.coords[at]);
      const into = heading(joining.coords[joining.coords.length - 2], join);
      const angle = Math.acos(Math.max(-1, Math.min(1, into[0] * along[0] + into[1] * along[1]))) * 180 / Math.PI;
      if (angle < SHARP) continue;
      // Walk back along the joining line to where the bend starts.
      let walked = 0, from = joining.coords.length - 1;
      while (from > 0 && walked < BACK) { from--; walked += metres(joining.coords[from], joining.coords[from + 1]); }
      const p0 = project(joining.coords[from]), p3 = project(join);
      const start = from > 0 ? heading(joining.coords[from - 1], joining.coords[from]) : heading(joining.coords[from], joining.coords[from + 1]);
      const reach = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) * 0.4;
      const p1: XY = [p0[0] + start[0] * reach, p0[1] + start[1] * reach];
      const p2: XY = [p3[0] - along[0] * reach, p3[1] - along[1] * reach];
      const curve: LonLat[] = [];
      for (let i = 1; i < SAMPLES; i++) {
        const t = i / SAMPLES, u = 1 - t;
        const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
        const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
        curve.push(unproject([x, y]));
      }
      joining.coords = [...joining.coords.slice(0, from + 1), ...curve, join];
    }
  }
  return lines;
}
