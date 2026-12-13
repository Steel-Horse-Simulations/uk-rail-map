// Small geometry helpers. Positions are [lon, lat].
export type LonLat = [number, number];

/** What is imported. It reaches past the opening view so French lines run to where the French land ends. */
export const BOUNDS: [number, number, number, number] = [-11.2, 46.5, 4.5, 61.0];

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

export const round = ([x, y]: LonLat): LonLat => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5];
