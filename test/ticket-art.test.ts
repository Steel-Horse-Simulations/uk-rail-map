import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clockText, layout, number } from '../src/profile/digits.ts';
import { milestoneArt } from '../src/profile/ticket-art.ts';
import { MILESTONES } from '../src/profile/badges.ts';

const milestone = (id: string) => MILESTONES.find((m) => m.id === id)!;

test('digits are laid side by side with the comma hanging below the line', () => {
  const run = layout('miles', '1,000', 36, 3);
  assert.equal(run.placed.length, 5);
  assert.deepEqual(run.placed.map((p) => p.key), ['1', 'comma', '0', '0', '0']);
  for (let i = 1; i < run.placed.length; i++) assert.ok(run.placed[i].x > run.placed[i - 1].x + run.placed[i - 1].w);
  assert.ok(run.placed[1].y + run.placed[1].h > 36);
});

test('a number wider than the room is shrunk to fit', () => {
  const svg = number('stations', '1234567890', 100, 50, 20, 4, 40);
  const widths = [...svg.matchAll(/<svg x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => +m[1] + +m[2]);
  assert.ok(Math.max(...widths) - 80 <= 40.1);
});

test('the clock text is HH:MM', () => assert.equal(clockText(new Date(2026, 11, 17, 7, 5)), '07:05'));

test('milestone pictures carry the number and the right picture', () => {
  assert.match(milestoneArt(milestone('stations'), 250, 'miles'), /rotate\(1\.3 /);
  const km = milestoneArt(milestone('distance'), 1000, 'km'), miles = milestoneArt(milestone('distance'), 1000, 'miles');
  assert.notEqual(km, miles);
  assert.match(miles, /digits-miles\.webp/);
  assert.match(milestoneArt(milestone('operators'), 0, 'miles'), /operators-empty\.webp/);
  assert.match(milestoneArt(milestone('operators'), 4, 'miles'), /badges\/operators\.webp/);
  assert.match(milestoneArt(milestone('operators'), 4, 'miles'), /data-clock/);
});
