// Drops the Channel Tunnel's second bore from saved map data without a full import.
// The importer does the same as its last step (src/import/tunnel.ts).
// node scripts/single-tunnel.ts <data folder>   (the old data is kept by whoever runs it)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { singleBore } from '../src/import/tunnel.ts';
import type { LonLat } from '../src/import/geo.ts';

const folder = process.argv[2];
if (!folder) throw new Error('usage: single-tunnel <data folder>');
const file = join(folder, 'lines.geojson');
const data = JSON.parse(readFileSync(file, 'utf8')) as { features: { properties: { k: string; s: string }; geometry: { type: string; coordinates: LonLat[] } }[] };
const lines = data.features.map((f) => ({ k: f.properties.k, s: f.properties.s, coords: f.geometry.type === 'LineString' ? f.geometry.coordinates : [], f }));
const kept = singleBore(lines);
console.log(`Dropped ${lines.length - kept.length} of ${lines.length} lines`);
data.features = kept.map((l) => l.f);
writeFileSync(file, JSON.stringify(data));
