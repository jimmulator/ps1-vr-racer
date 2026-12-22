// Geometry builder. 32-byte vertices: position, uv, normal + sky exposure, colour + lamp
// light, and (texture layer, fog amount, sway, flags: 1 = card that faces you, the rest = high bits of the layer). Quads carry explicit texture spans.
import { TEX } from './tex.js';
import { TAU } from './math.js';
export const STRIDE = 32;
export class Mesh {
  constructor(cap = 256) { this.cap = cap; this.n = 0; this.buf = new ArrayBuffer(cap * STRIDE); this.view(); this.idx = []; this.reset(); }
  view() { this.f = new Float32Array(this.buf); this.i8 = new Int8Array(this.buf); this.u8 = new Uint8Array(this.buf); }
  // Drawing state, applied to every vertex that follows.
  reset() { this.tex = 0; this.col = [1, 1, 1]; this.lamp = 0; this.fog = 1; this.sway = 0; this.sky = 1; this.o = [0, 0, 0]; this.c = 1; this.s = 0; this.k = 1; this.flag = 0; return this; }
  set(o) { for (const k in o) this[k] = k === 'tex' ? TEX[o.tex] : o[k]; if (o.tex && TEX[o.tex] === undefined) throw Error('no texture ' + o.tex); return this; }
  at(x, y, z, yaw = 0, k = 1) { this.o = [x, y, z]; this.c = Math.cos(yaw); this.s = Math.sin(yaw); this.k = k; return this; }
  v(p, u, v, n, col = this.col, lamp = this.lamp, raw = false) {
    if (this.n === this.cap) { this.cap *= 2; const old = this.u8; this.buf = new ArrayBuffer(this.cap * STRIDE); this.view(); this.u8.set(old); }
    const i = this.n++, a = i * 8, b = i * STRIDE, { c, s, k, o } = this;
    this.f[a] = o[0] + (p[0] * c + p[2] * s) * k; this.f[a + 1] = o[1] + p[1] * k; this.f[a + 2] = o[2] + (p[2] * c - p[0] * s) * k; this.f[a + 3] = u; this.f[a + 4] = v;
    const nx = raw ? n[0] : n[0] * c + n[2] * s, nz = raw ? n[2] : n[2] * c - n[0] * s;
    this.i8[b + 20] = nx * 127; this.i8[b + 21] = n[1] * 127; this.i8[b + 22] = nz * 127; this.i8[b + 23] = this.sky * 127;
    for (let q = 0; q < 3; q++) this.u8[b + 24 + q] = Math.max(0, Math.min(255, col[q] * 128)); this.u8[b + 27] = Math.min(255, Math.max(0, lamp * 255));
    this.u8[b + 28] = this.tex & 255; this.u8[b + 29] = this.fog * 255; this.u8[b + 30] = Math.min(255, this.sway * 255); this.u8[b + 31] = this.flag | this.tex >> 8 << 1; return i;
  }
  static nrm(a, b, c) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], p = c[0] - a[0], q = c[1] - a[1], r = c[2] - a[2]; const n = [y * r - z * q, z * p - x * r, x * q - y * p], l = Math.hypot(...n) || 1; return n.map(v => v / l); }
  // a,b,c,d round the edge. `out` is a direction the face should point along.
  quad(a, b, c, d, o = {}) {
    let n = Mesh.nrm(a, b, c); if (Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) < .5) n = Mesh.nrm(a, c, d);
    const f = o.out && n[0] * o.out[0] + n[1] * o.out[1] + n[2] * o.out[2] < 0; if (f) n = n.map(v => -v);
    const [u0, v0, u1, v1] = o.uv || [0, 0, 1, 1], uv = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], N = o.n || [n, n, n, n], C = o.col || [], L = o.lamp || [];
    const P = [a, b, c, d], id = P.map((p, i) => this.v(p, ...uv[i], N[i], C[i], L[i]));
    if (f) this.idx.push(id[0], id[2], id[1], id[0], id[3], id[2]); else this.idx.push(id[0], id[1], id[2], id[0], id[2], id[3]);
    if (o.two) { const m = P.map((p, i) => this.v(p, ...uv[i], N[i].map(v => -v), C[i], L[i])); if (f) this.idx.push(m[0], m[1], m[2], m[0], m[2], m[3]); else this.idx.push(m[0], m[2], m[1], m[0], m[3], m[2]); }
  }
  tri(a, b, c, o = {}) { let n = Mesh.nrm(a, b, c); const f = o.out && n[0] * o.out[0] + n[1] * o.out[1] + n[2] * o.out[2] < 0; if (f) n = n.map(v => -v); const uv = o.uv || [[0, 1], [1, 1], [.5, 0]]; const id = [a, b, c].map((p, i) => this.v(p, ...uv[i], n)); this.idx.push(id[0], id[f ? 2 : 1], id[f ? 1 : 2]); }
  // Box centred on x,z with its base at y. `rep` = metres per texture repeat; tall sides are cut into bands.
  box(x, y, z, w, h, d, o = {}) {
    const rep = o.rep || 4, t = o.top ?? 1, sx = o.shx || 0, sz = o.shz || 0, bands = o.bands || Math.max(1, Math.round(h / 14)), W = w / 2, D = d / 2, fit = o.fit;
    const ring = f => { const k = 1 + (t - 1) * f, X = x + sx * f, Z = z + sz * f, Y = y + h * f; return [[X - W * k, Y, Z + D * k], [X + W * k, Y, Z + D * k], [X + W * k, Y, Z - D * k], [X - W * k, Y, Z - D * k]]; };
    const dirs = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
    for (let b = 0; b < bands; b++) { const lo = ring(b / bands), hi = ring((b + 1) / bands); for (let i = 0; i < 4; i++) { if (o.skip && o.skip.includes(i)) continue; const j = (i + 1) % 4, L = i & 1 ? d : w, ao = o.ao && b === 0 ? this.col.map(c => c * o.ao) : undefined; this.quad(lo[i], lo[j], hi[j], hi[i], { out: dirs[i], uv: fit ? [0, 0, 1, 1] : [0, -(b + 1) * h / bands / rep, L / rep, -b * h / bands / rep], col: ao && [ao, ao], lamp: o.lampBase && b === 0 ? [o.lampBase, o.lampBase, 0, 0] : undefined }); } }
    const T = ring(1); if (!o.noTop) { const tx = this.tex; if (o.topTex) this.set({ tex: o.topTex }); this.quad(T[0], T[1], T[2], T[3], { out: [0, 1, 0], uv: fit ? [0, 0, 1, 1] : [0, 0, w * t / rep, d * t / rep] }); this.tex = tx; }
    if (o.bottom) { const B = ring(0); this.quad(B[0], B[1], B[2], B[3], { out: [0, -1, 0], uv: [0, 0, w / rep, d / rep] }); }
  }
  // Tube along a path of [x,y,z,radius], smooth shaded, optionally capped.
  tube(path, sides = 6, o = {}) {
    const rep = o.rep || 4, rings = []; let len = 0, px;
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map(v => v / l);
      let r = px || (Math.abs(t[1]) > .9 ? [1, 0, 0] : [t[2], 0, -t[0]]); const dt = r[0] * t[0] + r[1] * t[1] + r[2] * t[2]; r = r.map((v, k) => v - t[k] * dt); const rl = Math.hypot(...r) || 1; r = px = r.map(v => v / rl);
      const u = [t[1] * r[2] - t[2] * r[1], t[2] * r[0] - t[0] * r[2], t[0] * r[1] - t[1] * r[0]]; if (i) len += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1], p[2] - path[i - 1][2]);
      const ring = []; for (let s = 0; s <= sides; s++) { const A = s / sides * TAU + (o.rot || 0), c = Math.cos(A), q = Math.sin(A) * (o.flat || 1), n = r.map((v, k) => v * c + u[k] * q); ring.push(this.v([p[0] + n[0] * p[3], p[1] + n[1] * p[3], p[2] + n[2] * p[3]], s / sides * (o.around || Math.max(1, Math.round(p[3] * TAU / rep))), len / rep, n, o.shade ? o.shade(i / (path.length - 1), A) : undefined, o.lamps ? o.lamps(i / (path.length - 1)) : undefined)); } rings.push(ring);
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let s = 0; s < sides; s++) { const a = rings[i][s], b = rings[i][s + 1], c = rings[i + 1][s + 1], d = rings[i + 1][s]; this.idx.push(a, b, c, a, c, d); }
  }
  cyl(x, y, z, r0, r1, h, sides = 8, o = {}) { const n = o.bands || 1, p = []; for (let i = 0; i <= n; i++) p.push([x, y + h * i / n, z, r0 + (r1 - r0) * i / n]); p.reverse(); this.tube(p, sides, o); if (o.cap) for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU; this.tri([x, y + h, z], [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1], [x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1], { out: [0, 1, 0] }); } }
  // Card that always turns to face you. w,h in metres (<= 63).
  bill(x, y, z, w, h, o = {}) {
    const f = this.flag; this.flag = 1; const [u0, v0, u1, v1] = o.uv || [0, 0, 1, 1], q = [[-1, 0, u0, v1], [1, 0, u1, v1], [1, 1, u1, v0], [-1, 1, u0, v0]];
    const id = q.map(([a, b, u, v]) => this.v([x, y, z], u, v, [a * w / 126, b * h / 63, 0], undefined, undefined, true)); this.idx.push(id[0], id[1], id[2], id[0], id[2], id[3]); this.flag = f;
  }
  // Two crossed upright cards.
  cross(x, y, z, w, h, yaw = 0) { for (const a of [yaw, yaw + TAU / 4]) { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, u = [0, .75, .4]; this.quad([x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], { two: true, n: [u, u, u, u] }); } }
  grid(nu, nv, fn, o = {}) { // fn(i, j) -> {p, uv, col?, lamp?} or null for a hole; smooth normals
    const G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(fn(i, j)); const at = (i, j) => G[j * (nu + 1) + i], P = (i, j) => { i = o.wrap ? (i + nu) % nu : Math.max(0, Math.min(nu, i)); return at(i, Math.max(0, Math.min(nv, j)))?.p; };
    const id = G.map((g, q) => { if (!g) return -1; const i = q % (nu + 1), j = q / (nu + 1) | 0, a = P(i - 1, j) || g.p, b = P(i + 1, j) || g.p, c = P(i, j - 1) || g.p, d = P(i, j + 1) || g.p; let n = Mesh.nrm([0, 0, 0], b.map((v, k) => v - a[k]), d.map((v, k) => v - c[k])); if (o.flip) n = n.map(v => -v); return this.v(g.p, g.uv[0], g.uv[1], n, g.col, g.lamp); });
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j * (nu + 1) + i], b = id[j * (nu + 1) + i + 1], c = id[(j + 1) * (nu + 1) + i + 1], d = id[(j + 1) * (nu + 1) + i]; if (a < 0 || b < 0 || c < 0 || d < 0 || (o.skip && o.skip(i, j))) continue; if (o.flip) this.idx.push(a, c, b, a, d, c); else this.idx.push(a, b, c, a, c, d); }
  }
  bounds() { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < this.n; i++) for (let k = 0; k < 3; k++) { const v = this.f[i * 8 + k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } const c = a.map((v, k) => (v + b[k]) / 2); return { c, r: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 + 3 }; }
}
