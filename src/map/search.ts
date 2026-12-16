// Station search by name.

export interface Found { name: string; k: string; s: string; at: [number, number] }

const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// English names of cities that stations abroad carry under their own spelling (typed text, then the spelling in the data).
const ENGLISH_NAMES: [string, string][] = [
  ['cologne', 'koln'], ['munich', 'munchen'], ['nuremberg', 'nurnberg'], ['hanover', 'hannover'], ['vienna', 'wien'],
  ['brussels', 'bruxelles'], ['brussels', 'brussel'], ['antwerp', 'antwerpen'], ['ghent', 'gent'], ['bruges', 'brugge'],
  ['the hague', 'den haag'], ['copenhagen', 'kobenhavn'], ['gothenburg', 'goteborg'], ['zurich', 'zurich'],
  ['geneva', 'geneve'], ['lucerne', 'luzern'], ['basle', 'basel'], ['prague', 'praha'], ['warsaw', 'warszawa'],
  ['florence', 'firenze'], ['rome', 'roma'], ['milan', 'milano'], ['venice', 'venezia'], ['turin', 'torino'],
  ['naples', 'napoli'], ['genoa', 'genova'], ['seville', 'sevilla'], ['lisbon', 'lisboa'], ['bern', 'berne'],
];

/** The typed text, plus the same text with an English city name swapped for the local one. */
const spellings = (wanted: string): string[] => {
  const all = [wanted];
  for (const [english, local] of ENGLISH_NAMES) {
    if (wanted === english || wanted.startsWith(english + ' ')) all.push(local + wanted.slice(english.length));
    else if (english.startsWith(wanted) && wanted.length >= 3) all.push(local);
  }
  return all;
};

/** Best matches first: names that start with the text, then words that do, then anywhere. */
export function findStations(stations: Found[], text: string, limit = 8): Found[] {
  const wanted = plain(text);
  if (wanted.length < 2) return [];
  const tries = spellings(wanted);
  const rank = (name: string) => {
    const n = plain(name);
    return Math.min(...tries.map((w) => (n.startsWith(w) ? 0 : ` ${n}`.includes(` ${w}`) ? 1 : n.includes(w) ? 2 : 3)));
  };
  return stations
    .map((station) => ({ station, rank: rank(station.name) }))
    .filter((m) => m.rank < 3)
    .sort((a, b) => a.rank - b.rank || a.station.name.localeCompare(b.station.name))
    .slice(0, limit)
    .map((m) => m.station);
}
