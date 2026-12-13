import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curve, metres, type LonLat } from '../src/import/geo.ts';

test('a corner becomes a gentle curve with the same ends', () => {
  const corner: LonLat = [-3, 55];
  const line: LonLat[] = [[-3.01, 55], corner, [-2.993, 55.004]];
  const out = curve(line);
  assert.ok(out.length > 3);
  assert.deepEqual(out[0], line[0]);
  assert.deepEqual(out.at(-1), line[2]);
  // It passes close by where the corner was.
  assert.ok(Math.min(...out.map((p) => metres(p, corner))) < 20);
});

test('a straight line is left alone', () => {
  const line: LonLat[] = [[-3.01, 55], [-3, 55], [-2.99, 55]];
  assert.deepEqual(curve(line), line);
});
