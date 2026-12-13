// Station search by name.

export interface Found { name: string; k: string; s: string; at: [number, number] }

const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Best matches first: names that start with the text, then words that do, then anywhere. */
export function findStations(stations: Found[], text: string, limit = 8): Found[] {
  const wanted = plain(text);
  if (wanted.length < 2) return [];
  const rank = (name: string) => {
    const n = plain(name);
    return n.startsWith(wanted) ? 0 : ` ${n}`.includes(` ${wanted}`) ? 1 : n.includes(wanted) ? 2 : 3;
  };
  return stations
    .map((station) => ({ station, rank: rank(station.name) }))
    .filter((m) => m.rank < 3)
    .sort((a, b) => a.rank - b.rank || a.station.name.localeCompare(b.station.name))
    .slice(0, limit)
    .map((m) => m.station);
}
