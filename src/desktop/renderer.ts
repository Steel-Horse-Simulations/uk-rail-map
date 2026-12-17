// The window: the map, its switches and the update review.
import { AttributionControl, LngLat, Map as MapView, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl';
import { buildStyle, styleImage } from '../map/style.ts';
import { constrain, fitZoom } from '../map/constrain.ts';
import { BOUNDS } from '../import/geo.ts';
import { lineEnds } from '../map/line-ends.ts';
import { LINE_ENDS, defaultSwitches, SWITCHES, type Switches } from '../map/layers.ts';
import type { Bridge } from './preload.ts';
import type { Changes } from './compare.ts';
import { publishing } from './publish-view.ts';
import { withEdits, type LineLayers } from '../edit/display.ts';
import { editing, type Editing } from './edit.ts';

const bridge = (window as unknown as { railmap: Bridge }).railmap;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

setWorkerUrl('app://map/ui/maplibre-gl-worker.mjs');

// A new key, so that heritage and disused lines start off for everyone once; after that the choices are remembered as before.
const SWITCHES_KEY = 'switches-2';
const switches: Switches = { ...defaultSwitches(), ...JSON.parse(localStorage.getItem(SWITCHES_KEY) ?? '{}') };
let info = await bridge.info();
let version = 0;

const style = () => {
  const empty = 'data:application/json,{"type":"FeatureCollection","features":[]}';
  const data = (file: string) => (info ? `app://map/data/${file}?v=${version}` : empty);
  return buildStyle('dark', switches, {
    countries: 'app://map/land/countries.geojson',
    sea: 'app://map/land/sea.geojson',
    lines: data('lines.geojson'),
    stations: data('stations.geojson'),
    glyphs: 'app://map/fonts/{fontstack}/{range}.pbf',
  });
};

/** The style, with a place to draw the owner's edits; the layers of imported lines are remembered for hiding what an edit took away. */
let lineLayers: LineLayers[] = [];
const build = () => {
  const built = withEdits(style());
  lineLayers = built.layers;
  built.style.sources['map-edge'] = { type: 'geojson', data: EDGE };
  built.style.layers.push({ id: 'map-edge', type: 'line', source: 'map-edge', paint: { 'line-color': '#ff9f43', 'line-width': 2, 'line-dasharray': [4, 3] } });
  return built.style;
};

// The panel sits over the Atlantic, so the map is framed to its right.
const HOME: [[number, number], [number, number]] = [[-10.8, 48.8], [7.8, 61]];
// The editor can be dragged to everywhere there is data, beyond what the website shows, and a little past the edge of it.
const PAST = 1.5;
const REACH: [[number, number], [number, number]] = [[BOUNDS[0] - PAST, BOUNDS[1] - PAST], [BOUNDS[2] + PAST, BOUNDS[3] + PAST]];
/** A line round the edge of the map's data, so it is clear where the map ends. */
const EDGE = { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: [[BOUNDS[0], BOUNDS[1]], [BOUNDS[2], BOUNDS[1]], [BOUNDS[2], BOUNDS[3]], [BOUNDS[0], BOUNDS[3]], [BOUNDS[0], BOUNDS[1]]] } };
const PANEL = 270;
const MAX_ZOOM = 17;

const view = new URLSearchParams(location.search).get('view')?.split(',').map(Number);
const map = new MapView({
  container: 'map',
  style: build(),
  // You can only drag towards parts of the map that are off the screen.
  transformConstrain: (centre, zoom) => {
    const { clientWidth: width, clientHeight: height } = $('map');
    const left = !$('publish').hidden ? PANEL + 50 : $('panel').hidden ? 0 : PANEL;
    const frame = { width, height, left, top: 10, bottom: 10 };
    const z = Math.min(MAX_ZOOM, Math.max(fitZoom(HOME, frame), zoom));
    return { center: new LngLat(...constrain([centre.lng, centre.lat], z, REACH, frame)), zoom: z };
  },
  minZoom: 0,
  maxZoom: MAX_ZOOM,
  ...(view ? { center: [view[0], view[1]] as [number, number], zoom: view[2] }
    : { bounds: HOME, fitBoundsOptions: { padding: { left: PANEL, top: 10, right: 0, bottom: 10 } } }),
  attributionControl: false,
  dragRotate: false,
  pitchWithRotate: false,
  touchPitch: false,
});
map.touchZoomRotate.disableRotation();
map.keyboard.disableRotation();
map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
map.addControl(new ScaleControl({ unit: 'imperial' }), 'bottom-right');
map.addControl(new AttributionControl({ compact: true }), 'bottom-right');
map.setMissingStyleImageResolver((id) => {
  const image = styleImage(id, 'dark');
  if (image) map.addImage(id, image, { pixelRatio: 2 });
});
map.on('error', (e) => console.error(e.error.message));
map.once('idle', () => bridge.idle());
if (view) Object.assign(window, { map });
Object.assign(window, { debugMap: map });

const drawEnds = lineEnds(map, () => LINE_ENDS && switches.ends);

// ---- editing ----
/** Whether a line is drawn with the switches as they are: edits only reach what can be seen. */
function showing(p: Record<string, unknown>) {
  const kind = p.k as string, state = p.s as string;
  if ((kind === 'heritage' || kind === 'metro' || kind === 'tram' || kind === 'miniature') && !switches[kind]) return false;
  if ((state === 'disused' || state === 'removed' || state === 'construction') && !switches[state]) return false;
  return true;
}
let editor: Editing | null = null;
/** Sets the style again, and draws the owner's edits back over it. */
function restyle() {
  map.setStyle(build());
  map.once('styledata', () => editor?.restyle());
}
map.on('style.load', () => editor?.restyle());
editor = await editing(map, bridge, { url: () => `app://map/data/lines.geojson?v=${version}`, layers: () => lineLayers, visible: showing });

// ---- switches ----
for (const { id, label } of SWITCHES) {
  const row = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = switches[id];
  box.addEventListener('change', () => {
    switches[id] = box.checked;
    localStorage.setItem(SWITCHES_KEY, JSON.stringify(switches));
    restyle();
    drawEnds();
  });
  row.append(box, label);
  $('switches').append(row);
}

$('collapse').addEventListener('click', () => { $('panel').hidden = true; $('expand').hidden = false; });
$('expand').addEventListener('click', () => { $('panel').hidden = false; $('expand').hidden = true; });

// ---- data ----
function showInfo() {
  $('update').textContent = info ? 'Update' : 'Download map data';
  if (!info) return;
  const open = Object.entries(info.stations).filter(([k]) => k.startsWith('open/')).reduce((s, [, n]) => s + n, 0);
  const date = new Date(info.fetched).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  $('info').textContent = `${open.toLocaleString('en-GB')} open stations. Fetched ${date}.`;
}
showInfo();

async function reload() {
  info = await bridge.info();
  version++;
  showInfo();
  restyle();
  await editor?.reload();
}

function describe(changes: Changes) {
  const out = $('changes');
  out.replaceChildren();
  const section = (title: string, items: string[]) => {
    if (!items.length) return;
    const h = document.createElement('h3');
    h.textContent = `${title} (${items.length})`;
    const ul = document.createElement('ul');
    for (const item of items.slice(0, 300)) ul.append(Object.assign(document.createElement('li'), { textContent: item }));
    if (items.length > 300) ul.append(Object.assign(document.createElement('li'), { textContent: `and ${items.length - 300} more` }));
    out.append(h, ul);
  };
  section('Stations added', changes.added);
  section('Stations gone', changes.removed);
  section('Track length changed', changes.km.map((g) => {
    const [status, kind] = g.group.split('/');
    return `${status} ${kind}: ${g.before.toLocaleString('en-GB')} km to ${g.after.toLocaleString('en-GB')} km`;
  }));
  if (!out.childElementCount) out.append(Object.assign(document.createElement('p'), { textContent: 'No changes you would notice.' }));
}

const bar = $<HTMLProgressElement>('bar');
bridge.onProgress(({ message, fraction }) => {
  $('status').textContent = message;
  bar.value = fraction;
});

$<HTMLButtonElement>('update').addEventListener('click', async () => {
  const button = $<HTMLButtonElement>('update');
  button.disabled = true;
  bar.hidden = false;
  bar.removeAttribute('value');
  $('status').textContent = 'Checking for new data';
  try {
    const changes = await bridge.update();
    $('status').textContent = '';
    if (changes.first) { await bridge.apply(); await reload(); }
    else { describe(changes); $<HTMLDialogElement>('review').showModal(); }
  } catch (error) {
    $('status').textContent = `The update failed. Your map is unchanged. ${(error as Error).message.replace(/^Error invoking.*?Error: /, '')}`;
  } finally {
    button.disabled = false;
    bar.hidden = true;
  }
});

const closeReview = async (action: () => Promise<void>) => {
  $<HTMLDialogElement>('review').close();
  await action();
};
$('apply').addEventListener('click', () => closeReview(async () => { await bridge.apply(); await reload(); }));
$('discard').addEventListener('click', () => closeReview(() => bridge.discard()));
$('review').addEventListener('cancel', () => { void bridge.discard(); });

// ---- publishing ----
// The list covers the left of the window, so places are shown to its right.
publishing(bridge, (at) => { map.flyTo({ center: at, zoom: 12.5, offset: [150, 0], duration: 800 }); });
