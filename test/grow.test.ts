import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grow, metres, type LonLat } from '../src/import/geo.ts';

const square: LonLat[] = [[8, 46], [8.1, 46], [8.1, 46.1], [8, 46.1], [8, 46]];

test('a ring grows outwards by the distance asked, whichever way it runs', () => {
  for (const ring of [square, [...square].reverse()]) {
    const big = grow(ring, 2000);
    assert.equal(big.length, ring.length);
    assert.deepEqual(big[0], big.at(-1));
    const west = Math.min(...big.map((p) => p[0])), north = Math.max(...big.map((p) => p[1]));
    assert.ok(west < 8 && north > 46.1);
    assert.ok(Math.abs(metres([8, 46.05], [west, 46.05]) - 2000) < 100);
  }
});
