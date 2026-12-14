// Sends the map to the website: works out what differs, uploads it and runs the countdown.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { AREAS, areaFinder, areaLabel } from '../publish/areas.ts';
import { difference, splitByArea, type AreaData, type Difference } from '../publish/content.ts';
import { coming, type State } from '../publish/schedule.ts';

export interface Waiting { goLive: number | null; pausedMs: number | null; areas: { id: string; label: string }[] }
export interface Change extends Difference { id: string; label: string }
export interface Check { first: boolean; changes: Change[]; waiting: Waiting }

interface Options { site: string; keyFile: string; data: string; land: string }

export function publisher({ site, keyFile, data, land }: Options) {
  // Worked out by check(), and sent from by send().
  let local = new Map<string, { hash: string; text: string }>();

  async function call(path: string, init: RequestInit = {}) {
    let key: string;
    try { key = readFileSync(keyFile, 'utf8').trim(); } catch { throw new Error('This computer has no publishing key.'); }
    let response: Response;
    try {
      response = await fetch(`${site}/api/owner/${path}`, { ...init, headers: { authorization: `Bearer ${key}` } });
    } catch {
      throw new Error('The website could not be reached. Check your internet connection.');
    }
    if (!response.ok) throw new Error(response.status === 401 ? 'The website did not accept the publishing key.' : `The website answered with an error (${response.status}).`);
    return response;
  }

  const read = (path: string) => call(path).then((r) => r.json() as Promise<State & { now: number }>);
  const act = async (action: string, body: object) =>
    waiting(await (await call(action, { method: 'POST', body: JSON.stringify(body) })).json() as State & { now: number });

  /** Times are given by this computer's clock, whatever the server's says. */
  function waiting(state: State & { now: number }): Waiting {
    return {
      goLive: state.goLive === null ? null : Date.now() + (state.goLive - state.now),
      pausedMs: state.pausedMs,
      areas: AREAS.filter(([id]) => id in state.pending).map(([id, label]) => ({ id, label })),
    };
  }

  function areas() {
    const json = (file: string) => JSON.parse(readFileSync(file, 'utf8')).features;
    const find = areaFinder(json(join(land, 'countries.geojson')), json(join(land, 'regions.geojson')));
    return splitByArea(json(join(data, 'lines.geojson')), json(join(data, 'stations.geojson')), find);
  }

  return {
    async status(): Promise<Waiting> {
      return waiting(await read('state'));
    },

    async check(): Promise<Check> {
      const state = await read('state');
      const online = coming(state);
      const here = areas();
      // An area that has lost everything is sent as empty.
      for (const id of Object.keys(online)) here[id] ??= { lines: [], stations: [] };
      local = new Map();
      const changes: Change[] = [];
      for (const [id] of AREAS) {
        if (!here[id]) continue;
        const text = JSON.stringify(here[id]);
        const hash = createHash('sha256').update(text).digest('hex');
        if (online[id] === hash) continue;
        local.set(id, { hash, text });
        const before = online[id] ? await (await call(`area/${online[id]}`)).json() as AreaData : undefined;
        changes.push({ id, label: areaLabel(id), ...difference(before, here[id]) });
      }
      return { first: !Object.keys(online).length, changes, waiting: waiting(state) };
    },

    async send(ids: string[], progress: (message: string) => void): Promise<Waiting> {
      const chosen = ids.filter((id) => local.has(id));
      for (const [i, id] of chosen.entries()) {
        progress(`Uploading ${areaLabel(id)} (${i + 1} of ${chosen.length})`);
        const { hash, text } = local.get(id)!;
        await call(`area/${hash}`, { method: 'PUT', body: new Uint8Array(gzipSync(text, { level: 9 })) });
      }
      return act('publish', { areas: Object.fromEntries(chosen.map((id) => [id, local.get(id)!.hash])) });
    },

    pause: () => act('pause', {}),
    resume: () => act('resume', {}),
    cancel: (ids: string[]) => act('cancel', { ids }),
    now: (ids: string[]) => act('now', { ids }),
  };
}
