// What the dream circuits share: a road laid in any cloth, light that belongs to places
// rather than to the hour, and a box of shapes for building things that should not be there.
import { Mesh } from './mesh.js';
import { World } from './world.js';
import { clamp, lerp, mod, smooth, rng, noise, fbm, TAU, m4, quat } from './math.js';

const C3 = h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255), COL = ['zen', 'mid', 'fog', 'fogS', 'sunC', 'amb', 'gnd', 'lamp'];
const look = s => { const o = { sk: 1, glow: 1, halo: .6, stars: 0, near: 40, far: 400, dir: [-.5, .6, -.4], ...s }; for (const k of COL) o[k] = C3(s[k]); const l = Math.hypot(...o.dir); o.sun = o.dir.map(v => v / l); o.sunC = o.sunC.map(v => v * o.sk); delete o.dir; return o; };
export const I4 = [0, 0, 0, 1];

export class Realm extends World {
  constructor(T, seed = 5) { super(T); this.R = rng(seed); this.k = T.def.k || 1; this.keep = {}; this.looks = T.def.looks.map(look); this.blend = T.def.blend || 26; }
  where(...z) { const o = []; for (let i = 0; i < this.T.N; i++) if (z.includes(this.T.zone[i])) o.push(i); return o; }
  yaw(i) { i = mod(Math.round(i), this.T.N); return Math.atan2(this.T.tx[i], this.T.tz[i]); }       // local +z runs along the road, local +x is to its left
  put(m, i, d, h = 0, k = 1, turn = 0) { const p = this.T.at(i, d, h); return m.at(p[0], p[1], p[2], this.yaw(i) + turn, k); }
  mesh(id, tex, o = {}, kind = 'op') { return this.ch(id, kind).at(0, 0, 0).set({ tex, ...o }); }
  // Scatter n things beside the given stretch, at least `gap` clear of the walls. fn(x, z, q, i)
  strew(idx, n, near, reach, gap, fn) { const { T, R } = this; for (let k = 0; k < n; k++) { const i = idx[(R() * idx.length) | 0], s = R() > .5 ? 1 : -1, w = s > 0 ? T.wallR[i] : T.wallL[i], p = T.at(i, s * (w + near + R() * R() * reach)), q = this.clear(p[0], p[2]); if (q.gap >= gap) fn(p[0], p[2], q, i, k); } }
  every(idx, n, fn) { for (let k = 0; k < idx.length; k += n) fn(idx[k], (k / n) | 0); }

  // The road. styles[zone]: road, verge, wall (textures), wallH, cut (wall has holes), rep (metres per tile), drop (depth of its side), line (edge colour), side (texture of the drop), under (close it below)
  lay(styles) {
    const { T } = this, N = T.N, step = 2; for (let i = 0; i < N - 1; i += step) {
      const j = Math.min(i + step, N), J = j % N, z = T.zone[i], S = { rep: 4, wallH: 1, drop: 2, ...styles[z] }, m = this.ch(i, 'op'), va = i * T.ds, vb = j * T.ds, h = T.hw[i], H = T.hw[J], A = (d, y) => T.at(i, d, y), B = (d, y) => T.at(j === N ? 0 : j, d, y), sky = T.tunnel[i] ? 0 : 1;
      const wear = (q, d) => { const v = 1.03 - (S.wear ?? .15) * Math.exp(-(((d - T.line[q]) / 1.7) ** 2)) + noise(q * .05, d * .2) * .07; return [v, v, v]; };
      const strip = (a0, a1, b0, b1, tex, rep, h0 = 0, h1 = 0, col = wear, uv) => { m.set({ tex, sky }); m.quad(A(a0, h0), A(a1, h1), B(b1, h1), B(b0, h0), { out: [0, 1, 0], uv: uv || [a0 / rep, -va / rep, a1 / rep, -vb / rep], col: [col(i, a0), col(i, a1), col(J, b1), col(J, b0)] }); };
      const line = () => S.line || [.9, .88, .8]; for (const s of [-1, 1]) { strip(s * h, s * (h - .28), s * H, s * (H - .28), S.road, S.rep); m.set({ glow: 0 }); strip(s * (h - .28), s * (h - .5), s * (H - .28), s * (H - .5), S.lineTex || 'plain', 1, 0, 0, line, [0, -va / 4, 1, -vb / 4]); strip(s * (h - .5), s * h * .5, s * (H - .5), s * H * .5, S.road, S.rep); strip(s * h * .5, 0, s * H * .5, 0, S.road, S.rep); }
      for (const s of [-1, 1]) {
        const w = s < 0 ? T.wallL[i] : T.wallR[i], W = s < 0 ? T.wallL[J] : T.wallR[J], n = Math.max(1, Math.ceil((w - h) / 4)); for (let q = 0; q < n; q++) { const f = q / n, g = (q + 1) / n; strip(s * lerp(h, w, f), s * lerp(h, w, g), s * lerp(H, W, f), s * lerp(H, W, g), S.verge || S.road, S.vrep || S.rep); }
        const out = [T.tz[i] * s, 0, -T.tx[i] * s], wm = this.ch(i, S.cut ? 'cut' : 'op').set({ tex: S.wall, sky, col: S.wallCol || [1, 1, 1] }), t = S.wallH; wm.quad(A(s * w, 0), B(s * W, 0), B(s * W, t), A(s * w, t), { out, two: true, uv: [va / (S.wrep || 4), 0, vb / (S.wrep || 4), 1], col: S.cut || S.bright ? undefined : [[.72, .72, .72], [.72, .72, .72]] });
        if (!S.cut) { m.set({ tex: S.wall, sky }); m.quad(A(s * w, t), B(s * W, t), B(s * (W + .3), t), A(s * (w + .3), t), { out: [0, 1, 0], uv: [va / 4, 0, vb / 4, .1] }); }
        const o = S.cut ? 0 : .3, top = S.cut ? 0 : t; m.set({ tex: S.side || S.verge || S.road, sky }); m.quad(A(s * (w + o), top), B(s * (W + o), top), B(s * (W + o + (S.slope || 0)), -S.drop), A(s * (w + o + (S.slope || 0)), -S.drop), { out: out.map(v => -v), uv: [va / S.rep, 0, vb / S.rep, S.drop / S.rep] });
      }
      if (S.under) { m.set({ tex: S.side || S.road, col: [.6, .6, .7] }); m.quad(A(-T.wallL[i] - .3, -S.drop), A(T.wallR[i] + .3, -S.drop), B(T.wallR[J] + .3, -S.drop), B(-T.wallL[J] - .3, -S.drop), { out: [0, -1, 0], uv: [0, va / S.rep, 4, vb / S.rep] }); }
      if (T.kerb[i]) { const bright = () => S.kerbCol || [.9, .9, .9], K = S.kerb; for (const s of [-1, 1]) { strip(s * (h - .2), s * (h + .45), s * (H - .2), s * (H + .45), K, 1, .012, .055, bright, [0, -va / 2, .5, -vb / 2]); strip(s * (h + .45), s * (h + 1), s * (H + .45), s * (H + 1), K, 1, .055, .012, bright, [.5, -va / 2, 1, -vb / 2]); } }
    }
    const L = this.T.at(9, 0), m = this.mesh(9, 'checker'), w = T.hw[9] - .2, a = d => T.at(9, d, .02), b = d => T.at(10, d, .02); m.quad(a(-w), a(w), b(w), b(-w), { out: [0, 1, 0], uv: [0, 0, 6, 1] });
  }
  // Arrows outside the corners you cannot flatten.
  arrows(tex, size = 1.6, over = .008) { const { T } = this; for (let i = 0; i < T.N; i += 9) if (Math.abs(T.k[i]) > over) { const s = T.k[i] > 0 ? -1 : 1, w = (s < 0 ? T.wallL[i] : T.wallR[i]) + .35, a = T.at(i, s * w, 1.2), b = T.at(i + size * .95, s * w, 1.2), m = this.mesh(i, tex), up = p => [p[0], p[1] + size, p[2]]; m.quad(a, b, up(b), up(a), { two: true }); } }

  // --- shapes ---
  ball(m, x, y, z, r, o = {}) { const nu = o.nu || 10, nv = o.nv || 6, sy = o.sy || 1, sz = o.sz || 1, e0 = o.from ?? -Math.PI / 2, e1 = o.to ?? Math.PI / 2; m.grid(nu, nv, (i, j) => { const A = i / nu * TAU, e = lerp(e0, e1, j / nv), c = Math.cos(e), n = [Math.cos(A) * c, Math.sin(e), Math.sin(A) * c]; return { p: [x + n[0] * r, y + n[1] * r * sy, z + n[2] * r * sz], uv: o.uv ? o.uv(n, i / nu, j / nv) : [i / nu * (o.ru || 2), -j / nv * (o.rv || 1)], col: o.shade?.(n) }; }, { wrap: true, flip: true }); }
  // Turned on a lathe: prof is [radius, height] from the bottom up.
  lathe(m, x, y, z, prof, sides = 10, o = {}) { m.tube([...prof].reverse().map(([r, h]) => [x, y + h, z, r]), sides, o); }
  panel(m, a, b, c, d, o) { m.quad(a, b, c, d, { two: true, ...o }); }
  halo2(m, x, y, z, s) { m.bill(x, y - s / 2, z, s, s); }

  // Tips over everything drawn into m since vertex n0, about a point.
  lean(m, n0, c, q) { for (let i = n0; i < m.n; i++) { const a = i * 8, b = i * 32, p = quat.rot(q, [m.f[a] - c[0], m.f[a + 1] - c[1], m.f[a + 2] - c[2]]); if (m.u8[b + 31] & 1) { for (let k = 0; k < 3; k++) m.f[a + k] = c[k] + p[k]; continue; } const n = quat.rot(q, [m.i8[b + 20], m.i8[b + 21], m.i8[b + 22]]); for (let k = 0; k < 3; k++) { m.f[a + k] = c[k] + p[k]; m.i8[b + 20 + k] = clamp(n[k], -127, 127); } } }

  // Open country. o: c (cell), margin, amp[zone] (how hilly), low[zone] (metres below the road), tex(zone, slope, x, z), tint[zone], rep, shape(x, z, h, d), over(i): stretches of road that fly, which the ground ignores
  land(o) {
    const { T } = this, N = T.N, c = o.c || 14, M = o.margin || 360, lo = a => Math.min(...a) - M, x0 = lo(T.x), z0 = lo(T.z), nx = Math.ceil((Math.max(...T.x) + M - x0) / c), nz = Math.ceil((Math.max(...T.z) + M - z0) / c), H = [], Zn = T.def.zones.length;
    const at = (x, z) => { let sw = 0, y = 0, amp = 0, best = 1e9, bi = 0; const w5 = new Float32Array(Zn); for (let i = 0; i < N; i += 9) { if (o.over?.(i)) continue; const d2 = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2 + 30; if (d2 < best) best = d2, bi = i; const w = 1 / (d2 * d2), n = T.zone[i]; sw += w; y += w * (T.y[i] - o.low[n]); amp += w * o.amp[n]; w5[n] += w; }
      y /= sw; amp /= sw; for (let i = bi - 9; i <= bi + 9; i++) { const j = mod(i, N), d2 = (T.x[j] - x) ** 2 + (T.z[j] - z) ** 2; if (d2 < best && !o.over?.(j)) best = d2, bi = j; } const d = Math.sqrt(best), wall = Math.max(T.wallL[bi], T.wallR[bi]); let h = y + amp * (fbm(x * .011, z * .011) * .9 + .32) * smooth(18, 150, d) + fbm(x * .05, z * .05) * Math.min(1.2, amp * .2) * smooth(wall + 4, 40, d);
      const tuck = Math.min(2.2, o.low[T.zone[bi]] + .6); h = lerp(Math.min(h, T.y[bi] - tuck), h, smooth(wall + 1.5, wall + 13, d)); if (o.shape) h = o.shape(x, z, h, d, bi); return { h, d, w: w5.map(v => v / sw) }; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H.push(at(x0 + i * c, z0 + j * c)); this.H = { c, x0, z0, nx, nz, H }; const g = (i, j) => H[clamp(j, 0, nz) * (nx + 1) + clamp(i, 0, nx)];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]; if (q[0].d > M * 1.02) continue; const x = x0 + i * c, z = z0 + j * c, w = q[0].w, zn = w.indexOf(Math.max(...w)), hs = q.map(v => v.h), m = this.ch('t' + (i >> 4) + '_' + (j >> 4), 'op').set({ tex: o.tex(zn, Math.max(...hs) - Math.min(...hs), x, z) }), id = [[0, 0], [1, 0], [1, 1], [0, 1]], P = id.map(([a, b], k) => [x + a * c, hs[k], z + b * c]);
      const n = id.map(([a, b]) => { const e = g(i + a - 1, j + b).h - g(i + a + 1, j + b).h, f = g(i + a, j + b - 1).h - g(i + a, j + b + 1).h, l = Math.hypot(e, 2 * c, f); return [e / l, 2 * c / l, f / l]; }), rep = o.rep || 2.5; m.quad(P[0], P[1], P[2], P[3], { out: [0, 1, 0], uv: [0, 0, rep, rep], n, col: P.map((p, k) => { const v = .88 + fbm(p[0] * .02 + 40, p[2] * .02) * .28; return [0, 1, 2].map(e => { let s = 0; for (let y = 0; y < Zn; y++) s += q[k].w[y] * o.tint[y][e]; return v * s; }); }) }); }
  }
  // Things pinned to the sky.
  card(m, d, sx, sy = sx, o = {}) { const l = Math.hypot(...d); d = d.map(v => v / l); const k = Math.hypot(d[0], d[2]) || 1, x = [d[2] / k, 0, -d[0] / k], y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], P = (a, b) => d.map((v, i) => v * 850 + x[i] * a * sx + y[i] * b * sy); m.quad(P(1, -1), P(-1, -1), P(-1, 1), P(1, 1), { two: true, ...o }); }
  starfield(n = 340, seed = 77, tint = [1, .9, .9]) { const R = rng(seed), st = new Mesh().set({ tex: 'plain', fog: 0 }); for (let k = 0; k < n; k++) { const y = .05 + R() * .92, a = R() * TAU, r = Math.sqrt(1 - y * y), v = .25 + R() * R() * .9; st.set({ col: tint.map(c => v * (c - .1 + R() * .2)) }); this.card(st, [Math.cos(a) * r, y, Math.sin(a) * r], 1.1 + R() * 1.4); } return { add: st }; }

  // --- light and motion ---
  env(t, i) {
    const { T, looks, blend: B } = this, w = new Float32Array(looks.length), n = 2 * B + 1; for (let k = -B; k <= B; k++) w[T.zone[mod(i + k, T.N)]] += 1 / n; const o = { sun: [0, 0, 0], near: 0, far: 0, glow: 0, halo: 0, stars: 0 }; for (const k of COL) o[k] = [0, 0, 0];
    looks.forEach((L, z) => { if (!w[z]) return; for (const k of ['near', 'far', 'glow', 'halo', 'stars']) o[k] += L[k] * w[z]; for (const k of [...COL, 'sun']) for (let q = 0; q < 3; q++) o[k][q] += L[k][q] * w[z]; }); const l = Math.hypot(...o.sun) || 1; o.sun = o.sun.map(v => v / l); o.fogR = [o.near, o.far]; return this.mood ? this.mood(o, t, i) : o;
  }
  stage() { this.M = Array.from({ length: 80 }, () => m4.create()); }
  // Movers ask for a matrix with this and never keep it past the frame.
  mat(q, p, s = 1) { return m4.fromQP(this.M[this.mi++ % 80], q, p, s); }
  dyn(time, eye, deep) { this.mi = 0; return this.move(time, eye, deep); }
  bright(g, m, v = 1) { return { g, m, tint: [v, v, v], affine: 0, snap: .3, env: { uAmb: [1, 1, 1], uGnd: [1, 1, 1], uSunC: [0, 0, 0] } }; }
  clean() { let tris = 0; for (const c of this.chunks.values()) for (const k of ['op', 'cut', 'add']) tris += c[k].idx.length / 3; this.tris = tris; return this; }
}
export { Mesh, clamp, lerp, mod, smooth, rng, noise, fbm, TAU, m4, quat };
