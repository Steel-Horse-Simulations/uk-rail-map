import { test } from 'node:test';
import assert from 'node:assert/strict';
import { singleBore } from '../src/import/tunnel.ts';
import type { LonLat } from '../src/import/geo.ts';

const open = (...coords: LonLat[]) => ({ k: 'national', s: 'open', coords });
// The through line runs from beyond the English mouth to beyond the French one, straight between two bends.
const MAIN: LonLat[] = [[1.1, 51.1], [1.14, 51.095], [1.3, 51.1], [1.5, 51.02], [1.75, 50.94], [1.82, 50.92]];
const through = () => open(...MAIN);
/** A point `at` of the way from (1.5, 51.02) to (1.75, 50.94) on the main line, 0.0003 degrees (about 33 m) to the north of it. */
const beside = (at: number): LonLat => [1.5 + 0.25 * at, 51.02 - 0.08 * at + 0.0003];

test('the Channel Tunnel has a single line: the second bore is dropped', () => {
  const main = through();
  // Pieces of the other bore, with gaps between them, as OpenStreetMap has them.
  const pieces = [open(beside(0.1), beside(0.3)), open(beside(0.4), beside(0.6)), open(beside(0.7), beside(0.9))];
  const kept = singleBore([main, ...pieces]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0], main);
});

test('track alone in the tunnel area stays, and so does track outside it', () => {
  const main = through();
  const alone = open([1.4, 51.2], [1.5, 51.19]); // beside nothing
  const outside = [open([0.5, 51.3], [0.6, 51.3]), open([0.5, 51.3003], [0.6, 51.3003])]; // a double track elsewhere
  assert.equal(singleBore([main, alone, ...outside]).length, 4);
});

test('a line 150 m off is another line, not the twin bore', () => {
  const main = through();
  const apart: LonLat[] = [[1.55, 51.0], [1.6, 50.984]];
  const far = open(...apart.map(([x, y]): LonLat => [x, y + 0.0014 + 0.0003]));
  assert.equal(singleBore([main, far]).length, 2);
});

test('closed and tram lines beside the tunnel are not touched', () => {
  const main = through();
  const closed = { k: 'national', s: 'removed', coords: [beside(0.1), beside(0.3)] };
  const tram = { k: 'tram', s: 'open', coords: [beside(0.4), beside(0.6)] };
  assert.equal(singleBore([main, closed, tram]).length, 3);
});

test('the track at the tunnel mouths is left alone', () => {
  const main = through();
  const terminal = open([1.12, 51.0956], [1.15, 51.0968]); // runs out past the English mouth
  const french = open([1.7865, 50.9205], [1.7944, 50.9172]); // beyond the French mouth
  assert.equal(singleBore([main, terminal, french]).length, 3);
});

test('of two bores with nothing else near, the longer one stays', () => {
  const short = open(beside(0.2), beside(0.5));
  const long = open(beside(0.1), beside(0.9));
  const kept = singleBore([short, long]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0], long);
});
