// The website's server side: hands out the published map and takes new ones
// from the computer app. The publish key is a secret set on Cloudflare.
import * as schedule from '../src/publish/schedule.ts';
import firebase from './firebase-config.json';

interface Store {
  get(key: string, type: 'stream'): Promise<ReadableStream | null>;
  put(key: string, value: ReadableStream | ArrayBuffer): Promise<void>;
  delete(key: string): Promise<void>;
}
interface Fetcher { fetch(request: Request | string, init?: RequestInit): Promise<Response> }
interface Env {
  ASSETS: Fetcher;
  MAPS: Store;
  STATE: { idFromName(name: string): unknown; get(id: unknown): Fetcher };
  PUBLISH_KEY?: string;
}
interface Storage { get<T>(key: string): Promise<T | undefined>; put(key: string, value: unknown): Promise<void> }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Holds what is live and what is waiting, in one place so two changes cannot cross. */
export class PublishState {
  storage: Storage;
  env: Env;
  constructor(context: { storage: Storage }, env: Env) {
    this.storage = context.storage;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const now = Date.now();
    const before = (await this.storage.get<schedule.State>('state')) ?? schedule.emptyState();
    let state = schedule.settle(before, now);
    const action = new URL(request.url).pathname.slice(1);
    const body = request.method === 'POST'
      ? await request.json() as { areas?: schedule.Areas; ids?: string[] } : {};
    if (action === 'publish') state = schedule.publish(state, body.areas ?? {}, now);
    else if (action === 'pause') state = schedule.pause(state, now);
    else if (action === 'resume') state = schedule.resume(state, now);
    else if (action === 'cancel') state = schedule.cancel(state, body.ids ?? [], now);
    else if (action === 'now') state = schedule.publishNow(state, body.ids ?? [], now);
    if (state !== before) await this.storage.put('state', state);
    if (action === 'publish') await this.clearOut(state);
    return json({ ...state, now });
  }

  /** Data no longer used is kept until the next publish, so nobody is mid-way through loading it. */
  async clearOut(state: schedule.State) {
    const used = new Set([...Object.values(state.live), ...Object.values(state.pending)]);
    const retired = (await this.storage.get<string[]>('retired')) ?? [];
    for (const hash of retired) if (!used.has(hash)) await this.env.MAPS.delete(hash);
    const known = (await this.storage.get<string[]>('known')) ?? [];
    await this.storage.put('retired', known.filter((h) => !used.has(h) && !retired.includes(h)));
    await this.storage.put('known', [...used]);
  }
}

const state = (env: Env, action: string, body?: unknown) =>
  env.STATE.get(env.STATE.idFromName('map')).fetch(`https://state/${action}`,
    body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) });

async function isOwner(request: Request, key: string | undefined) {
  if (!key) return false;
  const digest = async (text: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const [a, b] = await Promise.all([digest(request.headers.get('authorization') ?? ''), digest(`Bearer ${key}`)]);
  return a.reduce((differs, byte, i) => differs | (byte ^ b[i]), 0) === 0;
}

const HASH = /^[0-9a-f]{64}$/;

/**
 * Whether this is the owner, signed in with the authenticator code. The database
 * is asked, with the person's own sign-in, and its rules give the answer.
 */
async function isSiteOwner(request: Request) {
  const project = (firebase as { projectId?: string } | null)?.projectId;
  const authorization = request.headers.get('authorization');
  if (!project || !authorization) return false;
  const answer = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/ownerCheck/x`,
    { headers: { authorization } });
  // There is nothing there, so "not found" means reading it was allowed.
  return answer.status === 200 || answer.status === 404;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Until something has been published the site says it is coming soon.
    if (path === '/' || path === '/index.html') {
      const { live } = await (await state(env, 'read')).json() as schedule.State;
      return Object.keys(live).length ? env.ASSETS.fetch(request) : env.ASSETS.fetch(new Request(new URL('/coming-soon', url), request));
    }
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);

    if (path === '/api/map') {
      const { live, liveAt } = await (await state(env, 'read')).json() as schedule.State;
      return json({ updated: liveAt, areas: live });
    }
    const area = /^\/api\/(owner\/)?area\/([^/]+)$/.exec(path);
    if (area && HASH.test(area[2]) && request.method === 'GET') {
      const data = await env.MAPS.get(area[2], 'stream');
      if (!data) return json({ error: 'not found' }, 404);
      // Stored compressed, and sent on as it is. A given hash never changes.
      return new Response(data, {
        headers: { 'content-type': 'application/json', 'content-encoding': 'gzip', 'cache-control': 'public, max-age=31536000, immutable' },
        encodeBody: 'manual',
      } as ResponseInit);
    }

    if (path === '/api/admin/history' && request.method === 'GET') {
      if (!await isSiteOwner(request)) return json({ error: 'not allowed' }, 401);
      const { history } = await (await state(env, 'read')).json() as schedule.State;
      return json(history);
    }

    if (!path.startsWith('/api/owner/')) return json({ error: 'not found' }, 404);
    if (!await isOwner(request, env.PUBLISH_KEY)) return json({ error: 'not allowed' }, 401);
    if (area && HASH.test(area[2]) && request.method === 'PUT' && request.body) {
      await env.MAPS.put(area[2], request.body);
      return json({ stored: true });
    }
    const action = path.slice('/api/owner/'.length);
    if (action === 'state' && request.method === 'GET') return state(env, 'read');
    if (['publish', 'pause', 'resume', 'cancel', 'now'].includes(action) && request.method === 'POST') {
      return state(env, action, await request.json());
    }
    return json({ error: 'not found' }, 404);
  },
};
