// Numbers on the milestone pictures: each picture has a sheet of digits drawn in its own style
// (made by scripts/make-ticket-art.mjs, measurements in digit-sheets.json). The page draws a number by laying
// the digits side by side; nothing here needs a font.
import sheets from './digit-sheets.json' with { type: 'json' };

export type SheetName = 'stations' | 'miles' | 'amber';
type Glyph = { x: number; y: number; w: number; h: number };
type Sheet = { file: string; width: number; height: number; glyphs: Record<string, Glyph>; commaDrop?: number };
const SHEETS = sheets as Record<SheetName, Sheet>;

export interface Placed { sheet: SheetName; key: string; x: number; y: number; w: number; h: number }
export interface Run { width: number; height: number; placed: Placed[] }

const keyOf = (ch: string) => (ch === ',' ? 'comma' : ch === ':' ? 'colon' : ch);

/**
 * Lays out text (digits, a comma or a colon) at the given digit height and gap. The result starts at x = 0 and
 * y = 0 (the top of the digits); a comma hangs a little below the line, as in the lettering.
 */
export function layout(name: SheetName, text: string, height: number, gap: number): Run {
  const sheet = SHEETS[name];
  const k = height / sheet.glyphs['0'].h;
  const placed: Placed[] = [];
  let x = 0;
  for (const ch of text) {
    const key = keyOf(ch), g = sheet.glyphs[key];
    if (!g) continue;
    const w = g.w * k, h = g.h * k;
    const y = key === 'comma' ? height - h + (sheet.commaDrop ?? 0) * k : 0;
    placed.push({ sheet: name, key, x, y, w, h });
    x += w + gap;
  }
  return { width: Math.max(0, x - gap), height, placed };
}

/** The size of a whole word (MILES, KM) made `height` tall. */
export function word(name: SheetName, key: string, height: number): Placed {
  const g = SHEETS[name].glyphs[key];
  return { sheet: name, key, x: 0, y: 0, w: (g.w * height) / g.h, h: height };
}

/** SVG for placed glyphs, moved by (dx, dy). Each glyph is a window onto the sheet picture. */
export function draw(placed: Placed[], dx: number, dy: number, base = 'badges/'): string {
  const f = (n: number) => +n.toFixed(2);
  return placed.map((p) => {
    const s = SHEETS[p.sheet], g = s.glyphs[p.key];
    return `<svg x="${f(dx + p.x)}" y="${f(dy + p.y)}" width="${f(p.w)}" height="${f(p.h)}" viewBox="${g.x} ${g.y} ${g.w} ${g.h}" preserveAspectRatio="none">`
      + `<image href="${base}${s.file}" width="${s.width}" height="${s.height}"/></svg>`;
  }).join('');
}

/** A number centred on (cx, cy) (cy is the middle of the digits), shrunk if it is wider than `maxWidth`. */
export function number(name: SheetName, text: string, cx: number, cy: number, height: number, gap: number, maxWidth = Infinity): string {
  let run = layout(name, text, height, gap);
  if (run.width > maxWidth) run = layout(name, text, height * (maxWidth / run.width), gap * (maxWidth / run.width));
  return draw(run.placed, cx - run.width / 2, cy - run.height / 2);
}

/** The clock time as HH:MM. */
export const clockText = (now: Date) => `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

/** A word (MILES, KM) made `width` wide. */
export function wordByWidth(name: SheetName, key: string, width: number): Placed {
  const g = SHEETS[name].glyphs[key];
  return word(name, key, (g.h * width) / g.w);
}
