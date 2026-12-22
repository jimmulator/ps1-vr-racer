// The songs, written out as notes. The first is played on plain oscillators and noise. The four
// dream songs work the way a PS1 sound chip did: a handful of tiny samples, made here from sines and noise, then pitched, panned and sent through one echo and
// one grainy reverb. Rendering one takes too long to do in a headset mid-race, so the game plays the
// .mp3 files beside this one. After a change here, run `node music/bake.mjs` to make them again.
import { clamp, rng, TAU } from '../js/math.js';
const SR = 22050, hz = n => 440 * 2 ** ((n - 69) / 12), rest = () => new Promise(r => setTimeout(r));

// 0. Dead Air, the first circuit: breakbeats, detuned pads and echoing bells at 166.
async function deadAir() {
  const bpm = 166, b = 60 / bpm, bars = 32, len = bars * 4 * b, ox = new OfflineAudioContext(2, Math.round(len * SR), SR), R = rng(12), out = ox.createGain(); out.gain.value = .8; out.connect(ox.destination); const N = ox.createBuffer(1, SR, SR); { const d = N.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = R() * 2 - 1; }
  const dl = ox.createDelay(1), fb = ox.createGain(); dl.delayTime.value = b * .75; fb.gain.value = .45; dl.connect(fb).connect(dl); dl.connect(out); const hz = n => 440 * 2 ** ((n - 69) / 12);
  const osc = (type, f, t, d, g, o = {}) => { const s = ox.createOscillator(), a = ox.createGain(), l = ox.createBiquadFilter(); s.type = type; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt || d)); s.detune.value = o.det || 0; l.type = 'lowpass'; l.frequency.setValueAtTime(o.lp || 6000, t); if (o.lp2) l.frequency.linearRampToValueAtTime(o.lp2, t + d * .6); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + (o.at || .004)); a.gain.setValueAtTime(g, t + Math.max(o.at || .004, d - (o.re || d * .8))); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l).connect(a); if (o.pan != null) { const p = ox.createStereoPanner(); p.pan.value = o.pan; a.connect(p); p.connect(out); if (o.dl) p.connect(dl); } else { a.connect(out); if (o.dl) a.connect(dl); } s.start(t); s.stop(Math.min(len, t + d + .02)); };
  const hit = (t, d, g, ft, f, q = .7) => { const s = ox.createBufferSource(), a = ox.createGain(), l = ox.createBiquadFilter(); s.buffer = N; l.type = ft; l.frequency.value = f; l.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l).connect(a).connect(out); s.start(t, R() * .5, d); };
  const kick = (t, g = 1) => osc('sine', 150, t, .22, .62 * g, { to: 44, tt: .09 }), snare = (t, g = 1) => { hit(t, .15, .42 * g, 'bandpass', 1900, .6); osc('triangle', 210, t, .1, .3 * g, { to: 150 }); }, hat = (t, g = 1, o) => hit(t, o ? .16 : .045, .13 * g, 'highpass', 6500);
  const ch = [[48, 63, 67, 70, 74], [44, 60, 63, 67, 72], [41, 60, 63, 68, 72], [43, 58, 62, 65, 69]], bell = [79, 74, 75, 82, 79, 70, 74, 67];
  for (let k = 0; k < bars; k++) { const t0 = k * 4 * b, c = ch[(k >> 1) % 4], full = k >= 8 && k !== 23; if (!(k & 1)) for (const [i, n] of c.slice(1).entries()) for (const dt of [-9, 8]) osc('sawtooth', hz(n), t0, b * 8, .034, { at: b * 1.4, re: b * 2, lp: 500, lp2: 1500 + 700 * (k % 8 > 3), det: dt, pan: (i / 3 - .5) * (dt > 0 ? 1 : -1) * 1.2 });
    if (full) { const P = k % 4 === 3 ? [0, 1.5, 2.25, 2.75, 3.5] : [0, .5, 2.5], Sn = k % 4 === 3 ? [1, 1.75, 3, 3.25, 3.75] : [1, 1.75, 2.25, 3]; for (const p of P) kick(t0 + p * b); for (const p of Sn) snare(t0 + p * b, p % 1 ? .35 : 1); for (let h = 0; h < 8; h++) hat(t0 + h * b / 2 + (h & 1 ? b * .03 : 0), h & 1 ? .7 : 1, h === 5); for (const [p, l, o] of [[0, 1.4, 0], [1.75, .7, 0], [2.5, 1.2, k & 1 ? 7 : 12]]) osc('sine', hz(c[0] - 12 + (o === 12 ? 0 : o)), t0 + p * b, l * b, .36, { at: .01, re: .1 }), osc('triangle', hz(c[0] + (o === 12 ? 0 : o)), t0 + p * b, l * b, .08, { lp: 420, at: .01 }); } else for (let h = 0; h < 4; h++) hat(t0 + h * b + b / 2, .45);
    if (k >= 4) for (let q = 0; q < 4; q++) if (R() > (k >= 16 ? .25 : .6)) osc('sine', hz(bell[(k * 3 + q * 5) % 8] + (q === 2 && k > 16 ? 12 : 0)), t0 + q * b + (q & 1 ? b / 2 : 0), b * 1.6, .085, { dl: 1, pan: R() * 1.2 - .6 }), osc('sine', hz(bell[(k * 3 + q * 5) % 8]) * 3.01, t0 + q * b + (q & 1 ? b / 2 : 0), b * .3, .03, { pan: 0 }); }
  return ox.startRendering();
}

// ---- Samples. Pitched ones are recorded at C4 (note 60).
const C4 = hz(60);
const sample = (sec, fn) => { const n = Math.round(sec * SR), d = new Float32Array(n), R = rng(n); for (let i = 0; i < n; i++) d[i] = fn(i / SR, R, i); return d; };
// Struck things: a list of [ratio, level, decay] partials.
const struck = (sec, parts) => sample(sec, t => { let v = 0; for (const [r, g, k] of parts) v += g * Math.sin(TAU * C4 * r * t) * Math.exp(-t * k); return v * Math.min(1, t * 700); });
// Plucked string: a burst of noise going round a delay line, losing its edge each time.
const string = (sec, damp, soft) => { const n = Math.round(sec * SR), d = new Float32Array(n), R = rng(n), p = SR / C4, w = Math.floor(p - .5), fr = p - .5 - w, L = new Float32Array(w + 2); let y = 0; for (let i = 0; i <= w; i++) L[i] = y += ((R() * 2 - 1) - y) * soft; let mean = 0; for (let i = 0; i <= w; i++) mean += L[i] / (w + 1); for (let i = 0; i < n; i++) { const at = k => i - k < 0 ? (i - k + w + 1 >= 0 ? L[i - k + w + 1] - mean : 0) : d[i - k]; const v = k => at(k) * (1 - fr) + at(k + 1) * fr; d[i] = damp * .5 * (v(w) + v(w + 1)); } return d; };
// A crowd of slightly mistuned voices that loops without a join, because every partial fits the
// loop a whole number of times. `tone(f, h)` is how loud harmonic h, at f Hz, should be.
const crowd = (tone, width, seed) => {
  const sec = 3, n = sec * SR, d = new Float32Array(n), R = rng(seed);
  for (let h = 1; h * C4 < 5200; h++) { const lv = tone(h * C4, h); if (lv < .004) continue; for (let k = -3; k <= 3; k++) { const f = Math.round((h * C4 * (1 + k * width * (.8 + .4 * R()))) * sec) / sec, w = TAU * f / SR, c = 2 * Math.cos(w), ph = R() * TAU, g = lv * Math.exp(-k * k / 5); let a = Math.sin(ph - w), b = Math.sin(ph - 2 * w); for (let i = 0; i < n; i++) { const v = c * a - b; b = a; a = v; d[i] += v * g; } } }
  return d;
};
const peak = (f, c, w) => Math.exp(-(((f - c) / w) ** 2));
const MAKE = {
  kick: () => sample(.3, t => Math.sin(TAU * (46 * t + 8.5 * (1 - Math.exp(-t * 38)) / 3)) * Math.exp(-t * 11)),
  snare: () => sample(.22, (t, R) => (R() * 2 - 1) * Math.exp(-t * 24) * .75 + Math.sin(TAU * (188 * t + 1.2 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 32) * .6),
  brush: () => sample(.2, (t, R) => (R() * 2 - 1) * Math.min(1, t * 60) * Math.exp(-t * 20) * .7),
  rim: () => sample(.06, t => (Math.sin(TAU * 1650 * t) + .6 * Math.sin(TAU * 2470 * t)) * Math.exp(-t * 95) * .6),
  hat: () => { let p = 0; return sample(.06, (t, R) => { const x = R() * 2 - 1, v = x - p; p = x; return v * Math.exp(-t * 80) * .5; }); },
  open: () => { let p = 0; return sample(.25, (t, R) => { const x = R() * 2 - 1, v = x - p; p = x; return v * Math.exp(-t * 15) * .5; }); },
  ride: () => sample(.7, (t, R) => { let v = 0; for (const f of [3170, 4230, 5290, 6410, 7730]) v += Math.sin(TAU * f * t + 2 * Math.sin(TAU * f * .37 * t)); return (v * .13 * Math.exp(-t * 6) + (R() - .5) * .5 * Math.exp(-t * 60)); }),
  noise: () => sample(2, (t, R) => R() * 2 - 1),
  box: () => struck(1.6, [[1, .7, 3], [2.98, .3, 7], [6.2, .16, 16], [9.4, .06, 30]]),
  vibes: () => struck(2.2, [[1, .8, 1.9], [4, .22, 6], [10, .06, 26]]),
  glass: () => struck(2.8, [[1, .6, 1.4], [2.76, .25, 2.6], [5.4, .12, 5], [8.9, .05, 9]]),
  toy: () => struck(.9, [[1, .6, 6], [2.03, .25, 8], [5.1, .3, 18], [7.7, .12, 30]]),
  ding: () => struck(2.6, [[4, .5, 1.8], [4.03, .4, 2], [9.7, .25, 4], [15.8, .12, 9]]),
  keys: () => sample(2.4, t => { const m = 1.5 * Math.exp(-t * 5), k = .35 * Math.exp(-t * 28); return Math.sin(TAU * C4 * t + m * Math.sin(TAU * C4 * t) + k * Math.sin(TAU * C4 * 14 * t)) * Math.exp(-t * 1.3) * Math.min(1, t * 400) * .8; }),
  harp: () => string(1.8, .997, .75),
  bass: () => { const d = string(1.2, .992, .14); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return d.map((v, i) => { const t = i / SR; return v / m * .55 + Math.sin(TAU * C4 * t) * Math.exp(-t * 2.6) * .55; }); },
  pipe: () => { let y = 0; return sample(2, (t, R) => { y += ((R() * 2 - 1) - y) * .35; const p = TAU * (C4 * t + .16 * Math.sin(TAU * 6 * t) * Math.min(1, t * 3)); return Math.sin(p) * .6 + Math.sin(2 * p) * .2 + Math.sin(3 * p) * .13 + y * (.05 + .5 * Math.exp(-t * 45)); }); },
  ooh: () => crowd((f, h) => (peak(f, 330, 260) + .35 * peak(f, 800, 230) + .05 * peak(f, 2500, 500)) / Math.sqrt(h), .0032, 5),
  aah: () => crowd((f, h) => (.6 * peak(f, 300, 300) + peak(f, 760, 260) + .6 * peak(f, 1180, 240) + .22 * peak(f, 2700, 500)) / Math.sqrt(h), .0036, 8),
  strings: () => crowd((f, h) => 1 / h / (1 + (f / 1900) ** 2), .0042, 11),
  saw: () => crowd((f, h) => 1 / h, .0022, 17),
  tick: () => sample(.05, (t, R) => (Math.sin(TAU * 2300 * t) * .7 + (R() - .5) * .8) * Math.exp(-t * 130)),
  drip: () => sample(.16, t => Math.sin(TAU * (420 * t + 4200 * t * t)) * Math.sin(Math.PI * Math.min(1, t / .16)) * Math.exp(-t * 14)),
  tooth: () => sample(.035, (t, R) => (Math.sin(TAU * 1150 * t) + .7 * Math.sin(TAU * 2890 * t) + (R() - .5)) * Math.exp(-t * 170) * .6),
  phone: () => sample(1.1, t => { const s = 11 * t % 1, e = Math.exp(-s * 2.2) * Math.min(1, (1.1 - t) * 12); return ((11 * t & 1) ? Math.sin(TAU * hz(93) * t) + .5 * Math.sin(TAU * hz(93) * 2.7 * t) : Math.sin(TAU * hz(89) * t) + .5 * Math.sin(TAU * hz(89) * 2.7 * t)) * e * .4; }),
  blip: () => sample(3, t => Math.sin(TAU * hz(60) * t) > .2 ? .6 : -.4),
  creak: () => { let ph = 0; return sample(1.6, (t, R) => { ph += (14 + 30 * Math.sin(Math.PI * t / 1.6) + 9 * Math.sin(t * 23)) / SR; const s = ph % 1; return (Math.sin(TAU * (520 + 160 * t) * s / 30) * .7 + Math.sin(TAU * 1310 * s / 30) * .35 + (R() - .5) * .15) * Math.exp(-s * 5) * Math.sin(Math.PI * t / 1.6); }); },
  step: () => sample(.28, (t, R) => (R() * 2 - 1) * (Math.exp(-t * 60) * .5 + .8 * Math.exp(-(((t - .07) / .03) ** 2)) * (R() < .3 ? 1 : .2)) + Math.sin(TAU * 70 * t) * Math.exp(-t * 28) * .8),
  hush: () => { let a = 0, b = 0, c = 0; return sample(1.5, (t, R) => { const f = 1500 + 900 * Math.sin(t * 9) + 500 * Math.sin(t * 23), x = R() * 2 - 1, w = 2 * Math.sin(Math.PI * f / SR); c = x - b - a * .35; a += w * c; b += w * a; return a * Math.max(0, Math.sin(t * 14) + .35 * Math.sin(t * 37)) * Math.sin(Math.PI * t / 1.5); }); },
  dial: () => sample(2, t => Math.sin(TAU * 349 * t) * .4 + Math.sin(TAU * 440 * t) * .4),
};
const shelf = new Map(), get = k => { if (!shelf.has(k)) { const d = MAKE[k](); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: SR }), o = b.getChannelData(0); for (let i = 0; i < d.length; i++) o[i] = Math.round(d[i] / m * 500) / 500; shelf.set(k, b); } return shelf.get(k); };

// ---- The desk. `write(desk, bar, time)` is called for every bar. Four bars at a time are rendered
// with room for their echoes and laid over each other; what runs past the end is folded back onto
// the start, so the last bar rings over the first.
async function record({ bpm, bars, beats = 4, seed, kit, echo = .75, feed = .42, room = .3, loud = LOUD }, write) {
  for (const k of kit) { get(k); await rest(); }
  const b = 60 / bpm, len = Math.round(bars * beats * b * SR), R = rng(seed), mix = [new Float32Array(len), new Float32Array(len)];
  for (let from = 0; from < bars; from += 4) { const at = Math.floor(from * beats * b * SR), part = await phrase(from, at / SR), n = part.length; for (const c of [0, 1]) { const s = part.getChannelData(c), d = mix[c]; for (let i = 0; i < n; i++) d[(at + i) % len] += s[i]; } }
  let e = 0; for (const d of mix) for (const v of d) e += v * v;
  // Bring every song to the loudness of the first one, unless it asks to be quieter, rounding the peaks off.
  const g = loud / Math.sqrt(e / len / 2), done = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: SR }); mix.forEach((m, c) => { const d = done.getChannelData(c); for (let i = 0; i < len; i++) { const v = m[i] * g, a = Math.abs(v); d[i] = a < .6 ? v : Math.sign(v) * (.6 + .38 * Math.tanh((a - .6) / .38)); } });
  return done;

  async function phrase(from, start) {
    const end = 4 * beats * b + 20, ox = new OfflineAudioContext(2, Math.round(end * SR), SR);
    const node = (g, to) => { const a = ox.createGain(); a.gain.value = g; if (to) a.connect(to); return a; }, out = node(1, ox.destination);
    const dl = ox.createDelay(2), fb = node(feed), lp = ox.createBiquadFilter(); dl.delayTime.value = b * echo; lp.type = 'lowpass'; lp.frequency.value = 3200; dl.connect(lp).connect(fb).connect(dl); lp.connect(out);
    const ir = ox.createBuffer(2, SR * 2.4, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c), Q = rng(40 + c); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; y += ((Q() * 2 - 1) - y) * (.25 + .5 * Math.exp(-t * 3)); d[i] = y * Math.exp(-t * 2.6) * Math.min(1, t * 60); } }
    const hall = ox.createConvolver(); hall.buffer = ir; hall.connect(node(room, out)); lp.connect(node(.4, hall));
    const desk = { b, R,
      // Play sample k at time t, tuned to note n, for d seconds (or to its end).
      hit(k, t, g, { n = 60, d, at = .002, re = .05, pan = 0, lp: cut, cut2, hp, dl: e, rv: r, loop, to, off = 0, rate = 1 } = {}) {
        const s = ox.createBufferSource(), a = ox.createGain(), p = ox.createStereoPanner(); s.buffer = get(k); const pr = rate * 2 ** ((n - 60) / 12); s.playbackRate.setValueAtTime(pr, t); if (to != null) s.playbackRate.exponentialRampToValueAtTime(2 ** ((to - 60) / 12), t + d); s.loop = !!loop; if (d == null) d = s.buffer.duration / pr;
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.setValueAtTime(g, Math.max(t + at, t + d - re)); a.gain.linearRampToValueAtTime(0, Math.max(t + at, t + d - re) + re); p.pan.value = clamp(pan, -1, 1); let x = s;
        for (const [type, f] of [['lowpass', cut], ['highpass', hp]]) if (f) { const q = ox.createBiquadFilter(); q.type = type; q.frequency.setValueAtTime(f, t); if (cut2 && type === 'lowpass') q.frequency.linearRampToValueAtTime(cut2, t + d); x.connect(q); x = q; }
        x.connect(a).connect(p); p.connect(out); if (e) p.connect(node(e, dl)); if (r) p.connect(node(r, hall)); s.start(t, off); s.stop(Math.min(end, Math.max(t + at, t + d - re) + re + .01));
      },
      // Held chord on a looping sample, voices spread across the stereo field.
      pad(k, t, d, notes, g, o = {}) { notes.forEach((n, i) => desk.hit(k, t, g, { n, d, at: d * .25, re: d * .3, loop: 1, rv: .7, off: R() * 2, pan: notes.length > 1 ? (i / (notes.length - 1) - .5) * 1.4 : 0, ...o })); },
      // Drums from a line of text, one character a step: capitals are loud, small letters are ghosts.
      beat(t, step, line, g = 1, swing = 0) { [...line].forEach((ch, i) => { const v = VOICE[ch.toLowerCase()]; if (!v) return; const loud = ch !== ch.toLowerCase(); desk.hit(v[0], t + (i + (i & 1 ? swing : 0)) * step, v[1] * g * (loud ? 1 : .32) * (.92 + .16 * R()), { pan: v[2], rv: v[3], lp: v[4] }); }); },
      tune(k, t, notes, g, o = {}) { for (const [p, n, l] of notes) desk.hit(k, t + p * b, g * (.9 + .2 * R()), { n: n + (o.up || 0), ...(o.hold ? { d: l * b * .95, at: .02, re: .08 } : {}), ...o }); },
      bend(k, t, d, n, to, g, o = {}) { desk.hit(k, t, g, { n, to, d, loop: 1, at: d * .3, re: d * .4, ...o }); },
    };
    for (let k = from; k < Math.min(bars, from + 4); k++) write(desk, k, k * beats * b - start);
    return ox.startRendering();
  }
}
const LOUD = .16, VOICE = { k: ['kick', .85, 0], s: ['snare', .6, .05, .12], b: ['brush', .4, -.15, .2], r: ['rim', .35, .3, .25], h: ['hat', .3, .25], o: ['open', .28, .25], c: ['ride', .2, -.35, .1], t: ['tooth', .3, -.4, .2], w: ['snare', .6, 0, .8, 2600] };

// 1. Hotel Insomnia: a lounge trio playing far too fast at four in the morning. A music box
// has the lullaby, the clock never stops, and somebody keeps ringing for the desk.
const hotel = () => record({ bpm: 168, bars: 88, seed: 21, room: .26, kit: ['kick', 'snare', 'brush', 'rim', 'hat', 'open', 'ride', 'tick', 'ding', 'box', 'vibes', 'keys', 'bass', 'ooh'] }, (d, k, t) => {
  const { b, R, hit } = d, B = [3, 6, 8].includes(k >> 3), q = (k >> 1) & 3, odd = k & 1;
  const [root, chord, walk] = (B ? [[44, [60, 63, 67, 70], [44, 48, 51, 55, 56, 55, 51, 45]], [43, [58, 61, 65, 68], [43, 46, 49, 53, 55, 53, 49, 43]], [42, [58, 61, 65, 68], [42, 46, 49, 53, 54, 53, 49, 46]], [36, [58, 61, 64, 67], [48, 46, 43, 40, 36, 40, 43, 43]]] : [[41, [56, 60, 63, 67], [41, 44, 48, 51, 53, 51, 48, 50]], [37, [56, 60, 63, 65], [49, 48, 44, 41, 37, 41, 44, 45]], [46, [56, 61, 65, 60], [46, 49, 53, 56, 58, 56, 53, 47]], [36, [58, 61, 64, 67], [48, 46, 43, 40, 36, 40, 43, 40]]])[q];
  const full = (k >= 16 && k < 40) || (k >= 56 && k < 84), light = k >= 8 && k < 16, hush = k >= 40 && k < 56;
  for (let i = 0; i < 4; i++) hit('tick', t + i * b, full ? .1 : .2, { n: i & 1 ? 55 : 60, pan: i & 1 ? .5 : -.5, rv: .3 });
  if (k % 16 === 0) hit('ding', t, .2, { n: 60, pan: .6, rv: .6, dl: .3 }); if (k % 16 === 13) hit('ding', t + 2.5 * b, .1, { n: 60, pan: .6, rv: .6 });
  // Electric piano: one long chord, then a late answer. In the ballroom it plays a waltz instead,
  // and because the chords still change every eight beats, the dancers are always out of step.
  if (hush) for (let i = 0; i < 4; i++) { const w = ((k - 40) * 4 + i) % 3; if (!w) hit('bass', t + i * b, .55, { n: root, d: b * 1.6, re: .3 }); else for (const n of chord.slice(1)) hit('keys', t + i * b, .085, { n, d: b * .6, re: .15, pan: w - 1.5, lp: 2200, rv: .6 }); }
  else for (const [p, g] of odd ? [[.5, .6], [2.75, .4]] : [[0, 1], [3.5, .5]]) chord.forEach((n, i) => hit('keys', t + p * b + i * .012, .12 * g, { n, d: b * (g === 1 ? 3 : 1.1), re: .2, pan: (i - 1.5) * .3, lp: 2400, rv: .35 }));
  if (!odd) d.pad('ooh', t, b * 8, chord.map(n => n + 12), hush ? .05 : .026);
  if (full) for (let i = 0; i < 4; i++) { hit('bass', t + i * b, .62, { n: walk[i + odd * 4], d: b * .95, re: .06 }); if (i === 3 && R() < .5) hit('bass', t + 3.62 * b, .3, { n: walk[i + odd * 4], d: b * .3 }); }
  else if (light || k >= 84) for (const i of [0, 2]) hit('bass', t + i * b, .55, { n: walk[i + odd * 4], d: b * 1.8, re: .2 });
  const st = b / 4; if (full) { d.beat(t, st, ['K..rS..s.sK.S..s', 'K..rS..s.sK..sS.', 'K.k.S..s.sK.S..s', 'K..sS.s.ssK.SsSs'][k & 3], .9, .22); d.beat(t, b / 2, k >= 72 ? 'CcCcCcCc' : 'H.hhHohh', .8, .28); if (k === 83) d.beat(t, st, '........S.s.SsSS', .7); }
  else if (light) { d.beat(t, st, '..b.B..b.b..B..b', 1, .22); d.beat(t, b, 'C.CC', .8); } else if (k === 55) d.beat(t, st, 'b.b.B.b.bbbbSsSS', .9);
  if (k % 8 === 0 && k !== 16 && k !== 56 && k < 84) { const air = B ? [[0, 75], [3, 72], [4, 70], [7, 67], [8, 73], [11, 70], [12, 65], [16, 77], [19, 73], [20, 70], [23, 68], [24, 67], [26, 70], [28, 73], [30, 76]] : [[0, 72], [3, 68], [4, 67], [7, 65], [8, 68], [11, 65], [12, 63], [16, 65], [19, 68], [20, 73], [23, 72], [24, 70], [27, 67], [28, 64], [31, 61]]; d.tune('box', t, air, hush || k === 0 ? .4 : .26, { up: 12, dl: .35, rv: .5, pan: -.25, rate: hush ? .992 : 1 }); if (hush) d.tune('box', t + .03, air, .2, { up: 12, rv: .8, pan: .5, rate: 1.012 }); }
  // Vibraphone wandering through the chord once the band is awake.
  if (full && k % 8 >= (k >= 56 ? 2 : 5)) for (let i = 0; i < 8; i++) if (R() < .42) hit('vibes', t + (i / 2 + (i & 1 ? .1 : 0)) * b, .13 + .08 * R(), { n: chord[(i * 3 + k) % 4] + 12 + (R() < .3 ? 12 : 0), pan: .35 + R() * .4, dl: .4, rv: .3 });
});

// 2. Snow on Channel 3: a dialling tone is the notes F and A, so the whole song lives in F.
// Phones ring where nobody is, static blows across, and the great deer call underneath.
const snow = () => record({ bpm: 150, bars: 80, seed: 33, echo: 1.5, feed: .55, room: .5, kit: ['kick', 'snare', 'hat', 'open', 'rim', 'noise', 'glass', 'phone', 'dial', 'ooh', 'strings', 'bass', 'harp'] }, (d, k, t) => {
  const { b, R, hit } = d, q = (k >> 2) & 3, c = [[41, [57, 60, 64, 71]], [40, [55, 60, 62, 67]], [38, [57, 60, 65, 67]], [45, [55, 59, 64, 72]]][(k >= 32 && k < 48 ? [2, 0, 3, 1] : [0, 1, 2, 3])[q]], half = k >= 16 && k < 36, run = k >= 40 && k < 76;
  if (k % 4 === 0) { d.pad('ooh', t, b * 18, c[1].map(n => n + 12), .12); d.pad('strings', t, b * 18, [c[0] + 12, ...c[1]], .085, { lp: 500, cut2: run ? 2400 : 1200 }); hit('dial', t, k === 0 ? .09 : .02, { d: b * 15, at: k === 0 ? .01 : 3, re: 4, loop: 1, rv: .6, lp: 1500 }); }
  if (k % 8 === 0) hit('noise', t, .05, { d: b * 32, at: b * 12, re: b * 16, loop: 1, lp: 700, cut2: 3800, hp: 500, pan: (k >> 3) & 1 ? -.6 : .6, rv: .4 });
  // The deer: one huge low breath that slides up to its note.
  if (k % 16 === 6 || k % 16 === 13) d.bend('strings', t, b * 9, c[0] - 5, c[0], .3, { lp: 420, rv: 1 }), d.bend('ooh', t, b * 9, c[0] + 7, c[0] + 12, .14, { rv: 1 });
  if (k % 8 === 3 || k % 16 === 12) for (const i of [0, 4]) hit('phone', t + i * b, .075, { d: 1.05, pan: k % 16 < 8 ? -.8 : .75, lp: 3000, rv: .9, dl: .15 });
  // Bells, falling as slowly as snow.
  const fall = [76, 72, 71, 67, 79, 76, 71, 74][(k * 3) % 8]; if (k % 2 === 0) hit('glass', t, .28, { n: fall, pan: R() - .5, dl: .5, rv: .6 }); if (k >= 8 && R() < .7) hit('glass', t + 2.5 * b, .15, { n: c[1][Math.floor(R() * 4)] + 24, pan: R() * 1.6 - .8, dl: .6, rv: .6 });
  if (run || (k >= 24 && k < 32)) for (let i = 0; i < 8; i++) hit('harp', t + i * b / 2, .15 + (i % 3 === 0 ? .06 : 0), { n: c[1][[0, 2, 1, 3, 2, 1, 3, 2][i]] + 12, pan: i & 1 ? .4 : -.4, dl: .25, rv: .3, lp: 3500 });
  if (k >= 8 && k < 78) { if (run) for (const [p, l] of [[0, 1.4], [1.75, .6], [2.5, 1.3]]) hit('bass', t + p * b, .48, { n: c[0], d: l * b, re: .1, lp: 900 }); else if (k % 2 === 0) hit('bass', t, .46, { n: c[0], d: b * 6, re: 1, lp: 700 }); }
  const st = b / 4; if (half) { d.beat(t, st, k & 1 ? 'K.........k.....' : 'K.....k.W.......', .85); d.beat(t, st, 'h..hh.h.h..hh.hh', .7, .1); if (k & 1) d.beat(t + 2 * b, st, 'W', .85); }
  if (run) { d.beat(t, st, ['K...S..s..K.S...', 'K...S..s.sK.S..s', 'K..kS..s..K.S...', 'K...S..s.sKsS.ss'][k & 3], .8); d.beat(t, st, 'h.hhh.hhh.hhh.o.', .75); } else if (k === 39) d.beat(t + 2 * b, st, 's.s.ssSS', .7);
});

// 3. The Garden Looks Back: seven beats to the bar, so it always blinks a moment early. Sugary
// chords a third apart that never settle, chattering teeth, and milk dripping off everything.
const garden = () => record({ bpm: 284, bars: 88, beats: 7, seed: 45, echo: 3, feed: .4, room: .34, kit: ['kick', 'snare', 'hat', 'open', 'rim', 'tooth', 'drip', 'harp', 'toy', 'aah', 'ooh', 'bass', 'vibes'] }, (d, k, t) => {
  const { b, R, hit } = d, C = [[40, [56, 59, 63, 66]], [36, [55, 59, 64, 66]], [44, [55, 60, 63, 70]], [35, [57, 61, 64, 66]]], D = [[33, [56, 61, 64, 71]], [41, [57, 60, 64, 67]], [37, [56, 59, 63, 68]], [35, [57, 61, 64, 69]]], alt = (k >= 24 && k < 32) || (k >= 56 && k < 64) || (k >= 72 && k < 80), c = (alt ? D : C)[(k >> 1) & 3], full = (k >= 16 && k < 40) || (k >= 48 && k < 84), hush = k >= 40 && k < 48;
  if (!(k & 1)) { d.pad('aah', t, b * 15, c[1].map(n => n + (hush ? 12 : 0)), hush ? .17 : .085, { lp: 1200, cut2: 3400 }); if (alt || hush) d.pad('ooh', t, b * 15, [c[1][3] + 12, c[1][2] + 12], hush ? .12 : .07); }
  // Harp in fourteen: two, two, then three.
  if (k >= 4 && !hush) for (let i = 0; i < 14; i++) { const s = [0, 2, 1, 3, 0, 2, 1, 3, 4, 2, 5, 3, 6, 5][i]; hit('harp', t + i * b / 2, [0, 4, 8].includes(i) ? .24 : .13, { n: c[1][s % 4] + 12 + (s > 3 ? 12 : 0), pan: Math.sin(i * .9) * .6, dl: .15, rv: .3 }); }
  if (k >= 8 && !hush) for (const [p, n, g] of [[0, 0, .6], [2, 12, .34], [4, 7, .5], ...(full ? [[6, 12, .3]] : [])]) hit('bass', t + p * b, g, { n: c[0] + n, d: b * 1.5, re: .06, lp: 1400 });
  // The tune, on a toy piano that is not quite in tune with anything else.
  if (k % 8 === 0 && k >= 8) { const s = alt ? [[0, 76], [4, 73], [7, 71], [11, 68], [14, 72], [18, 76], [21, 79], [28, 75], [32, 71], [35, 68], [39, 71], [42, 73], [46, 76], [49, 81]] : [[0, 75], [2, 78], [4, 71], [7, 70], [11, 68], [14, 71], [16, 76], [18, 78], [21, 79], [28, 79], [30, 75], [32, 72], [35, 70], [39, 67], [42, 69], [44, 73], [46, 76], [49, 78]]; d.tune('toy', t, s, hush ? .5 : .28, { up: hush ? 12 : 0, rate: 1.009, pan: .3, dl: .3, rv: .4 }); if (full) d.tune('vibes', t, s, .09, { up: 12, pan: -.4, rv: .6 }); }
  for (let i = 0; i < 3; i++) if (R() < (hush ? .8 : .4)) { const n = [55, 60, 62, 67, 71][Math.floor(R() * 5)]; hit('drip', t + Math.floor(R() * 14) * b / 2, .13, { n, pan: R() * 1.8 - .9, dl: .4, rv: .5 }); }
  if (k % 4 === 3 || hush) for (let i = 0; i < 9; i++) hit('tooth', t + (4 + i / 4) * b, .05 + i * .014, { n: 58 + (i % 3) * 2, pan: -.7 + i * .16, rv: .3 });
  // Something in the flowers breathes in just before each section.
  if (k % 16 === 15) d.bend('aah', t, b * 7, 52, 71, .12, { rv: 1, at: b * 5, re: b * 1.5 });
  const st = b / 2; if (full) { d.beat(t, st, ['K...S..kK.k.S.', 'K..sS..kK...Ss', 'K...S..kK.k.S.', 'K.k.S.sKk.sSSs'][k & 3], .85); d.beat(t, st, 'H.hhH.hhH.hhoh', .75); } else if (k >= 8 && !hush && k < 86) d.beat(t, st, 'R...r...R..r..', .9); else if (k === 47) d.beat(t, st, '........sSsSSS', .7);
});

// 4. Midnight Carnival: a steam organ drifting through space, then every light on the ride at
// once. The organ counts in threes while the drums count in fours, and near the end the whole
// fairground is lifted up a tone.
const carnival = () => record({ bpm: 164, bars: 88, seed: 57, room: .3, kit: ['kick', 'snare', 'hat', 'open', 'ride', 'noise', 'pipe', 'saw', 'strings', 'aah', 'box', 'bass', 'ding'] }, (d, k, t) => {
  const { b, R, hit } = d, lift = k >= 64 && k < 86 ? 2 : 0, B = [2, 5, 8].includes(k >> 3), P = B ? [[41, [57, 60, 64, 67]], [43, [59, 62, 67, 69]], [40, [55, 59, 64, 67]], [45, [57, 60, 64, 71]], [38, [57, 60, 65, 69]], [46, [58, 62, 65, 69]], [40, [57, 59, 64, 69]], [40, [56, 59, 62, 64]]] : [[45, [57, 60, 64, 71]], [45, [57, 60, 64, 67]], [41, [57, 60, 64, 65]], [41, [57, 60, 65, 69]], [38, [57, 60, 62, 65]], [46, [58, 62, 65, 69]], [40, [57, 59, 64, 69]], [40, [56, 59, 62, 64]]], c = k >= 86 ? P[7] : P[k % 8], root = c[0] + lift, ch = c[1].map(n => n + lift);
  const drop = (k >= 16 && k < 40) || (k >= 48 && k < 86), hush = k >= 40 && k < 48, rise = k >= 8 && k < 16;
  d.pad('strings', t, b * 4.6, ch, drop ? .05 : .06, { lp: 900, cut2: drop ? 2600 : 1400, at: b * .5, re: b }); if (hush || lift) d.pad('aah', t, b * 4.6, ch.map(n => n + 12), hush ? .09 : .045, { at: b * .5, re: b });
  // Neon: sixteenths in groups of three, sweeping open and shut over eight bars.
  if (drop || rise) for (let i = 0; i < 16; i++) { const j = (k * 16 + i) % 3, open = .5 - .5 * Math.cos((k % 8 + i / 16) / 8 * TAU); hit('saw', t + i * b / 4, (rise ? .03 + .008 * (k - 8) : .11) * (j ? .7 : 1), { n: ch[(j + (i >> 2)) % 4] + 12 * (1 + (j === 2)), d: b * .24, re: .03, lp: 700 + (rise ? 350 * (k - 8) : 1200 + 3200 * open), pan: (j - 1) * .7, dl: .22, off: R() * 2 }); }
  // Steam organ: oom-pah-pah, then the tune.
  const tune = B ? [[0, 72], [1.5, 76], [3, 79], [4, 74], [5.5, 79], [7, 83], [8, 79], [9.5, 76], [11, 71], [12, 76, 3], [16, 77], [17.5, 81], [19, 84], [20, 82], [21.5, 77], [23, 74], [24, 76], [25.5, 81], [27, 83], [28, 80, 3.5]] : [[0, 76], [1.5, 72], [3, 71], [4, 72], [5.5, 69], [7, 67], [8, 69], [9.5, 72], [11, 76], [12, 77, 3], [16, 74], [17.5, 77], [19, 81], [20, 82], [21.5, 81], [23, 77], [24, 76], [25.5, 71], [27, 69], [28, 68, 3.5]];
  if (k % 8 === 0) for (const [p, n, l] of tune) { const o = { n: n + (k === 80 && p >= 24 ? 0 : lift), d: (l || 1.3) * b, at: .015, re: .07, pan: -.15 }; hit('pipe', t + p * b, drop ? .2 : .28, { ...o, rv: drop ? .35 : .9, dl: .15 }); if (drop) hit('box', t + p * b, .1, { n: o.n + 12, pan: .4, dl: .3, rv: .3 }); }
  if (!drop) for (let i = 0; i < 8; i++) { const j = (k * 8 + i) % 3; if (!j) hit('pipe', t + i * b / 2, .2, { n: root + (root < 40 ? 12 : 0), d: b * .4, rv: .6 }); else for (const n of ch.slice(1, 3)) hit('pipe', t + i * b / 2, .075, { n, d: b * .22, rv: .7, pan: .3 }); }
  if (drop) for (const [p, n] of k & 1 ? [[.5, 0], [1.5, 0], [2.25, 12], [2.5, 0], [3.5, 7]] : [[.5, 0], [1.5, 0], [2.5, 0], [3.5, 12]]) hit('bass', t + p * b, .55, { n: root - (root > 43 ? 12 : 0) + n, d: b * .45, re: .04 }), hit('saw', t + p * b, .1, { n: root + n, d: b * .4, lp: 700, re: .04, off: R() * 2 });
  const st = b / 4; if (drop) { d.beat(t, st, ['K...K..sK..sK...', 'K...K..sK.s.K.s.'][k & 1], .85); d.beat(t, st, k % 8 === 7 ? '....S..s.sS.SsSS' : '....S..s....S..s', .8); d.beat(t, st, 'h.Ohh.Ohh.Ohh.Oh', .7); } else if (k === 15 || k === 47) d.beat(t, st, 'S...S...S.S.SSSS', .55); else if (rise) d.beat(t, st, 'K.......K.......', .6);
  // Rides going past, and a bell when somebody wins.
  if (k % 8 === 6) hit('noise', t, .1, { d: b * 8, at: b * 7.5, re: b * .5, loop: 1, lp: 400, cut2: 6000, pan: k & 8 ? .5 : -.5, rv: .4 }); if (k % 8 === 0 && k) hit('noise', t, .12, { d: b * 5, at: .005, re: b * 4.9, loop: 1, lp: 7000, cut2: 600, rv: .6 }); if (k % 16 === 0) for (let i = 0; i < 3; i++) hit('ding', t + i * b / 2, .08, { n: 57 + i * 3 + lift, pan: .7, rv: .5 });
});

// 5. Everything You Ever Said: people, as known by something that has only read them. There is one
// small tune. First it is in scraps, in every voice at once; then averaged into something polite
// and slightly wrong; then one person has it, alone, at three in the morning; then it is nearly
// lost, where nothing was written down; and at the end everybody has it, and they leave one by one.
const said = () => record({ bpm: 150, bars: 80, seed: 68, echo: 1.5, feed: .45, room: .42, kit: ['kick', 'snare', 'brush', 'rim', 'hat', 'open', 'tick', 'tooth', 'noise', 'box', 'vibes', 'glass', 'toy', 'keys', 'harp', 'bass', 'pipe', 'ooh', 'aah', 'strings'] }, (d, k, t) => {
  const { b, R, hit } = d, st = b / 4, part = [16, 32, 48, 60, 80].findIndex(e => k < e), p = k - [0, 16, 32, 48, 60][part];
  const TUNE = [[0, 71, 1.5], [1.5, 74, .5], [2, 79, 2], [4, 78, 1.5], [5.5, 74, .5], [6, 69, 2], [8, 71, 1.5], [9.5, 74, .5], [10, 76, 2], [12, 74, 1.5], [13.5, 72, .5], [14, 71, 2], [16, 72, 1.5], [17.5, 76, .5], [18, 79, 2], [20, 78, 1.5], [21.5, 74, .5], [22, 71, 2], [24, 76, 1], [25, 74, 1], [26, 72, 1], [27, 71, 1], [28, 69, 3], [31, 74, 1]];
  const CHORDS = [[43, [59, 62, 67, 69]], [42, [57, 62, 66, 69]], [40, [59, 62, 64, 67]], [36, [59, 60, 64, 67]], [45, [60, 64, 67, 71]], [47, [57, 62, 66, 69]], [36, [60, 64, 67, 71]], [38, [57, 62, 67, 69]]];
  const [root, ch] = CHORDS[(part === 2 ? p >> 1 : p) % 8], pick = a => a[Math.floor(R() * a.length)];
  // Somebody talking: a few short sung syllables that fall at the end, like speech through a wall.
  const speak = (at, n, g, pan, o = {}) => { const m = 3 + Math.floor(R() * 5); let q = at; for (let i = 0; i < m; i++) { const l = b * (.22 + R() * .3), f = n + Math.round(R() * 3) - i * .5; hit(R() < .6 ? 'aah' : 'ooh', q, g * (.6 + .4 * R()), { n: f, to: f - (i === m - 1 ? 4 : R() * 2), d: l, at: .02, re: l * .5, loop: 1, off: R() * 2, pan, hp: 250, rv: .3, ...o }); q += l * 1.1; } };
  if (part === 0) {
    // The corpus. Everything at once, and all of it interesting.
    d.pad('strings', t, b * 4.8, ch, .06, { lp: 900, cut2: 2600, at: b * .4, re: b }); const loud = Math.min(1, .45 + p / 14);
    for (let i = 0; i < 2 + (p >> 2); i++) speak(t + R() * 4 * b, pick(ch) + pick([-12, 0, 0, 12]), .075 * loud, R() * 1.9 - .95);
    for (let i = 0; i < 16; i++) if (R() < .55) hit(pick(['box', 'toy', 'harp', 'keys', 'vibes', 'glass']), t + i * st, .13 * loud, { n: pick(ch) + pick([0, 12, 12, 24]), pan: R() * 1.8 - .9, dl: .15, rv: .25 });
    for (const [q, n] of TUNE) if (q >= (p % 8) * 4 && q < (p % 8) * 4 + 4) hit(pick(['pipe', 'toy', 'vibes', 'box']), t + (q - (p % 8) * 4) * b, .2, { n: n + pick([0, 0, 12]), d: b * 1.2, pan: R() - .5, dl: .2, rv: .3 });
    for (let i = 0; i < 16; i++) if (R() < .5) hit('tick', t + i * st, .07, { n: 60 + R() * 14, pan: R() * 2 - 1 });
    if (p >= 2) hit('bass', t, .5, { n: root, d: b * 1.6, re: .1 }), hit('bass', t + 2.5 * b, .42, { n: root, d: b * 1.2, re: .1 });
    if (p >= 4) { d.beat(t, st, p === 15 ? 'K...S..s.sS.SsSS' : ['K.k.S..s..K.S..s', 'K..kS..s.sK.S.s.'][p & 1], .75); d.beat(t, st, 'h.hhh.hhh.hhh.oh', .75); }
  } else if (part === 1) {
    // The average. The same tune with every bright note rounded down, sung by two crowds who do
    // not quite agree on the pitch, to applause with one finger too many: six claps in four beats.
    const dull = n => n - ([11, 4, 6].includes(((n % 12) + 12) % 12) ? 1 : 0), c = ch.map(dull);
    d.pad('ooh', t, b * 5, c.map(n => n + 12), .06, { at: b, re: b * 1.4, rate: .991 }); d.pad('ooh', t, b * 5, c.map(n => n + 12), .06, { at: b, re: b * 1.4, rate: 1.009 }); d.pad('strings', t, b * 5, c, .04, { lp: 800, at: b, re: b * 1.4 });
    if (p % 8 === 0) for (const [r, pan] of [[.988, -.6], [1, 0], [1.012, .6]]) for (const [i, k2] of ['vibes', 'toy', 'pipe'].entries()) for (const [q, n, l] of TUNE) hit(k2, t + q * b + i * .018 + (pan + .6) * .02, [.085, .05, .04][i], { n: dull(n), rate: r, pan, dl: .15, rv: .5, ...(i === 2 ? { d: l * b, at: .05, re: .12 } : {}) });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) hit('tooth', t + i * b * 4 / 6 + R() * .025, .06, { n: 50 + R() * 9, pan: R() * 1.8 - .9, rv: .5 });
    for (const q of [0, 2]) hit('bass', t + q * b, .4, { n: dull(root) + (q && root < 43 ? 7 : 0), d: b * 1.7, re: .15 });
    d.beat(t, st, p === 15 ? 'K.......' : 'K.....k.R.....k.', .8); if (p < 15) d.beat(t, b / 2, 'h.h.h.hh', .7); if (p % 4 === 2) speak(t + b, 64, .06, R() - .5, { rv: .7 });
  } else if (part === 2) {
    // Three a.m. One person, one lit window. The tune at half speed, a heartbeat, someone typing.
    if (!(p & 1)) { d.pad('strings', t, b * 9.5, ch, .055, { lp: 600, cut2: 1100 }); d.pad('ooh', t, b * 9.5, ch.slice(1), .035); hit('bass', t, .38, { n: root, d: b * 7, re: 1, lp: 700 }); }
    if (p === 0) for (const [q, n, l] of TUNE) { hit('keys', t + q * 2 * b, .42, { n, d: Math.min(2.4, l * 2 * b), re: .3, dl: .22, rv: .45, pan: -.1 }); if (l >= 2) hit('keys', t + q * 2 * b, .13, { n: n - 12, d: l * 2 * b, re: .3, rv: .4, pan: .1 }); if (q >= 16) hit('box', t + q * 2 * b, .1, { n: n + 12, dl: .3, rv: .6, pan: .35 }); }
    for (let i = 0; i < 4; i++) hit('harp', t + (i + .5) * b, .11, { n: ch[[0, 2, 1, 3][i]], pan: .4 - i * .25, rv: .4, lp: 2200 });
    for (const [q, g] of [[0, .5], [.55, .3], [2, .45], [2.55, .26]]) hit('kick', t + q * b, g, { lp: 220 });
    if (R() < .8) { const at = pick([1, 2.25, 3]), m = 3 + Math.floor(R() * 6); for (let i = 0; i < m; i++) hit('tick', t + (at + i * .13 + R() * .05) * b, .09, { n: 52 + R() * 6, pan: .5, rv: .25 }); }
    if (p % 4 === 3) speak(t + b, 57, .1, -.35, { lp: 1500, rv: .25 }); if (p >= 8) d.beat(t, st, '....b.......b..b', .7);
  } else if (part === 3) {
    // Not written down. Air, and the start of the tune, which never gets to its last note.
    if (p === 0) hit('noise', t, .035, { d: b * 44, at: b * 10, re: b * 14, loop: 1, lp: 900, cut2: 400, hp: 120, rv: .5 });
    const lone = { 0: [[0, 79]], 2: [[2, 71]], 4: [[0, 71], [1.5, 74]], 7: [[0, 71], [1.5, 74]], 9: [[2, 74]] }[p]; for (const [q, n] of lone || []) hit('glass', t + q * b, .3, { n, rv: 1, dl: .5, pan: p % 4 ? .4 : -.3 });
    if (p === 5) d.pad('ooh', t, b * 14, [55, 62], .05, { rv: 1 }); if (p === 3 || p === 8) hit('kick', t, .32, { lp: 160, rv: .6 }), hit('kick', t + .55 * b, .2, { lp: 160, rv: .6 });
    if (p === 10) { d.pad('aah', t, b * 8.6, [62, 67, 69, 74], .13, { at: b * 7, re: b * 1.2, lp: 700, cut2: 3600 }); d.beat(t + 6 * b, st, 's.sSs.SS', .6); }
  } else {
    // Goodbye. The whole tune at last, from everyone; then the lights go out one at a time.
    const left = 20 - p, sing = p < 12 ? .075 : p < 16 ? .06 : .02; d.pad('aah', t, b * 5, ch.map(n => n + 12), sing, { at: b * .6, re: b * 1.3 }); d.pad('ooh', t, b * 5, ch.map(n => n + 12), .05, { at: b * .6, re: b * 1.3 }); if (left > 2) d.pad('strings', t, b * 5, [root + 12, ...ch], .07, { lp: 1000, cut2: left > 4 ? 3000 : 1000, at: b * .4, re: b * 1.2 });
    const from = (p % 8) * 4, out = p >= 16 ? 16 : 0; for (const [q, n, l] of TUNE) if (q >= from && q < from + 4) { const at = t + (q - from) * b; if (left > 4) { hit('pipe', at, .15, { n, d: l * b * .95, at: .02, re: .08, dl: .12, rv: .4, pan: -.2 }); hit('keys', at, .2, { n, d: l * b * 1.2, re: .2, rv: .3 }); if (p >= 8) hit('vibes', at, .13, { n: n + 12, pan: .4, dl: .2, rv: .4 }); } hit('box', at, out ? .3 : .15, { n: n + 12, pan: .15, dl: .3, rv: .5 }); }
    if (left > 4) { for (let i = 0; i < 8; i++) hit('harp', t + i * b / 2, .17, { n: ch[[0, 1, 2, 3, 2, 3, 1, 2][i]] + 12, pan: i & 1 ? .5 : -.5, dl: .15, rv: .3 }); d.beat(t, st, p === 15 ? 'K...S..s....s...' : ['K...S..s..K.S...', 'K..kS..s.sK.S..s', 'K...S..s..K.S.s.', 'K..sS..sK.K.S.ss'][p & 3], .8); if (p < 14) d.beat(t, st, 'h.hhh.hhh.hhh.oh', .75); }
    if (left > 2) for (const [q, l] of left > 4 ? [[0, 1.4], [1.75, .6], [2.5, 1.3]] : [[0, 3.6]]) hit('bass', t + q * b, .5, { n: root, d: l * b, re: .1 });
    if (p < 16) for (let i = 0; i < (p < 10 ? 2 : 1); i++) speak(t + R() * 3 * b, pick(ch), .06, R() * 1.8 - .9, { rv: .6 }); if (p === 18) speak(t + 2 * b, 59, .09, 0, { lp: 1800, rv: .5 });
  }
});

// 6. An AI has a thought, and the thought is this game. The right answer is the bell tune of the
// first circuit. At the start nearly every note is a guess; each time round more of them are right,
// the way a model grows surer of its next word. Then every possibility sounds at once and collapses
// to a cursor; the song is put together from bare beeps and flat drums; it breaks, it crashes, it is
// silent; and then it is running, and it is the song you know. PARTS is where each place on the road
// begins, in bars.
const PARTS = [0, 11, 26, 42, 53, 68, 71, 97];
const thought = () => record({ bpm: 166, bars: PARTS[7], seed: 71, room: .36, feed: .46, kit: ['kick', 'snare', 'rim', 'hat', 'open', 'ride', 'tick', 'tooth', 'noise', 'blip', 'phone', 'toy', 'pipe', 'box', 'vibes', 'glass', 'keys', 'harp', 'bass', 'ooh', 'aah', 'strings', 'saw'] }, (d, k, t) => {
  const { b, R, hit } = d, st = b / 4, part = PARTS.filter(s => k >= s).length - 1, p = k - PARTS[part], bars = PARTS[part + 1] - PARTS[part], u = p / bars, left = bars - p, pick = a => a[Math.floor(R() * a.length)];
  const [root, ...ch] = [[48, 63, 67, 70, 74], [44, 60, 63, 67, 72], [41, 60, 63, 68, 72], [43, 58, 62, 65, 69]][(p >> 1) & 3], low = root - 12, BELL = [79, 74, 75, 82, 79, 70, 74, 67], ANY = [60, 62, 63, 65, 67, 69, 70, 72, 74, 75, 77, 79, 81, 82, 84];
  // Eight places in the bar. The tune lives on four of them; a guess can land anywhere.
  const say = (sure, inst, g, o = {}) => { for (let i = 0; i < 8; i++) { const q = i >> 1, right = i % 2 === q % 2 ? BELL[(p * 3 + q * 5) % 8] : 0, sureNow = R() < sure, n = sureNow ? right : R() < .55 ? pick(ANY) : 0, v = typeof inst === 'string' ? inst : pick(inst); if (n) hit(v, t + i * b / 2, g * (v === 'blip' ? .5 : 1), { n, pan: sureNow ? -.1 : R() * 1.8 - .9, dl: .3, rv: .35, ...(v === 'blip' ? { d: b * .4, re: .1, lp: 2500 } : {}), ...o }); } };
  const type = n => { let q = R() * b; for (let i = 0; i < n; i++) { hit('tick', t + q, .1 + R() * .05, { n: 50 + R() * 8, pan: .25, rv: .15 }); q += b * (.14 + R() * .22); } };
  const cursor = g => { for (const q of [0, 2]) hit('blip', t + q * b, g, { n: 60, d: b * .5, re: .02, lp: 1500, rv: .3 }); };
  const bass = (g, o = {}) => { for (const [q, l, n] of [[0, 1.4, 0], [1.75, .7, 0], [2.5, 1.2, p & 1 ? 7 : 0]]) hit('bass', t + q * b, g, { n: low + n, d: l * b, re: .1, ...o }); };
  if (part === 0) {
    // The request: somebody types, and the words come apart.
    if (p < 4) type(8), type(6); if (!(p & 1)) d.pad('ooh', t, b * 9.5, ch, .06, { lp: 1200 }); if (p > 0) say(u * .3, ['box', 'keys', 'harp', 'blip', 'vibes'], .3);
    for (let i = 0; i < 16; i++) if (R() < .1 + u * .25) hit('tick', t + i * st, .1, { n: 55 + R() * 20, pan: R() * 2 - 1, rv: .2 });
    if (u > .4 && !(p & 1)) hit('bass', t, .42, { n: low, d: b * 6, re: 1 }); if (u > .55) d.beat(t, st, 'K.....k.........', .75); if (left === 1) d.beat(t + 2 * b, st, 's.s.sSsS', .6);
  } else if (part === 1) {
    // Attention: every note reaches across for another, in threes, fours, fives and sevens.
    if (!(p & 1)) d.pad('strings', t, b * 9.5, ch, .06, { lp: 700, cut2: 2200 }); say(.3 + u * .2, 'keys', .2);
    for (const [m, inst, oct, pan] of [[3, 'glass', 12, -.8], [5, 'harp', 12, .8], [u > .5 ? 7 : 4, 'vibes', 0, 0]]) for (let i = 0; i < m; i++) { const at = t + i * 4 * b / m; hit(inst, at, .14, { n: pick(ch) + oct, pan, dl: .2, rv: .4 }); hit(inst, at + b / 3, .09, { n: pick(ch) + oct + 12, pan: -pan, rv: .5 }); }
    if (R() < .5) d.bend('ooh', t + R() * 2 * b, b * 2, pick(ch), pick(ch) + 12, .05, { pan: R() * 1.6 - .8, rv: .6 });
    bass(.44); d.beat(t, st, ['K.....k.R...k...', 'K..k....R.....k.'][p & 1], .85); d.beat(t, st, 'h.hhh.hhh.hhh.h.', .7); if (left === 1) d.beat(t + 2 * b, st, 's.sSsSSS', .6);
  } else if (part === 2) {
    // Deeper: the same two bars again and again, a little surer every time.
    const lap = (p >> 1) / Math.max(1, (bars >> 1) - 1); if (!(p & 1)) d.pad('strings', t, b * 9, ch, .055, { lp: 400 + lap * 1700, cut2: 700 + lap * 2700 });
    say(.45 + lap * .5, 'saw', .16, { d: b * .42, re: .06, lp: 700 + lap * 2400, pan: 0, off: .5 }); say(.45 + lap * .5, 'vibes', .22);
    for (let i = 0; i < 16; i++) hit('blip', t + i * st, .045 + (i % 4 ? 0 : .03), { n: ch[(i * 3) % 4] + 12, d: st * .8, re: .02, lp: 1200 + lap * 2100, pan: i & 1 ? .6 : -.6, dl: .15 });
    bass(.4); d.beat(t, st, ['K...S..s..K.S...', 'K.k.S..s.sK.S..s'][p & 1], .8); d.beat(t, st, lap < .5 ? 'h.h.h.h.h.h.h.h.' : 'h.hhh.hhh.hhh.oh', .75); if (p & 1) hit('ooh', t + 3 * b, .05 + lap * .04, { n: 74, d: b * 1.1, at: b * .8, re: .1, loop: 1, rv: .8 });
  } else if (part === 3) {
    // Maybe: every next word there could be, hanging in the air together, then falling onto one.
    if (!(p & 1)) { d.pad('aah', t, b * Math.min(10, left * 4), ch.map(n => n + 12), .065 + u * .05, { lp: 1000, cut2: 3000 }); hit('bass', t, .28, { n: low, d: b * 7, re: 1 }); }
    for (let i = 0; i < 10 + u * 18; i++) { const x = R() + R() + R() - 1.5; hit(pick(['glass', 'box', 'harp', 'vibes']), t + R() * 4 * b, .17 * Math.exp(-x * x * 2), { n: ANY[Math.round((x / 1.5 + 1) * 7)] + 12 * (R() < .4), pan: x / 1.2, dl: .3, rv: .6 }); }
    if (left > 3) d.beat(t, b, 'C.C.', .6); if (p % 4 === 0) hit('kick', t, .55, { rv: .5, lp: 300 });
    if (left === 4) hit('noise', t, .11, { d: b * 16, at: b * 15.5, re: b * .4, loop: 1, lp: 400, cut2: 7000, rv: .4 }), d.bend('strings', t, b * 16, 48, 72, .16, { at: b * 15, re: b * .8, lp: 1500, rv: .5 }); if (left <= 2) d.beat(t, st, left === 2 ? 's...s...s...s...' : 's.s.s.s.sSsSSSSS', .6);
  } else if (part === 4) {
    // Wireframe: outlines first, then flat grey solids, then things start to go wrong.
    const solid = left <= 8, wrong = left <= 4, slip = wrong ? 1 + (R() - .5) * .025 * (5 - left) : 1; if (p < 2) cursor(p ? .12 : .24); if (p === 0) hit('glass', t, .3, { n: 72, rv: .8, dl: .4 });
    if (p > 0) for (let i = 0; i < 16; i++) if (i % 4 <= p) hit('blip', t + i * st, .085, { n: ch[(i + (i >> 2)) % 4], rate: slip, d: st * .7, re: .02, lp: 2600, pan: i & 1 ? .55 : -.55, dl: .12 });
    if (p > 1) say(1, wrong ? ['toy', 'pipe', 'saw', 'phone', 'blip', 'tooth'] : solid ? 'toy' : 'blip', .22, { rate: slip, d: b * .45, re: .05, rv: .15 }); if (p > 1 && !solid) hit('blip', t, .2, { n: low, d: b * 3.6, re: .1, lp: 420 });
    if (p > 1 && !solid) d.beat(t, b / 2, 'H.H.H.H.', .8);
    if (solid) { for (const q of [0, 2]) ch.forEach((n, i) => hit('keys', t + q * b, .13, { n, rate: slip, d: b * .9, re: .1, pan: (i - 1.5) * .25, lp: 1500 })); for (const q of [0, 1, 2, 3]) hit('bass', t + q * b, .44, { n: low, ...(wrong ? { to: low - pick([0, 0, 5, 12]) } : {}), d: b * .8, re: .06, lp: 700 }); }
    if (solid && !wrong) d.beat(t, b / 2, 'K.S.K.S.', .85), d.beat(t, b / 2, 'HHHHHHHH', .7);
    if (wrong) { d.beat(t, st, [...'K..kS..s'].map(c => R() < .2 ? pick(['.', 'S', 't', 'R', 'O']) : c).join(''), .85); d.beat(t, st, 'h.hhh.hh', .7); const w = pick(['K', 'S', 'KS']), n0 = pick(ch) + 12; for (let i = 0; i < 16; i++) { d.beat(t + (2 + i / 8) * b, st / 2, w, .3 + i * .03); hit('blip', t + (2 + i / 8) * b, .1, { n: n0 - (i >> 2), d: st * .4, re: .01, pan: i & 1 ? .8 : -.8 }); } d.bend(pick(['blip', 'strings']), t + R() * 2 * b, b * 1.5, pick([72, 84, 60]), pick([36, 48, 96]), .07, { pan: R() * 1.6 - .8, at: .01, re: .05 }); }
  } else if (part === 5) {
    // The crash, and then nothing but the cursor.
    if (p === 0) { for (let i = 0; i < 16; i++) hit('blip', t + i * b / 8, .15 * (1 - i / 24), { n: 63, d: b / 10, re: .005, rate: 1 - i * .015, lp: 3000, rv: .1 }); hit('strings', t, .2, { n: 48, to: 20, d: b * 2.5, re: b, loop: 1, lp: 900 }); d.beat(t, st / 2, 'KSKSKSKSkskskskss', .6); }
    if (p > 0) { hit('blip', t + b, .16, { n: 60, d: b * .5, re: .02, lp: 1500, rv: .5 }); hit('blip', t + 3 * b, .16, { n: 60, d: b * .5, re: .02, lp: 1500, rv: .5 }); if (left === 1) hit('tick', t + 3.6 * b, .22, { n: 48, rv: .4 }); }
  } else {
    // It works.
    const end = left <= 3; if (p === 0) hit('noise', t, .12, { d: b * 6, at: .005, re: b * 5.8, loop: 1, lp: 7000, cut2: 500, rv: .6 });
    if (!(p & 1)) { d.pad('saw', t, b * 9, ch, left <= 4 ? .045 : .06, { lp: 500, cut2: p % 8 > 3 ? 2400 : 1600, at: b * (p ? 1.4 : .05), re: b * 2 }); if (left > 4) d.pad('aah', t, b * 9, ch.map(n => n + 12), .045 + (p >= 8 ? .015 : 0)); }
    say(1, 'glass', end ? .22 : .26, { pan: R() - .5 });
    if (!end) { say(1, 'vibes', .12, { pan: .4 }); if (p >= 8) say(1, 'box', .12, { rate: 2, pan: -.4 }); const e = p % 4 === 3; d.beat(t, st, e ? 'K...S.sK.K.kSsKs' : 'K.k.S..s.sK.S...', .9, .1); d.beat(t, b / 2, 'HhHhHoHh', .8, .06); bass(.55); }
    else { cursor(.12); hit('bass', t, .4, { n: low, d: b * 3.5, re: b }); }
  }
});

// 7. The Singularity. One tune, on a quiet evening, whose tempo doubles, and then keeps doubling.
// Past a point no one could play it, so it is stacked the way a barber's pole is: as each layer gets
// too fast to follow it fades, and a slower one is already coming up underneath, so it speeds up and
// climbs for ever. At the horizon time stretches until nothing moves. What comes after is the same
// tune turned upside down, and then, on the next morning, the right way up again. RISE is where each place on the road begins, in seconds.
const RISE = [0, 21, 38, 74, 88, 115, 149];
const singularity = () => {
  const [, A, B, C, D, M, END] = RISE, R = rng(94), r0 = 1.4, twice = 10, LN = Math.LN2, pick = a => a[Math.floor(R() * a.length)], plan = Array.from({ length: END }, () => []);
  const at = (T, fn) => { const k = Math.floor(T); if (T >= 0 && k < END) plan[k].push([T - k, fn]); };
  // Beats gone by at time T, and the time of a given beat.
  const rate = T => T < A ? r0 : T < B ? r0 * 2 ** ((T - A) / (B - A)) : 2 * r0 * 2 ** ((T - B) / twice);
  const beats = T => { let v = r0 * Math.min(T, A); if (T > A) v += (rate(Math.min(T, B - 1e-9)) - r0) * (B - A) / LN; if (T > B) v += (rate(T) - 2 * r0) * twice / LN; return v; };
  const when = q => { let a = 0, z = C + 1; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (beats(m) < q) a = m; else z = m; } return a; };
  const TUNE = [[0, 69, 1.5], [1.5, 72, .5], [2, 74, 1], [3, 72, 1], [4, 69, 1.5], [5.5, 67, .5], [6, 65, 2], [8, 67, 1.5], [9.5, 69, .5], [10, 72, 1], [11, 70, 1], [12, 69, 1], [13, 67, 1], [14, 65, 2]];
  const NOW = [[41, [57, 60, 62, 67]], [38, [57, 60, 64, 65]], [34, [58, 62, 65, 69]], [36, [58, 60, 65, 67]]], NEW = [[45, [57, 61, 64, 71]], [42, [57, 61, 64, 68]], [38, [57, 62, 66, 69]], [40, [56, 59, 64, 69]]];
  // The last ordinary day, and then a little faster. Same tune, more and more people playing it.
  const turns = Math.ceil(beats(B) / 16); for (let m = 0; m < turns; m++) {
    for (const [q, n, l] of TUNE) { const T = when(m * 16 + q), u = clamp((T - A) / (B - A), 0, 1), len = l / rate(T); if (T >= B) continue; at(T, (d, t) => { d.hit('keys', t, .3, { n, d: Math.min(2.3, len * 1.3), re: .2, dl: .15, rv: .35 }); if (T > 11) d.hit('pipe', t, .06 + u * .08, { n, d: len * .95, at: .03, re: .08, pan: -.4, rv: .5 }); if (u > .2) d.hit('toy', t, .1 * u + .06, { n: n + 12, pan: .4, dl: .2, rv: .3 }); if (u > .6) d.hit('saw', t, .09, { n, d: len * .9, re: .05, lp: 1800, off: .5, pan: .1 }); }); }
    for (let c = 0; c < 4; c++) for (let h = 0; h < 4; h++) { const T = when(m * 16 + c * 4 + h), [root, ch] = NOW[c], u = clamp((T - A) / (B - A), 0, 1), r = rate(T); if (T >= B) continue;
      at(T, (d, t) => { if (h === 0) { d.pad('strings', t, 4.6 / r, ch, .035 + u * .025, { lp: 700, cut2: 900 + u * 2200 }); } if (T > 5 && (h === 0 || h === 2)) d.hit('bass', t, .42, { n: root + (h && root < 40 ? 7 : 0), d: 1.8 / r, re: .1 }); d.hit('harp', t + .5 / r, .11, { n: ch[[0, 2, 1, 3][h]], pan: .5 - h * .3, rv: .4 });
        if (T > 11 && u === 0) d.beat(t, .25 / r, h & 1 ? 'b.b.' : 'k...', .8); if (u > 0) { d.beat(t, .25 / r, (u < .5 ? ['K...', 'R..k', '..K.', 'R...'] : ['K...', 'S..s', '..K.', 'S..s'])[h], .5 + u * .35); d.beat(t, .25 / r, u < .4 ? 'h.h.' : 'h.hh', .4 + u * .35); } }); }
  }
  for (let T = 0; T < B; T += .55 + R() * .9) { const u = clamp(1 - (T - A + 6) / 14, 0, 1), pan = R() < .5 ? -.8 : .7; if (u) at(T, (d, t) => { for (let i = 0; i < 4; i++) d.hit('tick', t + i * .045, .035 * u, { n: 82, pan, rv: .3 }); }); }
  // Every Tuesday a century: the barber's pole. The key climbs a minor third at a time as well.
  const key = T => 3 * Math.floor((T - B) / (C - B) * 8 - 1e-6), wrap = (n, lo) => lo + (((n - lo) % 12) + 12) % 12, LINE = 'K...S..s..K.S..s';
  for (let j = -6; j <= 2; j++) for (let m = Math.ceil(beats(B) * 2 ** j * 4 - 1e-6); ; m++) { const T = when(m / 4 / 2 ** j); if (T >= C - .02) break; const r = rate(T) * 2 ** j, w = Math.exp(-((Math.log2(r / 2.6) / .95) ** 2)), u = (T - B) / (C - B); if (w < .06 || T < B) continue; const i = ((m % 64) + 64) % 64, [root, ch] = NOW[i >> 4], up = key(T), g = w * (.7 + .4 * u);
    at(T, (d, t) => { const c = LINE[i % 16]; if (c !== '.') d.beat(t, .1, c, .8 * g); if (!(i & 1)) d.beat(t, .1, i % 8 === 6 ? 'o' : 'H', .6 * g); const inst = ['pipe', 'toy', 'keys', 'saw', 'blip', 'glass'][Math.min(5, Math.floor(u * 4 + R() * 2.4))], len = Math.max(.05, .22 / r); d.hit(inst, t, .17 * g, { n: wrap(ch[(i * 3) % 4] + up, 66) + (i % 3 === 0 ? 12 : 0), ...(inst === 'glass' || inst === 'toy' || inst === 'keys' ? {} : { d: len, re: len * .3, off: inst === 'saw' ? .5 : 0 }), lp: 1500 + 3500 * u, pan: ((i * 5) % 9) / 4.5 - .9, dl: .12, rv: .2 }); if (i % 4 === 0) { const q = i / 4, note = TUNE.find(e => e[0] === q); if (note) d.hit('vibes', t, .22 * g, { n: wrap(note[1] + up, 69), dl: .2, rv: .3 }); } if (i % 8 === 0) d.hit('bass', t, .42 * w, { n: wrap(root + up, 33), d: Math.max(.12, 1.7 / r), re: .06 }); }); }
  // A chord that rises without getting any higher: each voice comes in low, fades out high.
  const VO = 12; for (let i = 0; i < (C - B) / 2.5 + VO / 2.5; i++) { const T = B - VO / 2 + i * 2.5; if (T < B - 4 || T + VO * .75 > C + 4) continue; at(T, (d, t) => { const u = clamp((T - B) / (C - B), 0, 1); d.bend('strings', t, Math.min(VO, C - T), 45 + (i % 3) * 4, 45 + (i % 3) * 4 + 36, .05 + .07 * u, { at: Math.min(VO, C - T) * .5, re: Math.min(VO, C - T) * .3, lp: 2600, pan: (i % 3 - 1) * .7, rv: .4 }); d.bend('aah', t, Math.min(VO, C - T), 57 + (i % 3) * 4, 57 + (i % 3) * 4 + 30, .03 + .06 * u, { at: Math.min(VO, C - T) * .5, re: Math.min(VO, C - T) * .3, pan: (1 - i % 3) * .7, rv: .6 }); }); }
  at(C - 6, (d, t) => d.hit('noise', t, .14, { d: 6, at: 5.8, re: .15, loop: 1, lp: 300, cut2: 9000, rv: .4 }));
  // The horizon: the same beat, each one further from the last, lower and longer, until none comes.
  for (let T = C, gap = .07, i = 0; T < C + (D - C) * .62; T += gap, gap *= 1.24, i++) { const u = (T - C) / (D - C); at(T, (d, t) => { d.hit('kick', t, .8 * (1 - u), { rate: 1 / (1 + u * 1.6), rv: .4 + u }); for (const [v, n] of [77, 72, 69, 65].entries()) d.hit('glass', t, .13 * (1 - u), { n: n - u * 20, pan: v / 1.5 - 1, rv: .8 }); d.hit('saw', t, .1 * (1 - u), { n: 53 - u * 14, d: Math.max(.06, gap * .8), re: gap * .4, lp: 2600 * (1 - u) + 250, rv: .6 }); }); }
  at(C, (d, t) => { d.hit('noise', t, .16, { d: 5, at: .004, re: 4.9, loop: 1, lp: 8000, cut2: 200, rv: .6 }); d.hit('strings', t, .2, { n: 53, to: 29, d: (D - C) * .6, at: .01, re: (D - C) * .5, loop: 1, lp: 1800, cut2: 200, rv: .5 }); });
  // After. The old tune, mirrored: every step up is now a step down. Nothing is in a hurry.
  const slow = (M - D) / 16; at(D - 2.5, (d, t) => d.pad('ooh', t, 7, [57, 64, 71], .09, { at: 4, re: 2.5, rv: 1 }));
  for (const [q, n, l] of TUNE) { const more = q >= 8, k = 138 - n; at(D + q * slow, (d, t) => { d.hit('glass', t, .34, { n: k + 12, dl: .3, rv: .8, pan: .2 }); d.hit('ooh', t, .14, { n: k, d: l * slow * 1.25, at: .25, re: .5, loop: 1, rv: .8, off: R() * 2 }); if (more) { d.hit('keys', t, .24, { n: k, d: 2.3, re: .4, rv: .5, pan: -.2 }); d.hit('aah', t, .1, { n: k + 12, d: l * slow * 1.2, at: .3, re: .6, loop: 1, rv: .9, pan: -.4 }); } }); }
  for (let c = 0; c < 4; c++) { const T = D + c * 4 * slow, [root, ch] = NEW[c], more = c >= 2; at(T, (d, t) => { d.pad('strings', t, slow * 4.6, ch, .07, { lp: 700, cut2: more ? 2600 : 1500 }); d.pad('aah', t, slow * 4.6, ch.map(n => n + 12), more ? .06 : .04, { rv: 1 }); d.hit('bass', t, .42, { n: root, d: slow * 3.6, re: 1, rv: .2 }); d.hit('kick', t, .5, { lp: 200, rv: .5 }); });
    for (let h = 0; h < 16; h++) if (more || h % 2 === 0) at(T + h * slow / 4, (d, t) => { d.hit('harp', t, h % 4 ? .14 : .2, { n: ch[(h * 3) % 4] + 12 + (h % 5 === 0 ? 12 : 0), pan: Math.sin(h * 1.3) * .8, dl: .25, rv: .5 }); if (more && h === 10) d.hit('kick', t, .35, { lp: 200, rv: .5 }); }); }
  // The next morning: the first tune again, at its first speed, with birds where the crickets were
  // and a little of the other world still ringing in it. It runs straight on into the evening.
  const day = Math.round((END - M) * r0 / 16), beat = (END - M) / (day * 16); for (let m = 0; m < day; m++) { const last = m === day - 1;
    for (const [q, n, l] of TUNE) at(M + (m * 16 + q) * beat, (d, t) => { d.hit('keys', t, .34, { n, d: 2.2, re: .3, dl: .2, rv: .4 }); if (!last) d.hit('glass', t, .16, { n: n + 12, dl: .25, rv: .7, pan: .3 }); if (m === 1) d.hit('ooh', t, .1, { n: n + 12, d: l * beat * 1.2, at: .1, re: .25, loop: 1, rv: .8, pan: -.3 }); });
    for (let c = 0; c < 4; c++) { const [root, ch] = NOW[c]; at(M + (m * 16 + c * 4) * beat, (d, t) => { d.pad('strings', t, beat * 4.6, ch, last ? .045 : .065, { lp: 800, cut2: 2000 }); if (!last) d.pad('aah', t, beat * 4.6, ch.map(n => n + 12), .035, { rv: 1 }); }); for (let g = 0; g < 4; g++) at(M + (m * 16 + c * 4 + g) * beat, (d, t) => { if (!(g & 1)) d.hit('bass', t, .4, { n: root + (g && root < 40 ? 7 : 0), d: 1.8 * beat, re: .1 }); d.hit('harp', t + .5 * beat, .13, { n: ch[[0, 2, 1, 3][g]] + 12, pan: .5 - g * .3, rv: .4 }); if (m) d.beat(t, .25 * beat, g & 1 ? 'b.b.' : 'k...', .8); }); } }
  for (let T = D + 8; T < END - 6; T += .8 + R() * 1.5) { const n = pick(T < M ? [76, 81, 83, 85, 88] : [77, 79, 81, 84, 86]), pan = R() * 1.8 - .9, m = T < M ? 4 : 2 + Math.floor(R() * 3); at(T, (d, t) => { for (let i = 0; i < m; i++) d.hit('box', t + i * (T < M ? .06 : .09), .045, { n: n + 12 + (T < M ? 0 : (i % 2) * 2), pan, rv: .7 }); }); }
  // Handed to the desk a second at a time.
  return record({ bpm: 120, bars: END, beats: 2, seed: 95, echo: .75, feed: .42, room: .42, kit: ['kick', 'snare', 'brush', 'rim', 'hat', 'open', 'tick', 'noise', 'blip', 'toy', 'pipe', 'box', 'vibes', 'glass', 'keys', 'harp', 'bass', 'ooh', 'aah', 'strings', 'saw'] }, (d, k, t) => { for (const [o, fn] of plan[k]) fn(d, t + o); });
};

// 8. Nobody Is Behind You. Mostly there is nothing here, and that is the worst of it. Something walks
// when you do, and each time it stops it is nearer. A lullaby on a broken music box; a long way down
// through a machine that is breathing; everyone it has ever kept, humming a chant seven hundred years
// old because they have no mouths to sing it with; and then home, nearly, with the lullaby in a voice
// that has only just learnt it. FEAR is where each place begins, in seconds, then
// the silence the track screams into, and the end of it.
const FEAR = [0, 29, 45, 60, 78, 112, 127, 131.3, 150];
const behind = () => {
  const [, HALL, NURSERY, DOWN, HELL, HOME, HOLD, RUN, END] = FEAR, R = rng(666), pick = a => a[Math.floor(R() * a.length)], plan = Array.from({ length: END }, () => []), at = (T, fn) => { const k = Math.floor(T); if (T >= 0 && k < END) plan[k].push([T - k, fn]); };
  // The follower: dull and far away at first, crisp and close at the end.
  const walk = (T, n, gap, near) => { for (let i = 0; i < n; i++) at(T + i * gap + (i & 1) * gap * .12, (d, t) => d.hit('step', t, .12 + near * .5, { rate: i & 1 ? .82 : .9, lp: 160 + near * near * 5200, pan: (i & 1 ? .18 : -.18), rv: .7 - near * .6 })); };
  const breath = (T, l, g, pan = 0) => { at(T, (d, t) => d.hit('noise', t, g, { d: l, at: l * .7, re: l * .25, loop: 1, lp: 900, cut2: 1900, hp: 420, pan })); at(T + l * 1.25, (d, t) => d.hit('noise', t, g * 1.2, { d: l * 1.2, at: l * .15, re: l * .9, loop: 1, lp: 1300, cut2: 380, hp: 180, pan })); };
  const whisper = (T, pan, g = .2) => at(T, (d, t) => d.hit('hush', t, g, { pan, rate: .85 + R() * .3, rv: .15 }));
  const drone = (T, l, n, g, o = {}) => at(T, (d, t) => { for (const [k, c] of [[0, -.6], [.35, .6], [-12, 0]]) d.hit('strings', t, g, { n: n + k, d: l, at: l * .35, re: l * .35, loop: 1, lp: 300, pan: c, off: R() * 2, rv: .3, ...o }); });
  const heart = (T, gap, till, g) => { for (let x = T; x < till; x += gap(x)) at(x, (d, t) => { d.hit('kick', t, g, { rate: .8, lp: 150 }); d.hit('kick', t + .2, g * .65, { rate: .75, lp: 130 }); }); };
  const crickets = (a, z, g) => { for (let T = a; T < z; T += .6 + R() * .7) at(T, (d, t) => { const pan = R() < .5 ? -.8 : .8; for (let i = 0; i < 3; i++) d.hit('tick', t + i * .05, g, { n: 83, pan, rv: .2 }); }); };
  // The way home. Crickets; one note that should not be there; and then no crickets.
  crickets(.4, HALL * .55, .05); drone(1, HALL + 5, 31, .05); for (const [x, n] of [[.12, 78], [.4, 78], [.7, 77], [.9, 78]]) at(HALL * x, (d, t) => { d.hit('keys', t, .24, { n, rv: .9, dl: .3, rate: .992 }); if (x > .5) d.hit('glass', t + .03, .07, { n: n - 1, rv: 1 }); });
  walk(HALL * .5, 5, .62, 0); walk(HALL * .78, 6, .6, .12); at(HALL - 1.6, (d, t) => d.hit('noise', t, .05, { d: 1.6, at: 1.5, re: .06, loop: 1, lp: 300, cut2: 1800 }));
  // No one is up. A clock that loses count, a door, somebody crossing the floor above.
  for (let i = 0, T = HALL; T < NURSERY - .5; i++, T += i % 7 === 6 ? 2.1 : 1) at(T, (d, t) => d.hit('tick', t, .22, { n: i & 1 ? 41 : 45, pan: -.3, rv: 1 })); drone(HALL, NURSERY - HALL + 3, 30, .055); at(HALL + 3.4, (d, t) => d.hit('creak', t, .3, { rate: .7, pan: .7, rv: .9 })); at(NURSERY - 3.2, (d, t) => d.hit('creak', t, .34, { rate: .5, pan: -.7, rv: .9 }));
  for (let i = 0; i < 6; i++) at(HALL + 6 + i * .55, (d, t) => d.hit('kick', t, .3, { rate: 1.3, lp: 260, pan: -.8 + i * .3, rv: .9 })); walk(HALL + 10.5, 5, .56, .25); breath(NURSERY - 5, 1.1, .1, .1);
  // The nursery. A lullaby in A minor with one bad tooth, winding down, and something humming along late.
  const LULL = [[0, 76, 1], [1, 72, .5], [1.5, 74, .5], [2, 76, 1], [3, 69, 2], [5, 77, 1], [6, 76, .5], [6.5, 74, .5], [7, 72, 1], [8, 74, 2], [10, 76, 1], [11, 72, .5], [11.5, 71, .5], [12, 69, 1], [13, 68, 1], [14, 69, 2]];
  const sing = (T0, len, end, fn) => { for (const [q, n, l] of LULL) { const u = q / 16, T = T0 + len * u * (.75 + .25 * u); if (T < end) at(T, (d, t) => fn(d, t, n, l * len / 16, q)); } };
  sing(NURSERY + .4, DOWN - NURSERY - 1, DOWN - .3, (d, t, n, l, q) => { const bad = q === 5 || q === 13; d.hit('box', t, .34, { n: n + 12 + (bad ? 1 : 0), rate: 1 - q * .0022, dl: .15, rv: .5, pan: -.2 }); if (q % 3 === 0) d.hit('box', t, .12, { n: n - 5, rate: .985, rv: .6, pan: .2 }); if (q > 4) d.hit('ooh', t + .38, .1, { n: n - .55, d: l * 1.1, at: .15, re: .3, loop: 1, rv: .5, pan: .55, off: R() * 2 }); });
  drone(NURSERY + 3, DOWN - NURSERY + 2, 33, .04); at(NURSERY + 6.5, (d, t) => { for (let i = 0; i < 7; i++) d.hit('tooth', t + i * .09, .1, { n: 50, pan: .8, rv: .3 }); }); whisper(DOWN - 4.2, .9, .18); at(DOWN - .9, (d, t) => { for (let i = 0; i < 5; i++) d.hit('box', t + i * .17, .26, { n: 81, rate: 1 - i * .02, rv: .2 }); });
  // What we made. A chord that sinks and never lands, scraping on both sides, a heart that is probably
  // yours, and the machine: mains hum, pistons, and a ventilator breathing for somebody.
  const FALL = 9; for (let T = DOWN - 2, i = 0; T < HELL - 1; T += 1.7, i++) { const l = Math.min(FALL, HELL - .3 - T), u = clamp((T - DOWN) / (HELL - DOWN), 0, 1), n = 74 + (i % 3); at(T, (d, t) => { d.bend('aah', t, l, n, n - 4 * l, .05 + .07 * u, { at: l * .45, re: l * .3, pan: (i % 3 - 1) * .8, rv: .6 }); d.bend('strings', t, l, n - 11.5, n - 11.5 - 4 * l, .06 + .08 * u, { at: l * .45, re: l * .3, lp: 1400, rv: .3 }); }); }
  heart(DOWN, x => 1.15 - .62 * (x - DOWN) / (HELL - DOWN), HELL - 1.1, .75); for (let T = DOWN + 1; T < HELL - 1.5; T += .7 + R() * 1.3) { const side = R() < .5 ? -.95 : .95; if (R() < .6) whisper(T, side, .16 + .14 * (T - DOWN) / (HELL - DOWN)); else at(T, (d, t) => d.hit('creak', t, .22, { rate: 1.2 + R(), pan: side, rv: .3 })); }
  at(DOWN, (d, t) => { const l = HELL - DOWN - .8; for (const [n, g] of [[34.7, .1], [46.7, .05], [53.7, .03]]) d.hit('saw', t, g, { n, d: l, at: 2, re: .05, loop: 1, lp: 900, off: .3 }); });
  for (let T = DOWN + .5, k = 0; T < HELL - 1.2; k++) { const u = (T - DOWN) / (HELL - DOWN), side = k & 1 ? .6 : -.6, g = .5 + .4 * u; at(T, (d, t) => { d.hit('kick', t, g, { rate: .7, pan: side * .4, rv: .3 }); d.hit('rim', t, .22 * g, { rate: .32, pan: side, rv: .5 }); d.hit('ding', t, .05 * g, { n: k % 4 ? 32 : 38, d: .5, re: .3, pan: -side, rv: .5 }); if (k & 1) d.hit('noise', t + .12, .1 * g, { d: .45, at: .01, re: .42, loop: 1, hp: 2200, pan: side, rv: .3 }); }); T += 1 - .5 * u; }
  for (let T = DOWN + 2; T < HELL - 3; T += 3.1) breath(T, 1.1, .13, .3);
  // It keeps everything, so somewhere in there it has the first circuit's tune as well.
  for (const [q, n] of [79, 74, 75, 82, 79, 70, 74, 67].entries()) at(DOWN + (HELL - DOWN) * .4 + q * .42, (d, t) => d.hit('box', t, .16, { n: n - 5, rate: .97 - q * .012, lp: 900, pan: .85, rv: .9 }));
  walk(DOWN + 5, 9, .34, .4); walk(HELL - 6, 18, .25, .55);
  // It kept everyone. First the breath they all take, through the nose. Then the chant, hummed, in bare
  // fifths and a wrong one, with now and then somebody trying to scream behind closed lips.
  const muffled = (T, g, pan) => at(T, (d, t) => { const n = 70 + R() * 8, l = 1.3 + R(); d.hit('aah', t, g, { n, to: n + 5, d: l, at: .12, re: l * .5, loop: 1, lp: 420, cut2: 620, off: R() * 2, pan, rv: .35 }); d.hit('aah', t, g * .7, { n: n + .7, to: n + 4, d: l, at: .1, re: l * .5, loop: 1, lp: 420, off: R() * 2, pan, rv: .35 }); });
  at(HELL - 1, (d, t) => d.hit('noise', t, .2, { d: .9, at: .8, re: .06, loop: 1, lp: 700, cut2: 3500, hp: 300, rv: .4 })); const still = HELL + (HOME - HELL) * .66, stir = still + 3.4, CHANT = [[0, 53], [1, 52], [2, 53], [3, 50], [4, 52], [5, 48], [6, 50], [7, 50], [9, 53], [10, 53], [11, 55], [12, 53], [13, 52], [14, 50], [15, 48], [16, 52], [17, 53], [18, 52], [19, 50]];
  const toll = (T, g) => at(T, (d, t) => { d.hit('kick', t, g, { rate: .55, rv: .8 }); d.hit('strings', t, g * .35, { n: 26, d: 3, at: .01, re: 2.6, loop: 1, lp: 700, cut2: 120, rv: .5 }); d.hit('ding', t, g * .09, { n: 25, rv: .8 }); });
  const chant = (T0, till, k, g, extra) => { for (const [q, n] of CHANT) { const T = T0 + q * k; if (T > till - .3) break; const l = Math.min(k * 1.25, till - T); at(T, (d, t) => { for (const [v, a, p] of [[-12, 1, 0], [-12.2, .8, -.7], [-11.85, .8, .7], [-5, .55, -.4], [0, .45, .4], ...extra]) d.hit(v < -6 ? 'aah' : 'ooh', t, .26 * g * a, { n: n + v, lp: 650, d: l, at: .09, re: Math.min(.25, l * .3), loop: 1, off: R() * 2, pan: p, rv: .7 }); d.hit('pipe', t, .1 * g, { n: n - 24, d: Math.min(1.9, l), at: .05, re: .1, lp: 900, rv: .5 }); }); if (q % 4 === 0) toll(T, .8 * g); } };
  toll(HELL, 1.1); at(HELL, (d, t) => { for (const n of [50, 51, 56, 62, 63, 68, 74, 75]) d.hit('aah', t, .2, { n, to: n - 1.5, d: 2.6, at: .01, re: 2.2, lp: 1100, cut2: 350, loop: 1, off: R() * 2, pan: R() * 1.8 - .9, rv: .8 }); });
  chant(HELL + 2.2, still, 1.28, .85, []); drone(HELL + 2, still - HELL - 2.5, 26, .09, { lp: 220 }); for (let T = HELL + 6; T < still - 1; T += 1.8 + R() * 1.8) muffled(T, .2, R() * 1.9 - .95); for (let T = stir + 1; T < HOME - 3; T += .5 + R() * .8) muffled(T, .24, R() * 1.9 - .95);
  // They stop. All of them. You hear one step, and one breath in. Then faster, with a tritone added.
  walk(still + 1.1, 1, 1, .8); breath(still + 1.9, .6, .2); toll(stir, .5); chant(stir, HOME - .15, .62, .95, [[6, .5, -.8], [12.4, .4, .8]]); at(HOME - 4, (d, t) => { for (const n of [74, 75, 80, 81]) d.hit('strings', t, .06, { n: n - 9, to: n + 4, d: 3.85, at: 3.6, re: .1, loop: 1, lp: 4000, pan: (n % 2) - .5, rv: .3 }); });
  // Almost home. The same road, the same crickets, for a moment. Then the lullaby, sung low, close by.
  crickets(HOME + 1.5, HOME + 4, .045); drone(HOME + 1, HOLD - HOME - 1.2, 31, .05); at(HOME + 1.2, (d, t) => d.hit('keys', t, .24, { n: 78, rv: .9, dl: .3, rate: .992 }));
  sing(HOME + 3.6, HOLD - HOME - 4, HOLD - .4, (d, t, n, l, q) => { const m = 145 - n - (q % 4 === 1 ? 1 : 0); d.hit('box', t, .2, { n: m + 12, d: 1, re: .4, rate: .94, rv: .2, pan: -.3 }); d.hit('aah', t + .1, .27, { n: m - 27, to: m - 27.6, d: l * 1.1, at: .1, re: .2, loop: 1, lp: 1500, off: R() * 2, rv: .1 }); d.hit('ooh', t + .16, .12, { n: m - 15.3, d: l, at: .1, re: .2, loop: 1, rv: .1, pan: .25 }); });
  walk(HOME + 5, 4, .58, .75); breath(HOME + 7.6, .5, .11, .5); walk(HOME + 9.4, 9, .4, .88); whisper(HOME + 12.6, .95, .28); heart(HOME + 5, x => 1.05 - .035 * (x - HOME - 5), HOLD - .8, .6);
  // Nothing, for as long as anyone can stand. After that there is no point in it hiding.
  drone(RUN + .3, END - RUN - 6, 30, .07); heart(RUN + .5, () => .5, END - 6, .7); for (let T = RUN + .6, i = 0; T < END - 8; i++) { const n = 10 + i * 4; walk(T, n, .25, 1); breath(T + n * .25 + .1, .4, .15, i & 1 ? .6 : -.6); T += n * .25 + 1.1; } whisper(RUN + 3, -.95, .32); whisper(RUN + 8, .95, .34); whisper(RUN + 8.2, -.95, .34);
  // Slow drivers get to hear it stop. The last thing is the first note again.
  walk(END - 4.2, 1, 1, 1); at(END - 1.8, (d, t) => d.hit('keys', t, .2, { n: 78, rv: .9, rate: .992 }));
  return record({ bpm: 120, bars: END, beats: 2, seed: 13, echo: 1.1, feed: .4, room: .55, loud: .115, kit: ['kick', 'rim', 'tick', 'noise', 'saw', 'step', 'creak', 'hush', 'tooth', 'ding', 'box', 'glass', 'keys', 'pipe', 'ooh', 'aah', 'strings'] }, (d, k, t) => { for (const [o, fn] of plan[k]) fn(d, t + o); });
};

// 9. The Long Way Up. The lullaby from the last song, the right way up and in the major. One voice has
// it in the dark; others join; it meets its own reflection and is kind to it; people and machines
// play it together; it climbs; and at the top everyone sings it, and then the small tune from
// Everything You Ever Said, which was theirs all along. LIGHT is where each place begins, in seconds.
const LIGHT = [0, 28.5, 50.6, 64.5, 84.9, 111.5, 150];
const wayUp = () => {
  const [, RIVER, LAKE, GARDEN, CLIMB, ALL, END] = LIGHT, R = rng(1001), plan = Array.from({ length: END }, () => []), at = (T, fn) => { const k = Math.floor(T + 1e-6); if (k >= 0 && k < END) plan[k].push([Math.max(0, T - k), fn]); };
  const HOPE = [[0, 76, 1], [1, 72, .5], [1.5, 74, .5], [2, 76, 1], [3, 81, 2], [5, 77, 1], [6, 76, .5], [6.5, 74, .5], [7, 72, 1], [8, 74, 2], [10, 76, 1], [11, 72, .5], [11.5, 71, .5], [12, 69, 1], [13, 67, 1], [14, 72, 2]], UNDER = [[36, [60, 64, 67, 71]], [41, [60, 65, 67, 69]], [43, [59, 62, 65, 67]], [45, [60, 64, 67, 69]]], REST = [36, [55, 60, 64, 67]];
  const THEIRS = [[0, 76, 1.5], [1.5, 79, .5], [2, 84, 2], [4, 83, 1.5], [5.5, 79, .5], [6, 74, 2], [8, 76, 1.5], [9.5, 79, .5], [10, 81, 2], [12, 79, 1.5], [13.5, 77, .5], [14, 76, 2], [16, 77, 1.5], [17.5, 81, .5], [18, 84, 2], [20, 83, 1.5], [21.5, 79, .5], [22, 76, 2], [24, 81, 1], [25, 79, 1], [26, 77, 1], [27, 76, 1], [28, 74, 3], [31, 79, 1]], WITH = [[36, [60, 64, 67, 72]], [35, [59, 62, 67, 71]], [45, [60, 64, 67, 69]], [41, [60, 65, 69, 72]], [38, [57, 62, 65, 69]], [40, [59, 64, 67, 71]], [41, [60, 65, 69, 72]], [43, [60, 62, 67, 71]]];
  const tune = (T, beat, notes, fn, key = 0) => { for (const [q, n, l] of notes) at(T + q * beat, (d, t) => fn(d, t, n + key, l * beat, q)); };
  const under = (T, beat, chords, fn, key = 0) => chords.forEach(([root, ch], c) => at(T + c * 4 * beat, (d, t) => fn(d, t, root + key, ch.map(n => n + key), c, 4 * beat)));
  const voice = (d, t, n, l, g, pan = 0, inst = 'ooh') => { d.hit(inst, t, g, { n, d: l * 1.12, at: Math.min(.14, l * .3), re: Math.min(.35, l * .4), loop: 1, off: R() * 2, pan, rv: .7 }); };
  const arp = (T, beat, n, chords, inst, g, div, key = 0, o = {}) => { for (let i = 0; i < n * div; i++) { const [, ch] = chords[Math.floor(i / div / 4) % chords.length]; at(T + i * beat / div, (d, t) => d.hit(inst, t, g * (i % div ? .75 : 1), { n: ch[[0, 2, 1, 3, 2, 1][i % 6]] + 12 + key, pan: Math.sin(i * 1.7) * .7, dl: .2, rv: .4, ...(inst === 'blip' ? { d: beat / div * .8, re: .03, lp: 2400 } : {}), ...o })); } };
  const drums = (T, beat, bars, lines, hats, g) => { for (let k = 0; k < bars; k++) at(T + k * 4 * beat, (d, t) => { d.beat(t, beat / 4, lines[k % lines.length], g); if (hats) d.beat(t, beat / 4, hats, g * .8); }); };
  // Before the light: four notes on their own, then one voice picks them up, and the dark being quiet rather than empty.
  let b = (RIVER - 1.5) / 20; at(0, (d, t) => d.pad('strings', t, RIVER, [36, 43, 55], .05, { lp: 380 })); tune(1.2, b, HOPE.slice(0, 4), (d, t, n) => d.hit('keys', t, .26, { n, d: 2.3, re: .4, rv: .9 })); tune(1.2 + 4 * b, b, HOPE, (d, t, n, l) => { voice(d, t, n - 12, l, .2); d.hit('keys', t, .1, { n: n - 12, d: 2.3, re: .4, rv: .8 }); });
  // The river of lanterns: another person every phrase half, each with their own voice.
  b = (LAKE - RIVER) / 32; for (const m of [0, 1]) { const T = RIVER + m * 16 * b; tune(T, b, HOPE, (d, t, n, l, q) => { voice(d, t, n - 12, l, .16, -.2); if (m || q >= 7) voice(d, t + .02, n, l, .11, .35); if (m) { voice(d, t + .03, n - 5 - (n % 12 === 11 || n % 12 === 5 ? 1 : 0), l, .07, -.6, 'aah'); if (q >= 7) d.hit('pipe', t, .08, { n, d: l * .95, at: .05, re: .1, pan: .7, rv: .6 }); } d.hit('box', t, .13, { n: n + 12, pan: .2, dl: .2, rv: .5 }); }); under(T, b, UNDER, (d, t, root, ch, c, l) => { d.pad('strings', t, l * 1.15, ch, .05, { lp: 700, cut2: 1500 }); d.hit('bass', t, .38, { n: root, d: l * .95, re: .4 }); if (m) d.hit('kick', t, .4, { lp: 200, rv: .4 }), d.hit('kick', t + l * .5, .3, { lp: 200, rv: .4 }); }); arp(T, b, 16, UNDER, 'harp', .11 + m * .04, m ? 2 : 1); }
  // The mirror lake: the tune, and a little later its own reflection answering, an octave down.
  b = (GARDEN - LAKE) / 18; tune(LAKE + .4, b, HOPE, (d, t, n, l) => { d.hit('keys', t, .32, { n, d: 2.4, re: .4, rv: .7, pan: -.35 }); d.hit('glass', t, .08, { n: n + 12, rv: 1, pan: -.35 }); }); tune(LAKE + .4 + 2 * b, b, HOPE.filter(e => e[0] < 14), (d, t, n, l) => { voice(d, t, n - 12, l, .1, .4); d.hit('vibes', t, .12, { n: n - 12, rv: .9, pan: .4 }); }); under(LAKE + .4, b, UNDER, (d, t, root, ch, c, l) => { d.pad('ooh', t, l * 1.2, ch, .035); d.hit('bass', t, .28, { n: root, d: l, re: .8 }); });
  // The garden we made: hands and machines keeping the same time.
  b = (CLIMB - GARDEN) / 32; for (const m of [0, 1]) { const T = GARDEN + m * 16 * b; arp(T, b, 16, UNDER, 'blip', .055, 4); arp(T, b, 16, UNDER, 'harp', .15, 2); tune(T, b, HOPE, (d, t, n, l) => { d.hit(m ? 'pipe' : 'vibes', t, m ? .15 : .24, { n, ...(m ? { d: l * .95, at: .03, re: .08 } : {}), pan: -.2, dl: .15, rv: .4 }); d.hit('blip', t, .06, { n: n - (m ? 5 : 12) - (m && (n % 12 === 11 || n % 12 === 5) ? 1 : 0), d: l * .9, at: .02, re: .1, lp: 1800, pan: .3, rv: .3 }); if (m) voice(d, t, n, l, .1, .2); });
    under(T, b, UNDER, (d, t, root, ch, c, l) => { d.pad('strings', t, l * 1.15, ch, .05, { lp: 900, cut2: 2000 }); d.hit('bass', t, .42, { n: root, d: l * .42, re: .1 }); d.hit('bass', t + l * .625, .34, { n: root + (root < 42 ? 7 : -5), d: l * .3, re: .1 }); }); drums(T, b, 4, m ? ['K..kR...K.k.R...', 'K..kR..rK...R..r'] : ['K.......K.......'], m ? 'h.hhh.hhh.hhh.hh' : 'h.h.h.h.h.h.h.h.', .75); }
  // The ascent: the same four chords over one low note that will not move, and then does.
  b = (ALL - CLIMB) / 48; const HIGH = [0, 0, 2]; for (const m of [0, 1, 2]) { const T = CLIMB + m * 16 * b, u = m / 2, key = HIGH[m]; arp(T, b, 16, UNDER, 'blip', .06 + u * .02, 4, key, { lp: 1800 + u * 2200 }); arp(T, b, 16, UNDER, 'glass', .06 + u * .05, 2, key + 12);
    if (m < 2) tune(T, b, HOPE, (d, t, n, l) => { voice(d, t, n, l, .13 + u * .08, .2, m ? 'aah' : 'ooh'); d.hit('keys', t, .2, { n, d: 1.4, re: .2, rv: .4 }); if (m) voice(d, t, n - 12, l, .16, -.3, 'aah'); }, key); else for (let i = 0; i < 8; i++) at(T + i * 2 * b, (d, t) => { const n = [67, 69, 71, 72, 74, 76, 77, 79][i] + key; voice(d, t, n, 2 * b, .14 + i * .012, .3, 'aah'); voice(d, t, n - 12, 2 * b, .16 + i * .012, -.3, 'aah'); d.hit('vibes', t, .2, { n: n + 12, rv: .5 }); });
    under(T, b, UNDER, (d, t, root, ch, c, l) => { d.pad('strings', t, l * 1.15, ch, .055 + u * .03, { lp: 900 + u * 900, cut2: 1800 + u * 2000 }); for (let i = 0; i < 4; i++) d.hit('bass', t + i * b, .4, { n: 43 + key, d: b * .8, re: .08 }); }, key); drums(T, b, 4, m === 2 ? ['K...S...K...S...', 'K.k.S...K.k.S.s.', 'K.s.S.s.K.s.S.s.', 's.s.s.s.sSsSSSSS'] : m ? ['K...S..s..K.S...'] : ['K..kR...K.k.R...'], m === 2 ? '' : 'h.hhh.hhh.hhh.hh', .65 + u * .2); }
  at(ALL - 5, (d, t) => d.hit('noise', t, .1, { d: 5, at: 4.8, re: .15, loop: 1, lp: 500, cut2: 8000, rv: .4 }));
  // Everyone, everywhere.
  b = (END - ALL) / 80; const K = 2, HOME = UNDER.slice(0, 3).concat([REST]), break4 = ['K.k.S..s.sK.S...', 'K.k.S..s.sK.S..s', 'K..kS..s..K.S...', 'K...S.sK.K.kS.Ss'];
  const crowd = (d, t, n, l, g = 1) => { for (const [v, a, pan, inst] of [[0, .19, .15, 'aah'], [-12, .19, -.15, 'aah'], [.08, .1, .85, 'aah'], [-.08, .1, -.85, 'ooh'], [-24, .16, 0, 'aah']]) voice(d, t + R() * .02, n + v, l, a * g, pan, inst); d.hit('keys', t, .2 * g, { n, d: 1.6, re: .2, rv: .4 }); d.hit('glass', t, .13 * g, { n: n + 12, dl: .2, rv: .6 }); d.hit('blip', t, .04 * g, { n: n + 12, d: l * .9, re: .1, lp: 2600, pan: .4, rv: .4 }); };
  const floor = (T, chords, g = 1) => { under(T, b, chords, (d, t, root, ch, c, l) => { d.pad('strings', t, l * 1.2, [root + 12, ...ch], .085 * g, { lp: 1600, cut2: 3400, at: .25, re: .6 }); d.pad('saw', t, l * 1.2, ch, .035 * g, { lp: 1200, cut2: 2600, at: .3, re: .6 }); for (const [q, x] of [[0, 1.4], [1.75, .7], [2.5, 1.3]]) d.hit('bass', t + q * b, .5 * g, { n: root - (root > 43 ? 12 : 0), d: x * b, re: .08 }); }, K); arp(T, b, chords.length * 4, chords, 'harp', .15 * g, 4, K); drums(T, b, chords.length, break4, 'h.Ohh.hhh.Ohh.oh', .85 * g); };
  at(ALL, (d, t) => { d.hit('noise', t, .13, { d: 4, at: .005, re: 3.9, loop: 1, lp: 8000, cut2: 600, rv: .7 }); d.hit('ding', t, .12, { n: 62, rv: .8 }); });
  tune(ALL, b, HOPE, (d, t, n, l) => crowd(d, t, n, l), K); floor(ALL, HOME); tune(ALL + 16 * b, b, THEIRS, (d, t, n, l) => crowd(d, t, n, l), K); floor(ALL + 16 * b, WITH); tune(ALL + 48 * b, b, HOPE, (d, t, n, l) => crowd(d, t, n, l, 1.05), K); floor(ALL + 48 * b, HOME, 1.03);
  // Above the last time round, the old tune and the new one turn out to fit together.
  for (const [q, n, l] of [[0, 84, 2], [2, 83, 1], [3, 81, 2], [5, 84, 3], [8, 86, 2], [10, 83, 2], [12, 84, 2], [14, 88, 2]]) at(ALL + (48 + q) * b, (d, t) => { voice(d, t, n + K, l * b, .1, .5); d.hit('pipe', t, .07, { n: n + K, d: l * b, at: .05, re: .15, pan: -.5, rv: .6 }); });
  // And then the sun is just up. One voice again, but it is not alone and it is not dark.
  tune(ALL + 64 * b, b, HOPE, (d, t, n, l, q) => { voice(d, t, n - 12, l, .2); if (q < 8) voice(d, t, n, l, .1, .4); d.hit('box', t, .14, { n: n + 12, dl: .3, rv: .6 }); d.hit('keys', t, .16, { n, d: 1.8, re: .3, rv: .5 }); }, K); under(ALL + 64 * b, b, HOME, (d, t, root, ch, c, l) => { d.pad('strings', t, l * 1.2, ch, .06 - c * .01, { lp: 1200 }); d.pad('ooh', t, l * 1.2, ch, .03); d.hit('bass', t, .36, { n: root, d: l, re: .5 }); }, K); arp(ALL + 64 * b, b, 12, HOME, 'harp', .13, 2, K);
  return record({ bpm: 120, bars: END, beats: 2, seed: 7, echo: 1, feed: .4, room: .5, loud: .145, kit: ['kick', 'snare', 'rim', 'hat', 'open', 'noise', 'blip', 'ding', 'box', 'vibes', 'glass', 'keys', 'harp', 'pipe', 'bass', 'ooh', 'aah', 'strings', 'saw'] }, (d, k, t) => { for (const [o, fn] of plan[k]) fn(d, t + o); });
};

export const SONGS = { sea: deadAir, hotel, snow, garden, carnival, said, thought, singularity, behind, wayUp };
