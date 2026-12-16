import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { asUnits, distanceText, milestoneLevel, MILESTONES, operatorsPicture, percentText, PLACES, shownNumber, TOTALS_PICTURES } from '../src/profile/badges.ts';

const find = (id: string) => MILESTONES.find((m) => m.id === id)!;

test('the operators picture changes at 1, 3, 5 and 7', () => {
  const at = [0, 1, 2, 3, 4, 5, 6, 7, 20].map(operatorsPicture);
  assert.deepEqual(at, [
    'operators-blank', 'operators-231', 'operators-231', 'operators-bronze-220', 'operators-bronze-220',
    'operators-silver-802', 'operators-silver-802', 'operators-gold-hst', 'operators-gold-hst',
  ]);
});

test('milestone thresholds are the ones in DESIGN.md', () => {
  const t = (id: string) => [find(id).bronze, find(id).silver, find(id).gold];
  assert.deepEqual(t('stations'), [10, 100, 250]);
  assert.deepEqual(t('distance'), [100, 500, 1000]);
  assert.deepEqual(t('operators'), [3, 5, 7]);
});

test('a milestone shows its level, the next one and the progress to it', () => {
  const stations = find('stations');
  assert.deepEqual(milestoneLevel(stations, 0), { level: 'none', next: ['bronze', 10], percent: 0 });
  assert.equal(milestoneLevel(stations, 5).percent, 50);
  const silver = milestoneLevel(stations, 137);
  assert.equal(silver.level, 'silver');
  assert.deepEqual(silver.next, ['gold', 250]);
  assert.equal(silver.percent, Math.round((37 / 150) * 100));
  assert.deepEqual(milestoneLevel(stations, 250), { level: 'gold', next: null, percent: 100 });
  assert.equal(milestoneLevel(stations, -3).percent, 0);
});

test('the number written on a ticket is the level reached, or the first one to aim for', () => {
  const miles = find('distance');
  assert.equal(shownNumber(miles, 'none'), 100);
  assert.equal(shownNumber(miles, 'silver'), 500);
});

test('distance is stored in miles and shown in either unit', () => {
  assert.deepEqual(distanceText(0, 'miles'), { number: '0', unit: 'MILES' });
  assert.deepEqual(distanceText(842, 'miles'), { number: '842', unit: 'MILES' });
  assert.deepEqual(distanceText(842, 'km'), { number: '1,355', unit: 'KM' });
  assert.equal(asUnits('km'), 'km');
  assert.equal(asUnits(undefined), 'miles');
  assert.equal(asUnits('furlongs'), 'miles');
});

test('percentages show one decimal place and cope with no total', () => {
  assert.equal(percentText(0, 0), '0.0%');
  assert.equal(percentText(137, 2800), '4.9%');
});

test('the badge list has unique ids, names and unlock text, and every picture exists', () => {
  const ids = [...PLACES.map((p) => p.id), ...MILESTONES.map((m) => m.id)];
  assert.equal(new Set(ids).size, ids.length);
  for (const p of PLACES) {
    assert.ok(p.name && p.unlock, `${p.id} needs a name and unlock text`);
  }
  for (const name of [...PLACES.map((p) => p.picture), ...MILESTONES.map((m) => m.picture), ...TOTALS_PICTURES]) {
    assert.ok(existsSync(`reference/badges/${name}.png`), `reference/badges/${name}.png is missing`);
  }
});

test('the small WebP pictures exist and are well under 200 KB each', () => {
  for (const name of [...PLACES.map((p) => p.picture), ...MILESTONES.map((m) => m.picture), ...TOTALS_PICTURES]) {
    const file = `web/site/badges/${name}.webp`;
    assert.ok(existsSync(file), `${file} is missing: run node scripts/make-badge-pictures.mjs`);
    assert.ok(statSync(file).size < 200 * 1024, `${file} is too big`);
  }
});

test('Top to Bottom is a place badge: visit both Thurso and Penzance', () => {
  const t = PLACES.find((p) => p.id === 'top-to-bottom')!;
  assert.ok(t);
  assert.equal(t.picture, 'top-to-bottom');
  assert.match(t.unlock, /Thurso/);
  assert.match(t.unlock, /Penzance/);
});
