// Bundles the website. dist/web is the test copy, with the computer app's map
// built in; dist/live is the real site, which shows only what has been published.
//
//   node scripts/build-web.mjs [--live] [data folder]
import { build } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const live = process.argv.includes('--live');
const data = process.argv.slice(2).find((a) => a !== '--live') ?? join(process.env.APPDATA, 'Rail Map', 'data');
const out = live ? 'dist/live' : 'dist/web';
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/data`, { recursive: true });

await build({
  entryPoints: ['web/site/site.ts'], outfile: `${out}/site.js`,
  bundle: true, platform: 'browser', target: 'es2023', format: 'esm', minify: true, logLevel: 'warning', define: { LIVE: String(live) },
});
for (const file of ['index.html', 'site.css', 'favicon.svg']) cpSync(`web/site/${file}`, `${out}/${file}`);
const maplibre = 'node_modules/maplibre-gl/dist';
for (const file of readdirSync(maplibre)) {
  if (/^maplibre-gl-(worker|shared)\.mjs$|^maplibre-gl\.css$/.test(file)) cpSync(`${maplibre}/${file}`, `${out}/${file}`);
}
cpSync('assets/land', `${out}/land`, { recursive: true });
cpSync('assets/fonts', `${out}/fonts`, { recursive: true });

if (live) {
  // Shown until the first publish.
  cpSync('web/coming-soon/index.html', `${out}/coming-soon.html`);
  rmSync(`${out}/data`, { recursive: true });
} else {
  // Removed railways are a file of their own, to stay under the size limit.
  const lines = JSON.parse(readFileSync(join(data, 'lines.geojson'), 'utf8'));
  const part = (name, removed) => writeFileSync(`${out}/data/${name}`,
    JSON.stringify({ ...lines, features: lines.features.filter((f) => (f.properties.s === 'removed') === removed) }));
  part('lines.geojson', false);
  part('removed.geojson', true);
  for (const file of ['stations.geojson', 'meta.json']) cpSync(join(data, file), `${out}/data/${file}`);
}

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
for (const file of live ? [] : readdirSync(`${out}/data`)) console.log(file, (statSync(`${out}/data/${file}`).size / 1048576).toFixed(1), 'MiB');
