import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { StyleSpecification } from 'maplibre-gl';
import { CLONE, EDITS, filterFor, withEdits } from '../src/edit/display.ts';

const style = {
  version: 8,
  sources: { lines: { type: 'geojson', data: 'x' }, stations: { type: 'geojson', data: 'y' } },
  layers: [
    { id: 'bg', type: 'background' },
    { id: 'open', type: 'line', source: 'lines', filter: ['==', ['get', 's'], 'open'] },
    { id: 'tram', type: 'line', source: 'lines' },
    { id: 'dots', type: 'circle', source: 'stations' },
  ],
} as unknown as StyleSpecification;

test('every layer of imported lines gets a copy for edited lines, drawn right after the last of them', () => {
  const { style: out, layers } = withEdits(style);
  assert.deepEqual(out.layers.map((l) => l.id), ['bg', 'open', 'tram', 'open' + CLONE, 'tram' + CLONE, 'dots']);
  assert.equal((out.layers[3] as { source: string }).source, EDITS);
  assert.ok(out.sources[EDITS]);
  assert.deepEqual(layers.map((l) => l.id), ['open', 'tram']);
});

test('hidden lines are taken out of a layer by filter, and put back when none are hidden', () => {
  const { layers } = withEdits(style);
  assert.deepEqual(filterFor(layers[0], []), ['==', ['get', 's'], 'open']);
  assert.deepEqual(filterFor(layers[0], [3, 7]), ['all', ['!', ['in', ['get', 'ix'], ['literal', [3, 7]]]], ['==', ['get', 's'], 'open']]);
  assert.deepEqual(filterFor(layers[1], [3]), ['all', ['!', ['in', ['get', 'ix'], ['literal', [3]]]], ['all']]);
  assert.equal(filterFor(layers[1], []), undefined);
});

test('a style with no imported lines is left as it is', () => {
  const none = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background' }] } as unknown as StyleSpecification;
  assert.equal(withEdits(none).style, none);
});
