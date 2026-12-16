// Drawing and reshaping lines: the pure parts (no map, no window), so they can be tested.
// Each function returns new point lists and never changes the one it is given.
import { metres, type LonLat } from '../import/geo.ts';
import { held, type Held } from './lines.ts';
import { nearest } from './tidy.ts';

/** What a new line is until its kind and state can be set (that comes with a later slice). */
export const NEW_LINE_PROPS = { k: 'national', s: 'open' } as const;

/** A point on an existing line that a new or dragged point jumps to, and which line it belongs to. */
export interface Snap { point: LonLat; key: string; index: number }

/**
 * The line end or point of an existing line nearest to `at`, if one is within `radius` metres.
 * Line ends win over points in the middle of a line when they are about as close (within a metre),
 * so that a new line meets the end of an old one and not a point just beside it.
 */
export function snapTo(at: LonLat, lines: readonly Held[], radius: number, skipKey?: string): Snap | null {
  let best = null as (Snap & { d: number; end: boolean }) | null;
  for (const line of lines) {
    if (line.key === skipKey) continue;
    const last = line.coords.length - 1;
    for (let index = 0; index <= last; index++) {
      const p = line.coords[index];
      const d = metres(at, p);
      if (d > radius) continue;
      const end = index === 0 || index === last;
      if (!best || d < best.d - 1 || (Math.abs(d - best.d) <= 1 && end && !best.end)) best = { point: p, key: line.key, index, d, end };
    }
  }
  return best ? { point: best.point, key: best.key, index: best.index } : null;
}

/** The position of the point of `coords` within `radius` metres of `at` (the nearest one), or -1. */
export function pointAt(coords: readonly LonLat[], at: LonLat, radius: number): number {
  let best = -1, bestD = radius;
  coords.forEach((p, i) => {
    const d = metres(at, p);
    if (d <= bestD) { best = i; bestD = d; }
  });
  return best;
}

/** The line with point `index` moved to `to`. */
export function movePoint(coords: readonly LonLat[], index: number, to: LonLat): LonLat[] {
  if (index < 0 || index >= coords.length) return [...coords];
  return coords.map((p, i) => (i === index ? to : p));
}

/**
 * The line with a new point on it where `at` is nearest, or null if the line is too short to have a
 * segment or `at` is not within `reach` metres of it. A point on top of an existing point is not added.
 */
export function addPoint(coords: readonly LonLat[], at: LonLat, reach: number): { coords: LonLat[]; index: number } | null {
  const hit = nearest(at, [...coords]);
  if (!hit || hit.metres > reach) return null;
  const index = hit.after + 1;
  if (metres(hit.point, coords[hit.after]) < 0.5 || metres(hit.point, coords[index]) < 0.5) return null;
  return { coords: [...coords.slice(0, index), hit.point, ...coords.slice(index)], index };
}

/** The line without point `index`, or null if that would leave less than two points. */
export function removePoint(coords: readonly LonLat[], index: number): LonLat[] | null {
  if (coords.length <= 2 || index < 0 || index >= coords.length) return null;
  return coords.filter((_, i) => i !== index);
}

/** The line cut in two at point `index` (the point belongs to both), or null if it is an end. */
export function splitAt(coords: readonly LonLat[], index: number): [LonLat[], LonLat[]] | null {
  if (index <= 0 || index >= coords.length - 1) return null;
  return [coords.slice(0, index + 1) as LonLat[], coords.slice(index) as LonLat[]];
}

/** The points of a line being drawn, with doubled-up points (from a double-click) dropped. */
export function cleanDrawn(points: readonly LonLat[]): LonLat[] {
  const out: LonLat[] = [];
  for (const p of points) if (!out.length || metres(out[out.length - 1], p) >= 0.5) out.push(p);
  return out;
}

/** A new line, or null if it has less than two different points. */
export function newLine(points: readonly LonLat[], props: Record<string, unknown> = NEW_LINE_PROPS): Held | null {
  const coords = cleanDrawn(points);
  return coords.length < 2 ? null : held({ ...props }, coords);
}

/** The line with different points (and so a different key), or null if nothing changed. */
export function reshaped(line: Held, coords: LonLat[]): Held | null {
  if (coords.length === line.coords.length && coords.every((p, i) => p[0] === line.coords[i][0] && p[1] === line.coords[i][1])) return null;
  return held(line.props, coords);
}
