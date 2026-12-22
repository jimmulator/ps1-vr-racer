// No place borrows from another: every texture in the scenery belongs to one circuit only.
import { buildTrack } from '../js/track.js'; import { TRACKS } from '../js/tracks.js'; import { TEX } from '../js/tex.js'; import { STRIDE } from '../js/mesh.js';
const names = Object.keys(TEX), shared = new Set(['plain', 'glow', 'checker']), owner = {}; let bad = 0; // a white dot, the bloom round a lamp, and the finish line
for (const d of TRACKS) { const w = new d.World(buildTrack(d)).build(), used = new Set(); for (const c of [...w.chunks.values(), ...Object.values(w.dynSrc)]) for (const k of ['op', 'cut', 'add']) { const m = c[k]; if (m) for (let i = 0; i < m.n; i++) used.add(m.u8[i * STRIDE + 28]); } if (d.marshal) used.add(TEX[d.marshal]); for (const t of used) { const n = names[t]; if (shared.has(n)) continue; if (owner[n]) { bad++; console.log(n, 'is in both', owner[n], 'and', d.name); } owner[n] = d.name; } console.log(d.name, used.size, 'textures'); }
process.exit(bad ? 1 : 0);
