import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chain, closeVs, joinTouching, mergeWays, SegmentIndex, type Way } from '../src/import/merge.ts';
import { buildLines } from '../src/import/rail.ts';
import { lengthMetres, project, groundScale, type LonLat } from '../src/import/geo.ts';

// About 1.1 m of latitude per 0.00001 degrees; about 0.62 m of longitude at 56 north.
let next = 1;
const way = (points: LonLat[], ids?: number[]): Way => ({ coords: points, nodes: ids ?? points.map(() => next++) });
const eastward = (lat: number, from = -3, to = -2.95): LonLat[] =>
  Array.from({ length: 11 }, (_, i) => [from + ((to - from) * i) / 10, lat]);
const total = (lines: LonLat[][]) => lines.reduce((s, l) => s + lengthMetres(l), 0);

test('four parallel tracks become one line', () => {
  const tracks = [0, 0.00005, 0.0001, 0.00015].map((d) => way(eastward(56 + d)));
  const out = mergeWays(tracks, new SegmentIndex());
  assert.equal(out.length, 1);
  assert.ok(Math.abs(total(out) - lengthMetres(eastward(56))) < 50);
});

test('lines well apart are both kept', () => {
  const out = mergeWays([way(eastward(56)), way(eastward(56.002))], new SegmentIndex());
  assert.equal(out.length, 2);
});

test('a branch is kept from where it leaves, and stays connected', () => {
  const main = way(eastward(56));
  const branch = way([[-2.98, 56], [-2.975, 56.0001], [-2.97, 56.001], [-2.96, 56.006]]);
  const out = mergeWays([main, branch], new SegmentIndex());
  assert.equal(out.length, 2);
  const [first] = out[1];
  assert.ok(Math.abs(first[1] - 56) < 0.00002, 'branch starts on the main line');
});

test('a line crossing another is not cut', () => {
  const north: LonLat[] = [[-2.975, 55.99], [-2.975, 56.01]];
  const out = mergeWays([way(eastward(56)), way(north)], new SegmentIndex());
  assert.equal(out.length, 2);
  assert.ok(Math.abs(total(out) - lengthMetres(eastward(56)) - lengthMetres(north)) < 20);
});

test('a disused track beside an open one is dropped', () => {
  const open = new SegmentIndex();
  mergeWays([way(eastward(56))], open);
  assert.deepEqual(mergeWays([way(eastward(56.0001))], new SegmentIndex(), [open]), []);
});

test('ways meeting at a junction chain straight through', () => {
  const a = way([[-3, 56], [-2.99, 56]], [1001, 1002]);
  const b = way([[-2.99, 56], [-2.98, 56]], [1002, 1003]);
  const c = way([[-2.99, 56], [-2.985, 56.005]], [1002, 1004]);
  const chains = chain([a, c, b]);
  assert.equal(chains.length, 2);
  assert.ok(chains.some((line) => line.length === 3));
});

test('a track ending at buffer stops is not joined across to its neighbour', () => {
  const long = { nodes: [1, 2], coords: [[0, 51], [0.02, 51]] as [number, number][] };
  // 40 m to the north, and running on past the end of the long one.
  const siding = { nodes: [3, 4], coords: [[0.015, 51.00036], [0.025, 51.00036]] as [number, number][] };
  const out = mergeWays([long, siding], new SegmentIndex());
  assert.ok(out.every((line) => line === out[0] || line.at(-1)![1] > 51.0003));
});

test('tracks far apart merge only at a station, across other platform tracks', () => {
  const a = { nodes: [1, 2], coords: [[0, 51], [0.006, 51]] as [number, number][] };
  const b = { nodes: [3, 4], coords: [[0, 51.0006], [0.006, 51.0006]] as [number, number][] };
  const middle = { nodes: [5, 6], coords: [[0, 51.0003], [0.006, 51.0003]] as [number, number][] };
  assert.equal(mergeWays([a, middle, b], new SegmentIndex()).length, 3);
  assert.equal(mergeWays([a, middle, b], new SegmentIndex(), [], () => true).length, 1);
});

test('a separate railway across open ground from a station is left alone', () => {
  const a = { nodes: [1, 2], coords: [[0, 51], [0.006, 51]] as [number, number][] };
  const b = { nodes: [3, 4], coords: [[0, 51.0006], [0.006, 51.0006]] as [number, number][] };
  const out = mergeWays([a, b], new SegmentIndex(), [], () => true);
  assert.equal(out.length, 2);
  // Nothing joins one to the other.
  for (const line of out) assert.ok(Math.max(...line.map((p) => p[1])) - Math.min(...line.map((p) => p[1])) < 0.00002);
});

test('a shallow crossing keeps both lines on their real paths', () => {
  const main = { nodes: [1, 2], coords: [[0, 51], [0.04, 51]] as [number, number][] };
  // Crosses the first line half way along, at a narrow angle.
  const cross = { nodes: [3, 4], coords: [[0.01, 50.9992], [0.03, 51.0008]] as [number, number][] };
  const [, ...pieces] = mergeWays([main, cross], new SegmentIndex());
  assert.equal(pieces.length, 2);
  const inner = [pieces[0].at(-1)!, pieces[1][0]].map(([x, y]) => [x, y]);
  for (const [x, y] of inner) {
    assert.ok(Math.abs(y - 51) < 0.00008, 'reaches the other line');
    assert.ok(Math.abs(x - 0.02) < 0.0015, 'at the crossing');
  }
});

test('a branch that ends beside the line it joins comes in at a shallow angle, not in a hook', () => {
  const main = way(eastward(56));
  // Comes down from the north and ends 14 m short of the main line, as at a turnout on its far track.
  const branch = way([[-2.962, 56.003], [-2.972, 56.00018], [-2.98, 56.00013]]);
  const out = mergeWays([main, branch], new SegmentIndex());
  assert.equal(out.length, 2);
  const [b, a] = out[1].slice(-2);
  assert.ok(Math.abs(a[1] - 56) < 0.00002, 'ends on the main line');
  const angle = Math.atan2(Math.abs(b[1] - a[1]) * 111, Math.abs(b[0] - a[0]) * 62) * (180 / Math.PI);
  assert.ok(angle < 20, `joins at ${angle.toFixed(0)} degrees`);
});

test('easing a join never leaves another line stranded', () => {
  const main = way(eastward(56));
  const nodes = [901, 902, 903, 904];
  const branch = way([[-2.962, 56.003], [-2.9723, 56.00027], [-2.973, 56.00017], [-2.98, 56.00013]], nodes);
  // Leaves the branch in the stretch that easing would otherwise take away.
  const spur = way([[-2.9723, 56.00027], [-2.976, 56.002], [-2.979, 56.004]], [902, 905, 906]);
  const own = new SegmentIndex();
  const out = mergeWays([main, branch, spur], own);
  // A later set, drawn against the first, joins what is actually there.
  const later = mergeWays([way([[-2.9735, 56.00019], [-2.974, 55.997]])], new SegmentIndex(), [own]);
  const metres = ([x, y]: LonLat, [a, b]: LonLat, [c, d]: LonLat) => {
    const px = (x - a) * 62000, py = (y - b) * 111000, dx = (c - a) * 62000, dy = (d - b) * 111000;
    const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - t * dx, py - t * dy);
  };
  for (const line of [out[out.length - 1], ...later]) {
    const nearest = Math.min(...[line[0], line.at(-1)!].flatMap((end) =>
      out.filter((o) => o !== line).flatMap((o) => o.slice(1).map((b, i) => metres(end, o[i], b)))));
    assert.ok(nearest < 4, `stranded ${nearest.toFixed(0)} m from the rest`);
  }
});

test('a hook turning off a line that another carries on from is cut, not drawn', () => {
  // The upper track runs west, then drops 30 m to the lower one; the lower one's
  // own west-going track starts where the upper one turns.
  const upper = way([[0.02, 51.0003], [0.0098, 51.0003], [0.0098, 51.0000]]);
  const lower = way([[0.04, 51], [0.0098, 51]]);
  const out = mergeWays([lower, upper], new SegmentIndex());
  const longest = Math.max(...out.map((l) => lengthMetres(l)));
  assert.ok(longest > 1000);
});

test('two lines running into a station dot from the same side join a little before it', () => {
  const dot: LonLat = [-2.99, 56];
  const lines = [
    { coords: [[-3, 56], [-2.995, 56], dot] as LonLat[] },
    // Comes in from the same side, 90 m to the north, and meets the first at the dot.
    { coords: [[-3, 56.0008], [-2.9975, 56.0004], [-2.9945, 56.0001], dot] as LonLat[] },
  ];
  closeVs(lines, () => true);
  const last = (l: { coords: LonLat[] }) => l.coords[l.coords.length - 1];
  const brought = lines.filter((l) => last(l)[0] !== dot[0] || last(l)[1] !== dot[1]);
  assert.equal(brought.length, 1, 'exactly one line stops short of the dot');
  assert.ok(last(brought[0])[0] < -2.9903, 'and joins the other before the dot');
  assert.ok(lines.some((l) => last(l)[0] === dot[0] && last(l)[1] === dot[1]), 'the other still reaches the dot');
});

test('lines meeting end to end at a station dot are left alone', () => {
  const dot: LonLat = [-2.99, 56];
  const lines = [
    { coords: [[-3, 56], [-2.995, 56], dot] as LonLat[] },
    { coords: [dot, [-2.985, 56], [-2.98, 56]] as LonLat[] },
  ];
  closeVs(lines, () => true);
  assert.deepEqual(lines[0].coords[2], dot);
  assert.deepEqual(lines[1].coords[0], dot);
});

test('lines meeting away from a station are left alone', () => {
  const dot: LonLat = [-2.99, 56];
  const lines = [
    { coords: [[-3, 56], [-2.995, 56], dot] as LonLat[] },
    { coords: [[-3, 56.0008], [-2.9975, 56.0004], [-2.9945, 56.0001], dot] as LonLat[] },
  ];
  closeVs(lines, () => false);
  assert.deepEqual(lines[1].coords[3], dot);
});

const same = (a: LonLat, b: LonLat) => a[0] === b[0] && a[1] === b[1];

test('a line ending a metre off another gets a shared point on it', () => {
  const main = { coords: [[-3, 56], [-2.99, 56], [-2.98, 56]] as LonLat[] };
  // Starts 1 m north of the main line, partway along a segment.
  const spur = { coords: [[-2.985, 56.00001], [-2.985, 56.001]] as LonLat[] };
  joinTouching([main, spur]);
  assert.equal(main.coords.length, 4, 'the main line gains a vertex');
  assert.ok(main.coords.some((p) => same(p, spur.coords[0])), 'the spur starts on a vertex of the main line');
  assert.ok(Math.abs(spur.coords[0][1] - 56) < 1e-6, 'and that vertex is on the main line');
});

test('a line carrying on across another meets both at one point', () => {
  const main = { coords: [[-3, 56], [-2.98, 56]] as LonLat[] };
  // One line ends 1 m off the main line and the next starts where that one ends.
  const first = { coords: [[-2.99, 56.002], [-2.99, 56.00001]] as LonLat[] };
  const second = { coords: [[-2.99, 56.00001], [-2.99, 55.998]] as LonLat[] };
  joinTouching([main, first, second]);
  const at = first.coords[1];
  assert.ok(same(at, second.coords[0]), 'the two lines share their end');
  assert.ok(main.coords.some((p) => same(p, at)), 'and the main line has a vertex there too');
});

test('a line ending a few metres from another is left alone', () => {
  const main = { coords: [[-3, 56], [-2.98, 56]] as LonLat[] };
  const spur = { coords: [[-2.99, 56.001], [-2.99, 56.00005]] as LonLat[] }; // about 6 m short
  joinTouching([main, spur]);
  assert.equal(main.coords.length, 2);
  assert.equal(spur.coords[1][1], 56.00005);
});

/** Where a line's end turns sharply within its last 75 m, for the ends inside a box of the map. */
function hooks(lines: LonLat[][], box: [number, number, number, number]) {
  const found: LonLat[] = [];
  for (const line of lines) {
    for (const end of [line, [...line].reverse()]) {
      const p = end[end.length - 1];
      if (p[0] < box[0] || p[0] > box[2] || p[1] < box[1] || p[1] > box[3]) continue;
      const xy = end.map(project), k = groundScale(p[1]);
      /** The point this far (ground metres) back along the line from its end. */
      const back = (distance: number) => {
        let walked = 0;
        for (let i = xy.length - 1; i > 0; i--) {
          const step = Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]) * k;
          if (walked + step >= distance) {
            const t = (distance - walked) / step;
            return [xy[i][0] + (xy[i - 1][0] - xy[i][0]) * t, xy[i][1] + (xy[i - 1][1] - xy[i][1]) * t];
          }
          walked += step;
        }
        return null;
      };
      const [p0, p25, p50, p75] = [0, 25, 50, 75].map(back);
      if (!p0 || !p25 || !p50 || !p75) continue;
      let turn = Math.abs(Math.atan2(p25[1] - p0[1], p25[0] - p0[0]) - Math.atan2(p75[1] - p50[1], p75[0] - p50[0]));
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      if (turn > (50 * Math.PI) / 180) found.push(p);
    }
  }
  return found;
}

test('the platform lines west of a big terminus come into the main line without hooks', () => {
  // Raw track around Edinburgh Waverley (the whole area is needed: the hook only arises with its neighbours present). The north platform line runs 50 to 90 m from the main line.
  const d = JSON.parse(readFileSync(new URL('./fixtures/waverley-throat.json', import.meta.url), 'utf8'));
  const found = { lines: new Map(), links: [] as number[][], continues: new Set<number>(), spare: new Map(), spareStations: new Map(),
    stationWays: new Map(), nodes: new Map<number, LonLat>(), stops: [],
    stations: new Map((d.stations as LonLat[]).map((at, i) => [i, { name: '', k: 'national', s: 'open', at }])) };
  for (const w of d.ways) {
    w.nodes.forEach((n: number, i: number) => found.nodes.set(n, w.coords[i]));
    if (w.cls) found.lines.set(w.id, { cls: w.cls, refs: w.nodes, light: false });
    else found.links.push(w.nodes);
  }
  // @ts-expect-error the stations are given only as far as the merge needs them
  const lines = buildLines(found, () => {}).filter((l) => l.k === 'national' && l.s === 'open').map((l) => l.coords);
  assert.deepEqual(hooks(lines, [-3.1935, 55.9508, -3.1875, 55.9528]), []);
});

test('a track 44 m from another at a station is a platform of it, one 55 m off across open ground is not', () => {
  const a = { nodes: [1, 2], coords: [[0, 51], [0.006, 51]] as [number, number][] };
  const near = { nodes: [3, 4], coords: [[0, 51.0004], [0.006, 51.0004]] as [number, number][] }; // 0.0004 degrees is about 44 m
  const far = { nodes: [5, 6], coords: [[0, 51.0005], [0.006, 51.0005]] as [number, number][] }; // about 56 m
  assert.equal(mergeWays([a, near], new SegmentIndex(), [], () => true).length, 1);
  assert.equal(mergeWays([a, far], new SegmentIndex(), [], () => true).length, 2);
});
