// Narrow gauge and other "national" track that stands on its own and is very
// short is a small railway in a park or a museum, not part of the network.
import { groundScale, lengthMetres, metres, project, type LonLat } from './geo.ts';
import { SegmentIndex } from './merge.ts';

export interface Piece {
  kind: string;
  status: string;
  nodes: number[];
  coords: LonLat[];
  /** Read from a "light" extract, where only main lines are seen, so nothing can be told. */
  light?: boolean;
}

const LIMIT = 1000;
/** Under this, a loose piece with no station is a stray stub, and is left to be removed. */
const STUB = 250;
/** An end this close to a longer line is a gap in the mapping, not a separate railway. */
const GAP = 20;

/**
 * The pieces to treat as small railways. Track is joined where it shares a
 * node, counting sidings and the like (`links`), which are not drawn. A piece
 * touching `continues` carries on along track that was not read.
 */
export function smallRailways<P extends Piece>(pieces: P[], links: number[][], continues: Set<number>, stations: LonLat[]): Set<P> {
  const parent = new Map<number, number>();
  const root = (n: number) => {
    let r = n;
    while (parent.has(r)) r = parent.get(r)!;
    while (n !== r) {
      const next = parent.get(n)!;
      parent.set(n, r);
      n = next;
    }
    return r;
  };
  for (const nodes of [...pieces.map((p) => p.nodes), ...links]) {
    for (let i = 1; i < nodes.length; i++) {
      const a = root(nodes[0]), b = root(nodes[i]);
      if (a !== b) parent.set(b, a);
    }
  }

  const networks = new Map<number, { pieces: P[]; length: number; leave: boolean }>();
  for (const piece of pieces) {
    const key = root(piece.nodes[0]);
    let network = networks.get(key);
    if (!network) networks.set(key, network = { pieces: [], length: 0, leave: false });
    network.pieces.push(piece);
    network.length += lengthMetres(piece.coords);
    // Anything but open, unfinished or disused national track leaves the whole network alone.
    if (piece.kind !== 'national' || piece.status === 'removed' || piece.light) network.leave = true;
  }
  for (const n of continues) {
    const network = networks.get(root(n));
    if (network) network.leave = true;
  }

  // Stations by the square they are in, to find one close by without trying them all.
  const squares = new Map<string, LonLat[]>();
  const square = ([x, y]: LonLat, dx = 0, dy = 0) => `${Math.floor(x * 200) + dx},${Math.floor(y * 200) + dy}`;
  for (const at of stations) {
    const list = squares.get(square(at));
    if (list) list.push(at); else squares.set(square(at), [at]);
  }
  const byStation = (c: LonLat) => [-1, 0, 1].some((x) => [-1, 0, 1].some((y) =>
    squares.get(square(c, x, y))?.some((s) => metres(c, s) < 100)));

  const short = [...networks.values()].filter((n) => !n.leave && n.length < LIMIT &&
    (n.length >= STUB || n.pieces.some((p) => p.coords.some(byStation))));
  const longer = new SegmentIndex();
  for (const network of networks.values()) {
    if (network.length < LIMIT) continue;
    for (const piece of network.pieces) longer.addLine(piece.coords.map(project) as [number, number][]);
  }
  const atGap = (at: LonLat) => !!longer.nearest(project(at), GAP / groundScale(at[1]));
  return new Set(short.filter((n) => !n.pieces.some((p) => atGap(p.coords[0]) || atGap(p.coords[p.coords.length - 1])))
    .flatMap((n) => n.pieces));
}
