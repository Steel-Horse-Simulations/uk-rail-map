// The Channel Tunnel has two bores, but the map draws it as one line (owner, 16 December 2026).
// OpenStreetMap maps each bore on its own; the second one is dropped here, wherever it runs
// beside track that stays.
import { groundScale, project, type LonLat } from './geo.ts';
import { SegmentIndex } from './merge.ts';

/** Longitudes of the English and French tunnel mouths, and the latitudes it lies between. The mouths themselves are left alone. */
const [WEST, EAST, SOUTH, NORTH] = [1.165, 1.785, 50.9, 51.12];
/** A line this close to another along its whole length is its twin bore. Ground metres. */
const BESIDE = 100;

const inside = ([x, y]: LonLat) => x > WEST && x < EAST && y > SOUTH && y < NORTH;

/** Rough length in degrees, east-west shrunk to match north-south at these latitudes. */
const length = (line: LonLat[]) => line.reduce((sum, p, i) => (i ? sum + Math.hypot((p[0] - line[i - 1][0]) * 0.63, p[1] - line[i - 1][1]) : 0), 0);

/**
 * `lines` without the second bore of the Channel Tunnel: any open main line lying wholly in the
 * tunnel and beside other track all along it. The through line reaches out past the mouths, so it stays.
 */
export function singleBore<L extends { k: string; s: string; coords: LonLat[] }>(lines: L[]): L[] {
  const open = lines.filter((l) => l.k === 'national' && l.s === 'open' && l.coords.some(inside));
  const index = new SegmentIndex();
  open.forEach((l, i) => index.addLine(l.coords.map(project) as [number, number][], i));

  const dropped = new Set<L>();
  const twins = open.map((line, i) => ({ line, i })).filter(({ line }) => line.coords.every(inside))
    .sort((a, b) => length(a.line.coords) - length(b.line.coords));
  for (const { line, i } of twins) {
    const beside = line.coords.every((p) => {
      const radius = BESIDE / groundScale(p[1]);
      return index.nearOthers(project(p) as [number, number], radius, i).some((hit) => !dropped.has(open[hit.owner]));
    });
    if (beside) dropped.add(line);
  }
  return dropped.size ? lines.filter((l) => !dropped.has(l)) : lines;
}
