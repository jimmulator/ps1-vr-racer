// Surveys a circuit and builds its world on another thread, so the picture never freezes while you wait.
import { buildTrack } from './track.js';
import { TRACKS } from './tracks.js';
import { STRIDE } from './mesh.js';
const mesh = (m, move) => { const u8 = m.u8.slice(0, m.n * STRIDE), idx = m.n > 65535 ? new Uint32Array(m.idx) : new Uint16Array(m.idx); move.push(u8.buffer, idx.buffer); return { u8, idx, n: m.n, b: m.bounds() }; };
const set = (c, move) => { const o = {}; for (const k of ['op', 'cut', 'add']) if (c[k]?.idx.length) o[k] = mesh(c[k], move); return o; };
export function make(n) {
  const def = TRACKS[n], T = buildTrack(def), w = new def.World(T).build(), move = [], t = {}; for (const k in T) if (typeof T[k] !== 'function' && k !== 'def') t[k] = T[k];
  return [{ n, T: t, chunks: [...w.chunks].map(([k, c]) => [k, set(c, move)]).filter(([, c]) => c.op || c.cut || c.add), dyn: Object.fromEntries(Object.entries(w.dynSrc).map(([k, c]) => [k, set(c, move)])), facts: w.facts() }, move];
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => { try { postMessage(...make(e.data)); } catch (x) { postMessage({ n: e.data, error: x.stack || String(x) }); } };
