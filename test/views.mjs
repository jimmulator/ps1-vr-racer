import { open } from './shot.mjs'; import fs from 'fs';
const list = JSON.parse(process.argv[2]), out = process.argv[3] || '/tmp/v.png'; const { p, done } = await open('test/view.html?track=' + (process.argv[4] || 0)); await p.waitForFunction('window.ready', null, { timeout: 60000 });
const fs_ = []; for (const [n, o] of list.entries()) { const [st, url] = await p.evaluate(o => { const s = shot(o); return [s, document.getElementById('c').toDataURL('image/jpeg', .92)]; }, o); console.log(n, JSON.stringify(o), JSON.stringify(st)); fs.writeFileSync(`${out}.${n}.jpg`, Buffer.from(url.split(',')[1], 'base64')); fs_.push(`${out}.${n}.jpg`); } await done();
import { execFileSync } from 'child_process'; execFileSync('python3', ['-c', `
import sys
from PIL import Image
f=sys.argv[2:];c=3;W,H=640,480
r=-(-len(f)//c);s=Image.new('RGB',(c*W,r*H))
for i,x in enumerate(f): s.paste(Image.open(x).resize((W,H),0),((i%c)*W,(i//c)*H))
s.save(sys.argv[1],quality=90)`, out, ...fs_]);
