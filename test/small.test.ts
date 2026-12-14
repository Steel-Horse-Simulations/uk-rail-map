import assert from 'node:assert/strict';
import { test } from 'node:test';
import { smallRailways, type Piece } from '../src/import/small.ts';
import type { LonLat } from '../src/import/geo.ts';

// 0.001 of a degree of latitude is about 111 m.
const piece = (nodes: number[], lat: number[], extra: Partial<Piece> = {}): Piece =>
  ({ kind: 'national', status: 'open', nodes, coords: lat.map((y) => [0, 52 + y] as LonLat), ...extra });

test('a short piece of track on its own is a small railway', () => {
  const alone = piece([1, 2], [0, 0.004]);
  const long = piece([3, 4], [1, 1.02]);
  assert.deepEqual([...smallRailways([alone, long], [], new Set(), [])], [alone]);
});

test('short pieces that are part of something longer are left alone', () => {
  const main = piece([1, 2], [0, 0.02]);
  const branch = piece([2, 3], [0.02, 0.024]);
  // Joined only through a crossover, which is not drawn.
  const viaSiding = piece([10, 11], [1, 1.004]);
  const beyond = piece([13, 14], [1.006, 1.03]);
  const unreadOnwards = piece([20, 21], [2, 2.004]);
  const light = piece([30, 31], [3, 3.004], { light: true });
  const heritage = piece([40, 41], [4, 4.004], { kind: 'heritage' });
  const gap = piece([50, 51], [0.0201, 0.024]);
  const stub = piece([60, 61], [5, 5.001]);
  const all = [main, branch, viaSiding, beyond, unreadOnwards, light, heritage, gap, stub];
  assert.deepEqual([...smallRailways(all, [[11, 13]], new Set([21]), [])], []);
  // A very short one with a station is real.
  assert.deepEqual([...smallRailways([stub], [], new Set(), [[0, 57]])], [stub]);
});
