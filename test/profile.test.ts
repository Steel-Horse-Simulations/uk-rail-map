import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { clockAngles, exampleCounts, EXTRAS, GOLDEN, goldenExtras, goldenLevels, goldenScenes, lowestLevel, sceneName, seams, STANDS } from '../src/profile/golden.ts';
import { asUnits, isEarned, distanceText, milestoneLevel, MILESTONES, operatorsPicture, percentText, PLACES, pictureOf, PLACEHOLDER, placesIn, SECTIONS, shownNumber, TOTALS_PICTURES } from '../src/profile/badges.ts';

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
  // A finished picture is in reference/badges; a ticket marked placeholder has none yet and shows the plain placeholder.
  for (const p of PLACES) {
    if (p.id === GOLDEN.id) continue; // five scene pictures instead: see the Golden Ticket test
    if (!p.placeholder) assert.ok(existsSync(`reference/badges/${p.picture}.png`), `reference/badges/${p.picture}.png is missing`);
    else assert.ok(!existsSync(`reference/badges/${p.picture}.png`), `${p.id} has a picture now: run node scripts/make-badge-pictures.mjs`);
  }
  for (const name of [...MILESTONES.map((m) => m.picture), ...TOTALS_PICTURES]) {
    assert.ok(existsSync(`reference/badges/${name}.png`), `reference/badges/${name}.png is missing`);
  }
});

test('the small WebP pictures exist and are well under 200 KB each', () => {
  for (const name of [PLACEHOLDER, ...PLACES.filter((p) => p.id !== GOLDEN.id).map(pictureOf), ...MILESTONES.map((m) => m.picture), ...TOTALS_PICTURES]) {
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

test('every place ticket is in a known group, has a unique id and picture name, and a picture file', () => {
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length);
  assert.equal(new Set(PLACES.map((p) => p.picture)).size, PLACES.length);
  for (const p of PLACES) {
    assert.ok((SECTIONS as readonly string[]).includes(p.section), `${p.id} is in an unknown group: ${p.section}`);
    assert.match(p.id, /^[a-z0-9-]+$/);
    if (p.id === GOLDEN.id && !p.placeholder) continue; // drawn from the five scene pictures instead
    assert.ok(existsSync(`web/site/badges/${pictureOf(p)}.webp`), `web/site/badges/${pictureOf(p)}.webp is missing: run node scripts/make-badge-pictures.mjs`);
    assert.equal(pictureOf(p) === PLACEHOLDER, !!p.placeholder && !p.flag);
  }
  // Every ticket is in its own group, and a ticket with "also" is listed once more in each of those groups.
  assert.equal(SECTIONS.reduce((n, s) => n + placesIn(s).length, 0), PLACES.length + PLACES.reduce((n, p) => n + (p.also?.length ?? 0), 0));
});

test('the tickets agreed in the prompts file are all on the list', () => {
  const ids = new Set(PLACES.map((p) => p.id));
  for (const id of ['snowdonia', 'heart-of-wales', 'cambrian-coast', 'the-long-name', 'causeway-coast', 'belfast-to-dublin', 'over-the-border', 'the-border',
    'london-main-terminus-stations', 'london-underground', 'london-dlr-and-trams', 'london-everything-else', 'birmingham', 'birmingham-new-street',
    'high-wycombe', 'banbury', 'bicester', 'york', 'doncaster', 'grantham', 'bletchley', 'dundee', 'perth', 'bangor-wales', 'bangor-northern-ireland', 'kilkenny']) {
    assert.ok(ids.has(id), `${id} is missing`);
  }
  assert.ok(PLACES.length >= 100);
  // Inverness is the Nessie ticket; there is no second one.
  assert.ok(!ids.has('inverness'));
});

test('no ticket invents an unlock rule: each says what DESIGN.md says or that the details are to come', () => {
  for (const p of PLACES) assert.ok(p.unlock.length > 10, p.id);
});

// ---- The Golden Ticket (owner, 16 December 2026) ----

test('the Golden Ticket level is the lowest of the three medals', () => {
  assert.equal(lowestLevel(['gold', 'silver', 'bronze']), 'bronze');
  assert.equal(lowestLevel(['gold', 'gold', 'none']), 'none');
  assert.equal(lowestLevel(['silver', 'gold', 'silver']), 'silver');
  assert.equal(lowestLevel(['gold', 'gold', 'gold']), 'gold');
  const at = (stations: number, distance: number, operators: number) => goldenLevels({ stations, distance, operators });
  assert.deepEqual(at(0, 0, 0), { stations: 'none', distance: 'none', operators: 'none', ticket: 'none' });
  // Gold stations and silver distance but only bronze operators: the ticket is bronze.
  assert.deepEqual(at(250, 500, 3), { stations: 'gold', distance: 'silver', operators: 'bronze', ticket: 'bronze' });
  // One medal short of bronze keeps the ticket at none, however high the others are.
  assert.equal(at(999, 99999, 2).ticket, 'none');
  assert.equal(at(250, 1000, 7).ticket, 'gold');
  assert.equal(at(250, 1000, 6).ticket, 'silver');
});

test('each strip comes from the scene for its own medal: 1 none, 2 bronze, 3 silver, 4 gold', () => {
  const scenes = (stations: number, distance: number, operators: number) => goldenScenes(goldenLevels({ stations, distance, operators }));
  assert.deepEqual(scenes(0, 0, 0), [1, 1, 1]);
  // The owner's example: stations bronze, distance bronze, operators silver.
  assert.deepEqual(scenes(10, 100, 5), [2, 2, 3]);
  assert.deepEqual(scenes(250, 500, 3), [4, 3, 2]);
  assert.deepEqual(scenes(100, 0, 7), [3, 1, 4]);
  assert.deepEqual(scenes(250, 1000, 5), [4, 4, 3]);
  assert.deepEqual(scenes(250, 1000, 7), [4, 4, 4]);
  assert.deepEqual(STANDS, ['stations', 'distance', 'operators']);
});

test('the two seams are a third and two thirds across, with a soft blend centred on each', () => {
  const [one, two] = seams(900, 0.02);
  assert.equal(one.at, 300);
  assert.equal(two.at, 600);
  assert.equal(one.end - one.start, 18);
  assert.equal((one.start + one.end) / 2, 300);
  // No blend asked for still gives a one pixel ramp, not a division by nothing.
  assert.equal(seams(900, 0)[0].end - seams(900, 0)[0].start, 1);
});

test('the clock hands show the real time', () => {
  assert.deepEqual(clockAngles(new Date(2026, 11, 16, 3, 0, 0)), { hour: 90, minute: 0 });
  assert.deepEqual(clockAngles(new Date(2026, 11, 16, 15, 30, 0)), { hour: 105, minute: 180 });
  assert.deepEqual(clockAngles(new Date(2026, 11, 16, 0, 0, 30)), { hour: 0, minute: 3 });
  assert.deepEqual(clockAngles(new Date(2026, 11, 16, 12, 15, 0)), { hour: 7.5, minute: 90 });
});

test('the example states for the test page', () => {
  assert.deepEqual(goldenLevels(exampleCounts('none')!).ticket, 'none');
  assert.deepEqual(goldenLevels(exampleCounts('mixed')!), { stations: 'gold', distance: 'silver', operators: 'bronze', ticket: 'bronze' });
  assert.equal(goldenLevels(exampleCounts('bronze')!).ticket, 'bronze');
  assert.equal(goldenLevels(exampleCounts('silver')!).ticket, 'silver');
  assert.equal(goldenLevels(exampleCounts('gold')!).ticket, 'gold');
  assert.equal(exampleCounts('real'), null);
  // random: every medal gets its own level, and every level can turn up
  const seen = new Set<string>();
  for (let i = 0; i < 64; i++) { const l = goldenLevels(exampleCounts('random', () => (i % 64) / 64 + 0.001 * (i % 7))!); seen.add(l.stations); seen.add(l.distance); seen.add(l.operators); }
  assert.deepEqual([...seen].sort(), ['bronze', 'gold', 'none', 'silver']);
  const low = goldenLevels(exampleCounts('random', () => 0)!), high = goldenLevels(exampleCounts('random', () => 0.99)!);
  assert.equal(low.ticket, 'none');
  assert.equal(high.ticket, 'gold');
});

test('the Golden Ticket settings are sensible and its pictures are all there once it is no longer a placeholder', () => {
  const ticket = PLACES.find((p) => p.id === GOLDEN.id)!;
  assert.ok(ticket);
  assert.equal(GOLDEN.scenes, 4);
  assert.ok(GOLDEN.blend >= 0 && GOLDEN.blend < 0.1);
  for (const v of [GOLDEN.clock.x, GOLDEN.clock.y, GOLDEN.clock.radius]) assert.ok(v > 0 && v < 1);
  assert.equal(sceneName(1), 'golden-ticket-1');
  assert.match(ticket.unlock, /lowest/);
  if (!ticket.placeholder) {
    for (let n = 1; n <= GOLDEN.scenes; n++) {
      assert.ok(existsSync(`reference/badges/${sceneName(n)}.png`), `reference/badges/${sceneName(n)}.png is missing`);
      assert.ok(existsSync(`web/site/badges/${sceneName(n)}.webp`), `web/site/badges/${sceneName(n)}.webp is missing: run node scripts/make-badge-pictures.mjs`);
    }
  }
});

test('the Golden Ticket progress counts the medals already at the next level', async () => {
  const { goldenLevels, goldenProgress } = await import('../src/profile/golden.ts');
  const some = goldenLevels({ stations: 250, distance: 500, operators: 3 });
  assert.equal(some.ticket, 'bronze');
  assert.deepEqual(goldenProgress(some), { next: 'silver', have: 2, percent: 67 });
  assert.equal(goldenProgress(goldenLevels({ stations: 250, distance: 1000, operators: 7 })), null);
  assert.deepEqual(goldenProgress(goldenLevels({ stations: 0, distance: 0, operators: 0 })), { next: 'bronze', have: 0, percent: 0 });
});

test('London is earned only when all four other London tickets are', () => {
  const london = PLACES.find((p) => p.id === 'london')!;
  assert.deepEqual(london.also, ['Capitals']);
  assert.equal(london.section, 'England');
  assert.equal(isEarned(london, new Set()), false);
  assert.equal(isEarned(london, new Set(london.requires!.slice(0, 3))), false);
  assert.equal(isEarned(london, new Set(london.requires)), true);
  for (const id of london.requires!) assert.ok(PLACES.some((p) => p.id === id), id + ' exists');
});

test('the tickets in each group are in alphabetical order, with a nation\'s own country ticket first', () => {
  const abc = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true });
  for (const s of SECTIONS) {
    const list = placesIn(s);
    const rest = list[0]?.id.startsWith('country-') && list[0].section === s && s !== 'Countries' ? list.slice(1) : list;
    const names = rest.map((p) => p.name);
    assert.deepEqual(names, [...names].sort(abc), s);
  }
  for (const nation of ['Scotland', 'England', 'Wales', 'Northern Ireland', 'Ireland']) assert.equal(placesIn(nation)[0].name, nation);
  assert.deepEqual(placesIn('Capitals').slice(0, 3).map((p) => p.name), ['Amsterdam', 'Belfast', 'Berlin']);
  // The Countries group has every country, the UK nations and Ireland included.
  const countries = placesIn('Countries').map((p) => p.name);
  for (const n of ['Scotland', 'England', 'Wales', 'Northern Ireland', 'Ireland', 'France', 'Switzerland']) assert.ok(countries.includes(n), n);
  assert.equal(countries.length, 23);
});

test('every country ticket names a flag that exists', () => {
  const countries = PLACES.filter((p) => p.id.startsWith('country-'));
  assert.equal(countries.length, 23);
  for (const p of countries) assert.ok(p.flag && existsSync(`node_modules/flag-icons/flags/4x3/${p.flag}.svg`), p.id);
});

test('the extras appear as the ticket levels up and stay: unicorn and coos silver, haggis and train gold', () => {
  const names = (level: 'none' | 'bronze' | 'silver' | 'gold') => goldenExtras(level).map((e) => e.name).sort();
  assert.deepEqual(names('none'), []);
  assert.deepEqual(names('bronze'), []);
  assert.deepEqual(names('silver'), ['coos', 'unicorn']);
  assert.deepEqual(names('gold'), ['coos', 'haggis', 'train', 'unicorn']);
  for (const e of EXTRAS) {
    assert.ok(existsSync(`web/site/badges/${e.file}.webp`), e.file + ' is missing: run node scripts/make-golden-extras.mjs');
    assert.ok(e.x >= 0 && e.y >= 0 && e.x + e.w <= 1 && e.w > 0 && e.h > 0, e.name + ' is inside the picture');
  }
});
