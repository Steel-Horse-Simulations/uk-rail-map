import test from 'node:test';
import assert from 'node:assert/strict';
import { endsAt } from '../src/map/line-ends.ts';

test('boxes get more detailed closer in', () => {
  assert.ok(endsAt(4).length < endsAt(6).length && endsAt(6).length < endsAt(9).length);
});

test('only published countries get boxes', () => {
  assert.deepEqual(endsAt(9, ['london']), []);
  assert.ok(endsAt(9, ['denmark']).every((e) => e.area === 'denmark'));
});
