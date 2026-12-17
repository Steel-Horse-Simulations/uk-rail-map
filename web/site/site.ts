// The public website: the published map, its switches and station search.
import { AttributionControl, LngLat, Map as MapView, Marker, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl';
import { buildStyle, styleImage } from '../../src/map/style.ts';
import { constrain, fitZoom, type Frame } from '../../src/map/constrain.ts';
import { LINE_ENDS, defaultSwitches, SWITCHES, type Opening, type SwitchId, type Switches } from '../../src/map/layers.ts';
import { loadMap } from './data.ts';
import { findStations, type Found } from '../../src/map/search.ts';
import { THEMES, type Mode } from '../../src/map/theme.ts';
import { fadeEdges } from './fade.ts';
import { hideTunnel } from '../../src/publish/tunnel.ts';
import { countriesOf } from '../../src/publish/areas.ts';
import type { FillLayerSpecification, StyleSpecification } from 'maplibre-gl';
import { lineEnds } from '../../src/map/line-ends.ts';
import { readMode, remembersMode, storeMode } from './memory.ts';
import { devGate } from './account/dev-gate.ts';
import './offline.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const url = (path: string) => new URL(path, location.href).href;

setWorkerUrl(url('maplibre-gl-worker.mjs'));

await devGate();
const published = await loadMap();
if (published.updated !== null) {
  $('updated').textContent = `Map updated ${new Date(published.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
// The Channel Tunnel waits until both of its ends are on the map.
const shown = published.areas && countriesOf(published.areas);
if (shown && !(shown.includes('england') && shown.includes('france'))) published.lines = hideTunnel(published.lines);
// MapLibre takes addresses, so the collections are handed over as local ones.
const collection = (features: unknown[]) =>
  URL.createObjectURL(new Blob([JSON.stringify({ type: 'FeatureCollection', features })], { type: 'application/json' }));
const stationsUrl = collection(published.stations);
const openLines = collection(published.lines.filter((l) => l.properties.s !== 'removed'));
let allLines: string | undefined;

// What this visit has changed on the map; it lasts until the page is closed. The rest starts as the account's settings say.
const changed: Partial<Switches> = JSON.parse(sessionStorage.getItem('switches') ?? '{}');
const switches: Switches = { ...defaultSwitches(), ...changed, streets: false };
let mode: Mode = readMode();
document.documentElement.dataset.mode = mode;

// On the real site a country's land appears only once some of it has been published.
function onlyPublished(style: StyleSpecification): StyleSpecification {
  if (!published.areas) return style;
  const land = style.layers.find((l) => l.id === 'countries') as FillLayerSpecification;
  land.filter = ['in', ['get', 'country'], ['literal', countriesOf(published.areas)]];
  return style;
}

const style = () => fadeEdges(onlyPublished(buildStyle(mode, switches, {
  countries: url('land/countries.geojson'),
  sea: url('land/sea.geojson'),
  lines: switches.removed ? (allLines ??= collection(published.lines)) : openLines,
  stations: stationsUrl,
  // Built by hand: URL() would escape the braces MapLibre fills in.
  glyphs: `${url('.')}fonts/{fontstack}/{range}.pbf`,
})), THEMES[mode].sea);

const HOME: [[number, number], [number, number]] = [[-10.8, 48.8], [7.8, 61]];
// With the line-end boxes on, it can be dragged a little further than it opens, into the fade where they are.
// It can be dragged south to Marseille and the Alps, and east to Copenhagen.
const REACH: typeof HOME = [[HOME[0][0], 42.9], [13.1, HOME[1][1]]];
const narrow = matchMedia('(max-width: 700px)');
// A phone opens closer in, with Britain and Ireland filling its width. It can still be zoomed out to HOME.
const PHONE: typeof HOME = [[-10.6, 49.6], [1.9, 60.9]];
const MAX_ZOOM = 17;
const panel = $('panel');
panel.hidden = narrow.matches;

const frame = (): Frame => ({
  width: $('map').clientWidth,
  height: $('map').clientHeight,
  left: narrow.matches || panel.hidden ? 0 : 250,
  top: 10,
  bottom: 10,
});

const map = new MapView({
  container: 'map',
  style: style(),
  bounds: narrow.matches ? PHONE : HOME,
  fitBoundsOptions: { padding: narrow.matches ? 0 : { left: frame().left, top: 10, right: 0, bottom: 10 } },
  // You can only drag towards parts of the map that are off the screen.
  transformConstrain: (centre, zoom) => {
    const view = frame();
    const z = Math.min(MAX_ZOOM, Math.max(fitZoom(HOME, view), zoom));
    return { center: new LngLat(...constrain([centre.lng, centre.lat], z, REACH, view)), zoom: z };
  },
  minZoom: 0,
  maxZoom: MAX_ZOOM,
  attributionControl: false,
  dragRotate: false,
  pitchWithRotate: false,
  touchPitch: false,
});
map.touchZoomRotate.disableRotation();
map.keyboard.disableRotation();
map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
map.addControl(new ScaleControl({ unit: 'imperial' }), 'bottom-left');
map.addControl(new AttributionControl({ compact: true }), 'bottom-right');
map.setMissingStyleImageResolver((id) => {
  const image = styleImage(id, mode);
  if (image) map.addImage(id, image, { pixelRatio: 2 });
});
map.on('error', (e) => console.error(e.error.message));
Object.assign(window, { debugMap: map });
const drawEnds = lineEnds(map, () => LINE_ENDS && switches.ends, published.areas);

// Accounts are only there once there is a Firebase project, and load after the map.
if (FIREBASE) void import('./account/ui.ts').then((ui) => {
  // A signed-in person's light or dark follows them from device to device.
  saveMode = ui.accounts($<HTMLButtonElement>('account'), (chosen) => { if (remembersMode()) setMode(chosen); }, startWith);
});

// ---- switches ----
const boxes = new Map<SwitchId, HTMLInputElement>();
function setSwitch(id: SwitchId, on: boolean) {
  switches[id] = on;
  boxes.get(id)!.checked = on;
  changed[id] = on;
  sessionStorage.setItem('switches', JSON.stringify(changed));
  map.setStyle(style());
  drawEnds();
}
/** The account's own starting switches, once known: what was changed on the map this visit wins. */
function startWith(opening: Opening) {
  let any = false;
  for (const [id, on] of Object.entries(opening) as [SwitchId, boolean][]) {
    if (id in changed || switches[id] === on || !boxes.has(id)) continue;
    switches[id] = on;
    boxes.get(id)!.checked = on;
    any = true;
  }
  if (any) map.setStyle(style());
}
for (const { id, label } of SWITCHES) {
  // The street map is a tool for the computer app only.
  if (id === 'streets') continue;
  const row = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = switches[id];
  box.addEventListener('change', () => setSwitch(id, box.checked));
  boxes.set(id, box);
  row.append(box, label);
  $('switches').append(row);
}
$('menu').addEventListener('click', () => { panel.hidden = !panel.hidden; });
narrow.addEventListener('change', () => { panel.hidden = narrow.matches; });

let saveMode: ((mode: Mode) => void) | undefined;
function setMode(wanted: Mode) {
  if (wanted === mode) return;
  mode = wanted;
  storeMode(mode);
  document.documentElement.dataset.mode = mode;
  for (const id of ['hatch', 'ring']) if (map.hasImage(id)) map.updateImage(id, styleImage(id, mode)!);
  map.setStyle(style());
}
$('mode').addEventListener('click', () => {
  setMode(mode === 'dark' ? 'light' : 'dark');
  if (remembersMode()) saveMode?.(mode);
});

// ---- search ----
interface Feature { properties: { name: string; k: string; s: string; extra?: string }; geometry: { coordinates: [number, number] } }
let stations: Promise<Found[]> | undefined;
const loadStations = () => stations ??= fetch(stationsUrl)
  .then((r) => r.json())
  .then((json: { features: Feature[] }) => json.features
    // Stations past the east edge cannot be scrolled to, so they are not offered.
    .filter((f) => !f.properties.extra && f.properties.s !== 'closed' && f.geometry.coordinates[0] <= REACH[1][0] && f.geometry.coordinates[1] >= REACH[0][1])
    .map((f) => ({ ...f.properties, at: f.geometry.coordinates })));

const query = $<HTMLInputElement>('query');
const results = $<HTMLUListElement>('results');
const KIND: Record<string, string> = { heritage: 'Heritage', metro: 'Underground or metro', tram: 'Tram', miniature: 'Miniature or small' };
let matches: Found[] = [];
let chosen = 0;

function go(station: Found) {
  results.hidden = true;
  query.value = station.name;
  query.blur();
  const kind = station.k as SwitchId;
  if (boxes.has(kind) && !switches[kind]) setSwitch(kind, true);
  if (narrow.matches) panel.hidden = true;
  map.flyTo({ center: station.at, zoom: 14.5, duration: 1200 });
}

function show() {
  results.replaceChildren(...matches.map((station, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = i === chosen ? 'chosen' : '';
    button.append(station.name, Object.assign(document.createElement('small'), { textContent: KIND[station.k] ?? '' }));
    button.addEventListener('click', () => go(station));
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
  results.hidden = !matches.length;
}

query.addEventListener('focus', () => void loadStations());
query.addEventListener('input', async () => {
  matches = findStations(await loadStations(), query.value);
  chosen = 0;
  show();
});
query.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') results.hidden = true;
  if (!matches.length || results.hidden) return;
  if (e.key === 'Enter') go(matches[chosen]);
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  chosen = (chosen + (e.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length;
  show();
});
document.addEventListener('click', (e) => { if (!$('search').contains(e.target as Node)) results.hidden = true; });

// ---- where am I ----
let marker: Marker | undefined;
let timer: ReturnType<typeof setTimeout>;
function say(message: string) {
  clearTimeout(timer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  timer = setTimeout(() => { $('notice').hidden = true; }, 6000);
}

$('where').addEventListener('click', () => {
  if (!navigator.geolocation) return say('This browser cannot share your location.');
  say('Finding you…');
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const at: [number, number] = [coords.longitude, coords.latitude];
    const [[west, south], [east, north]] = REACH;
    if (at[0] < west || at[0] > east || at[1] < south || at[1] > north) return say('You are outside the area of the map.');
    $('notice').hidden = true;
    marker?.remove();
    marker = new Marker({ element: Object.assign(document.createElement('div'), { className: 'here' }) }).setLngLat(at).addTo(map);
    map.flyTo({ center: at, zoom: 13, duration: 1200 });
  }, (error) => say(error.code === error.PERMISSION_DENIED
    ? 'Location is blocked. Allow it for this site in your browser settings.'
    : 'Your location could not be found.'), { enableHighAccuracy: true, timeout: 15000 });
});
