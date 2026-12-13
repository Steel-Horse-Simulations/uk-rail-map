// Streaming reader for OpenStreetMap .osm.pbf files. Only the parts a caller
// asks for are decoded, which is what makes a 2 GB extract practical.
import { openSync, readSync, closeSync, fstatSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { PbfReader } from 'pbf';

export type Tags = Record<string, string>;
export interface Member { type: 'node' | 'way' | 'relation'; ref: number; role: string }

export interface Handlers {
  /** Called for every node. `tags` is null unless the block holds one of `nodeKeys`. */
  node?: (id: number, lon: number, lat: number, tags: Tags | null) => void;
  nodeKeys?: string[];
  way?: (id: number, tags: Tags, refs: () => number[]) => void;
  relation?: (id: number, tags: Tags, members: () => Member[]) => void;
  progress?: (fraction: number) => void;
}

interface Block { strings: string[]; groups: Uint8Array[]; granularity: number; latOffset: number; lonOffset: number }

function* blobs(path: string): Generator<{ data: Uint8Array; fraction: number }> {
  const fd = openSync(path, 'r');
  try {
    const size = fstatSync(fd).size;
    const read = (n: number, at: number) => {
      const b = Buffer.allocUnsafe(n);
      if (readSync(fd, b, 0, n, at) !== n) throw new Error(`${path} is cut short`);
      return b;
    };
    let pos = 0;
    while (pos < size) {
      const headerLength = read(4, pos).readUInt32BE(0);
      pos += 4;
      const header = new PbfReader(read(headerLength, pos)).readFields(
        (tag, h, p) => {
          if (tag === 1) h.type = p.readString();
          else if (tag === 3) h.size = p.readVarint();
        }, { type: '', size: 0 });
      pos += headerLength;
      const body = read(header.size, pos);
      pos += header.size;
      if (header.type !== 'OSMData') continue;
      const blob = new PbfReader(body).readFields(
        (tag, b, p) => {
          if (tag === 1) b.raw = p.readBytes();
          else if (tag === 3) b.zlib = p.readBytes();
        }, { raw: null as Uint8Array | null, zlib: null as Uint8Array | null });
      const data = blob.raw ?? (blob.zlib ? inflateSync(blob.zlib) : null);
      if (!data) throw new Error(`${path} uses a compression this reader does not support`);
      yield { data, fraction: pos / size };
    }
  } finally {
    closeSync(fd);
  }
}

function parseBlock(data: Uint8Array): Block {
  const decoder = new TextDecoder();
  return new PbfReader(data).readFields<Block>((tag, block, p) => {
    if (tag === 1) {
      p.readMessage((t, strings: string[], q) => {
        if (t === 1) strings.push(decoder.decode(q.readBytes()));
      }, block.strings);
    } else if (tag === 2) block.groups.push(p.readBytes());
    else if (tag === 17) block.granularity = p.readVarint();
    else if (tag === 19) block.latOffset = p.readVarint(true);
    else if (tag === 20) block.lonOffset = p.readVarint(true);
  }, { strings: [], groups: [], granularity: 100, latOffset: 0, lonOffset: 0 });
}

const tagsOf = (strings: string[], keys: number[], vals: number[]): Tags => {
  const tags: Tags = {};
  for (let i = 0; i < keys.length; i++) tags[strings[keys[i]]] = strings[vals[i]];
  return tags;
};

const undelta = (a: number[]) => {
  for (let i = 1; i < a.length; i++) a[i] += a[i - 1];
  return a;
};

function readDense(bytes: Uint8Array, block: Block, wantTags: boolean, handlers: Handlers) {
  let ids: number[] = [], lats: number[] = [], lons: number[] = [], kv: number[] = [];
  new PbfReader(bytes).readFields((tag, _, p) => {
    if (tag === 1) ids = undelta(p.readPackedSVarint());
    else if (tag === 8) lats = undelta(p.readPackedSVarint());
    else if (tag === 9) lons = undelta(p.readPackedSVarint());
    else if (tag === 10 && wantTags) kv = p.readPackedVarint();
  }, null);
  const scale = 1e-9 * block.granularity;
  let k = 0;
  for (let i = 0; i < ids.length; i++) {
    let tags: Tags | null = null;
    if (kv.length) {
      // keys_vals is key,value pairs per node, each node closed by a 0.
      while (k < kv.length && kv[k] !== 0) {
        (tags ??= {})[block.strings[kv[k]]] = block.strings[kv[k + 1]];
        k += 2;
      }
      k++;
    }
    handlers.node!(ids[i], block.lonOffset * 1e-9 + lons[i] * scale, block.latOffset * 1e-9 + lats[i] * scale, tags);
  }
}

function readWay(p: PbfReader, block: Block, handlers: Handlers) {
  let id = 0, keys: number[] = [], vals: number[] = [], refBytes: Uint8Array | null = null;
  p.readMessage((tag, _, q) => {
    if (tag === 1) id = q.readVarint();
    else if (tag === 2) keys = q.readPackedVarint();
    else if (tag === 3) vals = q.readPackedVarint();
    else if (tag === 8) refBytes = q.readBytes();
  }, null);
  handlers.way!(id, tagsOf(block.strings, keys, vals), () => refBytes ? undelta(packedSigned(refBytes)) : []);
}

// Re-wraps a packed field so it can be decoded only when wanted.
function packedSigned(bytes: Uint8Array): number[] {
  const p = new PbfReader(bytes);
  const out: number[] = [];
  while (p.pos < bytes.length) out.push(p.readSVarint());
  return out;
}

function packedUnsigned(bytes: Uint8Array): number[] {
  const p = new PbfReader(bytes);
  const out: number[] = [];
  while (p.pos < bytes.length) out.push(p.readVarint());
  return out;
}

function readRelation(p: PbfReader, block: Block, handlers: Handlers) {
  let id = 0, keys: number[] = [], vals: number[] = [];
  let roles: Uint8Array | null = null, ids: Uint8Array | null = null, types: Uint8Array | null = null;
  p.readMessage((tag, _, q) => {
    if (tag === 1) id = q.readVarint();
    else if (tag === 2) keys = q.readPackedVarint();
    else if (tag === 3) vals = q.readPackedVarint();
    else if (tag === 8) roles = q.readBytes();
    else if (tag === 9) ids = q.readBytes();
    else if (tag === 10) types = q.readBytes();
  }, null);
  handlers.relation!(id, tagsOf(block.strings, keys, vals), () => {
    const r = roles ? packedUnsigned(roles) : [];
    const t = types ? packedUnsigned(types) : [];
    return (ids ? undelta(packedSigned(ids)) : []).map((ref, i) => ({
      type: (['node', 'way', 'relation'] as const)[t[i]], ref, role: block.strings[r[i]],
    }));
  });
}

export function readPbf(path: string, handlers: Handlers): void {
  let count = 0;
  for (const { data, fraction } of blobs(path)) {
    const block = parseBlock(data);
    const wantTags = !!handlers.nodeKeys?.some((key) => block.strings.includes(key));
    for (const group of block.groups) {
      new PbfReader(group).readFields((tag, _, p) => {
        if (tag === 2 && handlers.node) readDense(p.readBytes(), block, wantTags, handlers);
        else if (tag === 3 && handlers.way) readWay(p, block, handlers);
        else if (tag === 4 && handlers.relation) readRelation(p, block, handlers);
      }, null);
    }
    if (++count % 200 === 0) handlers.progress?.(fraction);
  }
  handlers.progress?.(1);
}
