// The website cannot be dragged far past its east or south edges. Wide or tall
// screens see beyond them when zoomed out, so the land and lines there fade
// away into the sea.
import type { StyleSpecification } from 'maplibre-gl';

/** Where each fade starts, and where nothing shows any more. */
const EAST_FROM = 13, EAST_TO = 14.3;
const SOUTH_FROM = 43.15, SOUTH_TO = 42.6;
// Far enough that no screen sees past the covers themselves.
const WEST = -90, EAST = 90, NORTH = 82, SOUTH = 0;

/** Height on the map, which is not even from one latitude to the next. */
const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

/** A strip of the sea colour that thickens over its first `solid` of the way, then stays. */
function ramp(colour: string, solid: number, down: boolean): string {
  const LENGTH = 1000;
  const canvas = document.createElement('canvas');
  canvas.width = down ? 2 : LENGTH;
  canvas.height = down ? LENGTH : 2;
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = colour;
  for (let i = 0; i < LENGTH; i++) {
    const t = Math.min(1, i / (solid * LENGTH));
    paint.globalAlpha = t * t * (3 - 2 * t); // eases in and out, so neither end shows as a line
    paint.fillRect(down ? 0 : i, down ? i : 0, down ? 2 : 1, down ? 1 : 2);
  }
  return canvas.toDataURL();
}

export function fadeEdges(style: StyleSpecification, sea: string): StyleSpecification {
  const add = (id: string, url: string, west: number, north: number) => {
    style.sources[id] = { type: 'image', url, coordinates: [[west, north], [EAST, north], [EAST, SOUTH], [west, SOUTH]] };
    // Last, so that it covers station names as well.
    style.layers.push({ id, type: 'raster', source: id, paint: { 'raster-fade-duration': 0 } });
  };
  add('fade-east', ramp(sea, (EAST_TO - EAST_FROM) / (EAST - EAST_FROM), false), EAST_FROM, NORTH);
  add('fade-south', ramp(sea, (mercator(SOUTH_FROM) - mercator(SOUTH_TO)) / (mercator(SOUTH_FROM) - mercator(SOUTH)), true),
    WEST, SOUTH_FROM);
  return style;
}
