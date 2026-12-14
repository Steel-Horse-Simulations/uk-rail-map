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
