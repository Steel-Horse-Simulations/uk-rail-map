import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const store = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
});
const { readMode, remembersMode, setRemembersMode, storeMode } = await import('../web/site/memory.ts');

beforeEach(() => store.clear());

test('light or dark is remembered by default', () => {
  assert.equal(remembersMode(), true);
  assert.equal(readMode(), 'light');
  storeMode('dark');
  assert.equal(readMode(), 'dark');
});

test('switching remembering off wipes the saved choice and stops saving', () => {
  storeMode('dark');
  setRemembersMode(false);
  assert.equal(store.has('mode'), false);
  storeMode('dark');
  assert.equal(store.has('mode'), false);
  assert.equal(readMode(), 'light');
});

test('a choice saved by another page is wiped on the next read while remembering is off', () => {
  setRemembersMode(false);
  store.set('mode', 'dark');
  assert.equal(readMode(), 'light');
  assert.equal(store.has('mode'), false);
});

test('switching remembering back on saves again', () => {
  setRemembersMode(false);
  setRemembersMode(true);
  storeMode('dark');
  assert.equal(readMode(), 'dark');
});
