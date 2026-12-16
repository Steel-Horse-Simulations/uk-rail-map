// "Tidy this": looks at the lines inside a box and suggests clean joins, which the
// owner accepts or rejects one at a time. It makes three kinds of suggestion:
//  - a small hook at the end of a line is cut off;
//  - a line end a few metres short of another line is brought onto it;
//  - lines that touch within a couple of metres share exactly one point, by the
//    same code the import uses (`joinTouching`).
import { groundScale, metres, project, unproject, type LonLat } from '../import/geo.ts';
import { joinTouching } from '../import/merge.ts';
import { boxOf, held, overlaps, type Box, type Held } from './lines.ts';

export interface Suggestion {
  id: string;
  kind: 'hook' | 'gap' | 'touch';
  label: string;
  near: LonLat;
  before: Held[];
  after: Held[];
}

/** A hook is a turn of more than this back on itself, within this many metres of the end. */
const HOOK_TURN = 120;
const HOOK_LENGTH = 70;
/** A line end this far or less short of another line is brought onto it; closer than TOUCHING is left to the import's own join. */
const GAP = 15;
const TOUCHING = 2;
/** A suggestion list is kept to a size that can be read. */
const MOST = 60;

type XY = [number, number];

export function nearest(p: LonLat, coords: LonLat[]): { point: LonLat; after: number; metres: number } | null {
  const scale = groundScale(p[1]), at = project(p);
  let best: { point: LonLat; after: number; metres: number } | null = null;
  for (let i = 1; i < coords.length; i++) {
    const a = project(coords[i - 1]), b = project(coords[i]);
    const dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / len2)) : 0;
    const q: XY = [a[0] + t * dx, a[1] + t * dy];
    const d = Math.hypot(q[0] - at[0], q[1] - at[1]) * scale;
    if (!best || d < best.metres) best = { point: unproject(q), after: i - 1, metres: d };
  }
  return best;
}

/** The line with its end last, so that both ends can be looked at the same way. */
const toEnd = (coords: LonLat[], atEnd: boolean) => (atEnd ? coords : [...coords].reverse());
const fromEnd = (coords: LonLat[], atEnd: boolean) => (atEnd ? coords : [...coords].reverse());

/** The line without the hook at its end, or null if it has none. */
export function cutHook(coords: LonLat[]): { keep: LonLat[]; length: number } | null {
  const xy = coords.map(project);
  const scale = groundScale(coords[coords.length - 1][1]);
  let walked = 0;
  for (let k = coords.length - 2; k >= 1; k--) {
    walked += Math.hypot(xy[k + 1][0] - xy[k][0], xy[k + 1][1] - xy[k][1]) * scale;
    if (walked > HOOK_LENGTH) return null;
    const ax = xy[k][0] - xy[k - 1][0], ay = xy[k][1] - xy[k - 1][1];
    const bx = xy[k + 1][0] - xy[k][0], by = xy[k + 1][1] - xy[k][1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (!la || !lb) continue;
    const turn = (Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)))) * 180) / Math.PI;
    if (turn > HOOK_TURN) return { keep: coords.slice(0, k + 1), length: walked };
  }
  return null;
}

const sameGroup = (a: Held, b: Held) => a.props.s === b.props.s && (a.props.k === 'tram') === (b.props.k === 'tram');

export function suggest(lines: Held[]): Suggestion[] {
  const out: Suggestion[] = [];
  const boxes = lines.map((l) => boxOf(l.coords));
  const consumed = new Set<number>();

  // Hooks.
  lines.forEach((line, i) => {
    for (const atEnd of [true, false]) {
      const hook = cutHook(toEnd(line.coords, atEnd));
      if (!hook || hook.keep.length < 2) continue;
      const keep = fromEnd(hook.keep, atEnd);
      out.push({
        id: `hook:${line.key}:${atEnd ? 'e' : 's'}`, kind: 'hook',
        label: `Cut a hook of ${Math.round(hook.length)} m off the end of a line`,
        near: toEnd(line.coords, atEnd).at(-1)!, before: [line], after: [held(line.props, keep)],
      });
      consumed.add(i);
      break;
    }
  });

  // Line ends a few metres short of another line.
  lines.forEach((line, i) => {
    if (consumed.has(i) || line.props.s !== 'open') return;
    for (const atEnd of [true, false]) {
      const end = toEnd(line.coords, atEnd).at(-1)!;
      const reach: Box = [end[0] - 0.0004, end[1] - 0.0003, end[0] + 0.0004, end[1] + 0.0003];
      let best: { j: number; hit: NonNullable<ReturnType<typeof nearest>> } | null = null;
      let joined = false;
      lines.forEach((other, j) => {
        if (j === i || !overlaps(boxes[j], reach) || !sameGroup(line, other)) return;
        const hit = nearest(end, other.coords);
        if (!hit) return;
        if (hit.metres <= TOUCHING) joined = true;
        else if (hit.metres <= GAP && (!best || hit.metres < best.hit.metres)) best = { j, hit };
      });
      if (joined || !best) continue;
      const { j, hit } = best as { j: number; hit: NonNullable<ReturnType<typeof nearest>> };
      const other = lines[j];
      const nearVertex = other.coords.find((q) => metres(q, hit.point) < 0.3);
      const point = nearVertex ?? hit.point;
      const moved = fromEnd([...toEnd(line.coords, atEnd).slice(0, -1), point], atEnd);
      const reshaped = nearVertex ? other.coords : [...other.coords.slice(0, hit.after + 1), point, ...other.coords.slice(hit.after + 1)];
      out.push({
        id: `gap:${line.key}:${atEnd ? 'e' : 's'}:${other.key}`, kind: 'gap',
        label: `Close a ${Math.round(hit.metres)} m gap between a line end and the line beside it`,
        near: end, before: nearVertex ? [line] : [line, other], after: nearVertex ? [held(line.props, moved)] : [held(line.props, moved), held(other.props, reshaped)],
      });
      break;
    }
  });

  // Lines that touch: the import's own join.
  const states = [...new Set(lines.map((l) => String(l.props.s)))];
  for (const state of states) {
    const members = lines.map((l, i) => ({ l, i })).filter((m) => String(m.l.props.s) === state && m.l.props.k !== 'tram');
    if (members.length < 2) continue;
    const copies = members.map((m) => ({ coords: m.l.coords.map((p) => [...p] as LonLat) }));
    joinTouching(copies);
    const changed = members.filter((_, n) => copies[n].coords.some((p, k) => p[0] !== members[n].l.coords[k]?.[0] || p[1] !== members[n].l.coords[k]?.[1])
      || copies[n].coords.length !== members[n].l.coords.length);
    // Lines whose boxes meet form one suggestion.
    const group = changed.map((_, n) => n);
    const root = (n: number): number => (group[n] === n ? n : (group[n] = root(group[n])));
    const pad = ([w, s, e, n]: Box): Box => [w - 0.0003, s - 0.0003, e + 0.0003, n + 0.0003];
    changed.forEach((a, x) => changed.forEach((b, y) => { if (y > x && overlaps(pad(boxes[a.i]), boxes[b.i])) group[root(y)] = root(x); }));
    const clusters = new Map<number, number[]>();
    changed.forEach((_, n) => clusters.set(root(n), [...(clusters.get(root(n)) ?? []), n]));
    for (const ns of clusters.values()) {
      const before = ns.map((n) => changed[n].l);
      const after = ns.map((n) => held(changed[n].l.props, copies[members.indexOf(changed[n])].coords));
      out.push({
        id: `touch:${before.map((b) => b.key).join('+')}`, kind: 'touch',
        label: ns.length === 1 ? 'Share a point where a line touches another' : `Share a point where ${ns.length} lines touch`,
        near: centreOf(before), before, after,
      });
    }
  }
  return out.slice(0, MOST);
}

const centreOf = (lines: Held[]): LonLat => {
  const b = boxOf(lines.flatMap((l) => l.coords));
  return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
};
