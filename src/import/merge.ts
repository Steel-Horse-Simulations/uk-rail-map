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
/** More empty ground than this between two tracks, and they are not platforms of one station. */
const OPEN_GROUND = 40;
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
/** A join is eased in over at least this far, and over this many times the gap it has to cross. */
const EASE = 40;
const SLOPE = 8;
const WIDEST = 30;
/** A hook is no longer than this. */
const HOOK = 45;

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

  /** How much has been added so far, for searching only what came before. */
  get mark() { return this.segments.length; }

  /** Where the straight path from `a` to `b` crosses track, as fractions of the way along it, in order. */
  crossings(a: XY, b: XY): number[] {
    const s = this.segments, out: number[] = [];
    const rx = b[0] - a[0], ry = b[1] - a[1];
    const seen = new Set<number>();
    for (let x = Math.floor(Math.min(a[0], b[0]) / CELL); x <= Math.floor(Math.max(a[0], b[0]) / CELL); x++) {
      for (let y = Math.floor(Math.min(a[1], b[1]) / CELL); y <= Math.floor(Math.max(a[1], b[1]) / CELL); y++) {
        for (const at of this.cells.get(`${x},${y}`) ?? []) {
          if (seen.has(at)) continue;
          seen.add(at);
          const dx = s[at + 2] - s[at], dy = s[at + 3] - s[at + 1], cross = rx * dy - ry * dx;
          if (!cross) continue;
          const t = ((s[at] - a[0]) * dy - (s[at + 1] - a[1]) * dx) / cross;
          const u = ((s[at] - a[0]) * ry - (s[at + 1] - a[1]) * rx) / cross;
          if (t > 0 && t < 1 && u >= 0 && u <= 1) out.push(t);
        }
      }
    }
    return out.sort((p, q) => p - q);
  }

  addLine(line: XY[]) {
    for (let i = 1; i < line.length; i++) this.add(line[i - 1], line[i]);
  }

  /** Nearest point within `radius`, optionally only on segments heading the same way. */
  nearest(p: XY, radius: number, heading?: number, before = Infinity): { point: XY; distance: number } | null {
    let best: { point: XY; distance: number } | null = null;
    const s = this.segments;
    for (let x = Math.floor((p[0] - radius) / CELL); x <= Math.floor((p[0] + radius) / CELL); x++) {
      for (let y = Math.floor((p[1] - radius) / CELL); y <= Math.floor((p[1] + radius) / CELL); y++) {
        for (const at of this.cells.get(`${x},${y}`) ?? []) {
          if (at >= before) continue;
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

const between = (a: XY, b: XY) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** How far back along `line` from point `from` it takes to cover `distance`, but no further than `least`. */
function back(line: XY[], from: number, distance: number, least: number) {
  let i = from;
  for (let walked = 0; i > least && walked < distance; i--) walked += between(line[i], line[i - 1]);
  return i;
}

/**
 * The last point of a run is where it has been joined to its neighbour, often
 * straight across the gap between two tracks, which draws a hook. This takes
 * the run back a little and brings it in at a shallow angle instead.
 */
function ease(run: XY[], scale: number, near: (p: XY, heading?: number) => { point: XY; distance: number } | null,
  free: (stretch: XY[]) => boolean, past = false): XY[] {
  if (run.length < 3) return run;
  const gap = between(run[run.length - 2], run[run.length - 1]) * scale;
  // A wider jump than a hook is a real turn.
  if (gap < 1.5 || gap > HOOK) return run;
  const given = run;
  // To get past another line's end, the run has to be left anywhere along its way, so it is cut into short steps.
  if (past) run = [...densify(run.slice(0, -1), 5 / scale), run[run.length - 1]];
  const last = run.length - 2;
  // As far back as asked, or less where the two have not yet come alongside that far out.
  // Past between two tracks, a hook cannot be eased, only cut.
  for (let length = Math.max(EASE, SLOPE * gap) / scale; gap <= WIDEST && length >= (2 * gap) / scale; length *= 0.7) {
    let at = back(run, last, length, 1);
    let removed = 0;
    for (let i = at; i < last; i++) removed += between(run[i], run[i + 1]);
    if (removed < length * 0.95) continue;
    // Where another line ends on this stretch, it can only be left from just past there.
    while (past && at < last && !free(run.slice(at))) at++;
    if (at >= last || !free(run.slice(at))) continue;
    // Only track that was running alongside may be taken off: nothing that has gone its own way.
    if (run.slice(at, last + 1).some((p) => (near(p)?.distance ?? Infinity) * scale > gap * 1.5 + 5)) continue;
    const from = run[back(run, at, EASE / scale, 0)], a = run[at];
    const size = between(from, a);
    if (!size) continue;
    const dx = (a[0] - from[0]) / size, dy = (a[1] - from[1]) / size;
    // Only where the two run much the same way: a real turn is left as it is.
    const beside = near(a, Math.atan2(dy, dx));
    if (!beside) continue;
    const join = near([beside.point[0] + dx * length, beside.point[1] + dy * length]);
    const ahead = join && (join.point[0] - a[0]) * dx + (join.point[1] - a[1]) * dy > 0;
    if (!join || !ahead || between(join.point, run[last + 1]) > length) continue;
    return [...run.slice(0, at + 1), join.point];
  }
  if (!past) return ease(given, scale, near, free, true);
  // A hook at the end of a line that another line carries on from: the hook is the
  // way the data joins the two, so the line is stopped where the other starts.
  const stop = back(run, last, HOOK / scale, 1);
  let at = stop;
  while (at < last && !free(run.slice(at))) at++;
  if (at > stop && at < last) return run.slice(0, at + 1);
  // Or the jump itself is the hook: a turn of its own, off the line where another begins.
  const before = run[back(run, last, 15 / scale, 0)], corner = run[last], foot = run[last + 1];
  let turn = Math.abs(Math.atan2(foot[1] - corner[1], foot[0] - corner[0]) - Math.atan2(corner[1] - before[1], corner[0] - before[0]));
  if (turn > Math.PI) turn = 2 * Math.PI - turn;
  return turn > Math.PI / 4 && between(before, corner) > 0 && !free([corner, foot]) ? run.slice(0, last + 1) : given;
}

/** The parts of one chain that are not already drawn. */
function uncovered(line: XY[], against: SegmentIndex[], scale: number, atStation: (p: XY) => boolean,
  dead: (p: XY) => boolean, tracks: SegmentIndex): { run: XY[]; head: boolean; tail: boolean }[] {
  const step = STEP / scale;
  const radius = (p: XY) => (atStation(p) ? AT_STATION : PARALLEL) / scale;
  // An end at buffer stops must not be joined across to the track beside it.
  const deadStart = dead(line[0]), deadEnd = dead(line[line.length - 1]);
  const points = densify(line, step);
  /**
   * A station's wider reach is only for platform tracks, which have more track
   * in between. Across open ground it would take in a separate railway.
   */
  const filled = (p: XY, q: XY) => {
    const width = between(p, q) * scale;
    let last = 0;
    for (const at of [...tracks.crossings(p, q), 1]) {
      if ((at - last) * width > OPEN_GROUND) return false;
      last = at;
    }
    return true;
  };
  const near = (p: XY, r: number, heading?: number, plain = PARALLEL): { point: XY; distance: number } | null => {
    let best: { point: XY; distance: number } | null = null as { point: XY; distance: number } | null;
    for (const index of against) {
      const hit = index.nearest(p, r, heading);
      if (hit && (!best || hit.distance < best.distance)) best = hit;
    }
    if (best && best.distance * scale > plain && !filled(p, best.point)) return null;
    return best;
  };

  const covered = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    return !!near(p, radius(p), Math.atan2(b[1] - a[1], b[0] - a[0]));
  });
  smooth(covered, true, MIN_COVERED / STEP);
  smooth(covered, false, MIN_KEPT / STEP);

  const reach = (p: XY) => near(p, radius(p) * 1.5, undefined, PARALLEL * 1.5);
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

  const runs: { run: XY[]; head: boolean; tail: boolean }[] = [];
  for (let i = 0; i < points.length;) {
    if (covered[i]) { i++; continue; }
    let j = i;
    while (j < points.length && !covered[j]) j++;
    let run = points.slice(i, j);
    // A stub left over at the end of a covered stretch is noise.
    const stub = (i > 0 || j < points.length) && run.length * STEP < MIN_COVERED / 2;
    if (!stub) {
      // At the track's own ends, only join up if it really does carry on.
      const joinStart = i === 0 && !deadStart ? reach(points[0]) : null;
      const joinEnd = j === points.length && !deadEnd ? reach(points[points.length - 1]) : null;
      const head = i > 0 ? follow(i, -1).reverse() : joinStart ? [joinStart.point] : [];
      const tail = j < points.length ? follow(j - 1, 1) : joinEnd ? [joinEnd.point] : [];
      run = [...head, ...run, ...tail];
      if (run.length > 1) runs.push({ run, head: head.length > 0, tail: tail.length > 0 });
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

  const tracks = new SegmentIndex();
  for (const { xy } of chains) tracks.addLine(xy);
  // This set's own lines, kept apart until their joins have been eased.
  const built = new SegmentIndex();
  const pieces: { run: XY[]; head: boolean; tail: boolean; scale: number; line: XY[]; mark: number }[] = [];
  for (const { xy, scale } of chains) {
    for (const piece of uncovered(xy, [built, own, ...against], scale, atStation, dead, tracks)) {
      const line = simplify(piece.run, 3 / scale);
      pieces.push({ ...piece, scale, line, mark: built.mark });
      built.addLine(line);
    }
  }
  easeJoins(pieces, [own, ...against], built, atStation);
  for (const { line } of pieces) own.addLine(line);
  return pieces.map(({ line }) => line.map(unproject));
}

/**
 * Eases the hooks once every line exists, so that no stretch another line ends
 * on is taken away. Latest first: a branch moves before the line it joins.
 */
function easeJoins(pieces: { run: XY[]; head: boolean; tail: boolean; scale: number; line: XY[]; mark: number }[],
  others: SegmentIndex[], built: SegmentIndex, atStation: (p: XY) => boolean) {
  const ends = new Map<string, { p: XY; of: number }[]>();
  const key = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  const note = (of: number) => {
    const { line } = pieces[of];
    for (const p of [line[0], line[line.length - 1]]) {
      const list = ends.get(key(p[0], p[1]));
      if (list) list.push({ p, of }); else ends.set(key(p[0], p[1]), [{ p, of }]);
    }
  };
  pieces.forEach((_, i) => note(i));

  const eased = new Set<number>();
  for (let n = pieces.length - 1; n >= 0; n--) {
    const { run, head, tail, scale, mark } = pieces[n];
    const reach = 4 / scale;
    /** Whether no other line ends along this stretch, short of where it already meets its neighbour. */
    const free = (stretch: XY[]) => {
      const foot = stretch[stretch.length - 1];
      for (let i = 1; i < stretch.length; i++) {
        const a = stretch[i - 1], b = stretch[i];
        for (let x = Math.floor((Math.min(a[0], b[0]) - reach) / CELL); x <= Math.floor((Math.max(a[0], b[0]) + reach) / CELL); x++) {
          for (let y = Math.floor((Math.min(a[1], b[1]) - reach) / CELL); y <= Math.floor((Math.max(a[1], b[1]) + reach) / CELL); y++) {
            for (const { p, of } of ends.get(`${x},${y}`) ?? []) {
              const line = pieces[of].line;
              // An end since moved by easing no longer counts.
              if (of === n || (p !== line[0] && p !== line[line.length - 1])) continue;
              if (distanceTo(p, a, b) <= reach && between(p, foot) > reach / 2) return false;
            }
          }
        }
      }
      return true;
    };
    const beside = (p: XY, heading?: number) => {
      const r = ((atStation(p) ? AT_STATION : PARALLEL) * 1.5) / scale;
      let best = built.nearest(p, r, heading, mark);
      for (const index of others) {
        const hit = index.nearest(p, r, heading);
        if (hit && (!best || hit.distance < best.distance)) best = hit;
      }
      return best;
    };
    let drawn = tail ? ease(run, scale, beside, free) : run;
    if (head) {
      const back = [...drawn].reverse(), moved = ease(back, scale, beside, free);
      if (moved !== back) drawn = moved.reverse();
    }
    // Left as it was unless eased, since other lines may already end on it.
    if (drawn === run) continue;
    pieces[n].line = simplify(drawn, 1 / scale);
    eased.add(n);
    note(n);
  }
  keepTouching(pieces, eased);
}

/** Puts back onto an eased line any end that was on it and is now a few metres off. */
function keepTouching(pieces: { line: XY[]; scale: number }[], eased: Set<number>) {
  const after = new SegmentIndex();
  for (const n of eased) after.addLine(pieces[n].line);
  pieces.forEach(({ line, scale }, n) => {
    if (eased.has(n)) return;
    for (const i of [0, line.length - 1]) {
      const hit = after.nearest(line[i], 6 / scale);
      if (hit && hit.distance * scale > 0.3) line[i] = hit.point;
    }
  });
}

function distanceTo(p: XY, a: XY, b: XY) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
  return between(p, [a[0] + t * dx, a[1] + t * dy]);
}
