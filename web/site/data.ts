// Where the map comes from: the published areas on the live site, or the files
// built into the test copy.
declare const LIVE: boolean;

interface Feature { properties: { s: string }; geometry: unknown }
/** `areas` lists what has been published; the test copy has everything. */
export interface MapData { updated: string | number | null; lines: Feature[]; stations: Feature[]; areas?: string[] }

async function get<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json() as Promise<T>;
}

export async function loadMap(): Promise<MapData> {
  type Part = { features: Feature[] };
  if (!LIVE) {
    const { fetched } = await get<{ fetched: string }>('data/meta.json', { cache: 'no-cache' });
    const file = (name: string) => get<Part>(`data/${name}?v=${encodeURIComponent(fetched)}`).then((c) => c.features);
    const [lines, removed, stations] = await Promise.all(['lines.geojson', 'removed.geojson', 'stations.geojson'].map(file));
    return { updated: fetched, lines: lines.concat(removed), stations };
  }
  const { updated, areas } = await get<{ updated: number | null; areas: Record<string, string> }>('api/map', { cache: 'no-store' });
  const parts = await Promise.all(Object.values(areas).map((hash) => get<{ lines: Feature[]; stations: Feature[] }>(`api/area/${hash}`)));
  return { updated, lines: parts.flatMap((p) => p.lines), stations: parts.flatMap((p) => p.stations), areas: Object.keys(areas) };
}
