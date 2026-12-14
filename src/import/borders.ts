// Where only main lines are read, a lesser line that crosses a border would stop
// at it. Each one listed here is followed through, and no further.
import { metres, type LonLat } from './geo.ts';

/** Where each cross-border line has to get from and to: roughly, the two stations. */
export const LINKS: [name: string, from: LonLat, to: LonLat][] = [
  // Switzerland and Italy
  ['Centovalli', [8.61, 46.155], [8.295, 46.115]],
  ['Bernina', [10.141, 46.236], [10.168, 46.216]],
  ['Valtellina', [10.168, 46.216], [9.393, 45.856]],
  ['Mendrisio to Varese', [8.945, 45.853], [8.83, 45.816]],
  ['Porto Ceresio to Varese', [8.903, 45.904], [8.83, 45.816]],
  ['Luino', [8.944, 46.152], [8.79, 45.66]],
  ['Como Lago to Saronno', [9.085, 45.813], [9.031, 45.626]],
  // Switzerland and France
  ['Mont Blanc Express', [6.958, 46.054], [6.701, 45.907]],
  ['Le Locle to Morteau', [6.75, 47.056], [6.605, 47.054]],
  ['Morteau to Besancon', [6.605, 47.054], [6.022, 47.247]],
  ['Les Verrieres to Frasne', [6.48, 46.903], [6.16, 46.855]],
  ['Vallorbe to Frasne', [6.373, 46.713], [6.16, 46.855]],
  ['Delle to Belfort', [7.0, 47.508], [6.854, 47.633]],
  ['Geneva to Annemasse', [6.142, 46.21], [6.237, 46.199]],
  ['Basel to Mulhouse', [7.589, 47.547], [7.343, 47.742]],
  // Switzerland and Germany
  ['High Rhine west', [7.608, 47.567], [8.217, 47.622]],
  ['High Rhine east', [8.217, 47.622], [8.633, 47.698]],
  ['Wiese valley', [7.608, 47.567], [7.849, 47.705]],
  ['Weil to Lorrach', [7.608, 47.593], [7.662, 47.614]],
  ['Schaffhausen to Singen', [8.633, 47.698], [8.841, 47.758]],
  ['Konstanz to Radolfzell', [9.177, 47.659], [8.971, 47.736]],
  // Switzerland and Austria, and Austria's neighbours
  ['St Margrethen to Lindau', [9.637, 47.453], [9.681, 47.545]],
  ['Buchs to Feldkirch', [9.476, 47.168], [9.601, 47.241]],
  ['Puster valley', [12.42, 46.748], [11.61, 46.789]],
  // Other borders
  ['Enschede to Gronau', [6.89, 52.222], [7.022, 52.212]],
  ['Heerlen to Herzogenrath', [5.975, 50.891], [6.094, 50.871]],
  ['Lille to Tournai', [3.071, 50.636], [3.397, 50.613]],
  ['Lille to Kortrijk', [3.071, 50.636], [3.264, 50.824]],
  ['Jeumont to Charleroi', [4.101, 50.296], [4.438, 50.405]],
];

/** How far round a link its track is looked for, and how close an end must be. */
const MARGIN = 0.3, REACH = 600;

export const inLinkBox = ([x, y]: LonLat, from: LonLat, to: LonLat) =>
  x >= Math.min(from[0], to[0]) - MARGIN && x <= Math.max(from[0], to[0]) + MARGIN &&
  y >= Math.min(from[1], to[1]) - MARGIN && y <= Math.max(from[1], to[1]) + MARGIN;

export const nearLink = (at: LonLat) => LINKS.some(([, from, to]) => inLinkBox(at, from, to));

export interface Track { id: number; nodes: number[]; coords: LonLat[]; drawn: boolean }

/**
 * The undrawn track on the way from one place to the other, keeping to track
 * already drawn wherever it can. Null if the two are not joined.
 */
export function follow(tracks: Track[], from: LonLat, to: LonLat): number[] | null {
  const edges = new Map<number, { to: number; cost: number; way?: number }[]>();
  // How far each node near an end is from it.
  const starts = new Map<number, number>(), ends = new Map<number, number>();
  const add = (a: number, edge: { to: number; cost: number; way?: number }) => {
    const list = edges.get(a);
    if (list) list.push(edge); else edges.set(a, [edge]);
  };
  for (const t of tracks) {
    t.nodes.forEach((n, i) => {
      const a = metres(t.coords[i], from), b = metres(t.coords[i], to);
      if (a < REACH) starts.set(n, a);
      if (b < REACH) ends.set(n, b);
      if (!i) return;
      const cost = metres(t.coords[i - 1], t.coords[i]) * (t.drawn ? 0.7 : 1), way = t.drawn ? undefined : t.id;
      add(t.nodes[i - 1], { to: n, cost, way });
      add(n, { to: t.nodes[i - 1], cost, way });
    });
  }

  // Dijkstra, with a binary heap of [cost, node].
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  };
  const pop = () => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (let down = 1; down < heap.length; down = 2 * i + 1) {
        if (down + 1 < heap.length && heap[down + 1][0] < heap[down][0]) down++;
        if (heap[down][0] >= last[0]) break;
        heap[i] = heap[down];
        i = down;
      }
      heap[i] = last;
    }
    return top;
  };

  const best = new Map<number, number>(), back = new Map<number, { from: number; way?: number }>();
  // Stopping short of a station costs more than the track to reach it.
  const SHORT = 3;
  for (const [n, short] of starts) {
    best.set(n, short * SHORT);
    push([short * SHORT, n]);
  }
  let end: number | undefined, score = Infinity;
  while (heap.length) {
    const [cost, node] = pop();
    if (cost > best.get(node)!) continue;
    if (cost >= score) break;
    const short = ends.get(node);
    if (short !== undefined && cost + short * SHORT < score) {
      end = node;
      score = cost + short * SHORT;
    }
    for (const edge of edges.get(node) ?? []) {
      const total = cost + edge.cost;
      if (total >= (best.get(edge.to) ?? Infinity)) continue;
      best.set(edge.to, total);
      back.set(edge.to, { from: node, way: edge.way });
      push([total, edge.to]);
    }
  }
  if (end === undefined) return null;
  const used = new Set<number>();
  for (let step = back.get(end); step; step = back.get(step.from)) if (step.way !== undefined) used.add(step.way);
  return [...used];
}
