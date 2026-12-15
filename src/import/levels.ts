// Some stations have platforms on a second line. Where that line crosses the
// station's own, usually underneath, the dot moves to the crossing. Where it does
// not cross, it gets a second dot of its own.
import { groundScale, metres, project, unproject, type LonLat } from './geo.ts';
import { SegmentIndex } from './merge.ts';

export interface Stop { name: string; at: LonLat }
export interface Link { name: string; from: LonLat; to: LonLat }

/** "Glasgow Queen Street (Low Level)" and "London Euston" match their stations. */
const bare = (name: string) =>
  name.toLowerCase().replace(/\(.*?\)/g, '').replace(/\b(low|high) level\b|^london /g, '').replace(/[^a-z0-9]+/g, '');

type XY = [number, number];

/** Where two segments cross, if they do. */
function crossing(a: XY, b: XY, c: XY, d: XY): XY | null {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
  const turn = rx * sy - ry * sx;
  if (!turn) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / turn;
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / turn;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * rx, a[1] + t * ry] : null;
}

/**
 * How far from the station a crossing may be and still count as the platforms underneath it.
 * Further out it is another junction: a dot dragged that far (up to 300 m, once track joined up
 * better) was off its platforms, and the line was cut back to it.
 */
const UNDER = 100;

/** The crossing of two lines nearest to `at` within UNDER metres, with the segment of the first it is on. */
function meeting(own: LonLat[], other: LonLat[], at: LonLat) {
  const a = own.map(project), b = other.map(project);
  let best: { point: LonLat; segment: number; away: number } | null = null;
  for (let i = 1; i < a.length; i++) {
    for (let j = 1; j < b.length; j++) {
      const hit = crossing(a[i - 1], a[i], b[j - 1], b[j]);
      if (!hit) continue;
      const point = unproject(hit), away = metres(point, at);
      if (away < UNDER && (!best || away < best.away)) best = { point, segment: i, away };
    }
  }
  return best;
}

/** Cuts off a short dead end left beyond a station that has moved back from it. */
function trim(line: LonLat[], segment: number, at: LonLat, lines: LonLat[][]) {
  const dead = (tip: LonLat) => !lines.some((o) => o !== line && o.some((p) => metres(p, tip) < 10));
  const end = line[line.length - 1];
  if (metres(at, end) < 150 && dead(end)) line.splice(segment, line.length - segment, at);
  else if (metres(at, line[0]) < 150 && dead(line[0])) line.splice(0, segment, at);
}

export function lowerPlatforms(stations: Stop[], stops: Stop[], lines: LonLat[][]): Link[] {
  const byName = new Map<string, LonLat[]>();
  for (const s of stops) {
    const list = byName.get(bare(s.name));
    if (list) list.push(s.at); else byName.set(bare(s.name), [s.at]);
  }
  const all = new SegmentIndex();
  const each = lines.map((line) => {
    const xy = line.map(project);
    all.addLine(xy);
    const index = new SegmentIndex();
    index.addLine(xy);
    return { line, index };
  });

  const out: Link[] = [];
  for (const station of stations) {
    const near = (byName.get(bare(station.name)) ?? [])
      .map((at) => ({ at, away: metres(at, station.at) }))
      .filter((s) => s.away >= 30 && s.away < 300)
      .sort((a, b) => a.away - b.away);
    if (!near.length) continue;
    // The lines the station's dot already sits on.
    const p = project(station.at), scale = groundScale(station.at[1]);
    const served = each.filter((l) => l.index.nearest(p, 8 / scale));
    for (const { at } of near) {
      const hit = all.nearest(project(at), 40 / scale);
      if (!hit || served.some((l) => l.index.nearest(hit.point, 8 / scale))) continue;
      const others = each.filter((l) => l.index.nearest(hit.point, 8 / scale));
      const cross = served.flatMap((own) => others.map((other) => ({ own, at: meeting(own.line, other.line, station.at) })))
        .filter((c) => c.at).sort((a, b) => a.at!.away - b.at!.away)[0];
      if (cross) {
        station.at = cross.at!.point;
        trim(cross.own.line, cross.at!.segment, station.at, lines);
        break;
      }
      const to = unproject(hit.point);
      if (metres(to, station.at) < 30) continue;
      out.push({ name: station.name, from: station.at, to });
      served.push(...others);
    }
  }
  return out;
}
