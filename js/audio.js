// All sound is synthesised at start-up into short 22 kHz, 8-bit-ish loops, then
// played back the way a sampler chip would: by pitching and mixing them.
import { clamp, lerp, rng, TAU, smooth } from './math.js';
import { SONGS } from './songs.js';
const SR = 22050;
export class Sound {
  constructor() { this.vol = 1; this.mus = .55; this.want = 0; this.made = new Map(); }
  async start() {
    if (this.cx) { this.cx.resume(); return; } const cx = this.cx = new (window.AudioContext || window.webkitAudioContext)(); cx.resume(); this.out = cx.createGain(); this.out.gain.value = this.vol; const comp = cx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; this.out.connect(comp).connect(cx.destination);
    this.cab = cx.createBiquadFilter(); this.cab.type = 'lowpass'; this.cab.frequency.value = 2600; this.cab.connect(this.out); this.verb = cx.createConvolver(); const CR = cx.sampleRate, ir = cx.createBuffer(2, Math.round(CR * 1.3), CR), R = rng(3); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / CR * 4.5) * (i < CR * .013 ? .2 : 1); } this.verb.buffer = ir; this.wet = cx.createGain(); this.wet.gain.value = 0; this.cab.connect(this.verb); this.verb.connect(this.wet).connect(this.out);
    this.eng = [[1700, 0], [1700, 1], [3600, 0], [3600, 1], [6200, 0], [6200, 1]].map(([rpm, on]) => ({ rpm, on, ...this.loop(this.engine(rpm, on, 5), this.cab) }));
    const noise = this.buf(2, (i, R) => R() * 2 - 1); this.wind = this.loop(noise, this.out, 'lowpass', 500, .5); this.skid = this.loop(this.buf(1.5, (i, R, t) => { const w = Math.sin(TAU * (610 * t + 1.6 * Math.sin(TAU * 7 * t))) * .4 + Math.sin(TAU * (927 * t + 2 * Math.sin(TAU * 11 * t))) * .3; return w + (R() * 2 - 1) * .5; }), this.cab, 'bandpass', 900, 1.1); this.gravel = this.loop(noise, this.cab, 'bandpass', 420, .7); this.road = this.loop(noise, this.cab, 'lowpass', 180, .8); this.kerb = this.loop(this.buf(.5, (i, R, t) => (t * 20 % 1 < .3 ? 1 : -.25) * (.7 + .3 * R())), this.cab, 'lowpass', 340, 1); this.tr = this.loop(this.buf(1, (i, R, t) => Math.sin(TAU * 1180 * t) * .3 + Math.sin(TAU * 1183 * t) * .3 + (R() - .5) * .2), this.cab, 'bandpass', 1200, 2);
    this.riv = [0, 1].map(() => { const p = cx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 5; p.rolloffFactor = 1.3; p.connect(this.cab); return { p, ...this.loop(this.engine(4200, 1, 9), p) }; });
    this.whale = this.buf(5, (i, R, t) => { const e = Math.sin(Math.PI * t / 5) ** 2, f = 92 + 46 * Math.sin(t * 1.1) + 20 * Math.sin(t * 2.7); this._ph = (this._ph || 0) + f / SR; return (Math.sin(TAU * this._ph) + .4 * Math.sin(TAU * this._ph * 2.01)) * e * .6; });
    this.on = true; this.mg = cx.createGain(); this.mg.gain.value = 0; this.mg.connect(this.out); this.mg.gain.setTargetAtTime(this.mus * .55, cx.currentTime, 1.5); setTimeout(() => this.tune()); // a moment later, so a play() straight after start() picks the first song
  }
  buf(sec, fn) { const n = Math.round(sec * SR), b = this.cx.createBuffer(1, n, SR), d = b.getChannelData(0), R = rng(n); for (let i = 0; i < n; i++) d[i] = Math.round(clamp(fn(i, R, i / SR), -1, 1) * 100) / 100; return b; }
  loop(buffer, to, ft, fq, q) { const cx = this.cx, s = cx.createBufferSource(), g = cx.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = 0; let f; if (ft) { f = cx.createBiquadFilter(); f.type = ft; f.frequency.value = fq; f.Q.value = q; s.connect(f).connect(g); } else s.connect(g); g.connect(to); s.start(0, Math.random() * buffer.duration); return { s, g, f }; }
  // A straight six: every firing is a damped thump through pipes of slightly different length.
  engine(rpm, on, seed) {
    const cyc = 120 / rpm, cycles = 4, n = Math.round(cyc * cycles * SR), d = new Float32Array(n), R = rng(seed), per = n / cycles / 6; for (let c = 0; c < cycles; c++) for (let k = 0; k < 6; k++) { const o = Math.round((c * 6 + k) * per), a = (on ? 1 : .55) * (1 + [.12, -.1, .06, -.04, .1, -.13][k] + (R() - .5) * .08), f1 = (on ? 118 : 88) * (1 + k * .012), f2 = (on ? 410 : 230) * (1 - k * .02), dk = on ? 42 : 60; for (let i = 0; i < per * 7; i++) { const t = i / SR, e = Math.exp(-t * dk); d[(o + i) % n] += a * (Math.sin(TAU * f1 * t) * e + (on ? .55 : .2) * Math.sin(TAU * f2 * t) * Math.exp(-t * dk * 2.2) + (R() - .5) * (on ? .55 : .25) * Math.exp(-t * 210)); } }
    let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const b = this.cx.createBuffer(1, n, SR), o = b.getChannelData(0); for (let i = 0; i < n; i++) o[i] = Math.round(Math.tanh(d[i] / m * (on ? 2.4 : 1.3)) * 90) / 100; return b;
  }
  // Which song plays. Safe before start(); the old song carries on until the new one is ready.
  play(i) { this.want = SONGS[i] ? i : 0; if (this.on) this.tune(); }
  async tune() {
    if (this.busy) return; this.busy = true;
    try { while (this.cur !== this.want) { const i = this.want; let b = this.made.get(i); if (!b) try { b = await SONGS[i](); } catch (e) { console.error(e); if (this.want === i) this.want = this.cur ?? 0; if (this.want === i) return; continue; } this.made.delete(i); this.made.set(i, b); if (this.made.size > 2) this.made.delete(this.made.keys().next().value); if (i !== this.want) continue;
      this.roll(b); this.cur = i; } }
    finally { this.busy = false; }
  }
  // Put a song on from its beginning, fading out whatever was playing.
  roll(b) {
    const cx = this.cx, t = cx.currentTime, old = this.tape, s = cx.createBufferSource(), g = cx.createGain(); if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, .4); old.s.stop(t + 3); } s.buffer = b; s.loop = true; if (b.to) { s.loopStart = b.from; s.loopEnd = b.to; } g.gain.setValueAtTime(old ? 0 : 1, t); g.gain.setTargetAtTime(1, t, .25); s.connect(g).connect(this.mg); s.start(0, b.from || 0); this.tape = { s, g, t };
  }
  // Take the song back to its beginning, to line it up with the race. One still loading starts there anyway.
  restart() { if (this.tape && this.cur === this.want) this.roll(this.tape.s.buffer); }
  beep(f, d = .15, g = .25) { if (!this.on) return; const cx = this.cx, o = cx.createOscillator(), a = cx.createGain(), t = cx.currentTime; o.type = 'square'; o.frequency.value = f; a.gain.setValueAtTime(g * .5, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(this.out); o.start(); o.stop(t + d); }
  thud(k) { if (!this.on) return; const cx = this.cx, s = cx.createBufferSource(), a = cx.createGain(), f = cx.createBiquadFilter(), t = cx.currentTime; s.buffer = this.gravel.s.buffer; f.type = 'lowpass'; f.frequency.value = 300 + 900 * k; a.gain.setValueAtTime(k * 1.4, t); a.gain.exponentialRampToValueAtTime(.001, t + .28); s.connect(f).connect(a).connect(this.cab); s.start(t, Math.random()); s.stop(t + .3); }
  // One-off frights, made before the race so that nothing stutters when they are wanted.
  brace() {
    if (!this.on || this.frights) return; const S = Math.sin, W = R => R() * 2 - 1, sm = smooth; let a = 0, b = 0, ph = 0; const lp = (v, k) => a += (v - a) * k, lp2 = (v, k) => b += (v - b) * k, B = (sec, fn) => { a = b = ph = 0; return this.buf(sec, fn); };
    this.frights = {
      whisper: [B(2.6, (i, R, t) => { const v = W(R), y = v - lp(v, .32), syl = Math.max(0, S(t * 19 + 2 * S(t * 5))) ** 2 * (S(t * 3.1) > -.5 ? 1 : 0); return y * syl * S(Math.PI * t / 2.6) * .55; }), .5],
      breath: [B(3.2, (i, R, t) => { const inn = t < 1.4 ? S(Math.PI * t / 1.4) : 0, out = t > 1.7 ? S(Math.PI * (t - 1.7) / 1.5) : 0, v = lp(W(R), .1 + .2 * inn); return (v - lp2(v, .03)) * (inn * 1.6 + out * 2.2) * (1 + .3 * S(t * 140)); }), .8],
      drop: [B(1.6, (i, R, t) => { ph += (90 * Math.exp(-t * 3) + 24) / SR; return S(TAU * ph) * Math.exp(-t * 2) * .95 + W(R) * Math.exp(-t * 60) * .5; }), .8],
      sting: [B(2.2, (i, R, t) => { let v = 0; for (const f of [622, 659, 698, 1318, 1396, 2217]) v += S(TAU * f * (1 + .012 * t) * t + 2 * S(t * 31)); return (v / 4.4 + W(R) * .25) * Math.min(1, t * 90) * Math.exp(-t * 2.4); }), .6],
      slam: [B(1.5, (i, R, t) => lp(W(R), .25) * Math.exp(-t * 14) * 2.6 + S(TAU * 58 * t) * Math.exp(-t * 7) * .8), .9],
      knock: [B(2, (i, R, t) => [.05, .45, .85, 1.55].reduce((s, o) => t < o ? s : s + (S(TAU * 128 * (t - o)) + .5 * S(TAU * 311 * (t - o)) + W(R) * .3) * Math.exp(-(t - o) * 32), 0) * .8), .8],
      giggle: [B(1.9, (i, R, t) => { const n = Math.floor(t * 7.5), u = t * 7.5 % 1, f = [880, 1040, 990, 1180, 1040, 930, 830, 990, 880, 740, 700, 620, 560, 520][n % 14] * (1 + .12 * S(Math.PI * u)); ph += f / SR; return n > 12 ? 0 : (S(TAU * ph) + .4 * S(TAU * ph * 2) + .2 * W(R)) * S(Math.PI * Math.min(1, u * 1.5)) * .42; }), .5],
      creak: [B(2.4, (i, R, t) => { ph += (34 + 60 * S(t * 1.3) ** 2 + 9 * S(t * 23)) / SR; const p = ph % 1; return (S(TAU * 610 * p / 34) * Math.exp(-p * 9) + S(TAU * 1420 * p / 34) * Math.exp(-p * 14) * .6) * S(Math.PI * t / 2.4) * .8; }), .6],
      groan: [B(4.5, (i, R, t) => { ph += (41 + 13 * S(t * 1.2) + 5 * S(t * 7)) / SR; const p = ph % 1; return Math.tanh(((p * 2 - 1) * .8 + S(TAU * ph * 2.51) * .5 + lp(W(R), .08)) * 1.6) * sm(0, .9, t) * sm(4.5, 2.8, t) * .75; }), .8],
      screech: [B(1.5, (i, R, t) => { const f = 1150 + 620 * S(t * 9) + 300 * S(t * 47); ph += f / SR; const v = S(TAU * ph + 3.2 * S(TAU * ph * .503)) + S(TAU * ph * 1.063 + 2 * S(TAU * 83 * t)) + W(R) * .8; return Math.tanh(v * 1.3) * Math.min(1, t * 160) * sm(1.5, .7, t) * .95; }), .85],
    };
  }
  scare(k) { const f = this.on && this.frights?.[k]; if (!f) return; const cx = this.cx, s = cx.createBufferSource(), g = cx.createGain(); s.buffer = f[0]; g.gain.value = f[1]; s.connect(g); g.connect(this.out); if (k !== 'breath' && k !== 'whisper') g.connect(this.verb); s.start(); }
  song(pos, dist) { if (!this.on) return; const s = this.cx.createBufferSource(), g = this.cx.createGain(); s.buffer = this.whale; s.playbackRate.value = .8 + Math.random() * .4; g.gain.value = .3 * clamp(1 - dist / 700, 0, 1); s.connect(g); g.connect(this.out); g.connect(this.verb); s.start(); }
  update(car, near, tun, quiet) {
    if (!this.on) return; const t = this.cx.currentTime, S = (p, v, k = .03) => p.setTargetAtTime(v, t, k), rpm = car.rpm, load = clamp(car.load || 0, 0, 1), sp = Math.abs(car.fwd), m = quiet ? .35 : 1;
    for (const e of this.eng) { const w = e.rpm === 1700 ? 1 - smooth(1900, 3300, rpm) : e.rpm === 3600 ? smooth(1900, 3300, rpm) * (1 - smooth(4300, 6000, rpm)) : smooth(4300, 6000, rpm); S(e.g.gain, m * w * (e.on ? load : (1 - load) * .7 + .12) * lerp(.28, .5, rpm / 8000)); S(e.s.playbackRate, rpm / e.rpm, .012); }
    let sl = 0, gr = 0, kb = 0; for (const w of car.wheels) { if (w.surf === 1) kb += .25; else if (w.surf === 2) gr += .25; if (w.surf !== 2 && w.Fz > 300) sl = Math.max(sl, smooth(.8, 1.9, w.rho) * smooth(1.5, 5, w.slip)); } S(this.skid.g.gain, sl * .3 * m, .05); S(this.skid.s.playbackRate, .82 + sp * .006 + sl * .12); S(this.gravel.g.gain, gr * smooth(1, 15, sp) * .9 * m); S(this.kerb.g.gain, kb * smooth(3, 12, sp) * .5 * m); S(this.kerb.s.playbackRate, clamp(sp / 18, .2, 3)); S(this.wind.g.gain, clamp(sp / 75, 0, 1) ** 2 * .34 * m, .1); S(this.wind.f.frequency, 300 + sp * 16); S(this.road.g.gain, clamp(sp / 40, 0, 1) * .38 * m, .1); S(this.tr.g.gain, clamp(sp / 60, 0, 1) * load * .03 * m); S(this.tr.s.playbackRate, .3 + sp / 60);
    S(this.wet.gain, tun ? .5 : .03, .15); S(this.cab.frequency, tun ? 3600 : 2600, .1); this.riv.forEach((r, i) => { const n = near[i]; if (!n) { S(r.g.gain, 0, .1); return; } for (const [k, v] of [['X', n.p[0]], ['Y', n.p[1]], ['Z', n.p[2]]]) if (r.p['position' + k]) S(r.p['position' + k], v, .02); S(r.g.gain, .75 * m, .1); S(r.s.playbackRate, clamp(n.rpm / 4200 * (1 - clamp(n.vr / 340, -.3, .3)), .2, 2.4), .03); }); S(this.mg.gain, this.mus * (quiet ? .75 : .5), .4); S(this.out.gain, this.vol, .1);
  }
}
