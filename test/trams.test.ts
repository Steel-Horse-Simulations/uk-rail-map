import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countryAt, markTramways } from '../src/import/trams.ts';
import type { LonLat } from '../src/import/geo.ts';

test('light rail with tram stops is a tramway, along with track joined to it', () => {
  const street = { k: 'metro', coords: [[-2.24, 53.48], [-2.23, 53.48]] as LonLat[] };
  const spur = { k: 'metro', coords: [[-2.23, 53.48], [-2.229, 53.481]] as LonLat[] };
  const underground = { k: 'metro', coords: [[-0.1, 51.5], [-0.09, 51.5]] as LonLat[] };
  markTramways([street, spur, underground], [
    { k: 'tram', at: [-2.235, 53.48] }, { k: 'metro', at: [-0.095, 51.5] },
  ]);
  assert.deepEqual([street.k, spur.k, underground.k], ['tram', 'tram', 'metro']);
});

test('a point is placed in the country around it, not in a hole in it', () => {
  const square = (from: number, to: number) => [[from, from], [to, from], [to, to], [from, to], [from, from]];
  const countries = [{ properties: { country: 'england' },
    geometry: { type: 'MultiPolygon', coordinates: [[square(0, 10), square(4, 6)]] } }];
  assert.equal(countryAt([2, 2], countries), 'england');
  assert.equal(countryAt([5, 5], countries), undefined);
});
