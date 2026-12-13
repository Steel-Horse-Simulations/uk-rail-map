import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chain, mergeWays, SegmentIndex, type Way } from '../src/import/merge.ts';
import { lengthMetres, type LonLat } from '../src/import/geo.ts';

// About 1.1 m of latitude per 0.00001 degrees; about 0.62 m of longitude at 56 north.
let next = 1;
const way = (points: LonLat[], ids?: number[]): Way => ({ coords: points, nodes: ids ?? points.map(() => next++) });
const eastward = (lat: number, from = -3, to = -2.95): LonLat[] =>
  Array.from({ length: 11 }, (_, i) => [from + ((to - from) * i) / 10, lat]);
const total = (lines: LonLat[][]) => lines.reduce((s, l) => s + lengthMetres(l), 0);

test('four parallel tracks become one line', () => {
  const tracks = [0, 0.00005, 0.0001, 0.00015].map((d) => way(eastward(56 + d)));
  const out = mergeWays(tracks, new SegmentIndex());
  assert.equal(out.length, 1);
  assert.ok(Math.abs(total(out) - lengthMetres(eastward(56))) < 50);
});

test('lines well apart are both kept', () => {
  const out = mergeWays([way(eastward(56)), way(eastward(56.002))], new SegmentIndex());
  assert.equal(out.length, 2);
});

test('a branch is kept from where it leaves, and stays connected', () => {
  const main = way(eastward(56));
  const branch = way([[-2.98, 56], [-2.975, 56.0001], [-2.97, 56.001], [-2.96, 56.006]]);
  const out = mergeWays([main, branch], new SegmentIndex());
  assert.equal(out.length, 2);
  const [first] = out[1];
  assert.ok(Math.abs(first[1] - 56) < 0.00002, 'branch starts on the main line');
});

test('a line crossing another is not cut', () => {
  const north: LonLat[] = [[-2.975, 55.99], [-2.975, 56.01]];
  const out = mergeWays([way(eastward(56)), way(north)], new SegmentIndex());
  assert.equal(out.length, 2);
  assert.ok(Math.abs(total(out) - lengthMetres(eastward(56)) - lengthMetres(north)) < 20);
});

test('a disused track beside an open one is dropped', () => {
  const open = new SegmentIndex();
  mergeWays([way(eastward(56))], open);
  assert.deepEqual(mergeWays([way(eastward(56.0001))], new SegmentIndex(), [open]), []);
});

test('ways meeting at a junction chain straight through', () => {
  const a = way([[-3, 56], [-2.99, 56]], [1001, 1002]);
  const b = way([[-2.99, 56], [-2.98, 56]], [1002, 1003]);
  const c = way([[-2.99, 56], [-2.985, 56.005]], [1002, 1004]);
  const chains = chain([a, c, b]);
  assert.equal(chains.length, 2);
  assert.ok(chains.some((line) => line.length === 3));
});

test('a track ending at buffer stops is not joined across to its neighbour', () => {
  const long = { nodes: [1, 2], coords: [[0, 51], [0.02, 51]] as [number, number][] };
  // 40 m to the north, and running on past the end of the long one.
  const siding = { nodes: [3, 4], coords: [[0.015, 51.00036], [0.025, 51.00036]] as [number, number][] };
  const out = mergeWays([long, siding], new SegmentIndex());
  assert.ok(out.every((line) => line === out[0] || line.at(-1)![1] > 51.0003));
});

test('tracks far apart merge only at a station', () => {
  const a = { nodes: [1, 2], coords: [[0, 51], [0.006, 51]] as [number, number][] };
  const b = { nodes: [3, 4], coords: [[0, 51.0006], [0.006, 51.0006]] as [number, number][] };
  assert.equal(mergeWays([a, b], new SegmentIndex()).length, 2);
  assert.equal(mergeWays([a, b], new SegmentIndex(), [], () => true).length, 1);
});

test('a shallow crossing keeps both lines on their real paths', () => {
  const main = { nodes: [1, 2], coords: [[0, 51], [0.04, 51]] as [number, number][] };
  // Crosses the first line half way along, at a narrow angle.
  const cross = { nodes: [3, 4], coords: [[0.01, 50.9992], [0.03, 51.0008]] as [number, number][] };
  const [, ...pieces] = mergeWays([main, cross], new SegmentIndex());
  assert.equal(pieces.length, 2);
  const inner = [pieces[0].at(-1)!, pieces[1][0]].map(([x, y]) => [x, y]);
  for (const [x, y] of inner) {
    assert.ok(Math.abs(y - 51) < 0.00008, 'reaches the other line');
    assert.ok(Math.abs(x - 0.02) < 0.0015, 'at the crossing');
  }
});
