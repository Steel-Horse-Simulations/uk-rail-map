// node dist/import/cli.cjs <download folder> <output folder>
import { join } from 'node:path';
import { download } from './download.ts';
import { buildRail } from './rail.ts';

const [downloads, out] = process.argv.slice(2);
if (!downloads || !out) throw new Error('usage: cli <download folder> <output folder>');

let last = '';
const report = (message: string, fraction: number) => {
  const line = `${message} ${Math.floor(fraction * 10) * 10}%`;
  if (line !== last) console.log(line);
  last = line;
};

download(downloads, report).then((paths) => {
  const meta = buildRail(paths, out, report, join(__dirname, '..', '..', 'assets', 'land', 'countries.geojson'));
  console.log(JSON.stringify(meta, null, 2));
});
