// Fetches OpenStreetMap extracts. The openstreetmap.fr mirror is many times
// faster for large files; Geofabrik supplies the two small islands it lacks.
import { createWriteStream, existsSync, mkdirSync, renameSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const MIRROR = 'https://download.openstreetmap.fr/extracts/europe';
const GEOFABRIK = 'https://download.geofabrik.de/europe';

const from = (server: string, light: boolean, areas: string[]) =>
  areas.map((area) => ({ name: area.split('/').pop()!, url: `${server}/${area}-latest.osm.pbf`, light }));

// "Light" areas lie beyond the French corner: only their main lines and main stations are read.
const AREAS = [
  ...from(MIRROR, false, ['united_kingdom', 'ireland', 'france/bretagne', 'france/basse_normandie',
    'france/haute_normandie', 'france/picardie', 'france/nord_pas_de_calais', 'france/ile_de_france']),
  ...from(GEOFABRIK, false, ['isle-of-man', 'guernsey-jersey']),
  ...from(MIRROR, true, ['france/champagne_ardenne', 'france/lorraine', 'france/alsace',
    // The south of France, for the Eurostar network down to Marseille and the Alps.
    'france/auvergne', 'france/limousin', 'france/poitou_charentes', 'france/aquitaine', 'france/midi_pyrenees',
    'france/languedoc_roussillon', 'france/rhone_alpes', 'france/provence_alpes_cote_d_azur',
    'france/pays_de_la_loire', 'france/centre', 'france/bourgogne', 'france/franche_comte', 'belgium', 'netherlands',
    'luxembourg', 'germany/nordrhein_westfalen', 'norway', 'denmark', 'switzerland', 'austria']),
  ...from(GEOFABRIK, true, ['germany/rheinland-pfalz', 'germany/saarland', 'germany/niedersachsen',
    'germany/baden-wuerttemberg', 'germany/bayern', 'germany/hessen', 'germany/thueringen',
    'germany/schleswig-holstein', 'germany/hamburg', 'germany/bremen', 'liechtenstein',
    // Eastern Germany, as far as the website goes to reach Copenhagen.
    'germany/mecklenburg-vorpommern', 'germany/brandenburg', 'germany/berlin', 'germany/sachsen', 'germany/sachsen-anhalt',
    'italy/nord-ovest', 'slovenia', 'croatia']),
  // The rest of the neighbours, as far as the map reaches.
  ...from(MIRROR, true, ['italy/veneto', 'italy/toscana', 'italy/emilia_romagna', 'italy/marche', 'italy/umbria',
    'italy/trentino_alto_adige', 'italy/friuli_venezia_giulia',
    'spain/cantabria', 'spain/asturias', 'spain/galicia', 'spain/castilla_y_leon', 'spain/euskadi', 'spain/comunidad_foral_de_navarra',
    'sweden/skane', 'sweden/blekinge', 'sweden/halland', 'sweden/kronoberg', 'sweden/jonkoping', 'sweden/vastra_gotaland',
    'sweden/orebro', 'sweden/varmland', 'sweden/dalarna',
    'czech_republic', 'poland/zachodniopomorskie', 'poland/lubuskie']),
];

// Switzerland's mountain lines are not main lines, so all its passenger lines and stations are read.
export const EXTRACTS = AREAS.map((a) => ({ ...a, passenger: a.name === 'switzerland' }));

const AGENT = { 'User-Agent': 'rail-map-importer/1.0' };

/** Downloads any extract that is missing or out of date, and returns their paths. */
export async function download(dir: string, progress: (message: string, fraction: number) => void): Promise<string[]> {
  mkdirSync(dir, { recursive: true });
  const jobs = [];
  for (const { name, url } of EXTRACTS) {
    const path = join(dir, `${name}.osm.pbf`);
    const head = await fetch(url, { method: 'HEAD', headers: AGENT });
    if (!head.ok) throw new Error(`Could not reach ${url} (${head.status})`);
    const size = Number(head.headers.get('content-length'));
    const modified = Date.parse(head.headers.get('last-modified') ?? '') || 0;
    const have = existsSync(path) && statSync(path).size === size && statSync(path).mtimeMs >= modified;
    jobs.push({ url, path, size, have });
  }

  const total = jobs.reduce((s, j) => s + (j.have ? 0 : j.size), 0);
  let finished = 0, shown = 0;
  const report = (partial: number) => {
    if (Date.now() - shown < 1000) return;
    shown = Date.now();
    const done = finished + partial;
    progress(`Downloading map data: ${(done / 1e9).toFixed(2)} of ${(total / 1e9).toFixed(2)} GB`, done / total);
  };
  for (const job of jobs) {
    if (job.have) continue;
    await resumable(job, report);
    finished += job.size;
  }
  return jobs.map((j) => j.path);
}

const sizeOf = (path: string) => (existsSync(path) ? statSync(path).size : 0);

/** The server often drops long downloads, so carry on from where each attempt stopped. */
async function resumable(job: { url: string; path: string; size: number }, report: (bytes: number) => void) {
  // The size is part of the name, so a newer file on the server is never appended to an older one.
  const part = `${job.path}.${job.size}.part`;
  for (let failures = 0; sizeOf(part) !== job.size;) {
    let from = sizeOf(part);
    if (from > job.size) { rmSync(part); from = 0; }
    try {
      const response = await fetch(job.url, { headers: from ? { ...AGENT, Range: `bytes=${from}-` } : AGENT });
      if (!response.ok || !response.body) throw new Error(`Download failed: ${job.url} (${response.status})`);
      if (response.status !== 206) from = 0;
      let received = from;
      const count = new Transform({
        transform(chunk, _, callback) {
          received += chunk.length;
          report(received);
          callback(null, chunk);
        },
      });
      await pipeline(Readable.fromWeb(response.body as never), count, createWriteStream(part, { flags: from ? 'a' : 'w' }));
    } catch (error) {
      failures = sizeOf(part) > from + 1e6 ? 0 : failures + 1;
      if (failures >= 8) throw new Error(`Could not download ${job.url}: ${(error as Error).message}`);
      await new Promise((r) => setTimeout(r, 3000 * (failures + 1)));
    }
  }
  rmSync(job.path, { force: true });
  renameSync(part, job.path);
}
