import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditLog } from '../src/edit/log.ts';
import { held, LineStore } from '../src/edit/lines.ts';
import { metres, type LonLat } from '../src/import/geo.ts';
import { addPoint, cleanDrawn, movePoint, newLine, pointAt, removePoint, reshaped, snapTo, splitAt } from '../src/edit/shape.ts';

const feature = (coords: LonLat[], props: Record<string, unknown> = { k: 'national', s: 'open' }) => ({ properties: props, geometry: { coordinates: coords } });
const A: LonLat[] = [[-3.2, 55.95], [-3.19, 55.951], [-3.18, 55.952]];
const B: LonLat[] = [[-3.2, 55.96], [-3.19, 55.961]];
const store = () => new LineStore([feature(A), feature(B)]);

test('a point snaps to a nearby line end or point, and not to one that is too far', () => {
  const lines = [held({}, A), held({}, B)];
  const near: LonLat = [-3.19001, 55.95101];
  const hit = snapTo(near, lines, 12);
  assert.ok(hit);
  assert.deepEqual(hit.point, A[1]);
  assert.equal(hit.index, 1);
  assert.equal(snapTo([-3.15, 55.9], lines, 12), null);
  // Alt turns snapping off in the window, by not calling this; a radius of 0 never snaps.
  assert.equal(snapTo(near, lines, 0), null);
});

test('a line end is preferred to a point beside it, and a line can be left out of snapping', () => {
  const end = held({}, [[-3.2, 55.95], [-3.19, 55.95]]);
  const other = held({}, [[-3.2, 55.94], [-3.200003, 55.95], [-3.2, 55.96]]);
  const hit = snapTo([-3.200002, 55.95], [other, end], 12);
  assert.ok(hit);
  assert.equal(hit.key, end.key);
  assert.equal(snapTo([-3.200002, 55.95], [end], 12, end.key), null);
});

test('moving a point changes only that point, and the old list is not changed', () => {
  const to: LonLat = [-3.19, 55.9515];
  const moved = movePoint(A, 1, to);
  assert.deepEqual(moved, [A[0], to, A[2]]);
  assert.deepEqual(A[1], [-3.19, 55.951]);
  assert.deepEqual(movePoint(A, 9, to), A);
});

test('a point is found within reach of a click, and the nearest of two is chosen', () => {
  assert.equal(pointAt(A, [-3.19001, 55.95101], 10), 1);
  assert.equal(pointAt(A, [-3.15, 55.9], 10), -1);
});

test('a point can be added on a line where it was clicked, but not on top of an existing point or off the line', () => {
  const click: LonLat = [-3.195, 55.9505];
  const added = addPoint(A, click, 15);
  assert.ok(added);
  assert.equal(added.index, 1);
  assert.equal(added.coords.length, 4);
  assert.deepEqual(added.coords[0], A[0]);
  assert.deepEqual(added.coords[2], A[1]);
  assert.ok(metres(added.coords[1], click) < 15);
  assert.equal(addPoint(A, [-3.19, 55.951], 15), null);
  assert.equal(addPoint(A, [-3.19, 55.97], 15), null);
});

test('a point can be removed, but never so far that a line has fewer than two points', () => {
  assert.deepEqual(removePoint(A, 1), [A[0], A[2]]);
  assert.deepEqual(removePoint(A, 0), [A[1], A[2]]);
  assert.equal(removePoint(B, 0), null);
  assert.equal(removePoint(A, 7), null);
});

test('a line splits at a point in the middle into two lines that share it, and not at an end', () => {
  const four: LonLat[] = [[0, 0], [0.001, 0], [0.002, 0], [0.003, 0]];
  const parts = splitAt(four, 2);
  assert.ok(parts);
  assert.deepEqual(parts[0], four.slice(0, 3));
  assert.deepEqual(parts[1], four.slice(2));
  assert.equal(splitAt(four, 0), null);
  assert.equal(splitAt(four, 3), null);
});

test('a drawn line drops doubled points (a double-click adds the last point twice) and needs two different points', () => {
  const p: LonLat = [-3.2, 55.95];
  assert.equal(cleanDrawn([p, p, [-3.19, 55.95], [-3.19, 55.95]]).length, 2);
  assert.equal(newLine([p, p]), null);
  assert.equal(newLine([p]), null);
  const line = newLine([p, [-3.19, 55.95]]);
  assert.ok(line);
  assert.deepEqual(line.props, { k: 'national', s: 'open' });
  assert.ok(line.key);
});

test('reshaping nothing gives nothing, and a real change gives a line with a new key', () => {
  const line = held({ k: 'national', s: 'open' }, A);
  assert.equal(reshaped(line, A.map((p) => [...p] as LonLat)), null);
  const moved = reshaped(line, movePoint(A, 1, [-3.19, 55.9515]));
  assert.ok(moved);
  assert.notEqual(moved.key, line.key);
  assert.deepEqual(moved.props, line.props);
});

test('a drawn line shows on the map, and Undo and Redo take it off and put it back', () => {
  const s = store(), log = new EditLog();
  const line = newLine([[-3.3, 55.9], [-3.29, 55.9]])!;
  log.record('draw', 'Drew a new line', [], [line]);
  let d = log.display(s);
  assert.deepEqual(d.hidden, []);
  assert.deepEqual(d.added.map((l) => l.key), [line.key]);
  assert.equal(d.stale.size, 0);
  log.undo();
  assert.deepEqual(log.display(s).added, []);
  log.redo();
  assert.deepEqual(log.display(s).added.map((l) => l.key), [line.key]);
  d = log.display(s);
  assert.equal(log.current(s, [-3.4, 55.85, -3.25, 55.95]).length, 1);
});

test('reshaping an imported line hides it and shows the new shape; Undo puts the old one back', () => {
  const s = store(), log = new EditLog();
  const moved = reshaped(s.lines[0], movePoint(A, 1, [-3.19, 55.9515]))!;
  log.record('reshape', 'Moved a point', [s.lines[0]], [moved]);
  assert.deepEqual(log.display(s).hidden, [0]);
  assert.deepEqual(log.display(s).added.map((l) => l.key), [moved.key]);
  log.undo();
  assert.deepEqual(log.display(s).hidden, []);
  assert.deepEqual(log.display(s).added, []);
});

test('reshaping a line twice keeps only the latest shape, and undoing the second brings back the first', () => {
  const s = store(), log = new EditLog();
  const one = reshaped(s.lines[0], movePoint(A, 1, [-3.19, 55.9515]))!;
  const two = reshaped(one, movePoint(one.coords, 1, [-3.19, 55.952]))!;
  log.record('reshape', 'Moved a point', [s.lines[0]], [one]);
  log.record('reshape', 'Moved it again', [one], [two]);
  assert.deepEqual(log.display(s).added.map((l) => l.key), [two.key]);
  assert.deepEqual(log.display(s).hidden, [0]);
  log.undo();
  assert.deepEqual(log.display(s).added.map((l) => l.key), [one.key]);
});

test('splitting a line replaces it with two, and Undo and Redo go back and forth', () => {
  const s = store(), log = new EditLog();
  const [left, right] = splitAt(A, 1)!;
  const a = held(s.lines[0].props, left), b = held(s.lines[0].props, right);
  log.record('split', 'Split a line', [s.lines[0]], [a, b]);
  assert.deepEqual(log.display(s).hidden, [0]);
  assert.deepEqual(log.display(s).added.map((l) => l.key).sort(), [a.key, b.key].sort());
  log.undo();
  assert.deepEqual(log.display(s).added, []);
  assert.deepEqual(log.display(s).hidden, []);
  log.redo();
  assert.equal(log.display(s).added.length, 2);
});

test('drawn, reshaped and split changes are saved as JSON and come back the same', () => {
  const s = store(), log = new EditLog();
  const line = newLine([[-3.3, 55.9], [-3.29, 55.9], [-3.28, 55.9]])!;
  log.record('draw', 'Drew a new line', [], [line]);
  const [a, b] = splitAt(line.coords, 1)!;
  log.record('split', 'Split a line', [line], [held(line.props, a), held(line.props, b)]);
  const again = EditLog.from(JSON.parse(JSON.stringify(log.toJSON())));
  assert.deepEqual(again.display(s).added.map((l) => l.key), log.display(s).added.map((l) => l.key));
  assert.equal(again.display(s).added.length, 2);
  again.undo();
  assert.equal(again.display(s).added.length, 1);
});
