import assert from 'node:assert/strict';
import { test } from 'node:test';
import { follow, type Track } from '../src/import/borders.ts';
import type { LonLat } from '../src/import/geo.ts';

const track = (id: number, nodes: number[], drawn = false): Track =>
  ({ id, nodes, coords: nodes.map((n) => [n / 100, 46] as LonLat), drawn });

test('a cross-border line is followed to its far end, without its branches', () => {
  const tracks = [track(1, [0, 5], true), track(2, [5, 10]), track(3, [10, 20]), track(4, [10, 40])];
  assert.deepEqual(follow(tracks, [0.05, 46], [0.2, 46])?.sort(), [2, 3]);
});

test('track that does not join up is not followed', () => {
  assert.equal(follow([track(1, [0, 5]), track(2, [15, 20])], [0, 46], [0.2, 46]), null);
});

test('it goes right up to the far station, not just near it', () => {
  // Nodes 0.002 of a degree apart, about 150 m.
  const at = (n: number) => [n / 500, 46] as LonLat;
  const tracks = [[1, 0, 1], [2, 1, 2], [3, 2, 3]].map(([id, a, b]) => ({ id, nodes: [a, b], coords: [at(a), at(b)], drawn: false }));
  assert.deepEqual(follow(tracks, at(0), at(3))?.sort(), [1, 2, 3]);
});
