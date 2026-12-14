import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hideTunnel } from '../src/publish/tunnel.ts';

const line = (...coordinates: number[][]) => ({ properties: {}, geometry: { type: 'LineString', coordinates } });

test('the Channel Tunnel is cut off at both mouths', () => {
  const through = line([0.9, 51.15], [1.12, 51.095], [1.25, 51.113], [1.3, 51.104], [1.5, 51.02], [1.75, 50.94], [1.82, 50.92], [1.9, 50.91]);
  const crossover = line([1.34, 51.0872], [1.35, 51.083]); // inside the tunnel, short of mid-channel
  const coast = line([1.16, 51.083], [1.21, 51.095], [1.29, 51.11], [1.31, 51.127]); // Folkestone to Dover
  assert.deepEqual(hideTunnel([through, crossover, coast]).map((l) => l.geometry.coordinates), [
    [[0.9, 51.15], [1.12, 51.095]], [[1.82, 50.92], [1.9, 50.91]], coast.geometry.coordinates,
  ]);
});
