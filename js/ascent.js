// THE LONG WAY UP. One lantern at the bottom of a dark valley, then two, then everybody.
// A lake that shows you yourself and means it kindly, a garden people and machines keep together,
// a climb, and a view. The seed beside the start line is the tree at the end.
import { Realm, Mesh, clamp, lerp, mod, smooth, rng, noise, TAU, quat, I4 } from './realm.js';

export const ASCENT = {
  id: 'ascent', name: 'THE LONG WAY UP', laps: 1, k: 1.06, marshal: 'gentlebot', smoothY: 46, smoothXZ: 16, bank: .1, blend: 26, sync: true,
  // x, z, y, half-width, zone
  ctrl: [
    [0, 0, 0, 7, 0], [90, 0, 0, 7, 0], [180, -10, 1, 7, 0], [265, -48, 2, 7, 0], [345, -55, 3, 7, 0], [415, -15, 4, 7, 0], [490, 12, 5, 7, 0], [565, -20, 6, 7, 0], [640, -42, 8, 7, 0],
    [712, -20, 9.5, 7, 1], [765, 40, 11, 7, 1], [772, 115, 13, 7, 1], [732, 180, 14.5, 7, 1], [745, 250, 16, 7, 1], [812, 300, 17.5, 7, 1], [862, 365, 19, 7, 1], [852, 440, 20, 7, 1], [805, 505, 20.5, 7, 1],
    [752, 565, 20.5, 7.5, 2], [690, 628, 20.5, 7.5, 2], [620, 675, 20.5, 7.5, 2], [535, 690, 20.5, 7.5, 2], [450, 705, 20.5, 7.5, 2], [370, 745, 20.5, 7.5, 2], [290, 790, 21, 7.5, 2],
    [212, 832, 22, 7, 3], [130, 842, 23.5, 7, 3], [66, 800, 25, 7, 3], [36, 730, 26.5, 7, 3], [-20, 682, 28, 7, 3], [-92, 655, 29.5, 7, 3], [-145, 600, 31, 7, 3], [-140, 530, 32, 7, 3], [-80, 488, 33, 7, 3],
    [0, 480, 36, 6.5, 4], [90, 492, 42, 6.5, 4], [170, 498, 46.5, 6.5, 4], [206, 474, 49, 6.5, 4], [188, 443, 51.5, 6.5, 4], [130, 436, 55, 6.5, 4], [82, 424, 58, 6.5, 4], [62, 396, 60.5, 6.5, 4], [84, 369, 63.5, 6.5, 4], [140, 366, 69, 6.5, 4], [206, 366, 76, 6.5, 4], [246, 344, 79, 6.5, 4], [242, 304, 81, 6.5, 4],
    [205, 278, 82, 8, 5], [145, 281, 82, 8, 5], [80, 294, 81, 8, 5], [15, 303, 78, 8, 5],
    [-46, 309, 73, 8, 5], [-92, 311, 66, 8, 5], [-135, 306, 59.5, 8, 5], [-177,291,51.5,8,5], [-215,252,43,8,5], [-236,197,34.5,8,5], [-233,134,26,8,5], [-204,73,17.5,7.5,6], [-151,25,9.5,7.5,6], [-80, 0, 0, 7, 0],
  ],
  zones: [{ name: 'BEFORE THE LIGHT', verge: 5, mu: .6, roll: .06 }, { name: 'THE RIVER OF LANTERNS', verge: 5, mu: .6, roll: .06 }, { name: 'THE MIRROR LAKE', grip: 1.12, verge: 2.5, hard: 1 }, { name: 'THE GARDEN WE MADE', grip: 1.14, verge: 5, mu: .62, roll: .06 }, { name: 'THE ASCENT', grip: 1.16, verge: 3.5, mu: .62, roll: .06 }, { name: 'EVERYONE, EVERYWHERE', grip: 1.16, verge: 3, hard: 1 }, { name: 'HOME, IN THE MORNING', grip: 1.14, verge: 5, mu: .62, roll: .06 }],
  looks: [
    { zen: '081028', mid: '1c2c54', fog: '34446c', fogS: '6c6c90', sunC: '8098d0', amb: '46548c', gnd: '242e48', lamp: 'ffc070', sk: .5, dir: [-.4, .6, .3], near: 30, far: 380, halo: 1, stars: .95 },
    { zen: '101c48', mid: '3c4478', fog: '685c84', fogS: 'b08890', sunC: 'a0a0d0', amb: '706c9c', gnd: '484460', lamp: 'ffc068', sk: .5, dir: [-.4, .6, .3], near: 45, far: 460, halo: 1, stars: .75 },
    { zen: '20307c', mid: '7868a8', fog: 'b890b0', fogS: 'f0b8a8', sunC: 'd0c0e8', amb: '8c88b8', gnd: '605c88', lamp: 'ffe0a0', sk: .5, dir: [-.6, .4, -.3], near: 120, far: 900, halo: .8, stars: .5 },
    { zen: '3c74b4', mid: 'd89c98', fog: 'd8a894', fogS: 'f0c090', sunC: 'ffe4b0', amb: '80809c', gnd: '686450', lamp: 'ffe0a0', sk: .5, dir: [-.7, .4, -.4], near: 90, far: 760, halo: .5 },
    { zen: '3c78c0', mid: 'd8a89c', fog: 'dcb09c', fogS: 'f4c898', sunC: 'fff0c8', amb: '8480a0', gnd: '706864', lamp: 'ffe8b0', sk: .52, dir: [-.7, .4, -.4], near: 60, far: 620, halo: .5 },
    { zen: '2864b8', mid: 'dc9c94', fog: 'e0a890', fogS: 'f8cc94', sunC: 'ffe8c0', amb: '78708c', gnd: '705c68', lamp: 'ffe0a0', sk: .36, dir: [-.8, .3, -.2], near: 120, far: 1100, halo: .5 },
    { zen: '3484d8', mid: 'a8ccdc', fog: 'dcc8ac', fogS: 'f4d8a8', sunC: 'fff4d4', amb: '8c90a4', gnd: '747c58', lamp: 'fff0c0', sk: .62, dir: [-.7, .5, -.3], near: 110, far: 900, halo: .4 },
  ],
  tour: [[[1240, 0, 3], [1280, 0, 5]], [[2560, 0, 6], [2600, 0, 12]]],
};

const TYPE = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!'";
const KIND = [
  ['IT IS ONLY|DARK', 'YOU BROUGHT|A LIGHT'],
  ['ROOM FOR|ONE MORE', 'WE WERE HOPING|YOU WOULD COME'],
  ['HELLO, YOU', 'THERE IS NOTHING|TO FORGIVE', 'I AM SO GLAD|YOU ARE HERE'],
  ['TEACH ME THE|FLOWER NAMES', 'WE FIXED|THE SEA', 'NOBODY WAS|HUNGRY TODAY', 'I SAVED YOU|THE SUNNY SEAT'],
  ['LOOK HOW FAR|YOU CAME', 'REST IF YOU|NEED TO', 'ONE MORE|BEND'],
  [], ['GOOD MORNING'],
];
const WATER = 18.9;

export class Ascent extends Realm {
  constructor(T) { super(T, 1111); }
  build() {
    const S = { road: 'dawntar', verge: 'dawnheath', rep: 6, vrep: 5, wall: 'fieldstone', wallH: .8, wrep: 3, drop: 3, slope: 5, line: [1, .96, .85], kerb: 'petalkerb' };
    this.lay([S, { ...S, road: 'lanterntar', verge: 'riverbank', wallH: .45 }, { ...S, road: 'causeway', rep: 5, verge: 'causeway', vrep: 5, wall: 'causerail', wallH: .6, slope: 0, drop: 5, side: 'causerail', line: [1.3, 1.2, .9] }, { ...S, road: 'garth', rep: 4, verge: 'wildmeadow', wall: 'lavenderhedge', cut: 0, wallH: 1.1, side: 'wildmeadow' }, { ...S, road: 'pilgrimslab', rep: 5, verge: 'alpinegrass', wall: 'drystone', wallH: .9, side: 'alpinerock' }, { ...S, road: 'sunlane', verge: 'sunverge', wall: 'sunrail', bright: 1, wallH: .7, slope: 0, drop: 1.6, side: 'sunrail', under: 1, line: [1.8, 1.7, 1.3] }, { ...S, road: 'homelane', verge: 'sunmeadow' }]);
    const Z = this.T.zone, a = Z.indexOf(2), b = Z.lastIndexOf(2);
    this.land({ c: 12, margin: 330, amp: [26, 9, 30, 9, 24, 10, 12], low: [.9, 1.5, 1, .9, 1.2, 1.5, .9], tint: Array(7).fill([1, 1, 1]), rep: 2, over: i => Z[i] === 5, tex: (z, sl) => z === 4 && sl > 7 ? 'alpinerock' : ['dawnheath', 'riverbank', 'riverbank', 'wildmeadow', 'alpinegrass', 'sunmeadow', 'sunmeadow'][z],
      // The lake lies all round the causeway, and has a shore.
      shape: (x, z, h, d, i) => { if (Z[i] !== 2) return h; const k = smooth(a + 4, a + 34, i) * (1 - smooth(b - 34, b - 4, i)) * (1 - smooth(170, 260, d)); return lerp(d > 20 ? Math.max(h, WATER + .8) : h, 12, k); } });
    this.arrows('kindarrow', 1.7, .013); this.valley(); this.river(); this.lake(); this.garden(); this.climb(); this.summit(); this.morning(); this.words(); this.sky(); this.bake(); return this.clean();
  }
  spot(i, s, off) { const { T } = this, j = mod(Math.round(i), T.N), w = s > 0 ? T.wallR[j] : T.wallL[j], p = T.at(j, s * (w + off)); return { i: j, x: p[0], z: p[2], y: this.hAt(p[0], p[2]), yaw: this.yaw(j), gap: this.clear(p[0], p[2]).gap }; }
  // How far through a place: 0 at its first sample, 1 at its last. The valley's last stretch is left out.
  part(z, f) { const on = this.where(z), N = this.T.N, a = z === 0 ? on.filter(i => i < N / 2) : on; return a[clamp(Math.round(f * (a.length - 1)), 0, a.length - 1)]; }
  who(id, tex, x, y, z, h) { this.ch(id, 'cut').set({ tex }).bill(x, y - .08, z, h, h); }
  lantern(id, x, y, z, k, r = 16, v = .7) { const m = this.ch(id, 'op').set({ tex: 'paperglow' }); this.ball(m, x, y, z, k, { nu: 7, nv: 5, sy: 1.25 }); this.lamp(x, y, z, r, v); const h = this.ch(id, 'add').set({ tex: 'glow', fog: 1 }); h.bill(x, y - k * 3, z, k * 6, k * 6); }

  // --- before the light ---
  valley() {
    const { T, R } = this, on = this.where(0).filter(i => i < T.N / 2); this.strew(on, 170, 3, 110, 3, (x, z, q, i) => { const y = this.hAt(x, z), h = 1.5 + R() * R() * 8, w = .8 + h * .25, m = this.mesh('f' + (i >> 6), 'fieldstone'), v = m.n; this.lathe(m, x, y - .6, z, [[w, 0], [w * .9, h * .6], [w * .55, h], [.1, h * 1.08]], 6, { rep: 3 }); this.lean(m, v, [x, y, z], quat.axis(1, 0, R(), (R() - .5) * .3)); });
    this.strew([...on, ...this.where(1)], 260, 9, 170, 8, (x, z, q, i) => this.ch('f' + (i >> 6), 'cut').set({ tex: 'windpine' }).cross(x, this.hAt(x, z) - .5, z, 8, 13 + R() * 9, R() * 3));
    // Somebody planted this the evening before, and left a lantern so it would not be lonely.
    const s = this.spot(24, -1, 2.4), m = this.mesh(s.i, 'fruitwood'); m.tube([[s.x + .1, s.y + 1.7, s.z, .03], [s.x, s.y - .2, s.z, .07]], 4); this.ch(s.i, 'cut').set({ tex: 'greatleaf' }).cross(s.x + .1, s.y + 1.1, s.z, 1.1, 1.1, .4); this.lantern(s.i, s.x + 1, s.y + .7, s.z + .3, .4, 15, .9); this.sapling = [s.x, s.y, s.z];
    // One light, a long way ahead. Then a person under it.
    for (const [f, sd, k] of [[.34, 1, 0], [.62, -1, 1], [.8, 1, 2], [.93, -1, 0]]) { const o = this.spot(this.part(0, f), sd, 1.3); this.who(o.i, ['bearerone', 'bearertwo', 'bearerthree'][k], o.x, T.y[o.i] - .4, o.z, 3.3); this.lamp(o.x, o.y + 2, o.z, 24, .9); this.halo(o.i, o.x, o.y + 1.7, o.z, 6); }
  }

  // --- the river of lanterns ---
  river() {
    const { T, R } = this, on = this.where(1), K = this.keep, y = i => T.y[mod(i, T.N)] - .95; for (let i = on[0] - 30; i < on.at(-1); i += 3) { const j = i + 3, W = q => T.wallL[mod(q, T.N)], a = d => { const p = T.at(i, -(W(i) + d)); return [p[0], y(i), p[2]]; }, b = d => { const p = T.at(j, -(W(j) + d)); return [p[0], y(j), p[2]]; }; this.mesh(mod(i, T.N), 'nightriver').quad(a(2.6), a(25), b(25), b(2.6), { out: [0, 1, 0], uv: [0, i / 5, 2.4, j / 5] }); }
    // They come down to the road in ones and twos, and then they do not stop coming.
    for (let q = 4; q < on.length - 2; q += 2) { const f = q / on.length, n = f < .25 ? .1 : f < .5 ? .3 : f < .75 ? .6 : .95; for (const s of [-1, 1]) if (R() < n) { const o = this.spot(on[q], s, .7 + R() * 2.2); if (o.gap < .5) continue; const k = (R() * 3) | 0; this.who('p' + (o.i >> 6), ['bearerone', 'bearertwo', 'bearerthree'][k], o.x, T.y[o.i] - .4, o.z, 2.9 + R() * .5); if (R() < .4) this.lamp(o.x, o.y + 2, o.z, 13, .5); } }
    for (let k = 0; k < 90; k++) { const f = Math.sqrt(R()), i = on[(f * (on.length - 1)) | 0], p = T.at(i, -(T.wallL[i] + 6 + R() * 16)); this.lantern('p' + (i >> 6), p[0], y(i) + .5, p[2], .55 + R() * .3, 11, .5); }
    // A string of lanterns over the road for each voice that joins.
    for (const f of [.25, .5, .75, .98]) { const i = this.part(1, f), w = Math.max(T.wallL[i], T.wallR[i]) + 1.2, m = this.mesh(i, 'willowbark'); for (const s of [-1, 1]) { const p = T.at(i, s * w); m.tube([[p[0], p[1] + 9, p[2], .16], [p[0], p[1] - 3, p[2], .26]], 6, { rep: 3 }); } let last; for (let k = 0; k <= 10; k++) { const a = k / 10, p = T.at(i, lerp(-w, w, a), 8.8 - Math.sin(a * Math.PI) * 2.2); if (last) m.tube([[...last, .05], [...p, .05]], 3); last = p; if (k % 2) this.lantern(i, p[0], p[1] - .8, p[2], .6, 20, .55); } }
    this.strew(on, 60, 3, 46, 5.5, (x, z, q, i) => { const Y = this.hAt(x, z), h = 9 + R() * 5; this.mesh('p' + (i >> 6), 'willowbark').tube([[x + .6, Y + h * .7, z, .3], [x, Y - .5, z, .7]], 6, { rep: 3 }); this.ch('p' + (i >> 6), 'cut').set({ tex: 'willowfall', sway: .25 }).cross(x + .6, Y + 1, z, h * 1.25, h, R() * 3); });
    // And the ones that have been let go.
    for (let g = 0; g < 3; g++) { const c = new Mesh().set({ tex: 'paperglow', fog: .5 }); for (let k = 0; k < 34; k++) { const a = R() * TAU, r = 14 + Math.sqrt(R()) * 95; this.ball(c, Math.cos(a) * r, R() * 60, Math.sin(a) * r, .8 + R() * .5, { nu: 5, nv: 3, sy: 1.3 }); } this.dynSrc['sky' + g] = { op: c }; } K.sky = [[1, .3, 14], [1, .55, 10], [1, .75, 12], [1, .95, 9], [2, .25, 24], [5, .2, 10], [5, .5, 16], [5, .75, 22], [6, .5, 26]].map(([z, f, h], k) => { const i = this.part(z, f), p = T.at(i, k & 1 ? 30 : -30, h); return [...p, k % 3, i]; });
  }

  // --- the lake ---
  lake() {
    const { T, R } = this, on = this.where(2), xs = on.map(i => T.x[i]), zs = on.map(i => T.z[i]), c = 24; for (let x = Math.min(...xs) - 270; x < Math.max(...xs) + 270; x += c) for (let z = Math.min(...zs) - 270; z < Math.max(...zs) + 270; z += c) { let low = 0; for (const [a, b] of [[0, 0], [c, 0], [0, c], [c, c], [c / 2, c / 2]]) if (T.zone[T.nearest(x + a, z + b)] === 2 && this.hAt(x + a, z + b) < WATER) low = 1; if (low) this.mesh('w' + ((x / 200) | 0) + '_' + ((z / 200) | 0), 'stillwater').quad([x, WATER, z], [x + c, WATER, z], [x + c, WATER, z + c], [x, WATER, z + c], { out: [0, 1, 0], uv: [0, 0, 2, 2] }); }
    const inLake = (x, z) => T.zone[T.nearest(x, z)] === 2 && this.hAt(x, z) < WATER - 1; this.strew(on, 330, 1, 90, .8, (x, z, q, i) => { if (!inLake(x, z)) return; const k = 1.6 + R() * 1.8; this.ch('l' + (i >> 6), 'cut').set({ tex: 'lotuspink' }).bill(x, WATER - k * .14, z, k, k); if (R() < .2) this.lamp(x, WATER + 1, z, 9, .5); });
    this.every(on, 18, (i, k) => { for (const s of [-1, 1]) { const p = T.at(i, s * ((s > 0 ? T.wallR[i] : T.wallL[i]) + .15), .6); this.lantern(i, p[0], p[1] + .5, p[2], .42, 15, .6); } });
    // Someone very large, made of the same stars, holding someone small. They have the same face.
    const e = [T.x[on[0]] + (T.x[on.at(-1)] - T.x[on[0]]) * .72, T.z[on[0]] + (T.z[on.at(-1)] - T.z[on[0]]) * 1.45], m = new Mesh().set({ tex: 'embrace', fog: .3 }); m.quad([75, 0, 0], [-75, 0, 0], [-75, 150, 0], [75, 150, 0], { two: true }); this.dynSrc.embrace = { cut: m }; const r = new Mesh().set({ tex: 'embrace', fog: .45, col: [.5, .5, .62] }); r.quad([75, .1, 0], [-75, .1, 0], [-62, .1, 120], [62, .1, 120], { two: true, uv: [0, 1, 1, 0] }); this.dynSrc.echo = { cut: r }; this.keep.embrace = [e[0], WATER, e[1]];
    for (const k of ['youngone', 'youngtwo']) { const m = new Mesh().set({ tex: k, fog: .3 }); m.quad([1.5, 0, 0], [-1.5, 0, 0], [-1.5, 3, 0], [1.5, 3, 0], { two: true }); this.dynSrc[k] = { cut: m }; }
    this.keep.run = [this.part(2, .16), this.part(2, .9)];
    const st = new Mesh().set({ tex: 'kindstar', fog: .4 }); for (let k = 0; k < 70; k++) { const a = R() * TAU, d = 12 + R() * 90, s = .7 + R() * 1.2; st.bill(Math.cos(a) * d, R() * 50, Math.sin(a) * d, s, s); } this.dynSrc.rise = { cut: st };
  }

  // --- the garden we made ---
  house(m, k) { m.set({ tex: 'claywall' }); m.tube([[0, 4.4, 0, 4.4], [0, 0, 0, 4.8]], 9, { rep: 4.6 }); m.set({ tex: 'sodroof' }); this.lathe(m, 0, 4.2, 0, [[5.6, 0], [4.6, 1.8], [2.4, 3.2], [.1, 3.7]], 9, { rep: 3 }); if (k % 2) { m.set({ tex: 'claywall' }); m.tube([[5.4, 2.8, 0, 2.7], [5.4, 0, 0, 3]], 8, { rep: 3 }); m.set({ tex: 'sodroof' }); this.lathe(m, 5.4, 2.7, 0, [[3.5, 0], [2.6, 1.4], [.1, 2.3]], 8, { rep: 3 }); } m.set({ tex: 'sunpanel' }); m.quad([-2.4, 6.7, -3.6], [2.4, 6.7, -3.6], [1.8, 8, -1.2], [-1.8, 8, -1.2], { two: true, uv: [0, 0, 1, .5] }); }
  tree(id, x, y, z, k) { const { R } = this; this.ch(id, 'op').set({ tex: 'fruitwood' }).tube([[x + .3 * k, y + 3.4 * k, z, .16 * k], [x, y - .4, z, .32 * k]], 5, { rep: 2 }); const c = this.ch(id, 'cut').set({ tex: 'fruitleaf' }); c.cross(x + .3 * k, y + 1.8 * k, z, 5 * k, 4.6 * k, R() * 3); c.bill(x + .3 * k, y + 2.1 * k, z, 4.4 * k, 4 * k); }
  garden() {
    const { T, R } = this, on = this.where(3); for (let q = 10, k = 0; q < on.length - 4; q += 19, k++) { const s = k % 3 ? 1 : -1, o = this.spot(on[q], s, 11 + R() * 12); if (o.gap < 9) continue; const yaw = Math.atan2(o.x - T.x[o.i], o.z - T.z[o.i]), m = this.mesh(o.i, 'claywall').at(o.x, o.y - .3, o.z, yaw); this.house(m, k); m.at(0, 0, 0); const c = this.ch(o.i, 'cut').set({ tex: 'gardendoor' }).at(o.x, o.y - .3, o.z, yaw); c.quad([1.2, 0, -4.86], [-1.2, 0, -4.86], [-1.2, 3, -4.7], [1.2, 3, -4.7], { two: true }); c.at(0, 0, 0); this.lamp(o.x, o.y + 3, o.z, 18, .4); }
    this.strew(on, 230, 4, 100, 4, (x, z, q, i) => this.tree('o' + (i >> 6), x, this.hAt(x, z), z, 1 + R() * .7));
    for (const f of [.16, .38, .58, .8]) for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) { const i = this.part(3, f) + k * 2, a = this.spot(i, s, 5 + r * 3.4), b = this.spot(i + 2, s, 5 + r * 3.4); if (a.gap < 4 || b.gap < 4) continue; this.mesh('o' + (i >> 6), 'lavenderhedge').quad([a.x, a.y - .2, a.z], [b.x, b.y - .2, b.z], [b.x, b.y + 1.1, b.z], [a.x, a.y + 1.1, a.z], { two: true }); }
    // Always in company. It is not always clear who is teaching whom.
    const G = ['growerone', 'growertwo', 'growerthree']; for (let k = 0; k < 74; k++) { const o = this.spot(on[(R() * on.length) | 0], R() > .5 ? 1 : -1, 1 + R() * R() * 16); if (o.gap < .9) continue; const a = R() * TAU, x = o.x + Math.cos(a) * 2, z = o.z + Math.sin(a) * 2; this.who('o' + (o.i >> 6), G[k % 3], o.x, o.y, o.z, 3); if (this.clear(x, z).gap > .8) this.who('o' + (o.i >> 6), k % 4 ? 'gentlebot' : G[(k + 1) % 3], x, this.hAt(x, z), z, k % 4 ? 2.8 : 3); }
    this.keep.mills = []; for (const [f, s, d] of [[.12, -1, 60], [.3, 1, 75], [.5, -1, 90], [.66, 1, 60], [.85, -1, 80]]) { const o = this.spot(this.part(3, f), s, d); if (o.gap < 30) continue; this.mesh('far_mill' + f, 'millwhite', { fog: .8 }).tube([[o.x, o.y + 42, o.z, .8], [o.x, o.y - 2, o.z, 1.8]], 7, { rep: 6 }); this.keep.mills.push([o.x, o.y + 42, o.z, R() * TAU]); } const b = new Mesh().set({ tex: 'millwhite', fog: .8 }); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, c = Math.cos(a), n = Math.sin(a); b.quad([-n * 1.1, c * 1.1, -1.6], [n * 1.1, -c * 1.1, -1.6], [c * 19 + n * .3, n * 19 - c * .3, -1.6], [c * 19 - n * .3, n * 19 + c * .3, -1.6], { two: true }); } this.ball(b, 0, 0, -1, 1.4, { nu: 6, nv: 4 }); this.dynSrc.blades = { op: b };
    this.giant();
  }
  // The biggest one there is. It has been asked to hold the seedling very carefully, and it is.
  giant() { const o = this.spot(this.part(3, .47), 1, 34), yaw = Math.atan2(o.x - this.T.x[o.i - 40], o.z - this.T.z[o.i - 40]), m = this.mesh('far_giant', 'millwhite', { fog: .7 }).at(o.x, o.y - 1, o.z, yaw), face = [20.5 / 64, 11.5 / 64, 43.5 / 64, 23.5 / 64]; m.box(0, 5, 0, 17, 15, 11, { rep: 8, top: .84, bottom: 1 }); m.box(0, 22, 0, 15, 11, 11, { rep: 8, bottom: 1 }); m.tube([[0, 22.4, 0, 2.6], [0, 19.6, 0, 3]], 8); m.set({ tex: 'gentlebot' }); m.quad([6.4, 23.4, -5.6], [-6.4, 23.4, -5.6], [-6.4, 31.6, -5.6], [6.4, 31.6, -5.6], { out: [0, 0, -1], uv: face }); m.set({ tex: 'risingsun' }); this.ball(m, 0, 13, -4.8, 2, { nu: 8, nv: 6 }); this.ball(m, 0, 37, 0, 1.2, { nu: 6, nv: 4 }); m.set({ tex: 'millwhite' }); m.tube([[0, 36.6, 0, .2], [0, 33, 0, .3]], 4); for (const s of [-1, 1]) { this.ball(m, s * 9.4, 17, 0, 2.8, { nu: 8, nv: 6 }); m.tube([[s * 2.4, 9.4, -15, 1.4], [s * 9.4, 8, -9, 1.8], [s * 10.4, 16, 0, 2.1]], 7, { rep: 4 }); m.box(s * 2, 9, -16.4, 3.8, 1, 4.6, { rep: 4, bottom: 1 }); m.box(s * 5.4, 0, -6, 5.4, 5.2, 17, { rep: 6 }); } m.set({ tex: 'fruitwood' }); this.lathe(m, 0, 10, -16.4, [[1.2, 0], [1.9, 1.7]], 8); m.tube([[.2, 14.6, -16.4, .12], [0, 11, -16.4, .25]], 5); m.at(0, 0, 0); const c = this.ch('far_giant', 'cut').set({ tex: 'greatleaf', fog: .7 }), S = Math.sin(yaw), C = Math.cos(yaw), hx = o.x - 16.4 * S, hz = o.z - 16.4 * C; c.cross(hx, o.y + 12.4, hz, 4.6, 4.6, yaw + .7); this.lamp(hx, o.y + 13, hz, 26, .9); this.halo('far_giant', hx, o.y + 13.6, hz, 11);
    for (const [x, y, z, t] of [[-4, 32, -2, 0], [1.5, 32, -3.5, 1], [5, 32, 1, 2]]) this.who('far_giant', ['growerone', 'growerthree', 'growertwo'][t], o.x + x * C + z * S, o.y + y, o.z + z * C - x * S, 3); }

  // --- the ascent ---
  flags(id, a, b, sag) { const c = this.ch(id, 'cut').set({ tex: 'ropeflags', sway: .3 }), n = 8; let p = null; for (let k = 0; k <= n; k++) { const f = k / n, q = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - Math.sin(f * Math.PI) * sag, lerp(a[2], b[2], f)]; if (p) c.quad([p[0], p[1] - 1.5, p[2]], [q[0], q[1] - 1.5, q[2]], [q[0], q[1], q[2]], [p[0], p[1], p[2]], { two: true, uv: [k / 2, 0, (k + 1) / 2, 1] }); p = q; } }
  climb() {
    const { T, R } = this, on = this.where(4); this.every(on, 24, (i, k) => { const w = Math.max(T.wallL[i], T.wallR[i]) + 1.3, a = T.at(i, -w, 9), b = T.at(mod(i + 8, T.N), w, 9), m = this.mesh(i, 'fruitwood'); for (const p of [a, b]) m.tube([[p[0], p[1] + .2, p[2], .12], [p[0], p[1] - 13, p[2], .22]], 5, { rep: 3 }); this.flags(i, a, b, 1.6); });
    this.strew(on, 190, 2.5, 130, 4, (x, z, q, i) => this.ch('u' + (i >> 6), 'cut').set({ tex: 'windpine' }).cross(x, this.hAt(x, z) - .4, z, 6.5, 9 + R() * 6, R() * 3)); this.strew(on, 90, 1.6, 60, 1.8, (x, z, q, i) => { let y = this.hAt(x, z) - .3, w = .7 + R() * .8; const m = this.mesh('u' + (i >> 6), 'drystone'); for (let k = 0; k < 5; k++) { this.ball(m, x + (R() - .5) * .2, y + w * .5, z, w, { nu: 6, nv: 4, sy: .55 }); y += w * .95; w *= .76; } });
    // Everyone from further down is walking up as well. The machines take the heavy bags.
    const W = ['growerone', 'gentlebot', 'growertwo', 'bearerone', 'growerthree', 'gentlebot', 'bearerthree', 'bearertwo']; for (let q = 2, k = 0; q < on.length; q += 5, k++) { const o = this.spot(on[q], k & 1 ? 1 : -1, .7 + R() * 1.5); if (o.gap < .5) continue; this.who('u' + (o.i >> 6), W[(R() * 8) | 0], o.x, Math.max(o.y, T.y[o.i] - .4), o.z, 2.8); }
    const c = (id, x, y, z, w) => this.ch(id, 'cut').set({ tex: 'mistbank', fog: .6 }).bill(x, y, z, w, w * .42); for (let k = 0; k < 46; k++) { const i = on[(R() * on.length) | 0], s = R() > .5 ? 1 : -1, p = T.at(i, s * (55 + R() * 130)); if (this.clear(p[0], p[2]).gap < 34) continue; c('z_mist', p[0], 40 + R() * 22, p[2], 40 + R() * 34); }
    for (const [k, tex] of [['up', 'craneup'], ['down', 'cranedown']]) { const m = new Mesh().set({ tex, fog: .5 }); for (let q = 0; q < 9; q++) { const a = Math.abs(q - 4), x = (q - 4) * 6, z = a * 4.5; m.quad([x - 3, a * .5, z - 3], [x + 3, a * .5, z - 3], [x + 3, a * .5 + 1.4, z + 3], [x - 3, a * .5 + 1.4, z + 3], { two: true }); } this.dynSrc['crane' + k] = { cut: m }; }
    this.keep.cranes = [[4, .2, 26, 70], [4, .7, 22, 60], [5, .3, 14, 90], [5, .6, 22, 80], [3, .5, 44, 100]].map(([z, f, h, r]) => { const i = this.part(z, f); return [T.x[i], T.y[i] + h, T.z[i], r, i]; });
  }

  // --- everyone, everywhere ---
  summit() {
    const { T, R } = this, on = this.where(5), k = T.def.k, C = [-80 * k, 200 * k], base = this.hAt(...C); // hand in hand down both sides, the whole way
    for (let q = 0; q < on.length; q += 2) for (const s of [-1, 1]) { const i = on[q], j = i + 2, d = n => s * ((s > 0 ? T.wallR[mod(n, T.N)] : T.wallL[mod(n, T.N)]) + .9), a = T.at(i, d(i), .1), b = T.at(j, d(j), .1), u = i * T.ds / 4.6, v = j * T.ds / 4.6, f = T.at(i, s * (Math.abs(d(i)) + 1), .1), g = T.at(j, s * (Math.abs(d(j)) + 1), .1), e = T.at(i, d(i) - s * .7, .1), h = T.at(j, d(j) - s * .7, .1), up = p => [p[0], p[1] + 3.1, p[2]]; this.mesh(i, 'handinhand', { fog: .6 }, 'cut').quad(a, b, up(b), up(a), { two: true, uv: [u, 0, v, 1] }); this.mesh(i, 'sunverge').quad(e, f, g, h, { out: [0, 1, 0] }); }
    // The tree.
    const [cx, cz] = C, m = this.ch('z_tree', 'op').set({ tex: 'greatbark', fog: .55 }), P = []; for (let q = 0; q <= 9; q++) { const f = q / 9; P.push([cx + Math.sin(f * 5) * 4, base - 3 + f * 116, cz + Math.cos(f * 4) * 4, lerp(17, 7, f ** .55) + (q === 0 ? 7 : 0)]); } m.tube([...P].reverse(), 12, { rep: 14 }); for (let q = 0; q < 9; q++) { const a = q / 9 * TAU + R() * .4; m.tube([[cx + Math.cos(a) * 52, this.hAt(cx + Math.cos(a) * 52, cz + Math.sin(a) * 52) - 1, cz + Math.sin(a) * 52, .8], [cx + Math.cos(a + .15) * 27, base + 3, cz + Math.sin(a + .15) * 27, 3], [cx + Math.cos(a) * 9, base + 17, cz + Math.sin(a) * 9, 5.5]], 6, { rep: 9 }); } const tips = []; for (let q = 0; q < 14; q++) { const a = q * 2.4, h = base + 78 + q * 2.6, r = 40 + R() * 28, e = [cx + Math.cos(a) * r, h + 26 + R() * 22, cz + Math.sin(a) * r]; m.tube([[...e, .8], [cx + Math.cos(a) * r * .5, h + 9, cz + Math.sin(a) * r * .5, 2.6], [cx, h, cz, 5]], 6, { rep: 9 }); tips.push(e); }
    const l = this.ch('z_tree', 'cut').set({ tex: 'greatleaf', fog: .5, sway: .1 }); for (let q = 0; q < 120; q++) { const e = tips[q % 14], w = 26 + R() * 20, f = q < 70 ? 1 : R(), x = lerp(cx, e[0], f) + (R() - .5) * 26, z = lerp(cz, e[2], f) + (R() - .5) * 26, y = Math.max(base + 100, e[1] + (R() - .4) * 24 + (1 - f) * 22); l.set({ col: [.92 + R() * .3, .92 + R() * .2, .92 + R() * .2] }); q % 2 ? l.bill(x, y - w * .3, z, w, w) : l.cross(x, y - w * .3, z, w, w, R() * 3); } for (let q = 0; q < 46; q++) { const a = R() * TAU, r = 25 + R() * 55, y = base + 66 + R() * 40; this.lantern('z_tree', cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, 1 + R() * .7, 30, .4); }
    // Everyone else, on whatever there was to stand on.
    const F = ['growerone', 'growertwo', 'growerthree', 'gentlebot', 'gentlebot', 'bearerone', 'bearertwo', 'bearerthree']; for (let n = 0; n < 190; n++) { const i = on[(R() * on.length * .85) | 0], s = n % 2 ? -1 : 1, d = 20 + R() * R() * 90, p = T.at(i, s * d), w = 22 + R() * 26, y = T.y[i] - 7 - R() * 9 - d * .06; if (this.gap3(p[0], y + 6, p[2]) < w * .55 + 5 || Math.hypot(p[0] - cx, p[2] - cz) < 60 || y < this.hAt(p[0], p[2]) + 8) continue; const c = this.ch('z_c' + (n % 6), 'cut').set({ tex: 'blushcloud', fog: .5 }); c.bill(p[0], y - w * .25, p[2], w, w * .5); for (let e = 0; e < 7; e++) { const a = (e - 3) / 7 * w * .7, q = this.yaw(i); this.who('z_c' + (n % 6), F[(R() * 8) | 0], p[0] + Math.sin(q) * a, y + w * .1 + (R() - .5), p[2] + Math.cos(q) * a, 4); } }
    for (let n = 0; n < 130; n++) { const i = on[(R() * on.length * .7) | 0], p = T.at(i, (R() > .5 ? 1 : -1) * (24 + R() * 120)), w = 44 + R() * 40, y = T.y[i] - 26 - R() * 12; if (this.gap3(p[0], y + w * .2, p[2]) < w * .5 + 4 || Math.hypot(p[0] - cx, p[2] - cz) < 40 || y < 16) continue; this.ch('z_d' + (n % 6), 'cut').set({ tex: 'blushcloud', fog: .5 }).bill(p[0], y, p[2], w, w * .42); }
    const far = this.ch('far_z', 'cut'); for (let n = 0; n < 130; n++) { const a = R() * TAU, r = 330 + R() * 420, x = cx + 120 + Math.cos(a) * r, z = cz + 60 + Math.sin(a) * r, w = 90 + R() * 110; if (this.T.zone[T.nearest(x, z)] < 4 && this.clear(x, z).gap < 200) continue; far.set({ tex: 'blushcloud', fog: .45 }).bill(x, 22 + R() * 26, z, w, w * .4); }
  }
  // Clearance from the road in all three directions.
  gap3(x, y, z) { const { T } = this; let b = 1e9; for (let i = 0; i < T.N; i += 3) b = Math.min(b, Math.hypot(T.x[i] - x, (T.y[i] - y) * 1.3, T.z[i] - z)); return b; }

  // --- and in the morning ---
  morning() {
    const { T, R } = this, N = T.N, on = [...this.where(6), ...this.where(0).filter(i => i > N / 2), ...Array.from({ length: 170 }, (_, i) => i)], F = ['growerone', 'growertwo', 'growerthree', 'gentlebot', 'bearerone', 'bearertwo', 'gentlebot', 'bearerthree'];
    this.strew(on, 900, 2.6, 70, 2.4, (x, z, q, i) => { if (Math.hypot(x - this.sapling[0], z - this.sapling[2]) < 6) return; const k = 2.6 + R() * 1.2; this.ch('z_m' + (i >> 6), 'cut').set({ tex: 'tallsunflower' }).bill(x, this.hAt(x, z) - .1, z, k, k); }); for (let q = 0; q < on.length; q += 2) for (const s of [-1, 1]) if (R() < .55) { const o = this.spot(on[q], s, .6 + R() * 1.4); if (o.gap < .4) continue; this.who('z_m' + (o.i >> 6), F[(R() * 8) | 0], o.x, Math.max(o.y, T.y[o.i] - .4), o.z, 2.9); }
    for (let q = 14; q < on.length - 60; q += 17) { const i = on[q], w = Math.max(T.wallL[i], T.wallR[i]) + 1; if (i > N - 14 || i < 24) continue; const m = this.ch('z_m' + (i >> 6), 'op').set({ tex: 'fruitwood' }), c = this.ch('z_m' + (i >> 6), 'cut').set({ tex: 'bunting', sway: .2 }); let p = null; for (const s of [-1, 1]) { const a = T.at(i, s * w); m.tube([[a[0], a[1] + 8, a[2], .1], [a[0], a[1] - 3, a[2], .18]], 5, { rep: 3 }); } for (let k = 0; k <= 8; k++) { const f = k / 8, a = T.at(i, lerp(-w, w, f), 7.9 - Math.sin(f * Math.PI) * 1.4); if (p) c.quad([p[0], p[1] - 1.2, p[2]], [a[0], a[1] - 1.2, a[2]], a, p, { two: true, uv: [k / 1.5, 0, (k + 1) / 1.5, 1] }); p = a; } }
    // It was only a night ago. It has grown.
    const [x, y, z] = this.sapling, m = this.ch('z_m0', 'op').set({ tex: 'greatbark' }), c = this.ch('z_m0', 'cut').set({ tex: 'greatleaf' }), X = x + (x - T.x[24]) * .25, Z = z + (z - T.z[24]) * .25; m.tube([[X + .8, y + 11, Z, .5], [X, y + 4, Z, .8], [X, y - .6, Z, 1.5]], 7, { rep: 4 }); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 1 + R() * 4.4; c[k % 2 ? 'bill' : 'cross'](X + Math.cos(a) * r, y + 8 + R() * 6, Z + Math.sin(a) * r, 6.5, 6.5, a); }
    this.banner('z_m0', T.at(8, 0, 7.4), 'WELCOME HOME', 1.9, this.yaw(8), 1);
  }

  banner(id, p, s, h, a, cloth) { const l = s.split('|'), W = Math.max(...l.map(v => v.length)) * h * .82, H = l.length * h * 1.15 + .7; if (cloth) this.ch(id, 'op').set({ tex: 'kindcloth' }).at(p[0], p[1], p[2], a).box(0, -.3, .2, W + 1.2, H, .16, { rep: 4, bottom: 1 }); const c = this.ch(id, 'cut').set({ tex: 'kindtype' }).at(p[0], p[1], p[2], a); l.forEach((v, k) => { const Y = (l.length - 1 - k) * h * 1.15 + .15, X = v.length * h * .41; [...v].forEach((ch, q) => { const g = TYPE.indexOf(ch); if (g < 1) return; const x = X - q * h * .82, u = (g % 8) / 8, V = (g >> 3) / 8; c.quad([x, Y, .06], [x - h * .82, Y, .06], [x - h * .82, Y + h, .06], [x, Y + h, .06], { two: true, uv: [u + .002, V + .002, u + .123, V + .123] }); }); }); return W; }
  words() { const { T } = this; KIND.forEach((L, z) => L.forEach((s, n) => { const i = this.part(z, (n + .62) / L.length * .94), S = n & 1 ? 1 : -1, h = 1.9, W = Math.max(...s.split('|').map(v => v.length)) * h * .82, w = (S > 0 ? T.wallR[i] : T.wallL[i]) + W / 2 + 1.2, p = T.at(i, S * w), y = T.y[i] + 1.8, a = this.yaw(i) - S * .3, id = z === 6 ? 'z_w' : i, m = this.mesh(id, 'fruitwood').at(p[0], y, p[2], a); for (const e of [-1, 1]) m.box(e * (W / 2 + .5), -9, .3, .26, 13.5, .26, { rep: 3 }); m.at(0, 0, 0); this.banner(id, [p[0], y, p[2]], s, h, a, 1); this.lamp(p[0] - T.tx[i] * 4, y + 3, p[2] - T.tz[i] * 4, 14, .8); })); }

  sky() {
    const { R, T } = this, mx = (Math.min(...T.x) + Math.max(...T.x)) / 2, mz = (Math.min(...T.z) + Math.max(...T.z)) / 2; for (let k = 0; k < 19; k++) { const a = k / 19 * TAU + R() * .2, x0 = Math.cos(a), z0 = Math.sin(a); let d = 760 + R() * 160; while (Math.sqrt(Math.min(...T.x.map((X, q) => q % 20 ? 1e9 : (X - mx - x0 * d) ** 2 + (T.z[q] - mz - z0 * d) ** 2))) < 470) d += 40; const x = mx + x0 * d, z = mz + z0 * d, h = 130 + R() * 170, w = h * (.75 + R() * .3), m = this.mesh('far_peak' + (k % 4), 'alpinerock', { fog: .55 }), v = m.n; this.lathe(m, x, -20, z, [[w, 0], [w * .62, h * .34], [w * .3, h * .68]], 9, { rep: 34 }); m.set({ tex: 'millwhite' }); this.lathe(m, x, -20, z, [[w * .3, h * .68], [w * .13, h * .88], [.5, h]], 9, { rep: 20 }); for (let q = v; q < m.n; q++) { const X = m.f[q * 8] - x, Y = m.f[q * 8 + 1], Zz = m.f[q * 8 + 2] - z, e = Math.atan2(Zz, X), n = .72 + noise(Math.cos(e) * 2.1 + k * 7, Math.sin(e) * 2.1 + Y * .012) * .62; m.f[q * 8] = x + X * n + (Y + 20) * .18 * Math.sin(k * 3); m.f[q * 8 + 1] = Y + (Y > 0 ? noise(X * .04 + k, Zz * .04) * 26 : 0); m.f[q * 8 + 2] = z + Zz * n; } } this.dynSrc.stars = this.starfield(420, 1111, [1, 1, 1.05]); const n = new Mesh().set({ tex: 'kindstar', fog: 0 }); for (let k = 0; k < 26; k++) { const y = .12 + R() * .8, a = R() * TAU, r = Math.sqrt(1 - y * y); this.card(n, [Math.cos(a) * r, y, Math.sin(a) * r], 7 + R() * 9); } this.dynSrc.bigstars = { cut: n };
    const s = new Mesh().set({ tex: 'risingsun', fog: 0 }); this.card(s, [1, 0, 0], 78); this.dynSrc.sun = { cut: s }; const y = new Mesh().set({ tex: 'morningray', fog: 0 }), D = 830; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, w = .1; const P = (r, b) => [D, Math.sin(b) * r, Math.cos(b) * r]; y.quad(P(620, a - w), P(620, a + w), P(60, a + w * .7), P(60, a - w * .7), { two: true, uv: [0, 0, 1, 1] }); } this.dynSrc.rays = { add: y };
    const c = new Mesh().set({ tex: 'blushcloud', fog: 0 }); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU + R() * .3, w = 110 + R() * 110; this.card(c, [Math.cos(a), .05 + R() * .32, Math.sin(a)], w * 1.5, w * .3); } this.dynSrc.clouds = { cut: c };
  }

  // The night does not come back. The valley at the end is the valley from the start, and you can see it now.
  mood(o, t, i) { if (this.past && (this.T.zone[i] === 0)) { const m = this.looks[6]; return { ...m, fogR: [m.near, m.far] }; } return o; }
  near(e) { const c = this.car; if (c && Math.hypot(c.p[0] - e[0], c.p[2] - e[2]) < 30) return c.hint.i; return this.T.nearest(e[0], e[2]); }
  move(t, eye, deep) {
    const { g, keep: K, T } = this, out = [], i = this.near(eye), N = T.N, z = T.zone[i], at = q => T.zone[mod(i + q, N)], face = (x, Z) => quat.axis(0, 1, 0, Math.atan2(x - eye[0], Z - eye[2])), sky = (k, q = I4, o = {}) => out.push({ g: g[k], m: this.mat(q, eye), snap: .3, affine: 0, ...o }); this.past = deep > 2 || (deep > 0 && z > 2 && i > 500); const day = this.past;
    if (!day || (z === 3 && this.frac(3, i) < .3)) { const v = ([1, .8, .7][z] ?? .7) * (z === 3 ? 1 - this.frac(3, i) / .3 : 1); sky('stars', quat.axis(0, 1, 0, t * .004), { tint: [v, v, v], env: { uAmb: [1, 1, 1], uGnd: [1, 1, 1], uSunC: [0, 0, 0] } }); if (!day) sky('bigstars', quat.axis(0, 1, 0, t * .004)); }
    // The sun has been on its way up since the garden gate.
    if (day) { const up = z === 3 ? lerp(-.1, .12, this.frac(3, i)) : z === 4 ? lerp(.12, .24, this.frac(4, i)) : z === 5 ? .26 : .3, q = quat.mul(quat.axis(0, 1, 0, 2.95), quat.axis(0, 0, 1, up)); sky('rays', quat.mul(q, quat.axis(1, 0, 0, t * .035)), { tint: Array(3).fill(z === 3 ? .32 * smooth(0, .5, this.frac(3, i)) : .4), env: { uAmb: [1, 1, 1], uGnd: [1, 1, 1], uSunC: [0, 0, 0] } }); sky('sun', q); sky('clouds', quat.axis(0, 1, 0, t * .005)); }
    for (const [x, y, zz, k, j] of K.sky) if (Math.hypot(eye[0] - x, eye[2] - zz) < 340 && (this.past || j < 1100)) out.push({ g: g['sky' + k], m: this.mat(quat.axis(0, 1, 0, t * .03 + j), [x, y + Math.sin(t * .23 + j) * 4 + (t * .5 + j) % 30 - 8, zz]), affine: .2 });
    if ([-40, 0, 90].some(q => at(q) === 2)) {
      const [x, y, zz] = K.embrace, q = face(x, zz), b = 1 + Math.sin(t * .6) * .012; out.push({ g: g.echo, m: this.mat(quat.mul(q, quat.axis(0, 1, 0, Math.PI)), [x, y + .1, zz]), affine: .2 }, { g: g.embrace, m: this.mat(q, [x, y - 2, zz], b), affine: .2, snap: .4 }); out.push({ g: g.rise, m: this.mat(I4, [T.x[mod(i + 30, N)], y - 6 + (t * 1.4) % 14, T.z[mod(i + 30, N)]]), affine: 0 });
      // You, a good while ago, running along the top of the wall to keep up. Still not tired.
      const [a, e] = K.run, c = this.car; if (c && deep > 0 && i > a && i < e) { const f = (i - a) / (e - a), j = c.hint.i + 9 + 2.5 * Math.sin(f * 7), w = T.wallL[mod(j | 0, N)] + .1, p = T.at(j, -w), hop = Math.abs(Math.sin(t * 9)) * .5, rise = smooth(.86, 1, f) * 26 - smooth(.05, 0, f) * 5, k = ['youngone', 'youngtwo'][Math.floor(t * 5.5) % 2], r = quat.axis(0, 1, 0, Math.atan2(p[0] - eye[0], p[2] - eye[2])), P = [p[0], p[1] + .58 + hop + rise, p[2]]; out.push({ g: g[k], m: this.mat(r, P), affine: 0, snap: .4 }); }
    }
    if ([-60, 0, 100].some(q => at(q) === 3)) for (const [x, y, zz, ph] of K.mills) out.push({ g: g.blades, m: this.mat(quat.mul(quat.axis(0, 1, 0, 1.2), quat.axis(0, 0, 1, t * .8 + ph)), [x, y, zz]), affine: .2 });
    if (z > 2) for (const [x, y, zz, r, j] of K.cranes) if (Math.hypot(eye[0] - x, eye[2] - zz) < 380) { const a = t * .16 + j; out.push({ g: Math.sin(t * 3.2 + j) > 0 ? g.craneup : g.cranedown, m: this.mat(quat.axis(0, 1, 0, -a + Math.PI), [x + Math.cos(a) * r, y + Math.sin(t * .4 + j) * 4, zz + Math.sin(a) * r]), affine: .2 }); }
    return out;
  }
  frac(z, i) { const S = this.span ||= {}, [a, b] = S[z] ||= [this.T.zone.indexOf(z), this.T.zone.lastIndexOf(z)]; return clamp((i - a) / (b - a), 0, 1); }
  // Nothing at the top can be seen from the bottom, except by faith.
  later(k) { const c = /^c(\d+)$/.exec(k); if (!c) return k[0] === 'z' || k === 'far_z'; const a = +c[1] * 52; return a < this.T.N && this.T.zone[a] === 5; }
  chunksFor(n) { const c = super.chunksFor(n); return this.past ? (this.all?.[0] === c ? this.all : this.all = [c, [...c, ...this.late]])[1] : c; }
}
