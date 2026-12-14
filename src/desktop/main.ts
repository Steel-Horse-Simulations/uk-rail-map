// The computer app's main process: the window, its files and the data update.
import { app, BrowserWindow, ipcMain, Menu, nativeTheme, net, protocol, session, utilityProcess } from 'electron';
import { appendFileSync, existsSync, readFileSync, rmSync, renameSync, writeFileSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compare, type Changes } from './compare.ts';
import { publisher } from './publish.ts';

const root = join(__dirname, '..', '..');
const data = () => join(app.getPath('userData'), 'data');
const incoming = () => join(app.getPath('userData'), 'data-new');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function serve() {
  const folders: Record<string, () => string> = {
    ui: () => join(root, 'dist', 'desktop'),
    land: () => join(root, 'assets', 'land'),
    fonts: () => join(root, 'assets', 'fonts'),
    data,
  };
  protocol.handle('app', (request) => {
    const [, folder, ...rest] = decodeURIComponent(new URL(request.url).pathname).split('/');
    const base = folders[folder]?.();
    const file = base && normalize(join(base, ...rest));
    if (!base || !file || !file.startsWith(base + sep) || !existsSync(file)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

const readMeta = (dir: string) => {
  try { return JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')); } catch { return null; }
};

let updating = false;

function update(window: BrowserWindow) {
  return new Promise<Changes>((resolve, reject) => {
    const worker = utilityProcess.fork(join(__dirname, 'worker.cjs'),
      [join(app.getPath('userData'), 'downloads'), incoming()],
      { execArgv: ['--max-old-space-size=8192'] });
    let done = false;
    worker.on('message', (m) => {
      if (m.type === 'progress') { window.webContents.send('data:progress', m); return; }
      done = true;
      if (m.type === 'error') reject(new Error(m.message));
      else resolve(compare(data(), incoming()));
    });
    worker.on('exit', (code) => { if (!done) reject(new Error(`The update stopped unexpectedly (code ${code})`)); });
  });
}

function createWindow() {
  const shot = process.env.RAILMAP_SHOT;
  const window = new BrowserWindow({
    width: 1500, height: 950, backgroundColor: '#11171C', title: 'Rail Map', show: !shot,
    webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, offscreen: !!shot, backgroundThrottling: !shot },
  });
  // A screenshot mode, used to check the map while developing.
  if (shot) {
    window.webContents.on('console-message', (e) => appendFileSync(shot + '.log', e.message + '\n'));
    ipcMain.once('map:idle', () => setTimeout(async () => {
      if (process.env.RAILMAP_PROBE) appendFileSync(shot + '.log', await window.webContents.executeJavaScript(process.env.RAILMAP_PROBE) + '\n');
      writeFileSync(shot, (await window.webContents.capturePage()).toPNG());
      app.exit(0);
    }, 500));
  }
  window.loadURL(`app://map/ui/index.html${process.env.RAILMAP_VIEW ? `?view=${process.env.RAILMAP_VIEW}` : ''}`);
  return window;
}

app.whenReady().then(() => {
  // OpenStreetMap's tile servers ask each app to say what it is.
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://tile.openstreetmap.org/*'] }, (details, done) => {
    done({ requestHeaders: { ...details.requestHeaders, 'User-Agent': `RailMap/${app.getVersion()} (desktop app)` } });
  });
  nativeTheme.themeSource = 'dark';
  Menu.setApplicationMenu(null);
  serve();
  let window = createWindow();

  const publish = publisher({
    // The variables are for trying publishing against a copy of the website on this computer.
    site: process.env.RAILMAP_SITE ?? 'https://steelhorsesimulations.app',
    keyFile: process.env.RAILMAP_KEY_FILE ?? join(app.getPath('userData'), 'publish-key'),
    data: data(),
    land: join(root, 'assets', 'land'),
  });
  ipcMain.handle('publish:status', () => publish.status());
  ipcMain.handle('publish:check', () => publish.check());
  ipcMain.handle('publish:send', (_, ids) => publish.send(ids, (m) => window.webContents.send('publish:progress', m)));
  ipcMain.handle('publish:pause', () => publish.pause());
  ipcMain.handle('publish:resume', () => publish.resume());
  ipcMain.handle('publish:cancel', (_, ids) => publish.cancel(ids));
  ipcMain.handle('publish:now', (_, ids) => publish.now(ids));

  ipcMain.handle('data:info', () => readMeta(data()));
  ipcMain.handle('data:update', async () => {
    if (updating) throw new Error('An update is already running');
    updating = true;
    try { return await update(window); } finally { updating = false; }
  });
  ipcMain.handle('data:apply', () => {
    if (!existsSync(join(incoming(), 'meta.json'))) return;
    rmSync(data(), { recursive: true, force: true });
    renameSync(incoming(), data());
  });
  ipcMain.handle('data:discard', () => rmSync(incoming(), { recursive: true, force: true }));
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) window = createWindow(); });
});

app.on('window-all-closed', () => app.quit());
