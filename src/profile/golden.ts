// The Golden Ticket (owner, 16 December 2026): its level is the LOWEST of the three main medals (stations, distance,
// operators), and its picture is put together from three strips, one per stand, each cut from the whole-scene picture
// that matches that stand's medal. Pure, so it is tested without a browser.
import data from './badges.json' with { type: 'json' };
import { MILESTONES, milestoneLevel, type Level } from './badges.ts';
import extras from './golden-extras.json' with { type: 'json' };

export interface GoldenConfig {
  id: string;
  scenePicture: string;
  scenes: number;
  /** The soft seam between strips, as a fraction of the picture width. */
  blend: number;
  /** The clock centre as a fraction of the picture width and height, and its radius as a fraction of the width. */
  clock: { x: number; y: number; radius: number };
  note: string;
}

export const GOLDEN = data.goldenTicket as GoldenConfig;

/** The three stands, left to right, in the order the tickets show on the website. */
export const STANDS = ['stations', 'distance', 'operators'] as const;
export type Stand = (typeof STANDS)[number];
export type Counts = Record<Stand, number>;
export type StandLevels = Record<Stand, Level> & { ticket: Level };

const RANK: Record<Level, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

/** The lowest of some levels: the Golden Ticket can never be higher than its weakest medal. */
export const lowestLevel = (levels: readonly Level[]): Level => levels.reduce((low, l) => (RANK[l] < RANK[low] ? l : low), 'gold' as Level);

/** Each medal's level from the three counts, and the ticket's own level (the lowest of the three). */
export function goldenLevels(counts: Counts): StandLevels {
  const level = (id: Stand) => milestoneLevel(MILESTONES.find((m) => m.id === id)!, counts[id]).level;
  const levels = { stations: level('stations'), distance: level('distance'), operators: level('operators') };
  return { ...levels, ticket: lowestLevel(STANDS.map((s) => levels[s])) };
}

/** Whole-scene picture numbers: 1 empty stands, 2 bronze, 3 silver, 4 gold. */
export const SCENE_OF: Record<Level, number> = { none: 1, bronze: 2, silver: 3, gold: 4 };

/** The scene each strip (left, middle, right) is cut from: the one for that stand's own medal. */
export function goldenScenes(levels: StandLevels): [number, number, number] {
  return [SCENE_OF[levels.stations], SCENE_OF[levels.distance], SCENE_OF[levels.operators]];
}

/**
 * The extras that appear in the picture as the TICKET levels up (owner, 2026-12-16): the unicorn and the Highland coos at silver,
 * the haggis and the Black 5 train at gold, and they stay once they have appeared. Each is a small see-through picture (made by
 * scripts/make-golden-extras.mjs) drawn over the assembled scenes; x, y, w and h are fractions of the picture's width.
 */
export interface GoldenExtra { name: string; from: Level; file: string; x: number; y: number; w: number; h: number }
export const EXTRAS = extras as GoldenExtra[];
export const goldenExtras = (ticket: Level): GoldenExtra[] => EXTRAS.filter((e) => RANK[ticket] >= RANK[e.from]);

/** The picture file name (without .webp) of a scene. */
export const sceneName = (n: number) => `${GOLDEN.scenePicture}${n}`;

/** Where the two seams between the three equal strips are, in pixels, and where each soft blend starts and ends. */
export function seams(width: number, blend = GOLDEN.blend) {
  const half = Math.max(1, width * blend) / 2;
  return [1, 2].map((i) => ({ at: (width * i) / 3, start: (width * i) / 3 - half, end: (width * i) / 3 + half }));
}

/** The angles, in degrees clockwise from 12 o'clock, of the clock's hour and minute hands at a time. */
export function clockAngles(when: Date) {
  const h = when.getHours() % 12;
  const m = when.getMinutes();
  const s = when.getSeconds();
  return { hour: (h + m / 60) * 30, minute: (m + s / 60) * 6 };
}

/** Example counts for trying the page (?golden=none|bronze|silver|gold|mixed|random). Anything else is not an example. */
export function exampleCounts(name: string, random: () => number = Math.random): Counts | null {
  const at = (key: 'bronze' | 'silver' | 'gold'): Counts => ({
    stations: MILESTONES.find((m) => m.id === 'stations')![key],
    distance: MILESTONES.find((m) => m.id === 'distance')![key],
    operators: MILESTONES.find((m) => m.id === 'operators')![key],
  });
  if (name === 'none') return { stations: 0, distance: 0, operators: 0 };
  if (name === 'bronze' || name === 'silver' || name === 'gold') return at(name);
  if (name === 'mixed') return { stations: at('gold').stations, distance: at('silver').distance, operators: at('bronze').operators };
  if (name === 'random') {
    // Each medal gets a level of its own, none to gold, so every combination can turn up on reload.
    const pick = (id: 'stations' | 'distance' | 'operators') => {
      const m = MILESTONES.find((x) => x.id === id)!;
      return [0, m.bronze, m.silver, m.gold][Math.min(3, Math.floor(random() * 4))];
    };
    return { stations: pick('stations'), distance: pick('distance'), operators: pick('operators') };
  }
  return null;
}

/** Progress to the ticket's next level: how many of the three medals are already at or above it. Null once the ticket is gold. */
export function goldenProgress(levels: StandLevels): { next: Level; have: number; percent: number } | null {
  const order: Level[] = ['none', 'bronze', 'silver', 'gold'];
  const next = order[RANK[levels.ticket] + 1];
  if (!next) return null;
  const have = STANDS.filter((s) => RANK[levels[s]] >= RANK[next]).length;
  return { next, have, percent: Math.round((have / STANDS.length) * 100) };
}
