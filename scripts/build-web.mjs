// Bundles the website. dist/web is the test copy, with the computer app's map
// built in; dist/live is the real site, which shows only what has been published.
//
//   node scripts/build-web.mjs [--live] [data folder]
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const live = process.argv.includes('--live');
const data = process.argv.slice(2).find((a) => a !== '--live') ?? join(process.env.APPDATA, 'Rail Map', 'data');
const out = live ? 'dist/live' : 'dist/web';
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/data`, { recursive: true });

// The public settings of the Firebase project (not a secret), or null while there
// is none. RAILMAP_EMULATOR=1 builds against the emulator on this computer.
const emulator = !live && process.env.RAILMAP_EMULATOR === '1';
const firebase = emulator
  ? { apiKey: 'test', authDomain: 'demo-rail-map.firebaseapp.com', projectId: 'demo-rail-map', appId: 'test' }
  : JSON.parse(readFileSync('web/firebase-config.json', 'utf8'));

await build({
  entryPoints: firebase ? ['web/site/site.ts', 'web/site/admin.ts', 'web/site/settings.ts', 'web/site/profile.ts', 'web/site/privacy.ts'] : ['web/site/site.ts', 'web/site/privacy.ts'], outdir: out,
  bundle: true, splitting: true, platform: 'browser', target: 'es2023', format: 'esm', minify: true, logLevel: 'warning',
  define: { LIVE: String(live), FIREBASE: JSON.stringify(firebase), EMULATOR: String(emulator) },
});
for (const file of ['index.html', 'site.css', 'account.css', 'privacy.html', 'mobile.html', 'favicon.svg', ...(firebase ? ['admin.html', 'settings.html', 'profile.html', 'profile.css'] : [])]) cpSync(`web/site/${file}`, `${out}/${file}`);
const maplibre = 'node_modules/maplibre-gl/dist';
for (const file of readdirSync(maplibre)) {
  if (/^maplibre-gl-(worker|shared)\.mjs$|^maplibre-gl\.css$/.test(file)) cpSync(`${maplibre}/${file}`, `${out}/${file}`);
}
// The logo: the dev test site wears the dev logo (with a DEV band), the real site the real one.
cpSync(`assets/icons/site-${live ? 'real' : 'dev'}-160.png`, `${out}/icon.png`);
// The Android app download, if one has been built (npm run android:build).
if (existsSync('release/android/rail-map.apk')) cpSync('release/android/rail-map.apk', `${out}/rail-map.apk`);
if (firebase) cpSync('web/site/badges', `${out}/badges`, { recursive: true });
cpSync('assets/land', `${out}/land`, { recursive: true });
cpSync('assets/fonts', `${out}/fonts`, { recursive: true });

if (live) {
  // Shown until the first publish.
  cpSync('web/coming-soon/index.html', `${out}/coming-soon.html`);
  rmSync(`${out}/data`, { recursive: true });
} else {
  // The lines are cut into several files, to stay under the size limit. Removed
  // railways are kept apart, being left out until they are switched on.
  const lines = JSON.parse(readFileSync(join(data, 'lines.geojson'), 'utf8'));
  const parts = [];
  for (const [name, removed] of [['lines', false], ['removed', true]]) {
    const features = lines.features.filter((f) => (f.properties.s === 'removed') === removed);
    const count = Math.ceil(Buffer.byteLength(JSON.stringify(features)) / (20 * 1024 * 1024));
    const size = Math.ceil(features.length / count);
    for (let i = 0; i < count; i++) {
      parts.push(`${name}-${i + 1}.geojson`);
      writeFileSync(`${out}/data/${parts.at(-1)}`, JSON.stringify({ ...lines, features: features.slice(i * size, (i + 1) * size) }));
    }
  }
  const meta = JSON.parse(readFileSync(join(data, 'meta.json'), 'utf8'));
  writeFileSync(`${out}/data/meta.json`, JSON.stringify({ ...meta, parts }));
  cpSync(join(data, 'stations.geojson'), `${out}/data/stations.geojson`);
}

// The service worker (offline use inside the Android app) lists every file to save.
const precache = readdirSync(out, { recursive: true }).map((f) => f.replaceAll('\\', '/'))
  .filter((f) => statSync(join(out, f)).isFile() && !/^(_headers|robots\.txt|coming-soon\.html|rail-map\.apk)$/.test(f))
  .map((f) => (f === 'index.html' ? '/' : f.endsWith('.html') ? '/' + f.slice(0, -5) : '/' + f));
await build({
  entryPoints: ['web/site/sw.ts'], outfile: `${out}/sw.js`, bundle: true, platform: 'browser', target: 'es2023', format: 'iife', minify: true, logLevel: 'warning',
  define: { PRECACHE: JSON.stringify(precache), VERSION: JSON.stringify(String(Date.now())) },
});

writeFileSync(`${out}/robots.txt`, 'User-agent: *\nDisallow: /\n');
// Signing in talks to Google's servers, by email and password only (no pop-up script or frame).
const google = firebase ? {
  script: '',
  connect: ' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com'
    + (emulator ? ' http://127.0.0.1:9095 http://127.0.0.1:8185' : ''),
  frame: '',
} : { script: '', connect: '', frame: '' };

writeFileSync(`${out}/_headers`, `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self'${google.script}${google.frame}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' data: blob:${google.connect}; frame-ancestors 'none'
`);

// Cloudflare will not take a file over 25 MiB.
const LIMIT = 25 * 1024 * 1024;
for (const file of readdirSync(out, { recursive: true })) {
  const { size } = statSync(join(out, file));
  if (size > LIMIT) throw new Error(`${file} is ${(size / 1048576).toFixed(1)} MiB, over the 25 MiB limit`);
}
for (const file of live ? [] : readdirSync(`${out}/data`)) console.log(file, (statSync(`${out}/data/${file}`).size / 1048576).toFixed(1), 'MiB');
