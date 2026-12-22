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
  dial: () => sample(2, t => Math.sin(TAU * 349 * t) * .4 + Math.sin(TAU * 440 * t) * .4),
};
const shelf = new Map(), get = k => { if (!shelf.has(k)) { const d = MAKE[k](); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: SR }), o = b.getChannelData(0); for (let i = 0; i < d.length; i++) o[i] = Math.round(d[i] / m * 500) / 500; shelf.set(k, b); } return shelf.get(k); };

// ---- The desk. `write(desk, bar, time)` is called for every bar. Four bars at a time are rendered
// with room for their echoes and laid over each other; what runs past the end is folded back onto
// the start, so the last bar rings over the first.
async function record({ bpm, bars, beats = 4, seed, kit, echo = .75, feed = .42, room = .3 }, write) {
  for (const k of kit) { get(k); await rest(); }
  const b = 60 / bpm, len = Math.round(bars * beats * b * SR), R = rng(seed), mix = [new Float32Array(len), new Float32Array(len)];
  for (let from = 0; from < bars; from += 4) { const at = Math.floor(from * beats * b * SR), part = await phrase(from, at / SR), n = part.length; for (const c of [0, 1]) { const s = part.getChannelData(c), d = mix[c]; for (let i = 0; i < n; i++) d[(at + i) % len] += s[i]; } }
  let e = 0; for (const d of mix) for (const v of d) e += v * v;
  // Bring every song to the loudness of the first one, rounding the peaks off.
  const g = LOUD / Math.sqrt(e / len / 2), done = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: SR }); mix.forEach((m, c) => { const d = done.getChannelData(c); for (let i = 0; i < len; i++) { const v = m[i] * g, a = Math.abs(v); d[i] = a < .6 ? v : Math.sign(v) * (.6 + .38 * Math.tanh((a - .6) / .38)); } });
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

// 6. One Thought: a machine choosing a single word. There is one right phrase. At first almost every
// note is a guess; each time round, more of them are right, exactly as a model grows surer of its
// next word. Then every possibility sounds at once, and all of it falls onto one note.
const thought = () => record({ bpm: 148, bars: 80, seed: 71, echo: .75, feed: .48, room: .4, kit: ['kick', 'snare', 'rim', 'hat', 'open', 'ride', 'tick', 'noise', 'blip', 'box', 'vibes', 'glass', 'keys', 'harp', 'bass', 'ooh', 'aah', 'strings', 'saw'] }, (d, k, t) => {
  const { b, R, hit } = d, st = b / 4, part = k >> 4, p = k & 15, pick = a => a[Math.floor(R() * a.length)];
  const RIGHT = [74, 0, 77, 76, 0, 72, 74, 0, 69, 0, 72, 74, 0, 81, 79, 77], ANY = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86];
  const [root, ch] = [[38, [57, 60, 64, 65]], [46, [57, 58, 62, 65]], [43, [58, 62, 65, 69]], [45, [55, 60, 64, 67]]][(k >> 1) & 3];
  // One bar of the phrase, with this much certainty about each note.
  const say = (sure, inst, g, o = {}) => { for (let i = 0; i < 8; i++) { const right = RIGHT[i + (k & 1) * 8], n = R() < sure ? right : R() < .6 ? pick(ANY) : 0; const v = typeof inst === 'string' ? inst : pick(inst); if (n) hit(v, t + i * b / 2, g * (i % 2 ? .8 : 1) * (v === 'blip' ? .6 : 1), { n, pan: n === right ? -.1 : R() * 1.8 - .9, dl: .25, rv: .35, ...(v === 'blip' ? { d: b * .4, re: .1, lp: 2500 } : {}), ...o }); } };
  const bass = g => { for (const [q, l] of [[0, 1.4], [1.75, .6], [2.5, 1.3]]) hit('bass', t + q * b, g, { n: root - (root > 45 ? 12 : 0), d: l * b, re: .1 }); };
  if (part === 0) {
    // The question: words in pieces.
    if (!(k & 1)) d.pad('ooh', t, b * 9.5, ch, .045, { lp: 1200 }); say(p / 40, ['box', 'keys', 'harp', 'blip', 'vibes'], .22);
    for (let i = 0; i < 16; i++) if (R() < .12 + p * .02) hit('tick', t + i * st, .1, { n: 55 + R() * 20, pan: R() * 2 - 1, rv: .2 });
    if (p >= 6 && !(k & 1)) hit('bass', t, .42, { n: root - (root > 45 ? 12 : 0), d: b * 6, re: 1 }); if (p >= 10) d.beat(t, st, 'K.....k.........', .7); if (p === 15) d.beat(t + 2 * b, st, 's.s.sSsS', .6);
  } else if (part === 1) {
    // Attention: every note reaches across for another. Threads of three, four and five at once.
    if (!(k & 1)) d.pad('strings', t, b * 9.5, ch, .06, { lp: 700, cut2: 2200 }); say(.3 + p * .015, 'keys', .2);
    for (const [m, inst, oct, pan] of [[3, 'glass', 12, -.8], [5, 'harp', 12, .8], [p >= 8 ? 7 : 4, 'vibes', 0, 0]]) for (let i = 0; i < m; i++) { const a = pick(ch) + oct, at = t + i * 4 * b / m; hit(inst, at, .14, { n: a, pan, dl: .2, rv: .4 }); hit(inst, at + b / 3, .09, { n: pick(ch) + oct + 12, pan: -pan, rv: .5 }); }
    if (R() < .5) d.bend('ooh', t + R() * 2 * b, b * 2, pick(ch), pick(ch) + 12, .05, { pan: R() * 1.6 - .8, rv: .6 });
    bass(.48); d.beat(t, st, ['K.....k.R...k...', 'K..k....R.....k.'][k & 1], .85); d.beat(t, st, 'h.hhh.hhh.hhh.h.', .7); if (p === 15) d.beat(t + 2 * b, st, 's.sSsSSS', .6);
  } else if (part === 2) {
    // Deep layers: the same hall eight times over, a little surer each time.
    const lap = p >> 1; if (!(k & 1)) d.pad('strings', t, b * 9, ch, .055, { lp: 400 + lap * 250, cut2: 700 + lap * 400 });
    say(.4 + lap * .08, 'saw', .16, { d: b * .42, re: .06, lp: 700 + lap * 350, pan: 0, off: .5 }); say(.4 + lap * .08, 'vibes', .22);
    for (let i = 0; i < 16; i++) hit('blip', t + i * st, .05 + (i % 4 ? 0 : .03), { n: ch[(i * 3) % 4] + 12, d: st * .8, re: .02, lp: 1200 + lap * 300, pan: i & 1 ? .6 : -.6, dl: .15 });
    bass(.4); d.beat(t, st, ['K...S..s..K.S...', 'K.k.S..s.sK.S..s'][k & 1], .8); d.beat(t, st, lap < 4 ? 'h.h.h.h.h.h.h.h.' : 'h.hhh.hhh.hhh.oh', .75); if (k & 1) hit('ooh', t + 3 * b, .05 + lap * .006, { n: 74, d: b * 1.1, at: b * .8, re: .1, loop: 1, rv: .8 });
  } else if (part === 3) {
    // The maybe: every next word there could be, hanging in the air together.
    if (!(k & 1)) { d.pad('aah', t, b * 10, ch.map(n => n + 12), .06 + p * .003, { lp: 1000, cut2: 3000 }); d.pad('ooh', t, b * 10, [ch[0] + 14, ch[2] + 17], .05); hit('bass', t, .4, { n: root - (root > 45 ? 12 : 0), d: b * 7, re: 1 }); }
    for (let i = 0; i < 10 + p; i++) { const x = R() + R() + R() - 1.5; hit(pick(['glass', 'box', 'harp', 'vibes']), t + R() * 4 * b, .16 * Math.exp(-x * x * 2), { n: ANY[Math.round((x / 1.5 + 1) * 7)] + 12 * (R() < .4), pan: x / 1.2, dl: .3, rv: .6 }); }
    if (p < 12) d.beat(t, b, 'C.C.', .6); if (p % 4 === 0) hit('kick', t, .5, { rv: .5, lp: 300 });
    if (p === 12) hit('noise', t, .11, { d: b * 16, at: b * 15.5, re: b * .4, loop: 1, lp: 400, cut2: 7000, rv: .4 }), d.bend('strings', t, b * 16, 50, 74, .16, { at: b * 15, re: b * .8, lp: 1500, rv: .5 }); if (p >= 14) d.beat(t, st, p === 14 ? 's...s...s...s...' : 's.s.s.s.sSsSSSSS', .6);
  } else {
    // The word. The phrase is certain, everyone has it, and then there is less and less to say.
    const full = p < 11, left = [16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 8, 4, 2, 1, 1][p];
    if (p === 0) hit('noise', t, .13, { d: b * 6, at: .005, re: b * 5.8, loop: 1, lp: 7000, cut2: 500, rv: .6 });
    if (full) { if (!(k & 1)) { d.pad('strings', t, b * 9, [root + 12, ...ch], .065, { lp: 1200, cut2: 3200, at: b * .3, re: b }); d.pad('aah', t, b * 9, ch.map(n => n + 12), .05, { at: b, re: b * 1.5 }); }
      say(1, 'glass', .2, { pan: -.3 }); say(1, 'keys', .22, { pan: 0 }); say(1, 'saw', .1, { d: b * .45, re: .06, lp: 2600, pan: .3, off: .5 }); if (p >= 4) say(1, 'box', .13, { pan: .4, rate: 2 });
      bass(.52); d.beat(t, st, ['K...S..s..K.S...', 'K..kS..s.sK.S..s', 'K...S..s..K.S.s.', 'K..sS..sK.K.S.ss'][k & 3], .85); d.beat(t, st, 'h.Ohh.hhh.Ohh.oh', .7);
    } else { for (let i = 0; i < 16; i += 16 / left) hit('glass', t + i * st, .26, { n: 74, dl: .2, rv: .5, pan: 0 }), hit('keys', t + i * st, .24, { n: 74, rv: .4 }); if (p === 11) d.pad('ooh', t, b * 18, [62, 74], .1, { at: b, re: b * 8 }); if (p < 14) hit('bass', t, .5, { n: 38, d: b * 3.5, re: b }), hit('kick', t, .7); }
  }
});

// 7. This Game, Being Made: the first circuit's own song, put together in the order the game was.
// A cursor blinks; its notes arrive as bare beeps; then flat drums and chords; then everything goes
// wrong at once and it crashes; and then it is running, and it is the song you know.
const making = () => record({ bpm: 166, bars: 88, seed: 86, room: .32, feed: .45, kit: ['kick', 'snare', 'rim', 'hat', 'open', 'tick', 'tooth', 'noise', 'blip', 'phone', 'toy', 'pipe', 'glass', 'vibes', 'keys', 'bass', 'ooh', 'aah', 'strings', 'saw'] }, (d, k, t) => {
  const { b, R, hit } = d, st = b / 4, starts = [0, 16, 34, 52, 70], part = starts.filter(s => k >= s).length - 1, p = k - starts[part], pick = a => a[Math.floor(R() * a.length)];
  const [root, ...ch] = [[48, 63, 67, 70, 74], [44, 60, 63, 67, 72], [41, 60, 63, 68, 72], [43, 58, 62, 65, 69]][(p >> 1) & 3], BELL = [79, 74, 75, 82, 79, 70, 74, 67];
  const bells = (inst, g, odds, o = {}) => { for (let q = 0; q < 4; q++) if (R() < odds) hit(inst, t + (q + (q & 1) / 2) * b, g, { n: BELL[(p * 3 + q * 5) % 8], dl: .4, rv: .3, pan: R() * 1.2 - .6, ...o }); };
  const type = n => { let q = R() * b; for (let i = 0; i < n; i++) { hit('tick', t + q, .1 + R() * .05, { n: 50 + R() * 8, pan: .25, rv: .15 }); q += b * (.14 + R() * .22); } };
  const cursor = g => { for (const q of [0, 2]) hit('blip', t + q * b, g, { n: 60, d: b * .5, re: .02, lp: 1500, rv: .3 }); };
  if (part === 0) {
    cursor(.16); if (k === 0) hit('noise', t, .03, { d: b * 60, at: b * 8, re: b * 20, loop: 1, lp: 300 }); if (R() < .3 + p * .04) type(4 + Math.floor(R() * 9));
    if (p >= 6) bells('blip', .1, .16 + p * .015, { d: b * .4, re: .05, lp: 1800 }); if (p >= 8 && !(p & 1)) hit('ooh', t, .09, { n: root, d: b * 9, at: b * 3, re: b * 4, loop: 1, rv: .6 });
  } else if (part === 1) {
    // Wireframe: only outlines. Chords as single lines, one more edge every four bars.
    for (let i = 0; i < 16; i++) if (i % 4 <= p >> 2) hit('blip', t + i * st, .085, { n: ch[(i + (i >> 2)) % 4] + (p >= 12 ? 12 * (i >> 3) : 0), d: st * .7, re: .02, lp: 2600, pan: i & 1 ? .55 : -.55, dl: .12 });
    bells('blip', .11, .5, { d: b * .6, re: .2, lp: 3500 }); if (p >= 4) hit('blip', t, .2, { n: root - 12, d: b * 3.6, re: .1, lp: 420 }); if (p >= 8) d.beat(t, b / 2, 'H.H.H.H.', .8); if (p >= 12) d.beat(t, b, 'K.K.', .7); if (p % 4 === 3) type(7); if (p === 17) d.beat(t, st, 'r.r.r.r.rrrrrrrr', .9);
  } else if (part === 2) {
    // No textures: solid now, but flat and grey. Every drum exactly on its line.
    for (const q of p >= 8 ? [0, 1.5, 2.5] : [0, 2]) ch.forEach((n, i) => hit('keys', t + q * b, .13, { n, d: b * .9, re: .1, pan: (i - 1.5) * .25, lp: 1500 })); if (p >= 4 && !(p & 1)) d.pad('strings', t, b * 9, ch, .05, { lp: 500 });
    for (const q of [0, 1, 2, 3]) hit('bass', t + q * b, .46, { n: root - 12 + (root < 44 ? 12 : 0), d: b * .8, re: .06, lp: 700 }); d.beat(t, b / 2, 'K.S.K.S.', .85); d.beat(t, b / 2, p >= 6 ? 'HHHHHHHH' : 'H.H.H.H.', .7); bells('toy', .2, p >= 8 ? .7 : .45, { rv: .15 }); if (p === 17) type(12);
  } else if (part === 3) {
    // Everything wrong: right notes on the wrong instruments, beats that stick, a pitch that slips.
    const slip = 1 + (R() - .5) * (.03 + p * .008), stuck = p % 3 === 2, last = p >= 16;
    if (!last) {
      const bad = pick(['toy', 'pipe', 'saw', 'phone', 'blip', 'tooth']); for (let i = 0; i < 8; i++) if (R() < .6) hit(bad, t + i * b / 2, .16, { n: BELL[(p * 3 + i * 5) % 8] + pick([0, 0, 0, -12, 12, 1]), rate: slip, d: b * .45, re: .04, pan: R() * 1.8 - .9, dl: .3 });
      if (!(p & 1)) d.pad(pick(['saw', 'aah', 'strings']), t, b * 8, ch, .045, { rate: slip, lp: 1500, at: .02, re: .05 }); hit('bass', t, .5, { n: root, to: root - pick([0, 0, 5, 12]), d: b * 1.8, re: .1 }); if (R() < .6) hit('bass', t + 2.5 * b, .45, { n: root + pick([0, 7, 6]), d: b, re: .1 });
      if (stuck) { const w = pick(['K', 'S', 'KS', 'Sh']), n = pick([1, 2]); d.beat(t, st, 'K...S...', .85); for (let i = 0; i < 16; i++) d.beat(t + (2 + i / 8) * b, st / n, w, .3 + i * .03); const n0 = pick(ch) + 12; for (let i = 0; i < 16; i++) hit('blip', t + (2 + i / 8) * b, .1, { n: n0 - (i >> 2), d: st * .4, re: .01, pan: i & 1 ? .8 : -.8 }); }
      else { d.beat(t, st, [...'K..kS..s.kK.S..s'].map(c => R() < .2 ? pick(['.', 'S', 't', 'R', 'O']) : c).join(''), .85); d.beat(t, st, 'h.hhh.hhh.hhh.oh', .7); }
      if (R() < .5) d.bend(pick(['blip', 'strings']), t + R() * 2 * b, b * 1.5, pick([72, 84, 60]), pick([36, 48, 96]), .07, { pan: R() * 1.6 - .8, at: .01, re: .05 });
    } else if (p === 16) { for (let i = 0; i < 24; i++) hit('blip', t + i * b / 8, .14 * (1 - i / 40), { n: 63, d: b / 10, re: .005, rate: 1 - i * .012, lp: 3000 }); hit('strings', t, .2, { n: 48, to: 20, d: b * 4, re: b * 2, loop: 1, lp: 900 }); d.beat(t, st / 2, 'KSKSKSKSKSkskskskskss', .6); }
    else { hit('blip', t + 2 * b, .18, { n: 60, d: b * .5, re: .02, lp: 1500, rv: .6 }); hit('tick', t + 3.4 * b, .22, { n: 48, rv: .5 }); }
  } else {
    // It works.
    const end = p >= 16; if (p === 0) hit('noise', t, .12, { d: b * 6, at: .005, re: b * 5.8, loop: 1, lp: 7000, cut2: 500, rv: .6 });
    if (!(p & 1)) { d.pad('saw', t, b * 9, ch, end ? .04 : .06, { lp: 500, cut2: p % 8 > 3 ? 2400 : 1600, at: b * (p ? 1.4 : .05), re: b * 2 }); if (!end) d.pad('aah', t, b * 9, ch.map(n => n + 12), .045 + (p >= 8 ? .015 : 0)); }
    bells('glass', .26, end ? .5 : .85); if (!end) { bells('vibes', .13, .6, { pan: .3 }); if (p >= 8) bells('blip', .05, .6, { d: b * .5, re: .2, lp: 3000, rate: 2 });
      const e = p % 4 === 3; d.beat(t, st, e ? 'K...S.sK.K.kSsKs' : 'K.k.S..s.sK.S...', .9, .1); d.beat(t, b / 2, 'HhHhHoHh', .8, .06); for (const [q, l, n] of [[0, 1.4, 0], [1.75, .7, 0], [2.5, 1.2, p & 1 ? 7 : 0]]) hit('bass', t + q * b, .55, { n: root - 12 + n, d: l * b, re: .1 }); } else { cursor(.12); hit('bass', t, .4, { n: root - 12, d: b * 3.5, re: b }); }
  }
});

export const SONGS = { sea: deadAir, hotel, snow, garden, carnival, said, thought, making };
