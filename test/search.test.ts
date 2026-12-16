import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findStations, type Found } from '../src/map/search.ts';

const at: [number, number] = [0, 0];
const stations: Found[] = ['London King\u2019s Cross', 'Crossflatts', 'New Cross', 'Dún Laoghaire', 'Perth']
  .map((name) => ({ name, k: 'national', s: 'open', at }));
const names = (text: string) => findStations(stations, text).map((s) => s.name);

test('names that start with the text come first', () => {
  assert.deepEqual(names('cross'), ['Crossflatts', 'London King\u2019s Cross', 'New Cross']);
});

test('apostrophes and accents do not have to be typed', () => {
  assert.deepEqual(names('kings cr'), ['London King\u2019s Cross']);
  assert.deepEqual(names('dun lao'), ['Dún Laoghaire']);
  assert.deepEqual(names('p'), []);
});

test('English city names find the local spelling', () => {
  const abroad: Found[] = ['Köln Hauptbahnhof', 'Köln-Mülheim', 'München Hbf', 'Colchester']
    .map((name) => ({ name, k: 'national', s: 'open', at }));
  const find = (text: string) => findStations(abroad, text).map((s) => s.name);
  assert.deepEqual(find('cologne'), ['Köln Hauptbahnhof', 'Köln-Mülheim']);
  assert.deepEqual(find('munich hbf'), ['München Hbf']);
  assert.deepEqual(find('col'), ['Colchester', 'Köln Hauptbahnhof', 'Köln-Mülheim']);
});
