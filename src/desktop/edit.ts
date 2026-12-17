// Edit mode in the window: the tools, the notes of what has been changed, and "tidy this".
import type { Map as MapView, MapMouseEvent } from 'maplibre-gl';
import { lengthMetres, metres, type LonLat } from '../import/geo.ts';
import { filterFor, type LineLayers, EDITS } from '../edit/display.ts';
import { EditLog, type Note } from '../edit/log.ts';
import { inside, LineStore, near, type Box, type Held } from '../edit/lines.ts';
import { nearest, suggest, type Suggestion } from '../edit/tidy.ts';
import { addPoint, movePoint, newLine, pointAt, removePoint, reshaped, snapTo, splitAt } from '../edit/shape.ts';
import type { Bridge } from './preload.ts';

type Tool = 'select' | 'box' | 'tidy' | 'draw';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const text = (tag: string, content: string, cls = '') => Object.assign(document.createElement(tag), { textContent: content, className: cls });
const fc = (lines: Held[]) => ({ type: 'FeatureCollection' as const, features: lines.map((l) => ({ type: 'Feature' as const, properties: { ...l.props, key: l.key }, geometry: { type: 'LineString' as const, coordinates: l.coords } })) });
const km = (lines: Held[]) => lines.reduce((s, l) => s + lengthMetres(l.coords), 0) / 1000;
/** More lines than this inside one box is too many to look at or to offer joins for. */
const MOST_LINES = 4000;
/** How much of a suggestion is drawn on the map: this many metres round the place it is about. */
const SHOWN = 150;
/** How close, in screen pixels, a click must be to a point, a line or a snap target. */
const GRAB = 9;
/** Colours for the lines being edited, so each stands out from the grey map and from its neighbours. */
const COLOURS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#d9a066', '#9775fa', '#f783ac', '#e599f7', '#a9e34b', '#3bc9db', '#ff8787'];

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
  /** The point of the selected line that is picked (for Delete and Split), or -1. */
  let picked = -1;
  /** The points clicked so far for a line being drawn, and where the pointer is now. */
  let drawing: LonLat[] = [];
  let pointer: LonLat | null = null;
  /** A point being dragged: the line as it was, and the line as it is now. */
  let dragging: { index: number; from: Held; coords: LonLat[] } | null = null;

  const load = () => loading ??= (async () => {
    $('edit-note').textContent = 'Loading the lines';
    const data = await (await fetch(hooks.url())).json() as { features: { properties: Record<string, unknown>; geometry: { coordinates: unknown } }[] };
    store = new LineStore(data.features);
    $('edit-note').textContent = '';
    return store;
  })();

  // ---- the map: the edits, the selection and the suggestions ----
  const SELECTED = 'edit-selected-lines', OLD = 'edit-tidy-old', NEW = 'edit-tidy-new', DRAFT = 'edit-draft', FRESH = 'edit-fresh', HANDLES = 'edit-handles', SNAP = 'edit-snap';
  const overlays = () => {
    for (const id of [SELECTED, OLD, NEW, DRAFT, FRESH, HANDLES, SNAP]) {
      if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: fc([]) });
    }
    if (!map.getLayer(SELECTED)) {
      map.addLayer({ id: FRESH, type: 'line', source: FRESH, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'colour'], 'line-width': 4.5 } });
      map.addLayer({ id: OLD, type: 'line', source: OLD, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ff6b6b', 'line-width': 6, 'line-opacity': 0.85 } });
      map.addLayer({ id: NEW, type: 'line', source: NEW, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#3ddc84', 'line-width': 3.5 } });
      map.addLayer({ id: SELECTED, type: 'line', source: SELECTED, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#4c8dff', 'line-width': 6, 'line-opacity': 0.9 } });
      map.addLayer({ id: DRAFT, type: 'line', source: DRAFT, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffd23f', 'line-width': 4, 'line-dasharray': [2, 1.5] } });
      map.addLayer({ id: HANDLES, type: 'circle', source: HANDLES, paint: { 'circle-radius': ['case', ['get', 'picked'], 7, 5], 'circle-color': ['case', ['get', 'picked'], '#ffd23f', '#ffffff'], 'circle-stroke-color': '#1f5fd6', 'circle-stroke-width': 2 } });
      map.addLayer({ id: SNAP, type: 'circle', source: SNAP, paint: { 'circle-radius': 9, 'circle-color': 'rgba(61,220,132,0.25)', 'circle-stroke-color': '#3ddc84', 'circle-stroke-width': 2 } });
    }
  };
  const setData = (id: string, lines: Held[]) => (map.getSource(id) as unknown as { setData(d: unknown): void } | undefined)?.setData(fc(lines));
  const setPoints = (id: string, points: { at: LonLat; picked?: boolean; index?: number }[]) =>
    (map.getSource(id) as unknown as { setData(d: unknown): void } | undefined)?.setData({
      type: 'FeatureCollection',
      features: points.map((p) => ({ type: 'Feature', properties: { picked: !!p.picked, index: p.index ?? 0 }, geometry: { type: 'Point', coordinates: p.at } })),
    });
  /** Ground metres that GRAB pixels cover at the pointer, so that "near" feels the same at every zoom. */
  const grabMetres = (at: LonLat) => {
    const p = map.project(at);
    return metres(at, [map.unproject([p.x + GRAB, p.y]).lng, at[1]]);
  };
  /** The one line whose points can be dragged: the selected line, while it is the only one. */
  const shaping = (): Held | null => (tool === 'select' && selection.length === 1 ? selection[0] : null);
  /** The pointer position, jumped to a nearby line end or point unless Ctrl is held. */
  function snapped(at: LonLat, off: boolean, skip?: string): { at: LonLat; snap: boolean } {
    if (off || !store) return { at, snap: false };
    const r = grabMetres(at);
    const box: Box = [at[0] - r / 50000, at[1] - r / 50000, at[0] + r / 50000, at[1] + r / 50000];
    const hit = snapTo(at, log.current(store, box).filter((l) => hooks.visible(l.props)), r, skip);
    return hit ? { at: hit.point, snap: true } : { at, snap: false };
  }
  function overlayPoints(snapAt: LonLat | null = null) {
    const line = dragging ? { ...dragging.from, coords: dragging.coords } : shaping();
    setPoints(HANDLES, line ? line.coords.map((at, index) => ({ at, index, picked: index === picked })) : []);
    setPoints(SNAP, snapAt ? [{ at: snapAt }] : []);
    const draft: Held[] = tool === 'draw' && drawing.length ? [{ key: '', props: {}, coords: pointer ? [...drawing, pointer] : drawing }] : [];
    setData(DRAFT, draft.filter((d) => d.coords.length > 1));
    if (tool === 'draw') setPoints(HANDLES, drawing.map((at, index) => ({ at, index })));
  }

  /** Draws the imported lines under the notes that are on. */
  function paint() {
    // The style may be loading; it draws the edits again when it has loaded.
    try { overlays(); } catch { return; }
    const display = store ? log.display(store) : { hidden: [] as number[], added: [] as Held[], stale: new Set<number>(), fresh: [] };
    for (const layer of hooks.layers()) if (map.getLayer(layer.id)) map.setFilter(layer.id, filterFor(layer, display.hidden) ?? null);
    setData(EDITS, display.added);
    // The lines being edited are coloured, each its own, until they are saved; then they go back to grey.
    (map.getSource(FRESH) as unknown as { setData(d: unknown): void } | undefined)?.setData({
      type: 'FeatureCollection',
      features: tool === null ? [] : display.fresh.map(({ line, note, index }) => ({
        type: 'Feature', properties: { colour: COLOURS[(note * 5 + index) % COLOURS.length] }, geometry: { type: 'LineString', coordinates: line.coords },
      })),
    });
    setData(SELECTED, dragging ? [{ ...dragging.from, coords: dragging.coords }] : selection);
    overlayPoints();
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
    const save = $<HTMLButtonElement>('edit-save');
    save.disabled = log.unsaved === 0;
    save.textContent = log.unsaved ? `Save (${log.unsaved})` : 'Save';
    $<HTMLButtonElement>('edit-delete').disabled = selection.length === 0 && !(tool === 'draw' && drawing.length > 0);
    const one = shaping();
    $<HTMLButtonElement>('edit-split').disabled = !(one && picked > 0 && picked < one.coords.length - 1);

    const sel = $('edit-selected');
    sel.replaceChildren();
    if (tool === 'draw') sel.append(text('p', drawing.length ? `${drawing.length} point${drawing.length === 1 ? '' : 's'} so far. Double-click or press Enter to finish, Esc to cancel. Hold Ctrl to turn snapping off.` : 'Click along the route to draw a line. Points snap to nearby line ends and points; hold Alt to turn that off.'));
    else if (!selection.length) sel.append(text('p', tool === 'box' ? 'Drag a box round the lines to select.' : 'Click a line to select it, or use Box select.'));
    else if (selection.length === 1) {
      const { props } = selection[0];
      for (const [label, value] of [['Kind', props.k], ['State', props.s], ['Length', `${km(selection).toFixed(2)} km`], ['Points', selection[0].coords.length]]) {
        sel.append(text('p', `${label}: ${value}`));
      }
      sel.append(text('p', picked >= 0 ? `Point ${picked + 1} picked: Delete removes it, Split cuts the line there.` : 'Drag a white point to move it. Click the line to add a point; click a point to pick it. Right-click a point to remove it.'));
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
    for (const t of ['select', 'box', 'tidy', 'draw'] as const) $(`tool-${t}`).classList.toggle('on', tool === t);
    document.body.classList.toggle('editing', tool !== null);
    document.body.classList.toggle('drawing', tool === 'box' || tool === 'tidy' || tool === 'draw');
    if (tool === 'box' || tool === 'tidy') map.dragPan.disable(); else map.dragPan.enable();
    if (tool === 'draw') map.doubleClickZoom.disable(); else map.doubleClickZoom.enable();
    drawing = []; pointer = null; picked = -1; dragging = null;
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

  // ---- drawing and reshaping ----
  function finishDrawing() {
    const line = newLine(drawing);
    drawing = []; pointer = null;
    if (line) {
      log.record('draw', `Drew a new line${place(centreOf([line]))}`, [], [line]);
      selection = [line];
      setTool('select');
      changed();
    } else { lists(); paint(); }
  }
  function cancelDrawing() { drawing = []; pointer = null; lists(); paint(); }

  /** Records a changed shape of the selected line and keeps it selected. */
  function reshape(line: Held, coords: LonLat[], label: string, keep = -1) {
    const next = reshaped(line, coords);
    if (!next) return;
    log.record('reshape', `${label}${place(coords[Math.max(0, keep)])}`, [line], [next], coords[Math.max(0, keep)]);
    selection = [next];
    picked = keep;
    changed();
  }
  function removeAt(index: number) {
    const line = shaping();
    if (!line) return;
    const coords = removePoint(line.coords, index);
    if (!coords) { $('edit-note').textContent = 'A line needs at least two points. Use Delete with nothing picked to delete the line.'; return; }
    picked = -1;
    reshape(line, coords, 'Removed a point');
  }
  function splitPicked() {
    const line = shaping();
    const parts = line && picked >= 0 ? splitAt(line.coords, picked) : null;
    if (!line || !parts) return;
    const pieces = parts.map((c) => ({ ...line, key: '', coords: c })).map((p) => newLine(p.coords, line.props)!);
    log.record('split', `Split a line${place(line.coords[picked])}`, [line], pieces, line.coords[picked]);
    selection = [];
    picked = -1;
    changed();
  }

  const handleAt = (e: MapMouseEvent) => {
    if (!shaping() || !map.getLayer(HANDLES)) return -1;
    const hit = map.queryRenderedFeatures([[e.point.x - GRAB, e.point.y - GRAB], [e.point.x + GRAB, e.point.y + GRAB]], { layers: [HANDLES] })[0];
    return hit ? Number(hit.properties?.index) : -1;
  };

  map.on('mousedown', (e: MapMouseEvent) => {
    const line = shaping();
    const index = handleAt(e);
    if (!line || index < 0 || e.originalEvent.button !== 0) return;
    e.preventDefault();
    map.dragPan.disable();
    dragging = { index, from: line, coords: line.coords };
  });
  map.on('mousemove', (e: MapMouseEvent) => {
    const at: LonLat = [e.lngLat.lng, e.lngLat.lat];
    if (dragging) {
      const to = snapped(at, e.originalEvent.ctrlKey, dragging.from.key);
      dragging.coords = movePoint(dragging.from.coords, dragging.index, to.at);
      setData(SELECTED, [{ ...dragging.from, coords: dragging.coords }]);
      overlayPoints(to.snap ? to.at : null);
    } else if (tool === 'draw') {
      const to = snapped(at, e.originalEvent.ctrlKey);
      pointer = to.at;
      overlayPoints(to.snap ? to.at : null);
    }
  });
  map.on('mouseup', (e: MapMouseEvent) => {
    if (!dragging) return;
    const d = dragging;
    dragging = null;
    map.dragPan.enable();
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const to = snapped([e.lngLat.lng, e.lngLat.lat], e.originalEvent.ctrlKey, d.from.key);
    const moved = metres(d.from.coords[d.index], to.at) > 0.1;
    if (!moved) { picked = d.index; lists(); paint(); return; }
    picked = d.index;
    reshape(d.from, movePoint(d.from.coords, d.index, to.at), 'Moved a point', d.index);
  });
  map.on('contextmenu', (e: MapMouseEvent) => {
    const index = handleAt(e);
    if (index >= 0) removeAt(index);
  });
  let suppressClick = false;

  // Draw: each click adds a point; a double-click (or Enter) finishes.
  map.on('click', (e: MapMouseEvent) => {
    if (tool !== 'draw' || suppressClick) return;
    drawing.push(snapped([e.lngLat.lng, e.lngLat.lat], e.originalEvent.ctrlKey).at);
    lists();
    paint();
  });
  map.on('dblclick', (e: MapMouseEvent) => {
    if (tool !== 'draw') return;
    e.preventDefault();
    finishDrawing();
  });

  // Click a line to select it; with a line selected, a click on that line adds a point, and a click on a point picks it.
  map.on('click', async (e: MapMouseEvent) => {
    if (tool !== 'select' || suppressClick) return;
    const s = await load();
    const index = handleAt(e);
    if (index >= 0) { picked = index; lists(); paint(); return; }
    const own = shaping();
    if (own) {
      const here: LonLat = [e.lngLat.lng, e.lngLat.lat];
      const added = addPoint(own.coords, here, grabMetres(here));
      if (added) { reshape(own, added.coords, 'Added a point', added.index); return; }
    }
    picked = -1;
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
  for (const t of ['select', 'box', 'tidy', 'draw'] as const) $(`tool-${t}`).addEventListener('click', () => { selection = []; setTool(t); });
  const remove = () => {
    if (tool === 'draw') { if (drawing.length) { drawing.pop(); lists(); paint(); } return; }
    if (picked >= 0 && shaping()) removeAt(picked); else if (selection.length) discard(selection);
  };
  $('edit-delete').addEventListener('click', remove);
  $('edit-split').addEventListener('click', splitPicked);
  $('edit-save').addEventListener('click', () => { log.save(); $('edit-note').textContent = 'Saved. The lines are grey again.'; changed(); });
  const undo = () => { if (log.undo()) changed(); };
  const redo = () => { if (log.redo()) changed(); };
  $('edit-undo').addEventListener('click', undo);
  $('edit-redo').addEventListener('click', redo);
  window.addEventListener('keydown', (e) => {
    if (tool === null) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { if (e.key === 'Delete' || tool === 'draw') remove(); }
    else if (e.key === 'Enter' && tool === 'draw') finishDrawing();
    else if (e.key === 'Escape' && tool === 'draw') cancelDrawing();
    else if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if (e.key === 'Escape') { selection = []; shown = null; picked = -1; lists(); paint(); }
  });

  // ---- start up ----
  // Edits already made are drawn from the start, which needs the lines to be loaded to find them.
  const restore = async () => { if (log.notes.length) { await load(); changed(); } };
  void restore();
  $('edit-note').textContent = '';

  Object.assign(window, { debugEdit: { open: () => $("edit-open").click(), tool: setTool, boxSelect, tidyBox, accept, show, undo, remove, splitPicked, finishDrawing, get drawing() { return drawing; }, log, get suggestions() { return suggestions; } } });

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
