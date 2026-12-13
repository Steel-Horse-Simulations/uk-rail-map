import assert from 'node:assert/strict';
import { test } from 'node:test';
import { constrain, fitZoom } from '../src/map/constrain.ts';

const box: [[number, number], [number, number]] = [[-10.8, 49], [2.4, 61]];
const frame = { width: 1500, height: 950, left: 270, top: 10, bottom: 10 };

test('a map that fits in the window cannot be dragged', () => {
  const a = constrain([-30, 30], 4, box, frame);
  const b = constrain([20, 70], 4, box, frame);
  assert.deepEqual(a, b);
});

test('a zoomed in map drags freely inside its edges and stops at them', () => {
  assert.ok(Math.abs(constrain([-2, 53], 10, box, frame)[0] + 2) < 1e-9);
  const east = constrain([40, 53], 10, box, frame)[0];
  assert.ok(east < 2.4 && east > 1);
});

test('the furthest zoom out shows the whole map and no more', () => {
  const zoom = fitZoom(box, frame);
  assert.ok(zoom > 4 && zoom < 6);
  assert.ok(fitZoom(box, { ...frame, height: 500 }) < zoom);
});
