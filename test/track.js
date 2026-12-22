import { buildTrack } from '../js/track.js';
import fs from 'fs';
console.time('b'); const T = buildTrack(); console.timeEnd('b');
let mk = 0, mi = 0, mg = 0; for (let i = 0; i < T.N; i++) { if (Math.abs(T.k[i]) > mk) mk = Math.abs(T.k[i]), mi = i; mg = Math.max(mg, Math.abs(T.grade[i])); }
console.log('L', T.L | 0, 'N', T.N, 'minR', 1 / mk, 'at', T.x[mi] | 0, T.z[mi] | 0, 'maxgrade', mg, 'ideal', T.ideal, 'vmin', Math.min(...T.lineV) * 3.6, 'vmax', Math.max(...T.lineV) * 3.6);
let s = '';
for (let i = 0; i < T.N; i += 100) { s += `${i} z${T.zone[i]} R${(1 / T.k[i]) | 0} v${(T.lineV[i] * 3.6) | 0} o${T.line[i].toFixed(1)} y${T.y[i].toFixed(0)} | `; } console.log(s);
