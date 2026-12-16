import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyLine, isPassenger } from '../src/import/classify.ts';

test('metre gauge and the like are marked narrow, dual and wide gauges are not', () => {
  const narrow = (tags: Record<string, string>) => !!classifyLine(tags)?.narrow;
  assert.ok(narrow({ railway: 'narrow_gauge' }));
  assert.ok(narrow({ railway: 'rail', gauge: '1000' }));
  assert.ok(narrow({ railway: 'disused', 'disused:railway': 'narrow_gauge' }));
  assert.ok(!narrow({ railway: 'rail', gauge: '1000;1435' }));
  assert.ok(!narrow({ railway: 'rail', gauge: '1668' }));
  assert.ok(!narrow({ railway: 'narrow_gauge', usage: 'tourism' }), 'heritage is left as it was');
});

test('passenger lines of any importance, but not industry, freight or heritage', () => {
  const passenger = (tags: Record<string, string>) => {
    const cls = classifyLine(tags);
    return !!cls && isPassenger(cls, tags);
  };
  assert.ok(passenger({ railway: 'narrow_gauge', usage: 'branch' }));
  assert.ok(passenger({ railway: 'rail' }));
  for (const usage of ['industrial', 'military', 'freight', 'tourism']) assert.ok(!passenger({ railway: 'rail', usage }), usage);
  assert.ok(!passenger({ railway: 'rail', service: 'siding' }));
  assert.ok(!passenger({ railway: 'disused', 'disused:railway': 'rail' }));
});

test('where every passenger line is wanted (Switzerland), timetabled mountain railways stay ordinary narrow lines', async () => {
  const { isNarrowHeritage } = await import('../src/import/classify.ts');
  // Gornergrat, Jungfrau, Pilatus, Brienz Rothorn and the like carry usage=tourism.
  for (const tags of [{ railway: 'narrow_gauge', usage: 'tourism', gauge: '1000' }, { railway: 'rail', usage: 'tourism', gauge: '800' }]) {
    const here = classifyLine(tags, true)!;
    assert.equal(here.kind, 'national');
    assert.ok(here.narrow);
    assert.ok(isPassenger(here, tags));
    assert.equal(classifyLine(tags)!.kind, 'heritage', 'elsewhere usage=tourism still means heritage');
  }
  // Standard gauge tourist track and anything marked preserved is still heritage, and funiculars are not railways here.
  assert.equal(classifyLine({ railway: 'rail', usage: 'tourism', gauge: '1435' }, true)!.kind, 'heritage');
  const preserved = { railway: 'narrow_gauge', usage: 'tourism', 'railway:preserved': 'yes', gauge: '1000' };
  assert.equal(classifyLine(preserved, true)!.kind, 'heritage');
  assert.ok(isNarrowHeritage(classifyLine(preserved, true)!, preserved), 'a preserved narrow-gauge line is wanted too');
  const standard = { railway: 'rail', usage: 'tourism', 'railway:preserved': 'yes', gauge: '1435' };
  assert.ok(!isNarrowHeritage(classifyLine(standard, true)!, standard));
  const funicular = { railway: 'funicular', gauge: '1000' };
  assert.ok(!isNarrowHeritage(classifyLine(funicular, true)!, funicular));
});
