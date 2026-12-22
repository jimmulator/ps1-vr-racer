// Fetches a finished world from the builder thread, or builds it here if there is none.
import { equip } from './track.js';
import { TRACKS } from './tracks.js';
let worker, dead = false; const waiting = new Map();
const settle = (n, f) => { for (const p of waiting.get(n) || []) f(p); waiting.delete(n); };
function open() {
  if (worker || dead) return worker; try { worker = new Worker(new URL('./build.js', import.meta.url), { type: 'module' }); } catch { dead = true; return null; }
  worker.onmessage = e => settle(e.data.n, p => e.data.error ? p[1](Error(e.data.error)) : p[0](e.data));
  worker.onerror = () => { dead = true; worker = null; for (const n of [...waiting.keys()]) here(n).then(d => settle(n, p => p[0](d)), x => settle(n, p => p[1](x))); }; return worker;
}
const here = async n => (await import('./build.js')).make(n)[0];
export async function load(n) {
  const d = await (open() ? new Promise((y, x) => { if (!waiting.has(n)) { waiting.set(n, []); worker.postMessage(n); } waiting.get(n).push([y, x]); }) : here(n));
  const def = TRACKS[n], T = equip(d.T, def), W = new def.World(T), wake = c => { for (const k in c) { const m = c[k]; m.bounds = () => m.b; } return c; };
  W.chunks = new Map(d.chunks.map(([k, c]) => [k, wake(c)])); W.dynSrc = Object.fromEntries(Object.entries(d.dyn).map(([k, c]) => [k, wake(c)])); Object.assign(W, d.facts); return { n, def, T, W };
}
