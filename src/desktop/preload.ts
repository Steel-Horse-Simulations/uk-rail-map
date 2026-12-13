import { contextBridge, ipcRenderer } from 'electron';
import type { Changes } from './compare.ts';

export interface Bridge {
  info(): Promise<{ fetched: string; stations: Record<string, number> } | null>;
  update(): Promise<Changes>;
  apply(): Promise<void>;
  discard(): Promise<void>;
  onProgress(listener: (p: { message: string; fraction: number }) => void): void;
  idle(): void;
}

const bridge: Bridge = {
  info: () => ipcRenderer.invoke('data:info'),
  update: () => ipcRenderer.invoke('data:update'),
  apply: () => ipcRenderer.invoke('data:apply'),
  discard: () => ipcRenderer.invoke('data:discard'),
  onProgress: (listener) => { ipcRenderer.on('data:progress', (_, p) => listener(p)); },
  idle: () => ipcRenderer.send('map:idle'),
};
contextBridge.exposeInMainWorld('railmap', bridge);
