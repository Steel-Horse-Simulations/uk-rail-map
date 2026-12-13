// Bundles the app into dist/.
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/desktop', { recursive: true });

const node = { bundle: true, platform: 'node', target: 'node22', format: 'cjs', logLevel: 'warning', external: ['electron'] };
const web = { bundle: true, platform: 'browser', target: 'chrome140', format: 'esm', logLevel: 'warning' };

const entries = [{ ...node, entryPoints: ['src/import/cli.ts'], outfile: 'dist/import/cli.cjs' }];
for (const name of ['main', 'preload', 'worker']) {
  if (existsSync(`src/desktop/${name}.ts`)) {
    entries.push({ ...node, entryPoints: [`src/desktop/${name}.ts`], outfile: `dist/desktop/${name}.cjs` });
  }
}
if (existsSync('src/desktop/renderer.ts')) {
  entries.push({ ...web, entryPoints: ['src/desktop/renderer.ts'], outfile: 'dist/desktop/renderer.js' });
  // MapLibre's worker is a module of its own, shipped beside the page.
  const maplibre = 'node_modules/maplibre-gl/dist';
  for (const file of readdirSync(maplibre)) {
    if (/^maplibre-gl-(worker|shared)\.mjs$|^maplibre-gl\.css$/.test(file)) cpSync(`${maplibre}/${file}`, `dist/desktop/${file}`);
  }
  for (const file of ['index.html', 'styles.css']) cpSync(`src/desktop/${file}`, `dist/desktop/${file}`);
}
await Promise.all(entries.map((e) => build(e)));
