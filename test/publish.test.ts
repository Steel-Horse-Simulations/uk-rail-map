import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaFinder, scotland } from '../src/publish/areas.ts';
import { difference, splitByArea, type LineFeature, type StationFeature } from '../src/publish/content.ts';
import { cancel, emptyState, pause, publish, publishNow, resume, settle, WAIT } from '../src/publish/schedule.ts';
import type { LonLat } from '../src/import/geo.ts';

test('changes go live after an hour, and publishing again restarts it', () => {
  let s = publish(emptyState(), { wales: 'a' }, 0);
  s = publish(s, { london: 'b' }, WAIT / 2);
  assert.deepEqual(settle(s, WAIT).live, {});
  assert.deepEqual(settle(s, WAIT * 1.5).live, { wales: 'a', london: 'b' });
});

test('cancelling pauses, drops the ticked areas and carries on with the time left', () => {
  let s = publish(emptyState(), { wales: 'a', london: 'b' }, 0);
  s = pause(s, WAIT / 4);
  assert.deepEqual(settle(s, WAIT * 10).live, {});
  s = cancel(s, ['wales'], WAIT * 10);
  assert.equal(s.goLive, WAIT * 10 + (WAIT * 3) / 4);
  assert.deepEqual(s.pending, { london: 'b' });
  assert.equal(resume(pause(s, WAIT * 10), WAIT * 20).goLive, WAIT * 20 + (WAIT * 3) / 4);
});

test('publishing some areas now leaves the rest waiting', () => {
  const s = publishNow(publish(emptyState(), { wales: 'a', london: 'b' }, 0), ['london'], 5);
  assert.deepEqual([s.live, s.pending, s.goLive], [{ london: 'b' }, { wales: 'a' }, WAIT]);
});

test('Scotland splits between Helensburgh and Stonehaven', () => {
  assert.equal(scotland([-4.22, 57.48]), 'north-scotland');
  assert.equal(scotland([-2.1, 57.15]), 'north-scotland');
  for (const south of [[-3.43, 56.4], [-2.97, 56.46], [-4.25, 55.86]] as LonLat[]) assert.equal(scotland(south), 'south-scotland');
});

const square = (country: string, west: number, east: number) => ({
  properties: { country },
  geometry: { type: 'Polygon', coordinates: [[[west, 0], [east, 0], [east, 10], [west, 10], [west, 0]]] },
});
const line = (...coords: LonLat[]): LineFeature =>
  ({ type: 'Feature', properties: { k: 'national', s: 'open' }, geometry: { type: 'LineString', coordinates: coords } });
const station = (name: string, at: LonLat): StationFeature =>
  ({ type: 'Feature', properties: { name, k: 'national', s: 'open' }, geometry: { type: 'Point', coordinates: at } });

test('a line is cut where it passes into the next area, with no gap', () => {
  const find = areaFinder([square('wales', 0, 10), square('ireland', 10, 20)], []);
  const areas = splitByArea([line([8, 5], [9, 5], [11, 5], [12, 5])], [station('A', [8, 5])], find);
  assert.deepEqual(areas.wales.lines[0].geometry.coordinates, [[8, 5], [9, 5], [11, 5]]);
  assert.deepEqual(areas.ireland.lines[0].geometry.coordinates, [[11, 5], [12, 5]]);
  assert.equal(areas.wales.stations.length, 1);
});

test('differences are described by station and track', () => {
  const before = { lines: [line([0, 0], [0, 0.01])], stations: [station('Old', [0, 0]), station('Gone', [1, 1])] };
  const after = { lines: [line([0, 0], [0, 0.01], [0, 0.02])], stations: [station('New name', [0, 0]), station('Extra', [2, 2])] };
  const { summary, items } = difference(before, after);
  assert.equal(summary, '1 station added, 1 station removed, 1 renamed, 1.1 km of line new or changed');
  assert.equal(items.length, 4);
});
