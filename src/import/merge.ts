// OpenStreetMap maps every track; the map shows one line per railway. Ways are
// joined into long chains, then taken longest first: any stretch of a chain that
// runs alongside a line already accepted is dropped, and what is left is tapered
// onto its neighbour so junctions stay connected.
import { groundScale, project, simplify, unproject, type LonLat } from './geo.ts';

export interface Way { nodes: number[]; coords: LonLat[] }
type XY = [number, number];

/** Ground metres. Tracks of one railway sit well inside this. */
const PARALLEL = 30;
/** Platform tracks at big stations spread much further than plain line. */
const AT_STATION = 90;
const ANGLE = (25 * Math.PI) / 180;
const STEP = 12;
/** Shorter overlaps than this are crossings, not parallel running. */
const MIN_COVERED = 90;
/** Shorter gaps than this between overlaps are loops and crossovers. */
const MIN_KEPT = 160;
/** A branch is followed until it is this close to the line it joins, or for this far. */
const MET = 5;
const FOLLOW = 300;
const CELL = 128;

export class SegmentIndex {
  private cells = new Map<string, number[]>();
  private segments: number[] = [];

  add(a: XY, b: XY) {
    const at = this.segments.length;
    this.segments.push(a[0], a[1], b[0], b[1]);
    const x1 = Math.floor(Math.max(a[0], b[0]) / CELL), y1 = Math.floor(Math.max(a[1], b[1]) / CELL);
    for (let x = Math.floor(Math.min(a[0], b[0]) / CELL); x <= x1; x++) {
      for (let y = Math.floor(Math.min(a[1], b[1]) / CELL); y <= y1; y++) {
        const key = `${x},${y}`;
        const cell = this.cells.get(key);
        if (cell) cell.push(at); else this.cells.set(key, [at]);
      }
    }
  }

  addLine(line: XY[]) {
    for (let i = 1; i < line.length; i++) this.add(line[i - 1], line[i]);
  }

  /** Nearest point within `radius`, optionally only on segments heading the same way. */
  nearest(p: XY, radius: number, heading?: number): { point: XY; distance: number } | null {
    let best: { point: XY; distance: number } | null = null;
    const s = this.segments;
    for (let x = Math.floor((p[0] - radius) / CELL); x <= Math.floor((p[0] + radius) / CELL); x++) {
      for (let y = Math.floor((p[1] - radius) / CELL); y <= Math.floor((p[1] + radius) / CELL); y++) {
        for (const at of this.cells.get(`${x},${y}`) ?? []) {
          const dx = s[at + 2] - s[at], dy = s[at + 3] - s[at + 1];
          if (heading !== undefined) {
            let turn = Math.abs(Math.atan2(dy, dx) - heading) % Math.PI;
            if (turn > Math.PI / 2) turn = Math.PI - turn;
            if (turn > ANGLE) continue;
          }
          const len2 = dx * dx + dy * dy;
          const t = len2 ? Math.max(0, Math.min(1, ((p[0] - s[at]) * dx + (p[1] - s[at + 1]) * dy) / len2)) : 0;
          const point: XY = [s[at] + t * dx, s[at + 1] + t * dy];
          const distance = Math.hypot(point[0] - p[0], point[1] - p[1]);
          if (distance <= radius && (!best || distance < best.distance)) best = { point, distance };
        }
      }
    }
    return best;
  }
}

/** Joins ways end to end, carrying straight on wherever several meet. */
export function chain(ways: Way[]): LonLat[][] {
  // End e of way w is numbered w*2+e.
  const atNode = new Map<number, number[]>();
  ways.forEach((w, i) => {
    for (const [node, end] of [[w.nodes[0], 0], [w.nodes[w.nodes.length - 1], 1]]) {
      const list = atNode.get(node);
      if (list) list.push(i * 2 + end); else atNode.set(node, [i * 2 + end]);
    }
  });

  const outward = (ref: number) => {
    const c = ways[ref >> 1].coords;
    const [a, b] = ref & 1 ? [c[c.length - 1], c[c.length - 2]] : [c[0], c[1]];
    const pa = project(a), pb = project(b);
    return Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
  };

  const partner = new Int32Array(ways.length * 2).fill(-1);
  for (const ends of atNode.values()) {
    const pairs: { a: number; b: number; bend: number }[] = [];
    for (let i = 0; i < ends.length; i++) {
      for (let j = i + 1; j < ends.length; j++) {
        if (ends[i] >> 1 === ends[j] >> 1) continue;
        let between = Math.abs(outward(ends[i]) - outward(ends[j])) % (2 * Math.PI);
        if (between > Math.PI) between = 2 * Math.PI - between;
        pairs.push({ a: ends[i], b: ends[j], bend: Math.PI - between });
      }
    }
    for (const { a, b, bend } of pairs.sort((p, q) => p.bend - q.bend)) {
      if (bend < Math.PI / 4 && partner[a] < 0 && partner[b] < 0) { partner[a] = b; partner[b] = a; }
    }
  }

  const used = new Uint8Array(ways.length);
  const chains: LonLat[][] = [];
  const walk = (start: number) => {
    const line: LonLat[] = [];
    for (let ref = start; ref >= 0 && !used[ref >> 1]; ref = partner[ref ^ 1]) {
      used[ref >> 1] = 1;
      const coords = ref & 1 ? [...ways[ref >> 1].coords].reverse() : ways[ref >> 1].coords;
      for (let i = line.length ? 1 : 0; i < coords.length; i++) line.push(coords[i]);
    }
    if (line.length > 1) chains.push(line);
  };
  for (let ref = 0; ref < partner.length; ref++) if (!used[ref >> 1] && partner[ref] < 0) walk(ref);
  for (let i = 0; i < ways.length; i++) if (!used[i]) walk(i * 2); // closed loops
  return chains;
}

function densify(line: XY[], step: number): XY[] {
  const out: XY[] = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let j = 1; j <= n; j++) out.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  }
  return out;
}

/** Flips runs of `value` shorter than `min` samples that have the other value on both sides. */
function smooth(flags: boolean[], value: boolean, min: number) {
  for (let i = 0; i < flags.length;) {
    let j = i;
    while (j < flags.length && flags[j] === flags[i]) j++;
    if (flags[i] === value && i > 0 && j < flags.length && j - i < min) flags.fill(!value, i, j);
    i = j;
  }
}

/** The parts of one chain that are not already drawn. */
function uncovered(line: XY[], against: SegmentIndex[], scale: number, atStation: (p: XY) => boolean,
  dead: (p: XY) => boolean): XY[][] {
  const step = STEP / scale;
  const radius = (p: XY) => (atStation(p) ? AT_STATION : PARALLEL) / scale;
  // An end at buffer stops must not be joined across to the track beside it.
  const deadStart = dead(line[0]), deadEnd = dead(line[line.length - 1]);
  const points = densify(line, step);
  const near = (p: XY, r: number, heading?: number) => {
    let best: { point: XY; distance: number } | null = null;
    for (const index of against) {
      const hit = index.nearest(p, r, heading);
      if (hit && (!best || hit.distance < best.distance)) best = hit;
    }
    return best;
  };

  const covered = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    return !!near(p, radius(p), Math.atan2(b[1] - a[1], b[0] - a[0]));
  });
  smooth(covered, true, MIN_COVERED / STEP);
  smooth(covered, false, MIN_KEPT / STEP);

  const reach = (p: XY) => near(p, radius(p) * 1.5);
  /**
   * The track from a run's end to where it meets its neighbour, so junctions
   * and crossings keep their real shape instead of jumping across.
   */
  const follow = (from: number, direction: 1 | -1): XY[] => {
    const tail: XY[] = [];
    let closest = Infinity, keep = 0;
    for (let k = from + direction; k >= 0 && k < points.length && tail.length < FOLLOW / STEP; k += direction) {
      const hit = reach(points[k]);
      if (!hit) break;
      tail.push(points[k]);
      const distance = hit.distance * scale;
      if (distance < closest - 0.5) {
        closest = distance;
        keep = tail.length;
        if (distance <= MET) break;
      } else if (tail.length - keep >= 5) break;
    }
    if (!tail.length) return [];
    // Track that runs alongside without closing in is eased across over a few samples.
    if (closest > MET) keep = Math.max(keep, Math.min(6, tail.length));
    const hit = reach(tail[keep - 1])!;
    return [...tail.slice(0, keep), hit.point];
  };

  const runs: XY[][] = [];
  for (let i = 0; i < points.length;) {
    if (covered[i]) { i++; continue; }
    let j = i;
    while (j < points.length && !covered[j]) j++;
    const run = points.slice(i, j);
    // A stub left over at the end of a covered stretch is noise.
    const stub = (i > 0 || j < points.length) && run.length * STEP < MIN_COVERED / 2;
    if (!stub) {
      // At the track's own ends, only join up if it really does carry on.
      const joinStart = i === 0 && !deadStart ? reach(points[0]) : null;
      const joinEnd = j === points.length && !deadEnd ? reach(points[points.length - 1]) : null;
      if (i > 0) run.unshift(...follow(i, -1).reverse());
      else if (joinStart) run.unshift(joinStart.point);
      if (j < points.length) run.push(...follow(j - 1, 1));
      else if (joinEnd) run.push(joinEnd.point);
      if (run.length > 1) runs.push(run);
    }
    i = j;
  }
  return runs;
}

/**
 * Reduces a set of ways to single lines. Anything alongside `against` (lines
 * that take priority) is dropped, and the result is added to `own`.
 */
export function mergeWays(ways: Way[], own: SegmentIndex, against: SegmentIndex[] = [],
  atStation: (p: XY) => boolean = () => false): LonLat[][] {
  // Track that ends at a node no other way uses is a dead end.
  const uses = new Map<number, number>();
  for (const way of ways) for (const node of way.nodes) uses.set(node, (uses.get(node) ?? 0) + 1);
  const ends = new Set<string>();
  for (const { nodes, coords } of ways) {
    if (uses.get(nodes[0]) === 1) ends.add(String(project(coords[0])));
    if (uses.get(nodes[nodes.length - 1]) === 1) ends.add(String(project(coords[coords.length - 1])));
  }
  const dead = (p: XY) => ends.has(String(p));
  const chains = chain(ways)
    .map((c) => {
      const xy = c.map(project) as XY[];
      let length = 0;
      for (let i = 1; i < xy.length; i++) length += Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]);
      const scale = groundScale(c[0][1]);
      return { xy, scale, length: length * scale };
    })
    .sort((a, b) => b.length - a.length);

  const out: LonLat[][] = [];
  for (const { xy, scale } of chains) {
    for (const run of uncovered(xy, [own, ...against], scale, atStation, dead)) {
      const line = simplify(run, 3 / scale);
      own.addLine(line);
      out.push(line.map(unproject));
    }
  }
  return out;
}
