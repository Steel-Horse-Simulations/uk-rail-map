// Draws the owner's edits over the imported lines without reloading them: the imported
// lines the notes took away are filtered out, and the lines the notes put in their
// place are drawn from a small source of their own, in the same styles.
import type { FilterSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl';

export const EDITS = 'edits';
export const CLONE = '~edit';

const without = (hidden: number[], filter: unknown) =>
  (hidden.length ? ['all', ['!', ['in', ['get', 'ix'], ['literal', hidden]]], filter ?? ['all']] : filter) as FilterSpecification | undefined;

/** Every layer of imported lines, as it is drawn before any edit: the filter to put back when nothing is hidden. */
export interface LineLayers { id: string; filter: FilterSpecification | undefined }

/** The style with a copy of every line layer for the edited lines. */
export function withEdits(style: StyleSpecification): { style: StyleSpecification; layers: LineLayers[] } {
  const own = style.layers.filter((l) => 'source' in l && l.source === 'lines');
  if (!own.length) return { style, layers: [] };
  const last = style.layers.indexOf(own[own.length - 1]);
  const copies = own.map((l): LayerSpecification => ({ ...l, id: l.id + CLONE, source: EDITS }) as LayerSpecification);
  const layers = [...style.layers.slice(0, last + 1), ...copies, ...style.layers.slice(last + 1)];
  return {
    style: { ...style, layers, sources: { ...style.sources, [EDITS]: { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, maxzoom: 16, tolerance: 0.15 } } },
    layers: own.map((l) => ({ id: l.id, filter: ('filter' in l ? l.filter : undefined) as FilterSpecification | undefined })),
  };
}

/** The filter for one imported-lines layer once `hidden` are taken away. */
export const filterFor = (layer: LineLayers, hidden: number[]) => without(hidden, layer.filter);
