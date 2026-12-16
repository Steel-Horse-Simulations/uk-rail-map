import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutHook, suggest } from '../src/edit/tidy.ts';
import { EditLog } from '../src/edit/log.ts';
import { held, LineStore } from '../src/edit/lines.ts';
import { metres, type LonLat } from '../src/import/geo.ts';

const open = (coords: LonLat[]) => held({ k: 'national', s: 'open' }, coords);
const east = (p: LonLat, m: number): LonLat => [p[0] + m / (111320 * Math.cos((p[1] * Math.PI) / 180)), p[1]];
const north = (p: LonLat, m: number): LonLat => [p[0], p[1] + m / 111320];

const O: LonLat = [-3.2, 55.95];

test('a hook at the end of a line is found and cut at its turn', () => {
  const turn = east(O, 500);
  const hooked: LonLat[] = [O, turn, north(east(turn, -20), 20)];
  const cut = cutHook(hooked);
  assert.ok(cut);
  assert.deepEqual(cut.keep, [O, turn]);
  assert.ok(cut.length > 20 && cut.length < 40);
});

test('a line that bends gently, or whose bend is far from its end, has no hook', () => {
  assert.equal(cutHook([O, east(O, 300), north(east(O, 600), 100)]), null);
  const far: LonLat[] = [O, east(O, 500), east(O, 400), east(O, 300), east(O, 200)];
  assert.equal(cutHook(far), null);
});

test('Tidy suggests cutting a hook, and nothing once it is cut', () => {
  const turn = east(O, 500);
  const line = open([O, turn, north(east(turn, -20), 20)]);
  const found = suggest([line]);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, 'hook');
  assert.deepEqual(found[0].after[0].coords, [O, turn]);
  assert.equal(suggest([found[0].after[0]]).length, 0);
});

test('Tidy brings a line end a few metres short of another line onto it', () => {
  const main = open([O, east(O, 800)]);
  const branch = open([north(east(O, 400), 300), north(east(O, 400), 9)]);
  const found = suggest([main, branch]);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, 'gap');
  const [moved, reshaped] = found[0].after;
  assert.ok(metres(moved.coords.at(-1)!, east(O, 400)) < 0.5); // lands on the main line
  assert.equal(reshaped.coords.length, 3); // and the main line has the new point
  assert.equal(found[0].before.length, 2);
});

test('a gap of more than 15 m is left alone', () => {
  const main = open([O, east(O, 400), east(O, 800)]);
  const branch = open([north(east(O, 400), 300), north(east(O, 400), 30)]);
  assert.equal(suggest([main, branch]).length, 0);
});

test('ends that touch within a couple of metres are made to share a point, by the import\'s own join', () => {
  const main = open([O, east(O, 800)]);
  const branch = open([north(east(O, 300), 300), north(east(O, 300), 1)]);
  const found = suggest([main, branch]);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, 'touch');
  assert.equal(found[0].before.length, 2);
  const joined = found[0].after.find((l) => l.coords.length === 3);
  assert.ok(joined, 'the main line gets a vertex where the branch ends');
});

test('accepting a suggestion lays it over the map, and the next look has nothing left to offer', () => {
  const turn = east(O, 500);
  const line = open([O, turn, north(east(turn, -20), 20)]);
  const store = new LineStore([{ properties: line.props, geometry: { coordinates: line.coords } }]);
  const log = new EditLog();
  const [s] = suggest(log.current(store, [-4, 55, -3, 56]));
  log.record('tidy', s.label, s.before, s.after);
  assert.deepEqual(log.display(store).hidden, [0]);
  assert.equal(suggest(log.current(store, [-4, 55, -3, 56])).length, 0);
  log.undo();
  assert.equal(suggest(log.current(store, [-4, 55, -3, 56])).length, 1);
});

test('lines of different states are not joined to each other', () => {
  const main = held({ k: 'national', s: 'removed' }, [O, east(O, 800)]);
  const branch = open([north(east(O, 400), 300), north(east(O, 400), 9)]);
  assert.equal(suggest([main, branch]).length, 0);
});
