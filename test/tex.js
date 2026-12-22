import { paintAll, S } from '../js/tex.js'; import fs from 'fs';
console.time('paint'); const t = paintAll(); console.timeEnd('paint'); const C = 10, R = Math.ceil(t.layers / C), W = C * S, H = R * S, o = Buffer.alloc(W * H * 3);
for (let k = 0; k < t.layers; k++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (k * S * S + y * S + x) * 4, j = ((Math.floor(k / C) * S + y) * W + (k % C) * S + x) * 3; for (let c = 0; c < 3; c++) o[j + c] = t.data[i + 3] ? t.data[i + c] : c === 1 ? 0 : 255; }
fs.writeFileSync('/tmp/tex.ppm', Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), o])); console.log(t.layers);
