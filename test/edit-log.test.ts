import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditLog } from '../src/edit/log.ts';
import { held, lineKey, LineStore, type Held } from '../src/edit/lines.ts';
import type { LonLat } from '../src/import/geo.ts';

const feature = (coords: LonLat[], props: Record<string, unknown> = { k: 'national', s: 'open' }) => ({ properties: props, geometry: { coordinates: coords } });
const A: LonLat[] = [[-3.2, 55.95], [-3.19, 55.951], [-3.18, 55.952]];
const B: LonLat[] = [[-3.2, 55.96], [-3.19, 55.961]];
const C: LonLat[] = [[-3.1, 55.9], [-3.09, 55.91]];
const store = () => new LineStore([feature(A), feature(B), feature(C)]);

test('a line has the same key while its shape is the same, and another when it changes', () => {
  assert.equal(lineKey(A), lineKey(A.map((p) => [...p] as LonLat)));
  assert.notEqual(lineKey(A), lineKey([...A.slice(0, 2), [-3.18, 55.9521]]));
  assert.notEqual(lineKey(A), lineKey([...A].reverse()));
});

test('the store finds the lines in a box', () => {
  const s = store();
  assert.deepEqual(s.near([-3.25, 55.9, -3.15, 55.97]), [0, 1]);
  assert.deepEqual(s.near([-3.11, 55.89, -3.08, 55.92]), [2]);
  assert.deepEqual(s.near([10, 10, 11, 11]), []);
});

test('a deleted line is hidden, and Undo and Redo take it off and put it on', () => {
  const s = store(), log = new EditLog();
  log.record('delete', 'Deleted a line', [s.lines[1]], []);
  assert.deepEqual(log.display(s).hidden, [1]);
  assert.ok(log.canUndo);
  log.undo();
  assert.deepEqual(log.display(s).hidden, []);
  assert.ok(log.canRedo && !log.canUndo);
  log.redo();
  assert.deepEqual(log.display(s).hidden, [1]);
});

test('a new edit throws away what could have been redone', () => {
  const s = store(), log = new EditLog();
  log.record('delete', 'one', [s.lines[0]], []);
  log.undo();
  log.record('delete', 'two', [s.lines[1]], []);
  assert.ok(!log.canRedo);
});

test('any one change can be put back, whatever order it was made in', () => {
  const s = store(), log = new EditLog();
  const first = log.record('delete', 'one', [s.lines[0]], []);
  log.record('delete', 'two', [s.lines[1]], []);
  log.toggle(first.id);
  assert.deepEqual(log.display(s).hidden, [1]);
  log.toggle(first.id);
  assert.deepEqual(log.display(s).hidden, [0, 1]);
});

test('a tidy takes the old line away and draws the new one; deleting the new one later leaves nothing', () => {
  const s = store(), log = new EditLog();
  const shorter = held(s.lines[0].props, A.slice(0, 2));
  log.record('tidy', 'Cut a hook', [s.lines[0]], [shorter]);
  let d = log.display(s);
  assert.deepEqual(d.hidden, [0]);
  assert.deepEqual(d.added.map((l) => l.key), [shorter.key]);
  log.record('delete', 'Deleted a line', [shorter], []);
  d = log.display(s);
  assert.deepEqual(d.hidden, [0]);
  assert.deepEqual(d.added, []);
});

test('notes are saved as JSON and come back the same, with Redo kept', () => {
  const s = store(), log = new EditLog();
  log.record('delete', 'one', [s.lines[0]], []);
  log.record('delete', 'two', [s.lines[1]], []);
  log.undo();
  const again = EditLog.from(JSON.parse(JSON.stringify(log.toJSON())));
  assert.deepEqual(again.display(s).hidden, [0]);
  assert.ok(again.canRedo);
  again.redo();
  assert.deepEqual(again.display(s).hidden, [0, 1]);
  const next = again.record('delete', 'three', [s.lines[2]], []);
  assert.ok(next.id > 2);
});

test('after an update the notes find their lines by shape, and say so when a line has gone', () => {
  const s = store(), log = new EditLog();
  log.record('delete', 'one', [s.lines[2]], []);
  log.record('delete', 'gone', [held({ k: 'national', s: 'open' }, [[1, 1], [2, 2]])], []);
  // The updated file holds the lines in a different order and without the second.
  const updated = new LineStore([feature(C), feature(A)]);
  const d = log.display(updated);
  assert.deepEqual(d.hidden, [0]);
  assert.equal(d.stale.size, 1);
  assert.ok(d.stale.has(2));
});

test('current lines are those showing in the area, with the lines notes put in', () => {
  const s = store(), log = new EditLog();
  const shorter: Held = held(s.lines[0].props, A.slice(0, 2));
  log.record('tidy', 'Cut', [s.lines[0]], [shorter]);
  log.record('delete', 'Deleted', [s.lines[1]], []);
  const now = log.current(s, [-3.25, 55.9, -3.15, 55.97]);
  assert.deepEqual(now.map((l) => l.key), [shorter.key]);
});

test('a suggestion is drawn only round the place it is about, not along the whole of a long line', async () => {
  const { near } = await import('../src/edit/lines.ts');
  const far: LonLat[] = [[-3.2, 55.95], [-3.199, 55.95], [-3.198, 55.95], [-3.1, 55.95], [-3.0, 55.95]];
  const part = near([held({ k: 'national' }, far)], [-3.1995, 55.95], 150);
  assert.equal(part.length, 1);
  assert.ok(part[0].coords.length >= 2 && part[0].coords.length < far.length);
  assert.deepEqual(near([held({ k: 'national' }, far)], [10, 10], 150), []);
});

test('edited lines stay fresh until Save, and a changed line gets a new note', () => {
  const s = store(), log = new EditLog();
  const first = log.record('draw', 'Drew a line', [], [held({ k: 'national', s: 'open' }, [[-3, 55], [-3.01, 55.01]])]);
  assert.equal(log.unsaved, 1);
  assert.equal(log.display(s).fresh.length, 1);
  assert.equal(log.display(s).fresh[0].note, first.id);
  log.save();
  assert.equal(log.unsaved, 0);
  assert.equal(log.display(s).fresh.length, 0);
  assert.equal(log.display(s).added.length, 1);
  const line = log.display(s).added[0];
  const second = log.record('reshape', 'Moved a point', [line], [held(line.props, [[-3, 55], [-3.02, 55.01]])]);
  assert.deepEqual(log.display(s).fresh.map((f) => f.note), [second.id]);
  assert.equal(EditLog.from(JSON.parse(JSON.stringify(log.toJSON()))).saved, first.id);
});
