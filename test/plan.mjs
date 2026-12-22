// Draws a circuit from above and says how long it takes.  usage: node test/plan.mjs <n | file.js:NAME> [out.png]
import { buildTrack } from '../js/track.js'; import fs from 'fs'; import { execFileSync } from 'child_process'; import path from 'path';
const a = process.argv[2], [f, nm] = a.split(':'), def = nm ? (await import(path.resolve(f)))[nm] : (await import('../js/tracks.js')).TRACKS[+a], T = buildTrack(def); let mk = 0, mg = 0; for (let i = 0; i < T.N; i++) { mk = Math.max(mk, Math.abs(T.k[i])); mg = Math.max(mg, Math.abs(T.grade[i])); }
console.log(def.name, 'L', T.L | 0, 'N', T.N, 'minR', (1 / mk).toFixed(0), 'grade', mg.toFixed(3), 'ideal', T.ideal.toFixed(1), 'v', (Math.min(...T.lineV) * 3.6) | 0, (Math.max(...T.lineV) * 3.6) | 0); let s = '', z = -1; for (let i = 0; i < T.N; i++) if (T.zone[i] !== z) { z = T.zone[i]; s += `${i}:${def.zones[z].name} `; } console.log(s);
const x0 = Math.min(...T.x) - 60, x1 = Math.max(...T.x) + 60, z0 = Math.min(...T.z) - 60, z1 = Math.max(...T.z) + 60, k = 1000 / Math.max(x1 - x0, z1 - z0), pts = []; for (let i = 0; i < T.N; i += 3) pts.push([(T.x[i] - x0) * k, (T.z[i] - z0) * k, T.zone[i], i]);
execFileSync('python3', ['-c', `
import sys,json
from PIL import Image,ImageDraw
d=json.loads(sys.stdin.read());im=Image.new('RGB',(1000,int(d['h'])),'#111');g=ImageDraw.Draw(im);C=['#e84','#fd4','#4cf','#e4c','#8f6','#a8f']
for r in d['r']: g.rectangle(r[:4],outline='#777',fill='#222')
for x,y,z,i in d['p']:
  g.ellipse([x-3,y-3,x+3,y+3],fill=C[z%6])
  if i%150==0: g.text((x+6,y),str(i),fill='#fff')
im.save(sys.argv[1])`, process.argv[3] || '/tmp/plan.png'], { input: JSON.stringify({ h: (z1 - z0) * k, p: pts, r: (def.rooms || []).map(r => [(r[0] * (def.k || 1) - x0) * k, (r[2] * (def.k || 1) - z0) * k, (r[1] * (def.k || 1) - x0) * k, (r[3] * (def.k || 1) - z0) * k]) }) });
