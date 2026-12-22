// Plays every song in the real page: each must load, sound, and loop without a click.
import { open } from './shot.mjs';
const { p, done } = await open('index.html?hold'); await p.waitForFunction('window.READY', null, { timeout: 90000 }); await p.mouse.click(5, 5); await p.waitForFunction('GAME.snd.on && GAME.snd.cur != null', null, { timeout: 60000 });
let bad = 0; for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) {
  const o = await p.evaluate(async i => {
    const S = GAME.snd, t0 = performance.now(); S.play(i); while (S.cur !== i || S.busy) { await new Promise(r => setTimeout(r, 20)); if (S.want !== i) return { fail: 'fell back to another song' }; } const ms = Math.round(performance.now() - t0);
    const an = S.cx.createAnalyser(), v = new Float32Array(2048); S.mg.connect(an); let live = 0; for (let k = 0; k < 40; k++) { await new Promise(r => setTimeout(r, 50)); an.getFloatTimeDomainData(v); for (const x of v) live = Math.max(live, Math.abs(x)); }
    const { buffer: b, loopStart: a, loopEnd: e } = S.tape.s, z = e || b.duration, ox = new OfflineAudioContext(1, 22050, 22050), s = ox.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = e; s.connect(ox.destination); s.start(0, z - .5); const d = (await ox.startRendering()).getChannelData(0); let seam = 0, most = 0; for (let k = 1; k < d.length; k++) { const j = Math.abs(d[k] - d[k - 1]); if (Math.abs(k - 11025) < 4) seam = Math.max(seam, j); else most = Math.max(most, j); }
    return { ms, secs: +(z - a).toFixed(2), fits: z <= b.duration, live: +live.toFixed(3), seam: +seam.toFixed(3), most: +most.toFixed(3) };
  }, i); const ok = !o.fail && o.fits && o.live > .005 && o.seam <= Math.max(.05, o.most); if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', i, JSON.stringify(o));
}
const r = await p.evaluate(async () => { const S = GAME.snd, was = S.tape; S.restart(); const now = S.tape; return { fresh: now !== was && now.s.buffer === was.s.buffer && now.t >= was.t + 1, loops: now.s.loop && now.s.loopEnd === was.s.loopEnd, same: S.cur === 0 }; }); const good = r.fresh && r.loops && r.same; if (!good) bad++; console.log(good ? 'ok  ' : 'BAD ', 'restart', JSON.stringify(r));
await done(); process.exit(bad ? 1 : 0);
