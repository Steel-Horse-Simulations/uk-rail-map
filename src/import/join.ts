// A heritage railway that shares a main line station stops at the same dot.
import { groundScale, metres, project, unproject, type LonLat } from './geo.ts';

/** Ground metres: how far back from its end a line may be cut, and how near the station it must pass. */
const REACH = 250;
const NEAR = 80;

type XY = [number, number];
const gap = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** `line` with its last end brought to `station`, or null if it does not pass close enough. */
export function joinEnd(line: LonLat[], station: LonLat): LonLat[] | null {
  const scale = groundScale(station[1]);
  const at = project(station), xy = line.map(project);
  let best: { distance: number; after: number; point: XY } | null = null;
  let walked = 0;
  for (let i = xy.length - 1; i > 0 && walked <= REACH / scale; i--) {
    const [ax, ay] = xy[i - 1], dx = xy[i][0] - ax, dy = xy[i][1] - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((at[0] - ax) * dx + (at[1] - ay) * dy) / len2)) : 0;
    const point: XY = [ax + t * dx, ay + t * dy];
    const distance = gap(point, at);
    if (!best || distance < best.distance) best = { distance, after: i - 1, point };
    walked += Math.sqrt(len2);
  }
  if (!best || best.distance > NEAR / scale) return null;
  const kept = line.slice(0, best.after + 1);
  if (gap(best.point, xy[best.after]) * scale > 1) kept.push(unproject(best.point));
  if (best.distance * scale > 1) kept.push(station);
  return kept.length > 1 ? kept : null;
}

/** Distance from a point to the segment a-b. */
function off(p: XY, a: XY, b: XY) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
  return gap(p, [a[0] + t * dx, a[1] + t * dy]);
}

/** A station this close to the buffer stops is shown at the very end of the line. */
const TERMINUS = 250;

/** Moves the last station before each dead end onto the end itself. */
export function moveToEnds(lines: LonLat[][], stations: { at: LonLat }[]) {
  const xy = lines.map((l) => l.map(project));
  const distanceTo = (p: XY, line: XY[]) => Math.min(...line.slice(1).map((q, i) => off(p, line[i], q)));
  lines.forEach((line, i) => {
    for (const tip of [line[0], line[line.length - 1]]) {
      const near = stations.filter((s) => metres(s.at, tip) < TERMINUS);
      if (!near.length) continue;
      const scale = groundScale(tip[1]), end = project(tip);
      if (xy.some((other, o) => o !== i && distanceTo(end, other) * scale < 10)) continue;
      const last = near.filter((s) => distanceTo(project(s.at), xy[i]) * scale < 5)
        .sort((a, b) => metres(a.at, tip) - metres(b.at, tip))[0];
      if (last) last.at = tip;
    }
  });
}

/** Other buffer stops at the same station run in to its dot: platforms can meet it from two sides. */
export function reachStations(lines: LonLat[][], stations: { at: LonLat }[]) {
  const xy = lines.map((l) => l.map(project));
  lines.forEach((line, i) => {
    for (const end of [0, 1]) {
      const tip = end ? line[line.length - 1] : line[0];
      const station = stations.filter((s) => metres(s.at, tip) < 200).sort((a, b) => metres(a.at, tip) - metres(b.at, tip))[0];
      if (!station || metres(station.at, tip) < 1) continue;
      const at = project(tip), scale = groundScale(tip[1]);
      if (xy.some((other, o) => o !== i && other.some((p, n) => n && off(at, other[n - 1], p) * scale < 10))) continue;
      if (end) line.push(station.at); else line.unshift(station.at);
    }
  });
}
