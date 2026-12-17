// Builds the MapLibre style from the theme and the switches.
import type { ExpressionSpecification, FilterSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { THEMES, type Mode } from './theme.ts';
import type { Switches } from './layers.ts';

export interface Sources { countries: string; sea: string; lines: string; stations: string; glyphs: string }

type Stops = [zoom: number, value: number][];
const byZoom = (stops: Stops): ExpressionSpecification =>
  ['interpolate', ['linear'], ['zoom'], ...stops.flat()] as unknown as ExpressionSpecification;

const all = (...parts: unknown[]) => ['all', ...parts] as unknown as FilterSpecification;
const is = (key: string, value: unknown) => ['==', ['get', key], value];
const not = (key: string, values: readonly string[]) => ['!', ['in', ['get', key], ['literal', values]]];

export const HATCH = 'hatch';
export const RING = 'ring';
/** The zoom from which tram lines are drawn hollow. */
const HOLLOW = 11;

/** Grey edges, pale centre and diagonal bars; stretched along construction lines. */
export function hatchImage(mode: Mode): ImageData {
  const { track, hatchFill } = THEMES[mode];
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 20;
  const c = canvas.getContext('2d')!;
  c.fillStyle = hatchFill;
  c.fillRect(0, 0, 32, 20);
  c.strokeStyle = track;
  c.lineWidth = 6;
  for (const x of [-32, 0, 32]) {
    c.beginPath();
    c.moveTo(x, 22);
    c.lineTo(x + 24, -2);
    c.stroke();
  }
  c.fillStyle = track;
  c.fillRect(0, 0, 32, 4);
  c.fillRect(0, 16, 32, 4);
  return c.getImageData(0, 0, 32, 20);
}

/** A white dot with a bold dashed outline: a station that is yet to open. */
export function ringImage(mode: Mode): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 48;
  const c = canvas.getContext('2d')!;
  c.beginPath();
  c.arc(24, 24, 19, 0, Math.PI * 2);
  c.fillStyle = THEMES[mode].dot;
  c.fill();
  // Dark grey in both modes, so the dashes stand out from the white inside.
  c.strokeStyle = THEMES.light.track;
  c.lineWidth = 6;
  // Six dashes round the ring.
  c.setLineDash([11.2, 8.7]);
  c.stroke();
  return c.getImageData(0, 0, 48, 48);
}

/** The pictures the style asks for by name. */
export const styleImage = (id: string, mode: Mode): ImageData | null =>
  id === HATCH ? hatchImage(mode) : id === RING ? ringImage(mode) : null;

export function buildStyle(mode: Mode, on: Switches, sources: Sources): StyleSpecification {
  const theme = THEMES[mode];
  const hiddenKinds: string[] = (['heritage', 'metro', 'tram', 'miniature'] as const).filter((k) => !on[k]);
  const hidden = not('k', hiddenKinds);
  // Narrow gauge is drawn thinner, heritage railways at half width, trams a little thinner still.
  const scaled = (scale: number) => byZoom(([[5, 1.1], [8, 2.1], [11, 4.2], [14, 7]] as Stops).map(([zoom, width]) =>
    [zoom, ['case', is('n', 1), width * scale * 0.6,
      ['match', ['get', 'k'], 'heritage', width * scale * 0.5, 'tram', width * scale * 0.45, width * scale]] as unknown as number]));
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
  const shownIf = (visible: boolean) => (visible ? 'visible' : 'none');

  const line = (id: string, status: string, color: string, scale: number, visible: boolean,
    only?: unknown[], maxzoom = 24): LayerSpecification => ({
    id, type: 'line', source: 'lines',
    filter: all(hidden, is('s', status), ...(only ? [only] : [])),
    maxzoom,
    layout: { ...round, visibility: shownIf(visible) },
    paint: { 'line-color': color, 'line-width': scaled(scale) },
  });

  // The colour under a tram line: its country, which the importer records on it.
  const ground = ['match', ['get', 'g'], ...Object.entries(theme.countries).flat(), theme.sea] as unknown as ExpressionSpecification;

  const layers: LayerSpecification[] = [
    { id: 'sea-base', type: 'background', paint: { 'background-color': theme.sea } },
    {
      id: 'countries', type: 'fill', source: 'countries',
      paint: {
        'fill-color': ['match', ['get', 'country'], ...Object.entries(theme.countries).flat(), theme.sea] as unknown as ExpressionSpecification,
        'fill-antialias': false,
      },
    },
    // Neighbouring countries are drawn separately, so their edges do not quite meet and thin slivers of
    // sea show between them. A stroke in the same colour, about 300 m wide at every zoom, covers them.
    {
      id: 'countries-edge', type: 'line', source: 'countries', layout: { 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', 'country'], ...Object.entries(theme.countries).flat(), theme.sea] as unknown as ExpressionSpecification,
        'line-width': ['interpolate', ['exponential', 2], ['zoom'], 6, 0.2, 8, 0.8, 16, 205],
      },
    },
    { id: 'sea', type: 'fill', source: 'sea', paint: { 'fill-color': theme.sea, 'fill-antialias': false } },
    ...(on.streets ? [{
      id: 'streets', type: 'raster', source: 'streets',
      // Dimmed so the railways stand out over it.
      paint: mode === 'dark' ? { 'raster-brightness-max': 0.55, 'raster-saturation': -0.5 } : { 'raster-saturation': -0.5 },
    } satisfies LayerSpecification] : []),
    line('removed', 'removed', theme.removed, 0.6, on.removed),
    line('disused', 'disused', theme.disused, 0.8, on.disused),
    // Hatching is illegible when small, so far out it is a dashed line.
    {
      id: 'construction-far', type: 'line', source: 'lines', maxzoom: 8,
      filter: all(hidden, is('s', 'construction')),
      layout: { visibility: shownIf(on.construction) },
      paint: { 'line-color': theme.track, 'line-width': scaled(1), 'line-dasharray': [2, 1] },
    },
    {
      id: 'construction', type: 'line', source: 'lines', minzoom: 8,
      filter: all(hidden, is('s', 'construction')),
      layout: { visibility: shownIf(on.construction), 'line-join': 'round' },
      paint: { 'line-pattern': HATCH, 'line-width': scaled(1) },
    },
    line('open', 'open', theme.track, 1, true, ['!=', ['get', 'k'], 'tram']),
    // Further out, hollow lines would be too fine to see, so trams are just thin.
    line('open-tram', 'open', theme.track, 1, true, is('k', 'tram'), HOLLOW),
    // Close in, trams are hollow. Every outer edge is drawn before any middle, so
    // that where lines meet no edge runs across another line.
    ...([['tram-edge', theme.track, [[11, 4.7], [14, 7.9]]], ['tram-middle', ground, [[11, 2.1], [14, 3.5]]]] as const)
      .map(([id, color, widths]): LayerSpecification => ({
        id, type: 'line', source: 'lines', minzoom: HOLLOW,
        filter: all(hidden, is('k', 'tram'), is('s', 'open')),
        layout: round,
        paint: { 'line-color': color, 'line-width': byZoom(widths as unknown as Stops) },
      })),
  ];

  // Each kind of station appears, and is named, from its own zoom.
  const stationKinds = [
    { k: 'tram', dot: 10, name: 12.5 },
    { k: 'miniature', dot: 10, name: 11.5 },
    { k: 'metro', dot: 8.5, name: 11 },
    { k: 'heritage', dot: 6.5, name: 9.5 },
    { k: 'national', dot: 4, name: 8.5 },
  ] as const;
  const stationStatus = not('s', [...(on.closed ? [] : ['closed']), ...(on.construction ? [] : ['construction'])]);
  const shown = stationKinds.filter((s) => !hiddenKinds.includes(s.k));

  const point = ['==', ['geometry-type'], 'Point'];
  for (const { k, dot } of shown) {
    layers.push({
      id: `dot-${k}`, type: 'circle', source: 'stations', minzoom: dot,
      filter: all(point, ['!=', ['get', 'extra'], 'name'], is('k', k), ['!=', ['get', 's'], 'construction'], stationStatus),
      paint: {
        'circle-radius': byZoom([[4, 0.8], [5, 1.1], [8, 2.2], [11, 4], [14, 6.5]]),
        'circle-color': ['match', ['get', 's'], 'closed', theme.removed, theme.dot] as unknown as ExpressionSpecification,
        'circle-stroke-color': theme.track,
        'circle-stroke-width': byZoom([[4, 0.4], [5, 0.6], [8, 1], [11, 1.6], [14, 2.2]]),
        'circle-pitch-alignment': 'map',
      },
    });
  }
  // A station yet to open is a dashed ring, from the same zoom as its dot.
  for (const { k, dot } of shown) {
    layers.push({
      id: `ring-${k}`, type: 'symbol', source: 'stations', minzoom: dot,
      filter: all(point, ['!=', ['get', 'extra'], 'name'], is('k', k), is('s', 'construction'), stationStatus),
      layout: {
        'icon-image': RING,
        'icon-size': byZoom([[4, 0.09], [5, 0.13], [8, 0.25], [11, 0.45], [14, 0.8], [16, 0.8]]),
        'icon-allow-overlap': true, 'icon-ignore-placement': true,
      },
    });
  }
  // Below this zoom the two dots of one station are too close to put a name between.
  const APART = 14;
  const plain = ['!', ['has', 'extra']];
  // Later layers win label collisions, so national names go on last.
  for (const { k, name } of shown) {
    const label = (id: string, filter: unknown[], minzoom: number, maxzoom: number, between = false): LayerSpecification => ({
      id, type: 'symbol', source: 'stations', minzoom, maxzoom,
      filter: all(point, ...filter, is('k', k), stationStatus),
      layout: {
        'text-field': ['get', 'name'], 'text-font': ['Noto Sans Medium'],
        'text-size': byZoom([[8, 11], [14, 14]]),
        ...(between ? {} : {
          'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
          'text-radial-offset': 0.7, 'text-justify': 'auto',
        }),
      },
      paint: { 'text-color': theme.name, 'text-halo-color': theme.halo, 'text-halo-width': 1.6 },
    });
    layers.push(
      label(`name-${k}`, [plain, ['!', ['has', 'twin']]], name, 24),
      label(`name-${k}-twin`, [['has', 'twin']], name, APART),
      label(`name-${k}-between`, [is('extra', 'name')], APART, 24, true),
    );
  }

  return {
    version: 8,
    glyphs: sources.glyphs,
    sources: {
      streets: {
        type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19,
        attribution: '© OpenStreetMap contributors',
      },
      countries: { type: 'geojson', data: sources.countries, tolerance: 0.3 },
      sea: { type: 'geojson', data: sources.sea, tolerance: 0.3, attribution: '© OpenStreetMap contributors' },
      lines: { type: 'geojson', data: sources.lines, maxzoom: 16, tolerance: 0.15 },
      stations: { type: 'geojson', data: sources.stations, maxzoom: 14 },
    },
    layers,
  };
}
