// Bundles the website into dist/web, with the map data from the computer app.
//
//   node scripts/build-web.mjs [data folder]
import { build } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const data = process.argv[2] ?? join(process.env.APPDATA, 'Rail Map', 'data');
const out = 'dist/web';
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/data`, { recursive: true });

await build({
  entryPoints: ['web/site/site.ts'], outfile: `${out}/site.js`,
  bundle: true, platform: 'browser', target: 'es2023', format: 'esm', minify: true, logLevel: 'warning',
});
for (const file of ['index.html', 'site.css', 'favicon.svg']) cpSync(`web/site/${file}`, `${out}/${file}`);
const maplibre = 'node_modules/maplibre-gl/dist';
for (const file of readdirSync(maplibre)) {
  if (/^maplibre-gl-(worker|shared)\.mjs$|^maplibre-gl\.css$/.test(file)) cpSync(`${maplibre}/${file}`, `${out}/${file}`);
}
cpSync('assets/land', `${out}/land`, { recursive: true });
cpSync('assets/fonts', `${out}/fonts`, { recursive: true });

// Removed railways go in a second file, fetched only when they are switched on.
const lines = JSON.parse(readFileSync(join(data, 'lines.geojson'), 'utf8'));
writeFileSync(`${out}/data/lines-all.geojson`, JSON.stringify(lines));
lines.features = lines.features.filter((f) => f.properties.s !== 'removed');
writeFileSync(`${out}/data/lines.geojson`, JSON.stringify(lines));
for (const file of ['stations.geojson', 'meta.json']) cpSync(join(data, file), `${out}/data/${file}`);

writeFileSync(`${out}/robots.txt`, 'User-agent: *\nDisallow: /\n');
writeFileSync(`${out}/_headers`, `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' data: blob:; frame-ancestors 'none'
`);

// Cloudflare will not take a file over 25 MiB.
const LIMIT = 25 * 1024 * 1024;
for (const file of readdirSync(out, { recursive: true })) {
  const { size } = statSync(join(out, file));
  if (size > LIMIT) throw new Error(`${file} is ${(size / 1048576).toFixed(1)} MiB, over the 25 MiB limit`);
}
for (const file of readdirSync(`${out}/data`)) console.log(file, (statSync(`${out}/data/${file}`).size / 1048576).toFixed(1), 'MiB');
