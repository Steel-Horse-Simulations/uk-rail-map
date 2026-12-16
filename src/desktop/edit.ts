// Edit mode in the window: the tools, the notes of what has been changed, and "tidy this".
import type { Map as MapView, MapMouseEvent } from 'maplibre-gl';
import { lengthMetres, metres, type LonLat } from '../import/geo.ts';
import { filterFor, type LineLayers, EDITS } from '../edit/display.ts';
import { EditLog, type Note } from '../edit/log.ts';
import { inside, LineStore, near, type Box, type Held } from '../edit/lines.ts';
import { nearest, suggest, type Suggestion } from '../edit/tidy.ts';
import type { Bridge } from './preload.ts';

type Tool = 'select' | 'box' | 'tidy';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const text = (tag: string, content: string, cls = '') => Object.assign(document.createElement(tag), { textContent: content, className: cls });
const fc = (lines: Held[]) => ({ type: 'FeatureCollection' as const, features: lines.map((l) => ({ type: 'Feature' as const, properties: { ...l.props, key: l.key }, geometry: { type: 'LineString' as const, coordinates: l.coords } })) });
const km = (lines: Held[]) => lines.reduce((s, l) => s + lengthMetres(l.coords), 0) / 1000;
/** More lines than this inside one box is too many to look at or to offer joins for. */
const MOST_LINES = 4000;
/** How much of a suggestion is drawn on the map: this many metres round the place it is about. */
const SHOWN = 150;

export interface Editing {
  /** The imported lines changed (an update was applied): look the edits up again. */
  reload(): Promise<void>;
  /** The style was rebuilt: draw the edits again. */
  restyle(): void;
}

export async function editing(map: MapView, bridge: Bridge, hooks: { url(): string; layers(): LineLayers[]; visible(props: Record<string, unknown>): boolean }): Promise<Editing> {
  const log = EditLog.from(await bridge.editLoad());
  let store: LineStore | null = null;
  let loading: Promise<LineStore> | null = null;
  let tool: Tool | null = null;
  let selection: Held[] = [];
  let suggestions: Suggestion[] = [];
  let shown: Suggestion | null = null;
  let area: Box | null = null;
  const rejected = new Set<string>();
  let saving: ReturnType<typeof setTimeout> | undefined;

  const load = () => loading ??= (async () => {
    $('edit-note').textContent = 'Loading the lines';
    const data = await (await fetch(hooks.url())).json() as { features: { properties: Record<string, unknown>; geometry: { coordinates: unknown } }[] };
    store = new LineStore(data.features);
    $('edit-note').textContent = '';
    return store;
  })();

  // ---- the map: the edits, the selection and the suggestions ----
  const SELECTED = 'edit-selected-lines', OLD = 'edit-tidy-old', NEW = 'edit-tidy-new';
  const overlays = () => {
    for (const id of [SELECTED, OLD, NEW]) {
      if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: fc([]) });
    }
    if (!map.getLayer(SELECTED)) {
      map.addLayer({ id: OLD, type: 'line', source: OLD, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ff6b6b', 'line-width': 6, 'line-opacity': 0.85 } });
      map.addLayer({ id: NEW, type: 'line', source: NEW, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#3ddc84', 'line-width': 3.5 } });
      map.addLayer({ id: SELECTED, type: 'line', source: SELECTED, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#4c8dff', 'line-width': 6, 'line-opacity': 0.9 } });
    }
  };
  const setData = (id: string, lines: Held[]) => (map.getSource(id) as unknown as { setData(d: unknown): void } | undefined)?.setData(fc(lines));

  /** Draws the imported lines under the notes that are on. */
  function paint() {
    // The style may be loading; it draws the edits again when it has loaded.
    try { overlays(); } catch { return; }
    const display = store ? log.display(store) : { hidden: [] as number[], added: [] as Held[], stale: new Set<number>() };
    for (const layer of hooks.layers()) if (map.getLayer(layer.id)) map.setFilter(layer.id, filterFor(layer, display.hidden) ?? null);
    setData(EDITS, display.added);
    setData(SELECTED, selection);
    setData(OLD, shown ? near(shown.before, shown.near, SHOWN) : []);
    setData(NEW, shown ? near(shown.after, shown.near, SHOWN) : []);
  }

  const place = (at: LonLat) => {
    let best: { name: string; d: number } | null = null;
    for (const f of map.querySourceFeatures('stations')) {
      const name = f.properties?.name as string | undefined;
      if (!name || f.geometry.type !== 'Point') continue;
      const d = metres(at, f.geometry.coordinates as LonLat);
      if (d < 5000 && (!best || d < best.d)) best = { name, d };
    }
    return best ? ` near ${best.name}` : '';
  };

  // ---- the lists in the side panel ----
  function lists() {
    const display = store ? log.display(store) : null;
    $('edit-changes-title').textContent = `Your changes (${log.notes.length})`;
    const ul = $('edit-changes');
    ul.replaceChildren();
    for (const note of [...log.notes].reverse()) {
      const li = document.createElement('li');
      li.className = (note.off ? 'off ' : '') + (display?.stale.has(note.id) ? 'stale' : '');
      const label = text('span', note.label);
      const toggle = text('a', note.off ? 'Switch on again' : 'Put back');
      toggle.addEventListener('click', (e) => { e.stopPropagation(); log.toggle(note.id); changed(); });
      li.append(label, toggle);
      li.addEventListener('click', () => map.flyTo({ center: note.near, zoom: Math.max(map.getZoom(), 14), offset: [-150, 0] }));
      ul.append(li);
    }
    if (!log.notes.length) ul.append(text('li', 'Nothing changed yet.'));
    $<HTMLButtonElement>('edit-undo').disabled = !log.canUndo;
    $<HTMLButtonElement>('edit-redo').disabled = !log.canRedo;
    $<HTMLButtonElement>('edit-delete').disabled = selection.length === 0;

    const sel = $('edit-selected');
    sel.replaceChildren();
    if (!selection.length) sel.append(text('p', tool === 'box' ? 'Drag a box round the lines to select.' : 'Click a line to select it, or use Box select.'));
    else if (selection.length === 1) {
      const { props } = selection[0];
      for (const [label, value] of [['Kind', props.k], ['State', props.s], ['Length', `${km(selection).toFixed(2)} km`], ['Points', selection[0].coords.length]]) {
        sel.append(text('p', `${label}: ${value}`));
      }
    } else sel.append(text('p', `${selection.length} lines selected, ${km(selection).toFixed(1)} km.`));

    $('edit-tidy-section').hidden = tool !== 'tidy' || area === null;
    const tidy = $('edit-tidy');
    tidy.replaceChildren();
    $('edit-tidy-title').textContent = `Tidy suggestions (${suggestions.length})`;
    if (!suggestions.length) tidy.append(text('p', 'Nothing to tidy in this box.'));
    else {
      const all = text('a', `Accept all ${suggestions.length}`);
      all.addEventListener('click', () => accept(suggestions));
      tidy.append(all);
    }
    for (const s of suggestions) {
      const row = document.createElement('div');
      row.className = 'tidy' + (shown === s ? ' shown' : '');
      const actions = document.createElement('div');
      for (const [label, run] of [['Show', () => show(s)], ['Accept', () => accept([s])], ['Reject', () => reject(s)]] as const) {
        const a = text('a', label);
        a.addEventListener('click', run);
        actions.append(a);
      }
      row.append(text('span', s.label), actions);
      tidy.append(row);
    }
  }

  function changed() {
    paint();
    lists();
    clearTimeout(saving);
    saving = setTimeout(() => { void bridge.editSave(log.toJSON()); }, 250);
  }

  // ---- tools ----
  function setTool(next: Tool | null) {
    tool = next;
    for (const t of ['select', 'box', 'tidy'] as const) $(`tool-${t}`).classList.toggle('on', tool === t);
    document.body.classList.toggle('editing', tool !== null);
    document.body.classList.toggle('drawing', tool === 'box' || tool === 'tidy');
    if (tool === 'box' || tool === 'tidy') map.dragPan.disable(); else map.dragPan.enable();
    if (tool !== 'tidy') { suggestions = []; shown = null; area = null; }
    lists();
    paint();
  }

  function discard(deleted: Held[]) {
    const label = `Deleted ${deleted.length === 1 ? 'a line' : `${deleted.length} lines`}${place(centreOf(deleted))}`;
    log.record('delete', label, deleted, []);
    selection = [];
    changed();
  }

  function accept(list: Suggestion[]) {
    // Several at once can touch the same line, so each is checked against the lines as they now stand.
    for (const s of list) {
      if (!store) return;
      const live = new Set(log.current(store, boxAround(s.before), log.display(store)).map((l) => l.key));
      if (!s.before.every((l) => live.has(l.key))) continue;
      log.record('tidy', `${s.label}${place(s.near)}`, s.before, s.after, s.near);
    }
    shown = null;
    refreshSuggestions();
    changed();
  }
  function reject(s: Suggestion) {
    rejected.add(s.id);
    if (shown === s) shown = null;
    suggestions = suggestions.filter((x) => x !== s);
    lists();
    paint();
  }
  function show(s: Suggestion) {
    shown = s;
    map.flyTo({ center: s.near, zoom: 17, offset: [-20, 0], duration: 600 });
    lists();
    paint();
  }
  function refreshSuggestions() {
    if (!store || !area) return;
    const lines = log.current(store, area).filter((l) => hooks.visible(l.props));
    suggestions = lines.length > MOST_LINES ? [] : suggest(lines).filter((s) => !rejected.has(s.id));
    if (shown && !suggestions.some((s) => s.id === shown!.id)) shown = null;
  }

  async function boxSelect(box: Box) {
    const s = await load();
    const lines = log.current(s, box).filter((l) => hooks.visible(l.props) && inside(l.coords, box));
    selection = lines;
    $('edit-note').textContent = `${lines.length === 1 ? '1 line' : `${lines.length} lines`} inside the box.`;
    lists();
    paint();
  }
  async function tidyBox(box: Box) {
    const s = await load();
    if (log.current(s, box).length > MOST_LINES) { $('edit-note').textContent = 'That box holds too many lines. Draw a smaller one.'; return; }
    area = box;
    shown = null;
    refreshSuggestions();
    $('edit-note').textContent = '';
    lists();
    paint();
  }

  // Click a line to select it.
  map.on('click', async (e: MapMouseEvent) => {
    if (tool !== 'select') return;
    const s = await load();
    const reach = 7;
    const a = map.unproject([e.point.x - reach, e.point.y + reach]), b = map.unproject([e.point.x + reach, e.point.y - reach]);
    const box: Box = [a.lng, a.lat, b.lng, b.lat];
    const at: LonLat = [e.lngLat.lng, e.lngLat.lat];
    let best: { line: Held; d: number } | null = null;
    for (const line of log.current(s, box).filter((l) => hooks.visible(l.props))) {
      const hit = nearest(at, line.coords);
      if (hit && (!best || hit.metres < best.d)) best = { line, d: hit.metres };
    }
    // 7 pixels of ground at this zoom.
    const limit = metres(at, [map.unproject([e.point.x + reach, e.point.y]).lng, at[1]]);
    selection = best && best.d <= limit ? [best.line] : [];
    $('edit-note').textContent = '';
    lists();
    paint();
  });

  // Drag a box (for Box select and Tidy this).
  let start: { x: number; y: number } | null = null;
  const frame = $('edit-box');
  map.on('mousedown', (e: MapMouseEvent) => { if (tool === 'box' || tool === 'tidy') start = { x: e.point.x, y: e.point.y }; });
  map.on('mousemove', (e: MapMouseEvent) => {
    if (!start) return;
    const left = Math.min(start.x, e.point.x), top = Math.min(start.y, e.point.y);
    Object.assign(frame.style, { left: `${left}px`, top: `${top}px`, width: `${Math.abs(e.point.x - start.x)}px`, height: `${Math.abs(e.point.y - start.y)}px` });
    frame.hidden = false;
  });
  map.on('mouseup', (e: MapMouseEvent) => {
    if (!start) return;
    const from = start;
    start = null;
    frame.hidden = true;
    if (Math.abs(e.point.x - from.x) < 6 || Math.abs(e.point.y - from.y) < 6) return;
    const a = map.unproject([Math.min(from.x, e.point.x), Math.max(from.y, e.point.y)]), b = map.unproject([Math.max(from.x, e.point.x), Math.min(from.y, e.point.y)]);
    const box: Box = [a.lng, a.lat, b.lng, b.lat];
    if (tool === 'box') void boxSelect(box); else void tidyBox(box);
  });

  // ---- buttons ----
  $('edit-open').addEventListener('click', async () => {
    $('edit-bar').hidden = false;
    $('edit-side').hidden = false;
    setTool('select');
    await load();
    changed();
  });
  $('edit-done').addEventListener('click', () => {
    setTool(null);
    selection = []; suggestions = []; shown = null; area = null;
    $('edit-bar').hidden = true;
    $('edit-side').hidden = true;
    $('edit-note').textContent = '';
    paint();
  });
  for (const t of ['select', 'box', 'tidy'] as const) $(`tool-${t}`).addEventListener('click', () => { selection = []; setTool(t); });
  $('edit-delete').addEventListener('click', () => { if (selection.length) discard(selection); });
  const undo = () => { if (log.undo()) changed(); };
  const redo = () => { if (log.redo()) changed(); };
  $('edit-undo').addEventListener('click', undo);
  $('edit-redo').addEventListener('click', redo);
  window.addEventListener('keydown', (e) => {
    if (tool === null) return;
    if (e.key === 'Delete' && selection.length) discard(selection);
    else if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if (e.key === 'Escape') { selection = []; shown = null; lists(); paint(); }
  });

  // ---- start up ----
  // Edits already made are drawn from the start, which needs the lines to be loaded to find them.
  const restore = async () => { if (log.notes.length) { await load(); changed(); } };
  void restore();
  $('edit-note').textContent = '';

  Object.assign(window, { debugEdit: { open: () => $("edit-open").click(), tool: setTool, boxSelect, tidyBox, accept, show, undo, remove: () => selection.length && discard(selection), log, get suggestions() { return suggestions; } } });

  return {
    async reload() { loading = null; store = null; if (log.notes.length || tool !== null) { await load(); changed(); } },
    restyle() { paint(); },
  };
}

const boxAround = (lines: Held[]): Box => {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const l of lines) for (const [x, y] of l.coords) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; }
  return [w, s, e, n];
};
const centreOf = (lines: Held[]): LonLat => {
  const b = boxAround(lines);
  return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
};
export type { Note, Box };
