// Drives the real page: menu, countdown, then a self-driven race, taking pictures on the way.
import { open } from './shot.mjs'; import fs from 'fs'; import { execFileSync } from 'child_process';
const { p, done } = await open('index.html?hold'); await p.waitForFunction('window.READY', null, { timeout: 90000 }); const pics = [];
const snap = async n => { fs.writeFileSync(`/tmp/p_${n}.jpg`, Buffer.from((await p.evaluate(() => { STEP.render(.016); return document.getElementById('c').toDataURL('image/jpeg', .92); })).split(',')[1], 'base64')); pics.push(`/tmp/p_${n}.jpg`); };
await p.evaluate(() => { document.getElementById('c').width = 960; document.getElementById('c').height = 720; window.run = (s, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) STEP.flat(dt); }; run(4); }); await snap('menu');
await p.evaluate(async () => { const { Driver } = await import('./js/driver.js'); GAME.menuSet(); }); await snap('set'); await p.evaluate(() => { GAME.begin('race'); run(2.5); }); await snap('count');
await p.evaluate(async () => { const { Driver } = await import('./js/driver.js'); const d = new Driver(GAME.me.car, .95, .3); const r = GAME.input.read.bind(GAME.input); GAME.input.read = (dt, c, x) => { const o = r(dt, c, x); if (GAME.state === 'race') { const s = { ...c.assist }; const keep = c.in; c.in = { ...keep }; d.update(dt, GAME.cars.map(q => q.car)); Object.assign(o, { throttle: c.in.throttle, brake: c.in.brake, steer: c.in.steer }); GAME.input.wheel = -o.steer * 3; c.in = keep; } return o; }; });
for (const [s, n, v] of [[5, 'a', 1], [7, 'b', 0], [22, 'c', 0], [14, 'd', 1], [10, 'e', 0], [18, 'f', 0], [30, 'g', 0], [60, 'h', 1]]) { const st = await p.evaluate(([s, v]) => { const t = performance.now(); run(s); GAME.view = v; const c = GAME.me.car; return { ms60: +((performance.now() - t) / (s * 60)).toFixed(2), i: c.hint.i, lap: GAME.me.lap, place: GAME.place, kmh: c.fwd * 3.6 | 0, d: +c.hint.d.toFixed(1), others: GAME.cars.slice(1).map(r => r.lap + ':' + r.car.hint.i).join(' ') }; }, [s, v]); console.log(n, JSON.stringify(st)); await snap(n); }
const end = await p.evaluate(() => { let k = 0; while (GAME.state !== 'done' && k++ < 200) run(1); run(1); return { state: GAME.state, place: GAME.place, res: GAME.order().map(r => [r.name, r.done && +r.done.toFixed(1), r.best && +r.best.toFixed(2)]) }; }); console.log(JSON.stringify(end)); await p.evaluate(() => GAME.menuDone()); await snap('done'); await done();
execFileSync('python3', ['-c', `
import sys
from PIL import Image
f=sys.argv[1:];c=3;W,H=640,480
r=-(-len(f)//c);s=Image.new('RGB',(c*W,r*H))
for i,x in enumerate(f): s.paste(Image.open(x).resize((W,H),0),((i%c)*W,(i//c)*H))
s.save('/tmp/play.jpg',quality=90)`, ...pics]);
