// What an update would change, for the owner to review before accepting it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Changes {
  first: boolean;
  added: string[];
  removed: string[];
  km: { group: string; before: number; after: number }[];
}

function load(dir: string) {
  try {
    const stations = JSON.parse(readFileSync(join(dir, 'stations.geojson'), 'utf8')).features as
      { properties: { name: string; s: string; extra?: string }; geometry: { coordinates: [number, number] } }[];
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')) as { km: Record<string, number> };
    // Coordinates are rounded to about 1 km, so a nudged station is not a change.
    const names = new Map(stations.filter((f) => !f.properties.extra).map((f) => [
      `${f.properties.name}|${f.properties.s}|${f.geometry.coordinates.map((c) => c.toFixed(2))}`,
      `${f.properties.name}${f.properties.s === 'open' ? '' : ` (${f.properties.s})`}`,
    ]));
    return { names, km: meta.km };
  } catch {
    return null;
  }
}

export function compare(current: string, next: string): Changes {
  const a = load(current), b = load(next)!;
  if (!a) return { first: true, added: [], removed: [], km: [] };
  const only = (x: Map<string, string>, y: Map<string, string>) =>
    [...x].filter(([key]) => !y.has(key)).map(([, name]) => name).sort();
  const groups = [...new Set([...Object.keys(a.km), ...Object.keys(b.km)])].sort();
  return {
    first: false,
    added: only(b.names, a.names),
    removed: only(a.names, b.names),
    km: groups.map((group) => ({ group, before: a.km[group] ?? 0, after: b.km[group] ?? 0 }))
      .filter((g) => g.before !== g.after),
  };
}
