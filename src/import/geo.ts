// Small geometry helpers. Positions are [lon, lat].
export type LonLat = [number, number];

/** What is imported. It reaches past the opening view so French lines run to where the French land ends. */
export const BOUNDS: [number, number, number, number] = [-11.2, 43.0, 14.5, 61.0];

export const inBounds = ([x, y]: LonLat) => x >= BOUNDS[0] && x <= BOUNDS[2] && y >= BOUNDS[1] && y <= BOUNDS[3];

const R = 6378137;
const RAD = Math.PI / 180;

/** Web Mercator metres. Ground distance = projected distance * cos(latitude). */
export const project = ([lon, lat]: LonLat): [number, number] =>
  [R * lon * RAD, R * Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2))];

export const unproject = ([x, y]: [number, number]): LonLat =>
  [x / R / RAD, (2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) / RAD];

export const groundScale = (lat: number) => Math.cos(lat * RAD);

export function metres(a: LonLat, b: LonLat): number {
  const x = (b[0] - a[0]) * RAD * Math.cos(((a[1] + b[1]) / 2) * RAD);
  const y = (b[1] - a[1]) * RAD;
  return Math.hypot(x, y) * R;
}

export const lengthMetres = (line: LonLat[]) => line.reduce((sum, p, i) => (i ? sum + metres(line[i - 1], p) : 0), 0);

/** Douglas-Peucker on projected points. */
export function simplify<P extends [number, number]>(points: P[], tolerance: number): P[] {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop()!;
    const [ax, ay] = points[first];
    const dx = points[last][0] - ax, dy = points[last][1] - ay;
    const len2 = dx * dx + dy * dy;
    let worst = tolerance * tolerance, index = -1;
    for (let i = first + 1; i < last; i++) {
      const px = points[i][0] - ax, py = points[i][1] - ay;
      const t = len2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / len2)) : 0;
      const d2 = (px - t * dx) ** 2 + (py - t * dy) ** 2;
      if (d2 > worst) { worst = d2; index = i; }
    }
    if (index >= 0) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Ground metres either side of a corner that are given over to rounding it. */
const CORNER = 40;

/**
 * Rounds off corners, slightly: each bend becomes a short curve that starts and
 * ends on the line, so the track never moves far. The two ends stay put.
 */
export function curve(line: LonLat[]): LonLat[] {
  if (line.length < 3) return line;
  const xy = line.map(project), scale = groundScale(line[0][1]);
  const out: LonLat[] = [line[0]];
  for (let i = 1; i < line.length - 1; i++) {
    const [ax, ay] = xy[i - 1], [x, y] = xy[i], [bx, by] = xy[i + 1];
    const before = Math.hypot(x - ax, y - ay), after = Math.hypot(bx - x, by - y);
    let bend = Math.abs(Math.atan2(by - y, bx - x) - Math.atan2(y - ay, x - ax));
    if (bend > Math.PI) bend = 2 * Math.PI - bend;
    // Nearly straight needs nothing, and a near reversal is left as it is.
    const degrees = (bend * 180) / Math.PI;
    if (degrees < 4 || degrees > 100 || !before || !after) { out.push(line[i]); continue; }
    // Never more than half a side, so neighbouring curves cannot overlap.
    const cut = Math.min(CORNER / scale, before * 0.45, after * 0.45);
    const from = [x + ((ax - x) * cut) / before, y + ((ay - y) * cut) / before];
    const to = [x + ((bx - x) * cut) / after, y + ((by - y) * cut) / after];
    const steps = Math.min(8, Math.max(2, Math.ceil(degrees / 5)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, u = 1 - t;
      out.push(unproject([u * u * from[0] + 2 * u * t * x + t * t * to[0], u * u * from[1] + 2 * u * t * y + t * t * to[1]]));
    }
  }
  out.push(line[line.length - 1]);
  return out;
}

/** To about 10 cm. A metre is too coarse: curves drawn in short steps come out jagged close up. */
export const round = ([x, y]: LonLat): LonLat => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6];

/**
 * A closed ring moved outwards by about `by` metres. Outlines of one source never quite meet the
 * borders of another, so a country drawn from an outline is made a little bigger and drawn before
 * its neighbours, which then cover the overlap: no gap between them and no bleeding over them.
 */
export function grow(ring: LonLat[], by: number): LonLat[] {
  const pts = ring[0][0] === ring.at(-1)![0] && ring[0][1] === ring.at(-1)![1] ? ring.slice(0, -1) : ring;
  const xy = pts.map(project);
  const n = xy.length;
  if (n < 3) return ring;
  const area = xy.reduce((s, a, i) => { const b = xy[(i + 1) % n]; return s + (a[0] * b[1] - b[0] * a[1]); }, 0);
  const side = area > 0 ? 1 : -1; // counter-clockwise rings have their outside on the right
  const unit = ([x, y]: [number, number]): [number, number] => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const out = xy.map((p, i) => {
    const a = xy[(i + n - 1) % n], b = xy[(i + 1) % n];
    const d1 = unit([p[0] - a[0], p[1] - a[1]]), d2 = unit([b[0] - p[0], b[1] - p[1]]);
    // The outward normal of each edge, averaged, and lengthened at corners (up to twice).
    const n1: [number, number] = [d1[1] * side, -d1[0] * side], n2: [number, number] = [d2[1] * side, -d2[0] * side];
    const m = unit([n1[0] + n2[0], n1[1] + n2[1]]);
    const cos = Math.max(0.5, m[0] * n1[0] + m[1] * n1[1]);
    const k = by / groundScale(pts[i][1]) / cos;
    return unproject([p[0] + m[0] * k, p[1] + m[1] * k]);
  }).map(round);
  return [...out, out[0]];
}
