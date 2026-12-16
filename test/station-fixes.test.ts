import { test } from 'node:test';
import assert from 'node:assert/strict';
import { easeIntoStation, singleThroughStation } from '../src/import/station-fixes.ts';
import { metres, type LonLat } from '../src/import/geo.ts';

const open = (...coords: LonLat[]) => ({ k: 'national', s: 'open', coords });

// Waverley: a west line, a loop that leaves it at the station, and an east line whose first
// stretch runs beside the loop, starting where the west line parts.
const waverley = () => {
  const west = open([-3.2237, 55.9443], [-3.193166, 55.951337], [-3.192, 55.9515], [-3.1906, 55.9518], [-3.18997, 55.9519]);
  const loop = open([-3.1906, 55.9518], [-3.1875, 55.95235], [-3.183469, 55.952598]);
  const east = open([-3.193166, 55.951337], [-3.1875, 55.9519], [-3.183469, 55.952598], [-3.162, 55.9295]);
  return { west, loop, east };
};

test('Waverley has one line through it: the second track of the pair is dropped', () => {
  const { west, loop, east } = waverley();
  const kept = singleThroughStation([west, loop, east]);
  assert.equal(kept.length, 3);
  assert.deepEqual(east.coords[0], [-3.183469, 55.952598]); // the east line now starts where the loop ends
  assert.equal(east.coords.length, 2);
  assert.deepEqual(west.coords.at(-1), [-3.1906, 55.9518]); // the short stub past the loop is cut
  assert.equal(loop.coords.length, 3); // the loop is the one line through the station
});

test('the same pair away from Waverley is left alone', () => {
  const shift = (l: ReturnType<typeof open>) => ({ ...l, coords: l.coords.map(([x, y]): LonLat => [x + 1, y]) });
  const { west, loop, east } = waverley();
  const lines = [shift(west), shift(loop), shift(east)];
  const before = JSON.stringify(lines);
  singleThroughStation(lines);
  assert.equal(JSON.stringify(lines), before);
});

test('a loop whose twin is far off is not taken for a pair', () => {
  const { west, loop, east } = waverley();
  east.coords[1] = [-3.1875, 55.9505]; // about 150 m south of the loop
  const before = JSON.stringify([west, loop, east]);
  singleThroughStation([west, loop, east]);
  assert.equal(JSON.stringify([west, loop, east]), before);
});

// Inverness: a line from the north coming south into the station, and one from the east that
// ends on it at a sharp angle just before the dot.
const inverness = () => {
  // The join is the third point of the north line, about 25 m from the dot, as in the real data.
  const north = open([-4.224142, 57.482223], [-4.223166, 57.481117], [-4.223272, 57.479857], [-4.223291, 57.479632]);
  const eastLine = open([-4.220358, 57.481311], [-4.221145, 57.481016], [-4.221648, 57.480759], [-4.221946, 57.480579], [-4.222077, 57.480491], north.coords[2]);
  const station = { name: 'Inverness', k: 'national', s: 'open', at: [-4.22329, 57.47963] as LonLat };
  return { north, eastLine, station };
};

test('at Inverness the line from the east bends into the other before the station', () => {
  const { north, eastLine, station } = inverness();
  const join = eastLine.coords.at(-1)!;
  const before = eastLine.coords.length;
  easeIntoStation([north, eastLine], [station]);
  assert.ok(eastLine.coords.length > before + 8, 'the end is a curve now');
  assert.deepEqual(eastLine.coords.at(-1), join); // still on the other line, same point
  assert.deepEqual(station.at, [-4.22329, 57.47963]); // the dot does not move
  // The last stretch runs close to the other line's direction, with no sharp turn.
  const [a, b] = eastLine.coords.slice(-2);
  const angle = Math.abs(Math.atan2((b[0] - a[0]) * 0.54, a[1] - b[1]) * 180 / Math.PI);
  assert.ok(angle < 20, `final heading ${angle.toFixed(1)} degrees off south`);
  assert.ok(metres(eastLine.coords[eastLine.coords.length - 2], join) < 30);
});

test('a join that is already smooth, or at another station, is left alone', () => {
  const { north, eastLine, station } = inverness();
  const before = JSON.stringify(eastLine.coords);
  easeIntoStation([north, eastLine], [{ ...station, name: 'Perth' }]);
  assert.equal(JSON.stringify(eastLine.coords), before);
});
