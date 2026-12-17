// The milestone tickets' pictures with their numbers drawn on (stations on the platform sign, distance on the milepost,
// operators on the station sign with a live clock). Pure text out, so it can be tested and drawn anywhere.
import { distanceText, type Milestone, type Units } from './badges.ts';
import { clockText, draw as drawGlyphs, layout, number, word, wordByWidth } from './digits.ts';

const picture = (name: string) => `<image href="badges/${name}.webp" x="8" y="8" width="224" height="124" preserveAspectRatio="xMidYMin slice"/>`;

/** Where the numbers go on each picture, in the picture's own pixels (w is the picture's width in pixels). */
const SIGN = {
  stations: { w: 1643, cx: 1184.5, cy: 441, h: 56, gap: 6, max: 250, tilt: 1.3 },
  milepost: { w: 1642, cx: 1494, top: 601, h: 36, gap: 3, max: 108, word: 78, wordGap: 14 },
  operators: { w: 1672, cx: 836, cy: 290, h: 36, gap: 6, max: 200, clock: { cx: 836, cy: 365, h: 34, gap: 4, max: 140 } },
};
const OPERATORS_PICTURE_W = SIGN.operators.w;

/** The time on the Operators ticket's clock board, in amber digits (centre x, centre y, digit height, gap, widest, all in ticket units). */
export function clockArt(spec: number[], now: Date): string {
  const [cx, cy, h, gap, max] = spec;
  return number('amber', clockText(now), cx, cy, h, gap, max);
}

/** The ticket picture with its number drawn on: the digits come from sheets in the picture's own style. */
export function milestoneArt(m: Milestone, count: number, units: Units): string {
  if (m.id === 'stations') {
    const s = SIGN.stations, k = 224 / s.w, cx = 8 + s.cx * k, cy = 8 + s.cy * k;
    return picture(m.picture) + `<g transform="rotate(${s.tilt} ${cx.toFixed(2)} ${cy.toFixed(2)})">${number('stations', String(Math.round(count)), cx, cy, s.h * k, s.gap * k, s.max * k)}</g>`;
  }
  if (m.id === 'distance') {
    const s = SIGN.milepost, k = 224 / s.w, { number: figure, unit } = distanceText(count, units);
    const fit = Math.min(1, (s.max * k) / layout('miles', figure, s.h * k, s.gap * k).width);
    const digits = layout('miles', figure, s.h * k * fit, s.gap * k * fit);
    const miles = wordByWidth('miles', 'MILES', s.word * k), label = word('miles', unit, miles.h);
    const cx = 8 + s.cx * k, top = 8 + s.top * k;
    return picture(m.picture) + drawGlyphs(digits.placed, cx - digits.width / 2, top)
      + drawGlyphs([label], cx - label.w / 2, top + digits.height + s.wordGap * k);
  }
  const s = SIGN.operators, k = 224 / OPERATORS_PICTURE_W, c = s.clock;
  const clock = [8 + c.cx * k, 8 + c.cy * k, c.h * k, c.gap * k, c.max * k];
  return picture(count > 0 ? 'operators' : 'operators-empty')
    + number('amber', String(Math.round(count)), 8 + s.cx * k, 8 + s.cy * k, s.h * k, s.gap * k, s.max * k)
    + `<g data-clock="${clock.join(',')}">${clockArt(clock, new Date())}</g>`;
}

