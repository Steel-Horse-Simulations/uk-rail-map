import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joinEnd, moveToEnds, reachStations } from '../src/import/join.ts';
import { metres, type LonLat } from '../src/import/geo.ts';

const station: LonLat = [-3.829, 57.189];

test('a line running past the station is cut back to it', () => {
  const line: LonLat[] = [[-3.8288, 57.195], [-3.8288, 57.188]];
  const joined = joinEnd(line, station)!;
  assert.deepEqual(joined.at(-1), station);
  assert.ok(joined.every(([, lat]) => lat >= 57.1889));
});

test('a line stopping just short is extended', () => {
  const joined = joinEnd([[-3.829, 57.195], [-3.829, 57.1895]], station)!;
  assert.ok(metres(joined.at(-1)!, station) < 1);
});

test('a line that stays well away is left alone', () => {
  assert.equal(joinEnd([[-3.826, 57.195], [-3.826, 57.188]], station), null);
});

test('the last station before the buffers moves to the end of the line', () => {
  const line: LonLat[] = [[-3.5, 58.5], [-3.5, 58.6]];
  const stations = [{ at: [-3.5, 58.599] as LonLat }, { at: [-3.5, 58.55] as LonLat }];
  moveToEnds([line], stations);
  assert.deepEqual(stations[0].at, line[1]);
  assert.deepEqual(stations[1].at, [-3.5, 58.55]);
});

test('a second set of buffers at a station runs in to its dot', () => {
  const lines: LonLat[][] = [[[-4.22, 57.5], [-4.22, 57.48]], [[-4.23, 57.49], [-4.221, 57.4805]]];
  const station = { at: [-4.22, 57.48] as LonLat };
  reachStations(lines, [station]);
  assert.deepEqual(lines[1].at(-1), station.at);
  assert.equal(lines[0].length, 2);
});
