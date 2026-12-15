import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lowerPlatforms } from '../src/import/levels.ts';
import type { LonLat } from '../src/import/geo.ts';

const terminus: LonLat[] = [[-4.258, 55.855], [-4.258, 55.86]];
const under: LonLat[] = [[-4.27, 55.8593], [-4.25, 55.8593]];
const station = { name: 'Glasgow Central', at: [-4.258, 55.86] as LonLat };

test('platforms on a line that does not cross get a linked dot', () => {
  const beside: LonLat[] = [[-4.2592, 55.855], [-4.2592, 55.86]];
  const stops = [{ name: 'Glasgow Central', at: [-4.2592, 55.8595] as LonLat }];
  const links = lowerPlatforms([{ ...station }], stops, [[...terminus], beside]);
  assert.equal(links.length, 1);
});

test('a line crossing underneath takes the dot to the crossing', () => {
  const stops = [{ name: 'Glasgow Central (Low Level)', at: [-4.2595, 55.8593] as LonLat }];
  const moved = { ...station }, line = [...terminus];
  assert.deepEqual(lowerPlatforms([moved], stops, [line, under]), []);
  assert.ok(Math.abs(moved.at[1] - 55.8593) < 1e-5);
  // The short end beyond the crossing is gone.
  assert.deepEqual(line.at(-1), moved.at);
});

test('stopping places on the station\'s own line do not', () => {
  const stops = [{ name: 'Glasgow Central', at: [-4.258, 55.857] as LonLat }];
  assert.deepEqual(lowerPlatforms([{ ...station }], stops, [[...terminus], under]), []);
});

test('a crossing far from the station is another junction, so the dot stays put', () => {
  const far: LonLat[] = [[-4.27, 55.8575], [-4.25, 55.8575]];
  const stops = [{ name: 'Glasgow Central (Low Level)', at: [-4.2595, 55.8575] as LonLat }];
  const kept = { ...station }, line = [...terminus];
  lowerPlatforms([kept], stops, [line, far]);
  assert.deepEqual(kept.at, station.at);
  assert.deepEqual(line.at(-1), terminus[1]);
});
