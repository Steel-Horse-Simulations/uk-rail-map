// Applies the Waverley and Inverness fixes to saved map data without a full import.
// The importer does the same as one of its last steps (src/import/station-fixes.ts).
// node scripts/station-fixes.ts <data folder>   (the old data is kept by whoever runs it)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { easeIntoStation, singleThroughStation } from '../src/import/station-fixes.ts';
import type { LonLat } from '../src/import/geo.ts';

const folder = process.argv[2];
if (!folder) throw new Error('usage: station-fixes <data folder>');
const linesFile = join(folder, 'lines.geojson');
const data = JSON.parse(readFileSync(linesFile, 'utf8')) as { features: { properties: { k: string; s: string }; geometry: { type: string; coordinates: LonLat[] } }[] };
const stations = (JSON.parse(readFileSync(join(folder, 'stations.geojson'), 'utf8')) as { features: { properties: { name: string; k: string; s: string }; geometry: { type: string; coordinates: LonLat } }[] }).features
  .filter((f) => f.geometry.type === 'Point').map((f) => ({ name: f.properties.name, k: f.properties.k, s: f.properties.s, at: f.geometry.coordinates }));
const lines = data.features.filter((f) => f.geometry.type === 'LineString').map((f) => ({ k: f.properties.k, s: f.properties.s, get coords() { return f.geometry.coordinates; }, set coords(c: LonLat[]) { f.geometry.coordinates = c; } }));
singleThroughStation(lines);
easeIntoStation(lines, stations);
writeFileSync(linesFile, JSON.stringify(data));
console.log('done');
