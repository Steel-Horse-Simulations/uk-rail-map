import { contextBridge, ipcRenderer } from 'electron';
import type { Changes } from './compare.ts';
import type { Check, Waiting } from './publish.ts';

export interface Bridge {
  info(): Promise<{ fetched: string; stations: Record<string, number> } | null>;
  update(): Promise<Changes>;
  apply(): Promise<void>;
  discard(): Promise<void>;
  onProgress(listener: (p: { message: string; fraction: number }) => void): void;
  idle(): void;
  editLoad(): Promise<unknown>;
  editSave(json: unknown): Promise<void>;
  publishStatus(): Promise<Waiting>;
  publishCheck(): Promise<Check>;
  publishSend(ids: string[]): Promise<Waiting>;
  publishPause(): Promise<Waiting>;
  publishResume(): Promise<Waiting>;
  publishCancel(ids: string[]): Promise<Waiting>;
  publishNow(ids: string[]): Promise<Waiting>;
  onPublishProgress(listener: (message: string) => void): void;
}

const bridge: Bridge = {
  info: () => ipcRenderer.invoke('data:info'),
  update: () => ipcRenderer.invoke('data:update'),
  apply: () => ipcRenderer.invoke('data:apply'),
  discard: () => ipcRenderer.invoke('data:discard'),
  onProgress: (listener) => { ipcRenderer.on('data:progress', (_, p) => listener(p)); },
  idle: () => ipcRenderer.send('map:idle'),
  editLoad: () => ipcRenderer.invoke('edit:load'),
  editSave: (json) => ipcRenderer.invoke('edit:save', json),
  publishStatus: () => ipcRenderer.invoke('publish:status'),
  publishCheck: () => ipcRenderer.invoke('publish:check'),
  publishSend: (ids) => ipcRenderer.invoke('publish:send', ids),
  publishPause: () => ipcRenderer.invoke('publish:pause'),
  publishResume: () => ipcRenderer.invoke('publish:resume'),
  publishCancel: (ids) => ipcRenderer.invoke('publish:cancel', ids),
  publishNow: (ids) => ipcRenderer.invoke('publish:now', ids),
  onPublishProgress: (listener) => { ipcRenderer.on('publish:progress', (_, m) => listener(m)); },
};
contextBridge.exposeInMainWorld('railmap', bridge);
