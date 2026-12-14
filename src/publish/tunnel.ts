// The Channel Tunnel is shown only once both England and France are. Its track
// is cut off at the two tunnel mouths.
import type { LonLat } from '../import/geo.ts';

interface Geometry { type: string; coordinates: unknown }

/** Longitudes of the English and French tunnel mouths, and the latitudes it lies between. */
const [WEST, EAST, SOUTH, NORTH] = [1.15, 1.79, 50.9, 51.12];
const NEAR_KM = 0.3;

const between = ([x, y]: LonLat) => x > WEST && x < EAST && y > SOUTH && y < NORTH;
/** Open sea, where there is no track but the tunnel's. */
const midChannel = ([x, y]: LonLat) => x > 1.4 && x < 1.7 && y > SOUTH && y < 51.09;

const km = ([x, y]: LonLat): LonLat => [x * 70, y * 111.2]; // near enough at 51 degrees north
function distance(point: LonLat, from: LonLat, to: LonLat): number {
  const [[px, py], [ax, ay], [bx, by]] = [km(point), km(from), km(to)];
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

export function hideTunnel<T extends { geometry: unknown }>(lines: T[]): T[] {
  const under: LonLat[][] = [];
  const kept: T[] = [];
  for (const line of lines) {
    const geometry = line.geometry as Geometry;
    const points = geometry.coordinates as LonLat[];
    if (geometry.type !== 'LineString' || !points.some(midChannel)) { kept.push(line); continue; }
    under.push(points.filter((p) => p[0] > WEST - 0.01 && p[0] < EAST + 0.01));
    // What is left on land, either side.
    let run: LonLat[] = [];
    for (const p of [...points, null]) {
      if (p && !between(p)) { run.push(p); continue; }
      if (run.length > 1) kept.push({ ...line, geometry: { ...geometry, coordinates: run } });
      run = [];
    }
  }
  // Short lengths inside the tunnel that do not reach mid-channel themselves.
  const inTunnel = (p: LonLat) => between(p) && under.some((track) => track.some((q, i) => i > 0 && distance(p, track[i - 1], q) < NEAR_KM));
  return kept.filter((line) => {
    const { type, coordinates } = line.geometry as Geometry;
    return type !== 'LineString' || !(coordinates as LonLat[]).every(inTunnel);
  });
}
