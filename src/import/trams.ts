// Some tramways, Manchester's among them, have their track recorded as light
// rail but their stops as tram stops. The stops decide.
import { groundScale, metres, project, type LonLat } from './geo.ts';
import { SegmentIndex } from './merge.ts';

export interface Track { k: string; coords: LonLat[] }
export interface Stop { k: string; at: LonLat }

/** Changes light rail that serves mostly tram stops, and bare track joined to it, to tram. */
export function markTramways(lines: Track[], stations: Stop[]) {
  const unnamed: Track[] = [];
  const tramways: Track[] = [];
  for (const line of lines.filter((l) => l.k === 'metro')) {
    const index = new SegmentIndex();
    index.addLine(line.coords.map(project));
    const near = stations.filter((s) => index.nearest(project(s.at), 30 / groundScale(s.at[1])));
    const trams = near.filter((s) => s.k === 'tram').length;
    const metro = near.filter((s) => s.k === 'metro').length;
    if (trams > metro) tramways.push(line);
    else if (!near.length) unnamed.push(line);
  }
  // Short pieces between stops belong to whatever they join.
  const ends = (l: Track) => [l.coords[0], l.coords[l.coords.length - 1]];
  for (let i = 0; i < tramways.length; i++) {
    for (let j = unnamed.length - 1; j >= 0; j--) {
      const joined = ends(unnamed[j]).some((end) => tramways[i].coords.some((p) => metres(p, end) < 15));
      if (joined) tramways.push(...unnamed.splice(j, 1));
    }
  }
  for (const line of tramways) line.k = 'tram';
}

export interface Country { properties: { country: string }; geometry: { type: string; coordinates: unknown } }

function inRing([x, y]: LonLat, ring: LonLat[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Which country a point is in, for colouring the inside of a tram line. */
export function countryAt(at: LonLat, countries: Country[]): string | undefined {
  return countries.find(({ geometry }) => {
    const polygons = (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) as LonLat[][][];
    return polygons.some(([outer, ...holes]) => inRing(at, outer) && !holes.some((h) => inRing(at, h)));
  })?.properties.country;
}
