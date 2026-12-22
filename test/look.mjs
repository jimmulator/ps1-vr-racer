// Stills from inside a running race. usage: node test/look.mjs out.jpg '[[trackIndex, sky, lap, view], ...]'
import { open } from './shot.mjs'; import fs from 'fs'; import { execFileSync } from 'child_process';
const L = JSON.parse(process.argv[3]), { p, done } = await open('index.html?hold'); await p.waitForFunction('window.READY', null, { timeout: 60000 }); await p.evaluate(() => { document.getElementById('c').width = 960; document.getElementById('c').height = 720; GAME.begin('race'); GAME.state = 'race'; }); const pics = [];
console.log('tick ms', await p.evaluate(() => { for (let i = 0; i < 200; i++) GAME.tick(1 / 72, null); const t = performance.now(); for (let i = 0; i < 300; i++) GAME.tick(1 / 72, null); return ((performance.now() - t) / 300).toFixed(2); }));
for (const [n, a] of L.entries()) { const u = await p.evaluate(([i, sky, lap, view]) => { const G = GAME, T = G.T; G.state = 'race'; G.cars.forEach((r, k) => { r.lap = lap; r.car.place(i + (k ? 5 + k * 5 : 0), k ? (k & 1 ? 2.5 : -2.5) : T.line[i]); const v = 30, h = r.car.hint; r.car.v = [h.tx * v, 0, h.tz * v]; for (const w of r.car.wheels) w.om = v / .32; r.car.gear = r.car.nextGear = 3; r.prev = G.sIdx(r.car); r.max = lap; }); G.camY = undefined; G.view = view; for (let k = 0; k < 14; k++) STEP.flat(1 / 60); G.sky = sky; STEP.render(.5); return document.getElementById('c').toDataURL('image/jpeg', .92); }, a); const f = `/tmp/l${n}.jpg`; fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); pics.push(f); } await done();
execFileSync('python3', ['-c', `
import sys
from PIL import Image
f=sys.argv[2:];c=min(3,len(f));W,H=640,480
r=-(-len(f)//c);s=Image.new('RGB',(c*W,r*H))
for i,x in enumerate(f): s.paste(Image.open(x).resize((W,H),0),((i%c)*W,(i//c)*H))
s.save(sys.argv[1],quality=90)`, process.argv[2], ...pics]);
