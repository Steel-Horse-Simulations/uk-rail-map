// The areas changes are grouped by when publishing.
import type { LonLat } from '../import/geo.ts';

export const AREAS = [
  ['north-scotland', 'North Scotland'], ['south-scotland', 'South Scotland'],
  ['north-east-england', 'North East England'], ['north-west-england', 'North West England'],
  ['yorkshire-and-the-humber', 'Yorkshire and the Humber'], ['east-midlands', 'East Midlands'],
  ['west-midlands', 'West Midlands'], ['east-of-england', 'East of England'], ['london', 'London'],
  ['south-east-england', 'South East England'], ['south-west-england', 'South West England'],
  ['wales', 'Wales'], ['northern-ireland', 'Northern Ireland'], ['ireland', 'Ireland'],
  ['isle-of-man', 'Isle of Man'], ['channel-islands', 'Channel Islands'], ['france', 'France'],
  ['belgium', 'Belgium'], ['netherlands', 'Netherlands'], ['germany', 'Germany'],
  ['luxembourg', 'Luxembourg'], ['norway', 'Norway'], ['denmark', 'Denmark'],
  ['switzerland', 'Switzerland'], ['austria', 'Austria'], ['liechtenstein', 'Liechtenstein'],
  ['italy', 'Italy'], ['spain', 'Spain'], ['sweden', 'Sweden'], ['czechia', 'Czechia'],
  ['poland', 'Poland'], ['slovenia', 'Slovenia'], ['croatia', 'Croatia'],
] as const;

export const areaLabel = (id: string) => AREAS.find(([a]) => a === id)?.[1] ?? id;

/** Drawn as land only, having no railways of its own; it comes with its neighbour. */
const COMES_WITH: Record<string, string[]> = { france: ['andorra'] };
const LAND_ONLY = Object.values(COMES_WITH).flat();

/** The countries, as the land is drawn, that have at least one of these areas. */
export const countriesOf = (areas: string[]) => [...new Set(areas.flatMap((id) => [id, ...(COMES_WITH[id] ?? [])]).map((id) => {
  if (id.endsWith('-scotland')) return 'scotland';
  return id.endsWith('england') || ['london', 'yorkshire-and-the-humber', 'east-midlands', 'west-midlands'].includes(id) ? 'england' : id;
}))];

export interface Shape {
  properties: { country?: string; region?: string };
  geometry: { type: string; coordinates: unknown };
}

/** The line from Helensburgh to Stonehaven, carried out to sea at both ends. */
const HIGHLAND: LonLat[] = [[-9, 54.2], [-6.6, 54.9], [-5.05, 55.55], [-4.9, 55.95], [-4.6, 56.02], [-2.2, 56.96], [1, 57.02]];

export function scotland([lon, lat]: LonLat) {
  const i = Math.min(HIGHLAND.length - 2, Math.max(0, HIGHLAND.findIndex((p) => p[0] > lon) - 1));
  const [[ax, ay], [bx, by]] = [HIGHLAND[i], HIGHLAND[i + 1]];
  return lat > ay + ((lon - ax) * (by - ay)) / (bx - ax) ? 'north-scotland' : 'south-scotland';
}

const slug = (region: string) => {
  const id = region.toLowerCase().replace(/[^a-z]+/g, '-');
  return ['london', 'yorkshire-and-the-humber', 'east-of-england', 'east-midlands', 'west-midlands'].includes(id)
    ? id : `${id.replace(/-england$/, '')}-england`;
};

/** A point-in-shape test that only looks at the edges level with the point. */
function tester(shape: Shape) {
  const BAND = 0.05;
  const bands = new Map<number, [number, number, number, number][]>();
  const { type, coordinates } = shape.geometry;
  const polygons = (type === 'Polygon' ? [coordinates] : coordinates) as LonLat[][][];
  for (const ring of polygons.flat()) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[j];
      for (let k = Math.floor(Math.min(ay, by) / BAND); k <= Math.floor(Math.max(ay, by) / BAND); k++) {
        let band = bands.get(k);
        if (!band) bands.set(k, band = []);
        band.push([ax, ay, bx, by]);
      }
    }
  }
  return ([x, y]: LonLat) => {
    let inside = false;
    for (const [ax, ay, bx, by] of bands.get(Math.floor(y / BAND)) ?? []) {
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  };
}

/** Which area a point is in, or nothing if it is out at sea. */
export function areaFinder(countries: Shape[], regions: Shape[]): (at: LonLat) => string | undefined {
  const lands = countries.filter((c) => !LAND_ONLY.includes(c.properties.country!)).map((c) => ({ name: c.properties.country!, has: tester(c) }));
  const parts = regions.map((r) => ({ name: slug(r.properties.region!), has: tester(r), shape: r }));
  const edge = parts.flatMap(({ name, shape }) => {
    const { type, coordinates } = shape.geometry;
    const polygons = (type === 'Polygon' ? [coordinates] : coordinates) as LonLat[][][];
    return polygons.flatMap(([outer]) => outer.map((at) => ({ name, at })));
  });
  // English coast and estuaries can fall just outside every region.
  const nearest = ([x, y]: LonLat) => {
    let best: string | undefined, d = Infinity;
    for (const { name, at } of edge) {
      const e = ((at[0] - x) * 0.6) ** 2 + (at[1] - y) ** 2;
      if (e < d) { d = e; best = name; }
    }
    return best;
  };
  let last = lands[0];
  return (at) => {
    const land = last?.has(at) ? last : lands.find((l) => l.has(at));
    if (!land) return undefined;
    last = land;
    if (land.name === 'scotland') return scotland(at);
    if (land.name !== 'england') return land.name;
    return parts.find((p) => p.has(at))?.name ?? nearest(at);
  };
}
