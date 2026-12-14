// The website cannot be dragged past its east edge. Wide screens see beyond it
// when zoomed out, so the land and lines there fade away into the sea.
import type { StyleSpecification } from 'maplibre-gl';

/** Where the fade starts, and where nothing shows any more. */
const FROM = 8, TO = 10.2;
// Far enough that no screen sees past the cover itself.
const EAST = 90, NORTH = 82, SOUTH = 20;

export function fadeEast(style: StyleSpecification, sea: string): StyleSpecification {
  const canvas = document.createElement('canvas');
  canvas.width = (EAST - FROM) * 10;
  canvas.height = 2;
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = sea;
  for (let x = 0; x < canvas.width; x++) {
    const t = Math.min(1, x / ((TO - FROM) * 10));
    paint.globalAlpha = t * t * (3 - 2 * t); // eases in and out, so neither end shows as a line
    paint.fillRect(x, 0, 1, canvas.height);
  }
  style.sources.fade = {
    type: 'image', url: canvas.toDataURL(),
    coordinates: [[FROM, NORTH], [EAST, NORTH], [EAST, SOUTH], [FROM, SOUTH]],
  };
  // Last, so that it covers station names as well.
  style.layers.push({ id: 'fade', type: 'raster', source: 'fade', paint: { 'raster-fade-duration': 0 } });
  return style;
}
