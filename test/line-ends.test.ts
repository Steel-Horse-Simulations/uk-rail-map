import test from 'node:test';
import assert from 'node:assert/strict';
import { endsAt } from '../src/map/line-ends.ts';
import { AREAS, countriesOf } from '../src/publish/areas.ts';

test('boxes get more detailed closer in', () => {
  assert.ok(endsAt(4).length < endsAt(6).length && endsAt(6).length < endsAt(9).length);
});

test('only published countries get boxes', () => {
  assert.deepEqual(endsAt(9, ['london']), []);
  assert.ok(endsAt(9, ['denmark']).every((e) => e.area === 'denmark'));
});

test('a country shows once part of it is published', () => {
  assert.deepEqual(countriesOf(['north-scotland', 'south-scotland', 'london', 'north-east-england', 'east-of-england', 'denmark']),
    ['scotland', 'england', 'denmark']);
  // Andorra has no railway, so it comes with France. The rest are published on their own.
  assert.deepEqual(countriesOf(['france']), ['france', 'andorra']);
  assert.deepEqual(countriesOf(['italy', 'sweden']), ['italy', 'sweden']);
  assert.equal(countriesOf(AREAS.map(([id]) => id)).every((c) => !c.includes('midlands') && c !== 'london'), true);
});
