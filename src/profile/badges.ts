// What the profile page works out from a person's counts: totals, milestone levels and
// the operators picture. Pure, so it is tested without a browser.
import data from './badges.json' with { type: 'json' };

export type Units = 'miles' | 'km';
export type Level = 'none' | 'bronze' | 'silver' | 'gold';

export interface Milestone { id: string; title: string; picture: string; unit: string; bronze: number; silver: number; gold: number }
export interface Place { id: string; name: string; picture: string; unlock: string; section: string; also?: string[]; requires?: string[]; flag?: string; placeholder?: boolean }

export const MILESTONES = data.milestones as Milestone[];
export const PLACES = data.places as Place[];
/** The groups the place tickets are shown in, in this order. */
export const SECTIONS = ['Special badges', 'Scotland', 'England', 'Wales', 'Northern Ireland', 'Ireland', 'Capitals', 'Countries', 'Narrow gauge'] as const;

/** The one picture shared by every ticket that has no finished picture yet (web/site/badges/placeholder.webp). */
export const PLACEHOLDER = 'placeholder';

/** The picture file a place ticket shows. */
// A country ticket always has its own picture file (the shared placeholder with the flag drawn on, until the owner's picture is in).
export const pictureOf = (p: Place) => (p.placeholder && !p.flag ? PLACEHOLDER : p.picture);

/**
 * The places in one group. A country's own ticket (its flag) comes first in its nation's group; the rest are in alphabetical order.
 * A ticket may also be listed in other groups (a capital shows in Capitals as well as in its nation).
 */
export const placesIn = (section: string) => PLACES
  .filter((p) => p.section === section || (p.also ?? []).includes(section))
  .sort((a, b) => Number(isOwnCountry(b, section)) - Number(isOwnCountry(a, section)) || a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }));
const isOwnCountry = (p: Place, section: string) => p.id.startsWith('country-') && p.section === section && !section.startsWith('Countries');

export const TOTALS_PICTURES = data.totalsPictures as string[];

export const KM_PER_MILE = 1.609344;

/** Which medal a count has earned, the next one to aim for and how far along to it (0 to 100). */
export function milestoneLevel(m: Milestone, count: number) {
  const level: Level = count >= m.gold ? 'gold' : count >= m.silver ? 'silver' : count >= m.bronze ? 'bronze' : 'none';
  const next = level === 'gold' ? null : ({ none: ['bronze', m.bronze], bronze: ['silver', m.silver], silver: ['gold', m.gold] } as const)[level];
  const from = level === 'none' ? 0 : ({ bronze: m.bronze, silver: m.silver, gold: m.gold })[level];
  const percent = next ? Math.max(0, Math.min(100, Math.round(((count - from) / (next[1] - from)) * 100))) : 100;
  return { level, next, percent };
}

/** The number written on a milestone picture: the level reached, or the first one to aim for. */
export const shownNumber = (m: Milestone, level: Level) => ({ none: m.bronze, bronze: m.bronze, silver: m.silver, gold: m.gold })[level];

/** Operators used picture. 0 blank; 1 to 2 no medal; 3 to 4 bronze; 5 to 6 silver; 7 or more gold (owner, 15 December 2026). */
export function operatorsPicture(count: number): string {
  if (count >= 7) return 'operators-gold-hst';
  if (count >= 5) return 'operators-silver-802';
  if (count >= 3) return 'operators-bronze-220';
  if (count >= 1) return 'operators-231';
  return 'operators-blank';
}

/** Distance as shown: the stored figure is in miles. */
export function distanceText(miles: number, units: Units): { number: string; unit: string } {
  const value = units === 'km' ? miles * KM_PER_MILE : miles;
  return { number: Math.round(value).toLocaleString('en-GB'), unit: units === 'km' ? 'KM' : 'MILES' };
}

export const percentText = (done: number, of: number) => (of > 0 ? `${(Math.round((done / of) * 1000) / 10).toFixed(1)}%` : '0.0%');

export const asUnits = (value: unknown): Units => (value === 'km' ? 'km' : 'miles');

/** Whether a ticket is earned: visited directly, or (like London) every ticket it requires is earned. */
export const isEarned = (p: Place, earned: ReadonlySet<string>): boolean =>
  earned.has(p.id) || (!!p.requires?.length && p.requires.every((id) => earned.has(id)));
