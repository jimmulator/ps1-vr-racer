// Opens the game the way the Quest app does and expects it to go into VR with nothing pressed.  usage: node test/app.mjs <iwer.min.js>
import { open } from './shot.mjs'; import fs from 'fs';
const init = fs.readFileSync(process.argv[2], 'utf8') + ';{const d=new IWER.XRDevice(IWER.metaQuest3);d.installRuntime({forceInstall:true});window.dev=d;}';
const { p, done } = await open('index.html?app', { init: { content: init } }); await p.waitForFunction('window.READY', null, { timeout: 90000 }); await p.waitForFunction('GAME.xr', null, { timeout: 30000 });
console.log(JSON.stringify(await p.evaluate(() => ({ vr: GAME.xr, state: GAME.state, gl: GAME.R.gl.getError() })))); await done();
