import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lowerPlatforms } from '../src/import/levels.ts';
import type { LonLat } from '../src/import/geo.ts';

const terminus: LonLat[] = [[-4.258, 55.855], [-4.258, 55.86]];
const under: LonLat[] = [[-4.27, 55.8593], [-4.25, 55.8593]];
const station = { name: 'Glasgow Central', at: [-4.258, 55.86] as LonLat };

test('platforms on a line that does not cross get a linked dot', () => {
  // A second line that heads away from the station, so it is not the next track over.
  const beside: LonLat[] = [[-4.256, 55.853], [-4.2592, 55.8595], [-4.272, 55.864]];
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

test('a line that ends on the station\'s own line a little short of the dot is a junction, so the dot stays put', () => {
  // The V that closeVs makes at a terminus: the second line runs in and ends on the first, 25 m (about 0.00022 degrees) short of the dot.
  const joins: LonLat[] = [[-4.2603, 55.8592], [-4.2595, 55.8594], [-4.258, 55.85978]];
  const stops = [{ name: 'Glasgow Central', at: [-4.2596, 55.8594] as LonLat }];
  const kept = { ...station }, line = [...terminus];
  lowerPlatforms([kept], stops, [line, [...joins]]);
  assert.deepEqual(kept.at, station.at);
  assert.deepEqual(line.at(-1), terminus[1]);
});

test('platforms on a track 40 m from the station\'s own are the same station, so there is no second dot', () => {
  // 0.00065 degrees of longitude is about 40 m here.
  const alongside: LonLat[] = [[-4.25865, 55.855], [-4.25865, 55.86]];
  const stops = [{ name: 'Glasgow Central', at: [-4.25865, 55.8599] as LonLat }];
  assert.deepEqual(lowerPlatforms([{ ...station }], stops, [[...terminus], alongside]), []);
});

test('the other leg of a V that ends on the station\'s line short of the dot is served too, so its platforms get no second dot', () => {
  const joins: LonLat[] = [[-4.2603, 55.8592], [-4.2595, 55.8594], [-4.258, 55.85978]];
  const stops = [{ name: 'Glasgow Central', at: [-4.2596, 55.8594] as LonLat }];
  assert.deepEqual(lowerPlatforms([{ ...station }], stops, [[...terminus], [...joins]]), []);
});

test('a line that runs beside the station\'s own for 500 m is the next track over, so it gets no second dot even 100 m along', () => {
  const own: LonLat[] = [[-4.258, 55.855], [-4.258, 55.865]];
  const next: LonLat[] = [[-4.25865, 55.855], [-4.25865, 55.865]]; // 40 m off, beside it all the way
  const stops = [{ name: 'Glasgow Central', at: [-4.25865, 55.8585] as LonLat }];
  assert.deepEqual(lowerPlatforms([{ name: 'Glasgow Central', at: [-4.258, 55.8601] as LonLat }], stops, [own, next]), []);
});
