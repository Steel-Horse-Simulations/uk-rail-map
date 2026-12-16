// The lines held in memory for editing: a key for each, and a grid to find the ones in a box.
import { metres, type LonLat } from '../import/geo.ts';

/** One line as it is edited: its properties (kind, state and so on) and its points. */
export interface Held { key: string; props: Record<string, unknown>; coords: LonLat[] }

/** The box dragged on the map: west, south, east, north. */
export type Box = [number, number, number, number];

/**
 * A name for a line that stays the same while its shape does. Edits are kept
 * as notes about lines by this key, so they still find their line after the
 * imported map is updated, and say so if the line has gone.
 */
export function lineKey(coords: readonly LonLat[]): string {
  let h = 0x811c9dc5;
  for (const [x, y] of coords) {
    for (const v of [Math.round(x * 1e6), Math.round(y * 1e6)]) {
      h = Math.imul(h ^ (v & 0xffff), 0x01000193);
      h = Math.imul(h ^ ((v >> 16) & 0xffff), 0x01000193);
    }
  }
  return `${coords.length.toString(36)}-${(h >>> 0).toString(36)}`;
}

export const held = (props: Record<string, unknown>, coords: LonLat[]): Held => ({ key: lineKey(coords), props, coords });

export const boxOf = (coords: readonly LonLat[]): Box => {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const [x, y] of coords) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; }
  return [w, s, e, n];
};
export const overlaps = (a: Box, b: Box) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
export const inside = (coords: readonly LonLat[], box: Box) =>
  coords.every(([x, y]) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]);

const CELL = 0.1;
const cellsOf = (box: Box) => {
  const out: string[] = [];
  for (let x = Math.floor(box[0] / CELL); x <= Math.floor(box[2] / CELL); x++) {
    for (let y = Math.floor(box[1] / CELL); y <= Math.floor(box[3] / CELL); y++) out.push(`${x},${y}`);
  }
  return out;
};

/** The imported lines, in file order (the same order the map's `ix` property counts). */
export class LineStore {
  readonly lines: Held[];
  private readonly boxes: Box[];
  private readonly cells = new Map<string, number[]>();
  /** The index of each key; a key shared by two identical lines points to the first. */
  readonly byKey = new Map<string, number>();

  constructor(features: { properties: Record<string, unknown> | null; geometry: { coordinates: unknown } }[]) {
    this.lines = features.map((f) => held(f.properties ?? {}, f.geometry.coordinates as LonLat[]));
    this.boxes = this.lines.map((l) => boxOf(l.coords));
    this.lines.forEach((l, i) => {
      if (!this.byKey.has(l.key)) this.byKey.set(l.key, i);
      for (const c of cellsOf(this.boxes[i])) {
        const cell = this.cells.get(c);
        if (cell) cell.push(i); else this.cells.set(c, [i]);
      }
    });
  }

  /** Indexes of the lines whose own box meets `box`. */
  near(box: Box): number[] {
    const seen = new Set<number>();
    for (const c of cellsOf(box)) for (const i of this.cells.get(c) ?? []) if (overlaps(this.boxes[i], box)) seen.add(i);
    return [...seen].sort((a, b) => a - b);
  }
}

/**
 * The part of each line within `radius` metres of `centre`, with one point
 * beyond on each side so that it runs on to the edge. A suggestion is drawn this
 * way, so that a hook is shown as a hook and not as the whole line it sits on.
 */
export function near(lines: Held[], centre: LonLat, radius: number): Held[] {
  const out: Held[] = [];
  for (const line of lines) {
    const c = line.coords;
    const close = c.map((p) => metres(p, centre) <= radius);
    let run: LonLat[] = [];
    const flush = () => { if (run.length > 1) out.push({ ...line, coords: run }); run = []; };
    c.forEach((p, i) => {
      if (close[i] || close[i - 1] || close[i + 1]) run.push(p); else flush();
    });
    flush();
  }
  return out;
}
