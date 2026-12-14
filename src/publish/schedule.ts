// What is live, what is waiting and when it goes. Shared by the website and the tests.

/** Area id to the hash of that area's published data. */
export type Areas = Record<string, string>;

export interface State {
  live: Areas;
  liveAt: number | null;
  pending: Areas;
  /** When the waiting areas go live; null when nothing waits or the countdown is paused. */
  goLive: number | null;
  /** The time left, while paused. */
  pausedMs: number | null;
  history: { at: number; areas: string[] }[];
}

export const WAIT = 60 * 60 * 1000;

export const emptyState = (): State => ({ live: {}, liveAt: null, pending: {}, goLive: null, pausedMs: null, history: [] });

function goLive(state: State, ids: string[], at: number): State {
  const moved = ids.filter((id) => id in state.pending);
  if (!moved.length) return state;
  const live = { ...state.live }, pending = { ...state.pending };
  for (const id of moved) { live[id] = pending[id]; delete pending[id]; }
  return tidy({ ...state, live, pending, liveAt: at, history: [{ at, areas: moved }, ...state.history].slice(0, 100) });
}

const tidy = (state: State): State =>
  Object.keys(state.pending).length ? state : { ...state, goLive: null, pausedMs: null };

/** Applies a countdown that has run out. Nothing else needs to be running for changes to go live. */
export const settle = (state: State, now: number): State =>
  state.goLive !== null && now >= state.goLive ? goLive(state, Object.keys(state.pending), state.goLive) : state;

/** Adds areas to what is waiting and restarts the hour. */
export function publish(state: State, areas: Areas, now: number): State {
  const s = settle(state, now);
  const pending = { ...s.pending, ...areas };
  // Putting an area back to what is already live leaves nothing to send.
  for (const [id, hash] of Object.entries(pending)) if (s.live[id] === hash) delete pending[id];
  return tidy({ ...s, pending, goLive: now + WAIT, pausedMs: null });
}

export function pause(state: State, now: number): State {
  const s = settle(state, now);
  return s.goLive === null ? s : { ...s, goLive: null, pausedMs: s.goLive - now };
}

export function resume(state: State, now: number): State {
  const s = settle(state, now);
  return s.pausedMs === null ? s : { ...s, goLive: now + s.pausedMs, pausedMs: null };
}

/** Drops the chosen areas; the countdown carries on from where it was for the rest. */
export function cancel(state: State, ids: string[], now: number): State {
  const s = settle(state, now);
  const pending = { ...s.pending };
  for (const id of ids) delete pending[id];
  return resume(tidy({ ...s, pending }), now);
}

/** Sends the chosen areas at once; the rest keep their countdown. */
export const publishNow = (state: State, ids: string[], now: number): State => goLive(settle(state, now), ids, now);

/** The data an area will have once everything waiting has gone. */
export const coming = (state: State): Areas => ({ ...state.live, ...state.pending });
