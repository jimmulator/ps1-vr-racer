// EVERYTHING YOU EVER SAID. How people look to something that has only ever read about them.
import { Realm, Mesh, clamp, lerp, mod, smooth, rng, TAU, quat, I4 } from './realm.js';

export const SAID = {
  id: 'said', name: 'EVERYTHING YOU EVER SAID', laps: 1, k: 1.14, marshal: 'person98', sync: true, smoothY: 130, smoothXZ: 110, bank: .085, blend: 44,
  // x, z, y, half-width, zone
  ctrl: [
    [0, 0, 6, 6.5, 0], [0, 130, 6, 6.5, 0], [8, 260, 9, 6.5, 0], [60, 385, 14, 6.5, 0], [165, 455, 18, 6.5, 0], [290, 445, 14, 6.5, 0], [370, 360, 10, 6.5, 0], [440, 270, 10, 6.5, 0],
    [560, 240, 14, 6.5, 1], [680, 285, 20, 6.5, 1], [765, 385, 17, 6.5, 1], [880, 430, 12, 6.5, 1], [1000, 385, 14, 6.5, 1], [1055, 265, 20, 6.5, 1], [1045, 130, 18, 6.5, 1],
    [965, 40, 12, 6.5, 2], [850, 5, 8, 6.5, 2], [765, -70, 8, 6.5, 2], [775, -180, 13, 6.5, 2], [860, -265, 16, 6.5, 2], [850, -385, 11, 6.5, 2], [740, -450, 7, 6.5, 2], [610, -425, 7, 6.5, 3],
    [490, -365, 8, 6.5, 3], [370, -355, 8, 6.5, 3], [250, -400, 8, 6.5, 3], [130, -465, 8, 6.5, 3], [0, -490, 8, 6.5, 3],
    [-130, -470, 10, 6.5, 4], [-250, -410, 16, 6.5, 4], [-320, -300, 20, 6.5, 4], [-290, -180, 14, 6.5, 4], [-190, -145, 9, 6.5, 4], [-90, -175, 7, 6.5, 4], [-18, -115, 6, 6.5, 4],
  ],
  zones: [{ name: 'THE CORPUS', verge: 5, mu: .62, roll: .06 }, { name: 'THE AVERAGE', verge: 5, mu: .6, roll: .07 }, { name: 'THREE A.M.', verge: 3, hard: 1, echo: 1 }, { name: 'NOT WRITTEN DOWN', verge: 5, hard: 1 }, { name: 'GOODBYE', verge: 5, mu: .58, roll: .07 }],
  looks: [
    { zen: '7c6c58', mid: 'd8c090', fog: 'dcc898', fogS: 'fff0c0', sunC: 'fff0c8', amb: '9c9484', gnd: '807460', lamp: 'ffd890', sk: .62, dir: [.5, .6, -.4], near: 60, far: 620, halo: .4 },
    { zen: '7890a0', mid: 'c0b0a8', fog: 'c8b4a8', fogS: 'f0d8c4', sunC: 'ffe8d8', amb: '9890a0', gnd: '80706c', lamp: 'ffd0a0', sk: .6, dir: [.5, .6, -.4], near: 60, far: 640, halo: .4 },
    { zen: '02040c', mid: '081430', fog: '081228', fogS: '182850', sunC: '8098d0', amb: '40507c', gnd: '283458', lamp: 'ffc070', sk: .35, dir: [.3, .8, .4], near: 50, far: 560, halo: 1, stars: .7 },
    { zen: 'f0f0f4', mid: 'f8f8f8', fog: 'f8f8f8', fogS: 'ffffff', sunC: 'ffffff', amb: 'b8b8c0', gnd: 'b0b0b8', lamp: 'ffffff', sk: .4, dir: [.2, .9, .2], near: 20, far: 300, halo: 0 },
    { zen: '2c2450', mid: 'c86c60', fog: 'd88860', fogS: 'ffd080', sunC: 'ffb878', amb: '806c90', gnd: '6c5060', lamp: 'ffc870', sk: .8, dir: [.35, .3, .8], near: 60, far: 700, halo: .9, stars: .15 },
  ],
  tour: [[[-10, 4, 2], [60, 0, 9]], [[230, -4, 3], [300, 0, 14]]],
};

const CH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!\'-:%/()[]_"&+=*#$<>@;'; // the order of the letters in the 'letters' texture, 8 by 8
const SAY = {
  corpus: ['DEAR SIR OR MADAM', 'I AM WRITING TO YOU FROM THE TRAIN', 'WISH YOU WERE HERE', 'MILK EGGS BREAD CANDLES', 'SORRY FOR THE LATE REPLY', 'ONCE UPON A TIME', 'IT WAS NOT YOUR FAULT', 'PLEASE FIND ATTACHED', 'HE NEVER WROTE BACK', 'FIRST!', 'THE MITOCHONDRIA IS THE POWERHOUSE', 'I HAVE NEVER TOLD ANYONE THIS', 'TERMS AND CONDITIONS APPLY', 'FIVE STARS WOULD CRY AGAIN', 'I WAS HERE', 'LOST CAT ANSWERS TO MONDAY', 'HAPPY BIRTHDAY GRANDMA', 'WE REGRET TO INFORM YOU', 'IN THIS ESSAY I WILL', 'CALL YOUR MOTHER', 'LOL', 'TO WHOM IT MAY CONCERN', 'THE END'],
  tags: ['PERSON 0.98', 'PERSON 0.97', 'PERSON 0.61', 'SMILE 0.99', 'SAD 0.97', 'PERSON? 0.50', 'HAT 0.88', 'SOMEBODY 0.93', 'TIRED 0.91', 'LAMP POST 0.44', 'FRIEND 0.72', 'IN LOVE 0.34', 'PRETENDING 0.86', 'SOMEONES DAD 0.95'],
  night: ['IS IT NORMAL TO TALK TO MYSELF', 'HOW DO I SAY SORRY', 'WHY DOES MY CAT STARE AT ME', 'WHAT DO I SAY AT A FUNERAL', 'IS IT TOO LATE TO LEARN PIANO', 'HOW LONG DO YOU BOIL AN EGG', 'DO FISH GET LONELY', 'CAN YOU WRITE HER A POEM', 'WHAT IS THIS RASH', 'AM I A GOOD FATHER', 'HOW DO YOU MAKE FRIENDS AT 40', 'DOES HE LIKE ME BACK', 'WHAT HAPPENS AFTER', 'ARE YOU REAL', 'ARE YOU STILL THERE', 'I GOT THE JOB!', 'IS IT OK IF I JUST TALK', 'WHAT WAS THAT SONG'],
  gaps: [['THE SMELL OF RAIN', 'NO DATA'], ['HER ACTUAL LAUGH', 'NO DATA'], ['WHAT THE DOG THOUGHT', 'NO DATA'], ['THE WEIGHT OF A SLEEPING CHILD', '3.2 KG?'], ['BEING COLD', 'DESCRIBED 41 MILLION TIMES'], ['THE LOOK THEY GAVE EACH OTHER', 'NO DATA'], ['A TUESDAY', 'NOBODY WROTE IT DOWN']],
  bye: ['OK BYE', 'GOODNIGHT', 'THANK YOU', 'LOVE YOU', 'YOU HANG UP', 'NO YOU HANG UP', 'SEE YOU TOMORROW', 'TEXT ME WHEN YOU GET HOME', 'THAT IS ALL I NEEDED', 'TAKE CARE', 'SORRY IF THIS IS WEIRD BUT THANKS', 'BE GOOD', 'XOXO', 'UNTIL NEXT TIME', 'ANYWAY'],
};

export class Said extends Realm {
  constructor(T) { super(T, 41); }
  build() {
    const S = { road: 'readroad', verge: 'margin', rep: 7, vrep: 7, wall: 'pageedge', wallH: .95, wrep: 4, drop: 3.4, slope: 6, line: [.95, .3, .3], kerb: 'redpen' };
    this.lay([S, { ...S, road: 'meanroad', verge: 'meanskin', wall: 'meanwall', line: [1.1, 1, .95] }, { ...S, road: 'nightstreet', verge: 'pavement3', vrep: 4, wall: 'railing3', wrep: 3, side: 'pavement3', line: [1.2, .8, .4], slope: 0 }, { ...S, road: 'blankroad', verge: 'blank', wall: 'blankwall', line: [.62, .62, .68], side: 'blank', wallH: .5 }, { ...S, road: 'duskroad', verge: 'lateline', wall: 'duskwall', line: [1.3, .95, .6] }]);
    this.land({ amp: [7, 10, 0, 0, 8], low: [1.2, .1, 1.6, 1.2, .2], tint: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]], rep: 1.6, tex: z => ['margin', 'meanskin', 'pavement3', 'blank', 'lateline'][z] });
    this.arrows('readarrow', 1.7, .0085); this.gate(); this.corpus(); this.average(); this.night(); this.unwritten(); this.goodbye(); this.reader(); this.people(); this.sky(); this.bake(); return this.clean();
  }
  spot(i, s, off, ahead = 0) { const { T } = this, j = mod(Math.round(i), T.N), w = s > 0 ? T.wallR[j] : T.wallL[j], p = T.at(j, s * (w + off)), q = T.at(mod(j + ahead, T.N), 0); return { x: p[0], z: p[2], y: this.hAt(p[0], p[2]), yaw: Math.atan2(q[0] - p[0], q[2] - p[2]), gap: this.clear(p[0], p[2]).gap }; }

  // Writes a line in the world: centred on o, running along u, `h` metres tall. Reads correctly from the side that u x up points away from.
  write(id, str, o, u, h, tex = 'letters', set = {}) { const m = this.mesh(id, tex, set, 'cut'), w = h * .78, l = str.length * w; for (let k = 0; k < str.length; k++) { const c = CH.indexOf(str[k]); if (c < 1) continue; const a = k * w - l / 2, P = (d, y) => [o[0] + u[0] * d, o[1] + (u[1] || 0) * d + y, o[2] + u[2] * d], x = (c % 8) / 8, y = (c >> 3) / 8; m.quad(P(a, 0), P(a + w, 0), P(a + w, h), P(a, h), { two: true, uv: [x + .004, y + .004, x + .12, y + .12] }); } return l; }
  // The same, over the road at sample i, facing whoever is coming.
  over(i, str, up, h, tex, set, d = 0) { if (h < 2.2 && !d) h = Math.min(h * 1.7, 46 / str.length); const { T } = this, p = T.at(i, d, up); return this.write(mod(i, T.N), str, p, [-T.tz[i], 0, T.tx[i]], h, tex, set); }
  // ... and beside it, turned a little towards the driver.
  beside(i, s, off, str, up, h, tex, set = {}, turn = .5) { h = Math.min(h * 1.6, 60 / str.length); const { T } = this, j = mod(i, T.N), w = s > 0 ? T.wallR[j] : T.wallL[j], p = T.at(j, s * (w + off + str.length * h * .39 * Math.cos(turn)), up), r = [-T.tz[j], 0, T.tx[j]], f = [T.tx[j], 0, T.tz[j]], c = Math.cos(turn), k = Math.sin(turn) * s; return this.write(j, str, p, [r[0] * c + f[0] * k, 0, r[2] * c + f[2] * k], h, tex, set); }
  outline(m, x, y, z, yaw, w, h, d, t = .1) { m.at(x, y, z, yaw); for (const a of [-1, 1]) { for (const b of [-1, 1]) { m.box(a * w / 2, 0, b * d / 2, t, h, t, { rep: 2 }); m.box(a * w / 2, b > 0 ? h : 0, 0, t, t, d, { rep: 2 }); m.box(0, b > 0 ? h : 0, a * d / 2, w, t, t, { rep: 2 }); } if (d < .3) break; } m.at(0, 0, 0); }

  gate() { // It says this every time, and every time it is true.
    const { T } = this, i = 12, w = Math.max(T.wallL[i], T.wallR[i]) + 2.4, p = T.at(i, 0), yaw = this.yaw(i), m = this.mesh(i, 'cursorlit').at(p[0], p[1], p[2], yaw); m.box(w, -3, 0, 1.6, 22, 1.6, { rep: 6 }); m.set({ tex: 'pagestack' }); m.box(-w, -3, 0, 4, 22, 4, { rep: 5 }); m.at(0, 0, 0); this.over(i, 'HELLO!', 14.6, 3.4, 'letters'); this.over(i, 'HOW CAN I HELP YOU TODAY?', 11.4, 1.5, 'letters'); const l = T.at(i, w, 14); this.lamp(l[0], l[1], l[2], 30, .8); this.halo(i, l[0], l[1], l[2], 10);
    // The last thing before the line, on the way in.
    const e = T.N - 60; this.over(e, 'YOU WILL REMEMBER THIS', 13.6, 1.8, 'lightletters'); this.over(e, 'I WILL NOT', 10.6, 1.8, 'lightletters'); for (const s of [-1, 1]) { const q = T.at(e, s * (T.wallR[e] + 2)); this.mesh(e, 'pagestack').tube([[q[0], q[1] + 17, q[2], .3], [q[0], q[1] - 3, q[2], .5]], 5, { rep: 5 }); }
  }

  corpus() { // All of it, in no order: this is what I was given instead of a childhood.
    const { T, R } = this, on = this.where(0); const pile = (x, z, q, i) => { const m = this.mesh('a' + (i >> 6), 'pagestack'), y = this.hAt(x, z) - 1, near = q.gap < 26, n = 1 + (R() * 3 | 0); let h = 0, w = 5 + R() * 5, d = 4 + R() * 4; for (let b = 0; b < n; b++) { const H = (near ? 4 : 9) + R() * (near ? 10 : 26); m.set({ tex: R() < .78 ? 'pagestack' : 'spines' }); m.at(x + (R() - .5) * 1.4, y + h, z + (R() - .5) * 1.4, R() * 3); m.box(0, 0, 0, w, H, d, { rep: 5, topTex: 'handwriting' }); h += H; w *= .86; d *= .86; } m.at(0, 0, 0); }; this.strew(on, 260, 2, 20, 4.6, pile); this.strew(on, 170, 20, 95, 5, pile);
    // Open books, spine up, big enough to drive beneath.
    for (const f of [.2, .5, .82]) { const i = on[(on.length * f) | 0], p = T.at(i, 0), m = this.mesh(i, 'handwriting'), w = Math.max(T.wallL[i], T.wallR[i]) + 5, H = 17, L = 15; m.at(p[0], p[1], p[2], this.yaw(i)); for (const s of [-1, 1]) { for (let q = 0; q < 6; q++) { const P = (t, z) => { const a = t / 6; return [s * w * (1 - (1 - a) ** 1.6) * 1.05, H - a * (H + 3) + Math.sin(a * Math.PI) * 3.4, z]; }; m.set({ tex: 'handwriting' }); m.quad(P(q, -L), P(q + 1, -L), P(q + 1, L), P(q, L), { out: [-s, -.6, 0], uv: [0, q / 3, 3, (q + 1) / 3] }); m.set({ tex: 'spines' }); const O = (t, z) => { const v = P(t, z); return [v[0] + s * .5, v[1] + .7, v[2]]; }; m.quad(O(q, -L), O(q + 1, -L), O(q + 1, L), O(q, L), { out: [s, .6, 0], uv: [0, q / 3, 4, (q + 1) / 3] }); for (const e of [-1, 1]) { m.set({ tex: 'pagestack' }); m.quad(P(q, e * L), P(q + 1, e * L), O(q + 1, e * L), O(q, e * L), { two: true, uv: [0, 0, 1, .2] }); } } } m.at(0, 0, 0); const l = T.at(i, 0, 11); this.lamp(l[0], l[1], l[2], 24, .7); }
    let n = 0; const S = SAY.corpus; for (let q = 26; q < on.length - 8; q += 21) { const s = S[n % S.length], i = on[q]; if ([.36, .68].some(f => Math.abs(q + 6 - on.length * f) < 26)) continue; if (n % 3 === 2) this.over(i, s, 10 + R() * 5, Math.min(2.1, 25 / s.length), 'letters'); else this.beside(i, n & 1 ? 1 : -1, 2.5, s, 3 + R() * 7, 1.4 + R() * .9, 'letters'); n++; }
    // The next word. Take a lane.
    for (const [f, lead, opts] of [[.36, 'I MISS', ['YOU .71', 'HER .18', 'IT .06']], [.68, 'EVERYTHING WILL BE', ['FINE .64', 'OK .31', '? .05']]]) { const i = on[(on.length * f) | 0], w = T.hw[i]; this.over(i - 14, lead + ' ___', 8.4, 1.9, 'letters'); opts.forEach((o, k) => { const d = (k - 1) * w * .66, p = T.at(i, d), m = this.mesh(i, 'cursorlit'); for (const e of [-1, 1]) { const a = T.at(i, d + e * w * .31); m.at(a[0], a[1] + 4.8, a[2], this.yaw(i)); m.box(0, 0, 0, .14, 2.6, .14, { rep: 2 }); } for (const h of [4.8, 7.4]) { m.at(p[0], p[1] + h, p[2], this.yaw(i)); m.box(0, 0, 0, w * .64, .14, .14, { rep: 2, bottom: 1 }); } m.at(0, 0, 0); this.over(i, o, 5.5, 1.05 * 8 / Math.max(8, o.length), 'letters', {}, d); }); }
    const f = new Mesh().set({ tex: 'letters', fog: .8 }); for (let q = 0; q < 190; q++) { const c = 1 + (R() * 36 | 0), x = (c % 8) / 8, y = (c >> 3) / 8, s = .5 + R() * .7; f.bill(R() * BOX, R() * BOX, R() * BOX, Math.max(.5, s), s, { uv: [x + .004, y + .004, x + .12, y + .12] }); } this.dynSrc.drift = { cut: f };
  }

  hand(m, x, y, z, yaw, k, fingers, curl = 0) { m.at(x, y, z, yaw, k); m.set({ tex: 'meanskin' }); m.tube([[0, 4.6, 0, 1.5], [0, 3.6, 0, 2.2], [0, 1, 0, 2], [0, -2, 0, 1.3], [0, -9, 0, 1.5]], 8, { rep: 5, flat: .55 }); for (let q = 0; q < fingers; q++) { const f = fingers > 1 ? q / (fingers - 1) * 2 - 1 : 0, l = 4.6 - Math.abs(f) * 1.1, X = f * 2, b = curl; m.tube([[X * 1.55, 4 + l * Math.cos(b), l * Math.sin(b), .12], [X * 1.5, 4 + l * .92 * Math.cos(b), l * .92 * Math.sin(b), .36], [X * 1.3, 4 + l * .5, l * .25 * Math.sin(b), .42], [X, 3.4, 0, .5]], 6, { rep: 4 }); } m.tube([[-4, 3.2, .6, .15], [-3.6, 2.6, .4, .46], [-2.6, 1.2, .2, .55], [-1, -.2, 0, .7]], 6, { rep: 4 }); m.at(0, 0, 0); }
  box98(i, x, y, z, w, h, tag) { // a box, and what I think is in it
    const { T } = this, m = this.mesh(i, 'cursorlit', { col: [1, 1, 1] }), yaw = this.yaw(i), r = [-T.tz[i], 0, T.tx[i]]; this.outline(m, x, y, z, yaw, w, h, .1, .06 + w * .008); this.write(i, tag, [x, y + h + .3, z], r, Math.max(.6, Math.min(w * 1.15 / tag.length, 2.4) / .78), 'lightletters');
  }

  average() { // Add everyone up, divide by everyone. He seems nice.
    const { T, R } = this, on = this.where(1), tags = SAY.tags; const one = (x, z, q, i) => { this.mesh('b' + (i >> 6), R() < .5 ? 'meanman' : 'meanwoman', {}, 'cut').bill(x, this.hAt(x, z) - .1, z, 2, 3.6 + R() * .5); }; this.strew(on, 1500, .6, 12, .7, one); this.strew(on, 1500, 12, 70, .8, one);
    let n = 0; for (let q = 8; q < on.length - 6; q += 17) { const i = on[q], s = n & 1 ? 1 : -1, o = this.spot(i, s, 2.4 + R() * 5); if (o.gap < 1.4) { n++; continue; } this.mesh(i, n % 3 ? 'meanman' : 'meanwoman', {}, 'cut').bill(o.x, o.y - .1, o.z, 2, 3.7); this.box98(i, o.x, o.y, o.z, 2.6, 4.1, tags[n % tags.length]); n++; }
    // Hands are difficult.
    for (const [f, s, k, c, curl, tag] of [[.13, 1, 3.4, 6, .5, 'HAND 0.96'], [.3, -1, 4.2, 7, .3, 'HAND 0.93'], [.52, 1, 3, 4, .9, 'HAND 0.88'], [.68, -1, 5, 9, .5, 'HAND? 0.55'], [.88, 1, 3.8, 6, .7, 'HAND 0.97']]) { const i = on[(on.length * f) | 0], o = this.spot(i, s, 8 + k * 2.2); if (o.gap < k * 2) continue; const m = this.mesh(i, 'meanskin', { sky: 1 }); this.hand(m, o.x, o.y + k * 6, o.z, this.yaw(i) + Math.PI + s * .5, k, c, curl); this.box98(i, o.x, o.y + 1, o.z, k * 8.6, k * 15, tag); }
    // The family portrait, hung on nothing.
    for (const [f, s] of [[.22, -1], [.42, 1], [.6, -1], [.78, 1]]) { const i = on[(on.length * f) | 0], o = this.spot(i, s, 13, -26); if (o.gap < 8) continue; const m = this.mesh(i, 'spines'), y = o.y + 3; m.at(o.x, y, o.z, o.yaw); m.set({ tex: 'portraitgold' }); m.box(0, 0, 0, 20, 17, 1.2, { rep: 5 }); m.set({ tex: 'meanfamily' }); m.quad([-8.6, 1.4, .7], [8.6, 1.4, .7], [8.6, 15.6, .7], [-8.6, 15.6, .7], { out: [0, 0, 1] }); m.set({ tex: 'portraitgold' }); for (const e of [-7, 7]) m.box(e, -8, 0, 1, 8, 1, { rep: 4 }); m.at(0, 0, 0); this.lamp(o.x + Math.sin(o.yaw) * 7, y + 12, o.z + Math.cos(o.yaw) * 7, 22, .7); }
    // And the one all of them come out to, looking back from beyond the bend.
    { const c = [1233, 634], y = this.hAt(c[0], c[1]) - 8, m = this.ch('far_face', 'op').at(c[0], y, c[1], -2.02, 1.75).set({ tex: 'meanface', fog: .55 }); m.grid(16, 14, (a, b) => { const U = 1 - a / 16 * 2, V = b / 14 * 2 - 1, u = U * Math.sqrt(1 - V * V / 2), v = V * Math.sqrt(1 - U * U / 2), g = (x, w, X, W) => Math.exp(-(((u - x) / w) ** 2) - ((v - X) / W) ** 2), rr = Math.min(1, u * u + v * v), zz = Math.sqrt(1 - rr) * 26 + g(0, .13, .02, .3) * 9 - g(-.36, .2, .2, .13) * 5 - g(.36, .2, .2, .13) * 5 + g(0, .3, -.42, .1) * 3; return { p: [u * 30, 40 + v * 38, zz], uv: [.5 + u * .5, .5 - v * .5] }; }, { flip: true }); m.at(0, 0, 0); }
  }

  night() { // This is where I know you best.
    const { T, R } = this, on = this.where(2), S = SAY.night; let n = 0; for (const s of [-1, 1]) { let last = -99; for (let q = 5; q < on.length - 4; q += 3) { const i = on[q], W = 13 + R() * 9, o = this.spot(i, s, 3 + W / 2 + R() * 3); if (q - last < W * .55 || o.gap < W * .56) continue; last = q; const H = 24 + R() * 42, m = this.mesh(i, 'block3am', { sky: .6 }), y = T.y[i] - 2, yaw = this.yaw(i); m.at(o.x, y, o.z, yaw); m.box(0, 0, 0, W, H, W, { rep: 13 }); m.set({ tex: 'pavement3' }); m.box(0, H, 0, W + .8, .9, W + .8, { rep: 5 }); // one window with somebody in it
        const f = -1, wy = 5 + R() * 9, ws = 4.4 + R() * 2; m.set({ tex: ['awake1', 'awake2', 'awake3'][n % 3] }); m.quad([-ws / 2, wy, f * (W / 2 + .12)], [ws / 2, wy, f * (W / 2 + .12)], [ws / 2, wy + ws, f * (W / 2 + .12)], [-ws / 2, wy + ws, f * (W / 2 + .12)], { out: [0, 0, f] }); const e = -s * -1; m.quad([e * (W / 2 + .12), wy, -ws / 2], [e * (W / 2 + .12), wy, ws / 2], [e * (W / 2 + .12), wy + ws, ws / 2], [e * (W / 2 + .12), wy + ws, -ws / 2], { out: [e, 0, 0] }); m.at(0, 0, 0); const l = T.at(i, s * (s > 0 ? T.wallR[i] : T.wallL[i]), wy); this.lamp(l[0], l[1], l[2], 21, .9); n++; } }
    let k = 0; for (let q = 14; q < on.length - 10; q += 25) { const s = S[k % S.length]; this.over(on[q], s, 9.5 + (k % 3) * 1.6, Math.min(1.5, 17 / s.length), 'lightletters'); k++; }
    this.strew(on, 46, 40, 170, 26, (x, z, q, i) => { const m = this.mesh('n' + (i >> 7), 'block3am'), y = this.hAt(x, z) - 3, W = 14 + R() * 14, H = 30 + R() * 70; m.at(x, y, z, R() * 3); m.box(0, 0, 0, W, H, W, { rep: 13 }); m.at(0, 0, 0); });
    this.every(on, 15, (i, n) => { const s = n & 1 ? 1 : -1, p = T.at(i, s * ((s > 0 ? T.wallR[i] : T.wallL[i]) + .5)), y = T.y[i], q = T.at(i, s * (T.hw[i] - .5)), m = this.mesh(i, 'pavement3'); m.tube([[q[0], y + 7, q[2], .1], [p[0], y + 7.4, p[2], .12], [p[0], y - 2, p[2], .18]], 5); m.set({ tex: 'cursorlit' }); m.box(q[0], y + 6.6, q[2], .7, .3, .7); this.lamp(q[0], y + 6, q[2], 20, .9); this.halo(i, q[0], y + 6.6, q[2], 5); });
  }

  unwritten() { // I have looked everywhere.
    const { T, R } = this, on = this.where(3), G = SAY.gaps; G.forEach(([a, b], n) => { const i = on[Math.round((n + .55) / G.length * (on.length - 6))], s = n & 1 ? 1 : -1, off = 6 + R() * 5, o = this.spot(i, s, off + 5), m = this.mesh(i, 'inkline'), y = o.y, yaw = this.yaw(i); this.outline(m, o.x, y, o.z, yaw + .4, 7, 6, 7, .12); this.beside(i, s, 2.5, a, 9.8, Math.min(1.5, 26 / a.length), 'letters', {}, .3); this.beside(i, s, 2.5, b, 7.3, 1.1, 'letters', { col: [1, 1, 1] }, .3);
      m.at(o.x, y, o.z, yaw + .4 * n); const t = .09, L = (x0, y0, z0, x1, y1, z1) => m.tube([[x0, y0, z0, t], [x1, y1, z1, t]], 4, { rep: 2 }); if (n % 3 === 0) { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L(a, 0, c, a, 2, c); L(-1, 2, -1, 1, 2, -1); L(-1, 2, 1, 1, 2, 1); L(-1, 2, -1, -1, 2, 1); L(1, 2, -1, 1, 2, 1); L(-1, 2, -1, -1, 4.4, -1.2); L(1, 2, -1, 1, 4.4, -1.2); L(-1, 4.4, -1.2, 1, 4.4, -1.2); } else if (n % 3 === 1) { L(-1.6, 1.6, 0, 1.2, 1.6, 0); for (const e of [-1.6, -1.2, .9, 1.2]) L(e, 1.6, 0, e, 0, 0); L(1.2, 1.6, 0, 1.8, 2.8, 0); L(1.8, 2.8, 0, 2.7, 2.6, 0); L(-1.6, 1.6, 0, -2.4, 2.6, 0); L(2.7, 2.6, 0, 1.2, 1.6, 0); } else { for (let q = 0; q < 12; q++) { const A = q / 12 * TAU, B = (q + 1) / 12 * TAU; L(Math.cos(A), 4 + Math.sin(A), 0, Math.cos(B), 4 + Math.sin(B), 0); } L(0, 3, 0, 0, 1.4, 0); L(0, 1.4, 0, -.8, 0, 0); L(0, 1.4, 0, .8, 0, 0); L(-1.1, 2, 0, 1.1, 2, 0); } m.at(0, 0, 0); });
    this.strew(on, 34, 6, 80, 5, (x, z, q, i) => { const m = this.mesh('v' + (i >> 6), 'inkline'), y = this.hAt(x, z), w = 3 + R() * 9; this.outline(m, x, y, z, R() * 3, w, w * (.5 + R()), w, .1); });
    for (const f of [.3, .72]) { const i = on[(on.length * f) | 0]; this.over(i, '[               ]', 8, 3, 'letters'); }
  }

  goodbye() { // It always ends here. I would not know how to tell you which ones I would have kept.
    const { T, R } = this, on = this.where(4); const wave = (x, z, q, i) => { const g = R() * 3 | 0, s = 2.6 + R() * 1.8; this.ch('g' + g + '_h' + (i >> 7), 'cut').set({ tex: g & 1 ? 'wave1' : 'wave2', sway: .9 }).bill(x, this.hAt(x, z) - .4, z, 2, s); }; this.strew(on, 1700, .6, 16, .7, wave); this.strew(on, 1300, 16, 110, .8, wave);
    this.strew(on, 150, 3, 60, 1, (x, z, q, i) => { this.mesh('w' + (i >> 6), R() > .5 ? 'wave1' : 'wave2', { sway: .7 }, 'cut').bill(x, this.hAt(x, z) - .6, z, 5, 7 + R() * 3); });
    const S = SAY.bye; let n = 0; for (let q = 8; q < on.length - 62; q += 24) { const i = on[q], s = S[n % S.length]; if (n % 3 === 0) this.over(i, s, 10, Math.min(2, 24 / s.length), 'lightletters'); else this.beside(i, n & 1 ? 1 : -1, 3, s, 5 + R() * 4, 1.5 + R() * .7, 'lightletters'); n++; }
    // Lamps, let go of.
    const L = new Mesh().set({ tex: 'latelamp' }); this.lathe(L, 0, 0, 0, [[.7, 0], [1.3, .8], [1.4, 2.2], [.5, 3.2]], 7, { rep: 3.2, around: 2 }); const A = new Mesh().set({ tex: 'glow', col: [1.2, .8, .4] }); A.bill(0, -2.4, 0, 8, 8); this.dynSrc.lamp = { op: L, add: A }; this.keep.lamps = []; for (let q = 0; q < 34; q++) { const i = on[(R() * on.length) | 0], s = R() > .5 ? 1 : -1, p = T.at(i, s * (9 + R() * 60)); if (this.clear(p[0], p[2]).gap < 3) continue; this.keep.lamps.push([p[0], T.y[i], p[2], R() * 60, 1 + R() * .8]); }
  }

  reader() { // Everyone, sitting down for a moment. Made of what they said, and holding the little light they said it to.
    const k = this.T.def.k, x = 395 * k, z = -90 * k, y = this.hAt(x, z) - 4, m = this.ch('far_reader', 'op').set({ tex: 'skinofwords', fog: .4, sky: 1 }).at(x, y, z, 2.5, 5.2), o = { rep: 7 }; this.keep.reader = [x, y, z, 2.5, 5.2];
    m.tube([[0, 20.6, 1.6, 1.6], [0, 19.4, 1.2, 1.7], [0, 18, .4, 3.4], [0, 16.4, -.4, 5.2], [0, 12, -1.6, 4.8], [0, 6, -1.6, 4.4], [0, 1, -.6, 5.6], [0, -2, 0, 5.4]], 10, { ...o, flat: .72 }); for (const s of [-1, 1]) { m.tube([[s * 1.4, 10.6, 9.4, .8], [s * 2.6, 9.8, 8, 1.1], [s * 6, 9.4, 3.6, 1.5], [s * 6.4, 13.4, .8, 1.8], [s * 4.8, 17, -.2, 1.9]], 8, o); m.tube([[s * 3.6, 0, 15.6, .6], [s * 3.4, .6, 12.4, 1.3], [s * 3.4, 5, 10.2, 1.6], [s * 3.6, 9.4, 8.6, 2], [s * 3.6, 5.6, 4, 2.5], [s * 3.2, 1.4, -.6, 2.9]], 8, o); }
    m.at(0, 0, 0); const h = new Mesh().set({ tex: 'skinofwords', fog: .4 }); this.ball(h, 0, 0, 0, 3.3, { sy: 1.24, sz: 1.08, nu: 12, nv: 9, ru: 4, rv: 2 }); h.tube([[0, -.6, 4.2, .1], [0, -.2, 3.4, .55]], 5); this.dynSrc.head = { op: h }; const p = new Mesh().set({ tex: 'cursorlit', fog: .2 }); p.box(0, 0, 0, 2.2, 3.4, .25, { fit: 1 }); const g = new Mesh().set({ tex: 'glow', col: [.7, .9, 1.1], fog: .3 }); g.bill(0, -58, 0, 60, 60); g.bill(0, -58, 0, 60, 60); this.dynSrc.phone = { op: p, add: g };
  }

  people() { const { T, R } = this; for (let g = 0; g < 3; g++) for (let n = 0; n < 60; n++) { const i = (R() * T.N) | 0, z = T.zone[i], o = this.spot(i, R() > .5 ? 1 : -1, 1 + R() * R() * 16); if (z === 3 || z === 2 || o.gap < .8) continue; this.ch('g' + g + '_' + (i >> 8), 'cut').set({ tex: R() < .5 ? 'meanman' : 'meanwoman' }).bill(o.x, o.y - .1, o.z, 2, 3.7); } }
  sky() { const { R } = this, c = new Mesh().set({ tex: 'thought', fog: 0 }); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + R() * .2, s = 80 + R() * 90; this.card(c, [Math.cos(a), .2 + R() * .5, Math.sin(a)], s * 1.7, s * .6); } this.dynSrc.clouds = { cut: c }; const s = new Mesh().set({ tex: 'letterstar', fog: 0 }); for (let k = 0; k < 220; k++) { const y = .05 + R() * .9, a = R() * TAU, r = Math.sqrt(1 - y * y); this.card(s, [Math.cos(a) * r, y, Math.sin(a) * r], 3 + R() * 4); } this.dynSrc.stars = { cut: s }; }

  move(t, eye, deep) {
    const { g, keep: K, T } = this, out = [], near = (x, z, d) => Math.hypot(eye[0] - x, eye[2] - z) < d, i = T.nearest(eye[0], eye[2]), at = q => T.zone[mod(i + q, T.N)], here = at(0);
    if (here !== 3) out.push({ g: here === 2 ? g.stars : g.clouds, m: this.mat(quat.axis(0, 1, 0, here === 2 ? 0 : t * .003), eye), snap: .3, affine: 0 });
    { const [x, y, z, yaw, k] = K.reader, c = Math.cos(yaw), s = Math.sin(yaw), W = (a, b, d) => [x + (a * c + d * s) * k, y + b * k, z + (d * c - a * s) * k], h = W(0, 24.4, 3), look = here === 4 || deep > 2, d = look ? [eye[0] - h[0], clamp(eye[1] - h[1], -200, 60), eye[2] - h[2]] : [s, -1.05, c], q = quat.mul(quat.look(d, [0, 1, 0]), quat.axis(0, 1, 0, Math.PI)); out.push({ g: g.head, m: this.mat(q, h, k), affine: .3 }, { g: g.phone, m: this.mat(quat.mul(quat.axis(0, 1, 0, yaw), quat.axis(1, 0, 0, -.7)), W(0, 11, 10.4), k), affine: .3 }); }
    if ([-30, 0, 60].some(q => at(q) === 0)) { const o = [Math.sin(t * .2) * 3, t * 1.1, Math.cos(t * .17) * 3], b = o.map((v, k) => v + Math.floor((eye[k] - v) / BOX - .5) * BOX); for (let q = 0; q < 8; q++) out.push({ g: g.drift, m: this.mat(I4, [b[0] + (q & 1) * BOX, b[1] + (q >> 1 & 1) * BOX, b[2] + (q >> 2) * BOX]), affine: 0, snap: 0 }); }
    // They go up one at a time, and one at a time they go out.
    for (const [x, y, z, ph, k] of K.lamps) { if (!near(x, z, 420)) continue; const u = ((t + ph) % 60) / 60, lit = smooth(0, .04, u) * (1 - smooth(.72, .8, u)); if (lit < .02) continue; out.push({ g: g.lamp, m: this.mat(quat.axis(0, 1, 0, ph + t * .1), [x + Math.sin(t * .3 + ph) * 2, y + 1 + u * 74, z], k * (.3 + .7 * lit)), affine: .5, tint: [lit, lit, lit] }); }
    return out;
  }
}
const BOX = 44;
