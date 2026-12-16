import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OPENING_SWITCHES, SWITCHES, defaultSwitches, startingSwitches } from '../src/map/layers.ts';
import { buildStyle } from '../src/map/style.ts';

const sources = { countries: 'c', sea: 's', lines: 'l', stations: 't', glyphs: 'g' };

test('heritage and disused lines start off, and the rest as before', () => {
  const on = defaultSwitches();
  assert.equal(on.heritage, false);
  assert.equal(on.disused, false);
  assert.equal(on.removed, false);
  assert.equal(on.metro, true);
  assert.equal(on.construction, true);
});

test('what a person chose for the map opening wins over the usual start', () => {
  const start = startingSwitches({ heritage: true, tram: false });
  assert.equal(start.heritage, true);
  assert.equal(start.tram, false);
  assert.equal(start.disused, false);
  assert.equal(start.metro, true);
});

test('every opening switch is a real switch', () => {
  const ids = SWITCHES.map((s) => s.id) as string[];
  for (const id of OPENING_SWITCHES) assert.ok(ids.includes(id), id);
});

test('stations yet to open are rings, and the plain dots leave them out', () => {
  const layers = buildStyle('dark', defaultSwitches(), sources).layers as { id: string; filter?: unknown[] }[];
  const text = (id: string) => JSON.stringify(layers.find((l) => l.id === id)?.filter);
  assert.match(text('ring-national'), /"construction"/);
  assert.match(text('dot-national'), /"!=",\["get","s"\],"construction"/);
  assert.ok(layers.some((l) => l.id === 'ring-tram'));
});

test('the rings go when under construction is switched off', () => {
  const layers = buildStyle('dark', { ...defaultSwitches(), construction: false }, sources).layers as { id: string; filter?: unknown[] }[];
  const filter = JSON.stringify(layers.find((l) => l.id === 'ring-national')?.filter);
  assert.match(filter, /"construction"/);
  // The station filter that hides yet-to-open stations is in the ring filter too.
  assert.match(filter, /"!","in"|"!",\["in"/);
});
