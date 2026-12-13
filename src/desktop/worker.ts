// Runs the download and import away from the window, so the map stays usable.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { download } from '../import/download.ts';
import { buildRail } from '../import/rail.ts';

const [downloads, out] = process.argv.slice(2);
const port = (process as unknown as { parentPort: { postMessage(m: unknown): void } }).parentPort;
const progress = (message: string, fraction: number) => port.postMessage({ type: 'progress', message, fraction });

async function run() {
  rmSync(out, { recursive: true, force: true });
  const paths = await download(downloads, progress);
  buildRail(paths, out, progress, join(__dirname, '..', '..', 'assets', 'land', 'countries.geojson'));
  // The downloads are several gigabytes and go stale daily.
  rmSync(downloads, { recursive: true, force: true });
  port.postMessage({ type: 'done' });
}

run().catch((error: Error) => port.postMessage({ type: 'error', message: error.message }));
