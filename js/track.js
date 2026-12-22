// The circuit: a closed centreline sampled every ~2 m, with bank, width, surface
// and the racing line. Physics, scenery and rivals all read from this one source.
import { clamp, lerp, mod, smooth } from './math.js';

// Zones, in lap order. FLATS: drained sea. ORCHARD: doors. MOUTH: the colossus.
// STAIRS: the city. SEA: the viaduct.
export const Z = { FLATS: 0, ORCHARD: 1, MOUTH: 2, STAIRS: 3, SEA: 4 };
export const ZONE_NAMES = ['THE TIDE FLATS', 'ORCHARD OF DOORS', 'THE SLEEPER', 'STAIR CITY', 'THE LONG VIADUCT'];

//            x     z    y   half-width zone
const CTRL = [
  [0, 0, 0, 6.5, 0], [160, 0, 0, 6.5, 0], [330, 0, 1, 6.5, 0], [470, -12, 3, 6.5, 0],
  [560, 38, 6, 6, 0], [582, 130, 10, 6, 1], [650, 215, 15, 6, 1], [750, 238, 20, 6, 1],
  [845, 215, 22, 6, 1], [940, 262, 19, 6, 1], [1012, 355, 14, 6, 1], [1012, 462, 11, 6.5, 1],
  [935, 528, 10, 6.5, 1], [825, 512, 12, 6, 1], [700, 536, 13, 6, 2], [560, 560, 10, 6, 2],
  [430, 560, 8, 6, 2], [300, 560, 9, 6, 2], [170, 556, 12, 6, 3], [84, 505, 14, 6, 3],
  [70, 418, 17, 6, 3], [2, 356, 19, 6, 3], [-100, 350, 20, 6, 3], [-200, 362, 22, 6, 3],
  [-252, 430, 24, 6, 3], [-282, 520, 26, 6, 3], [-370, 566, 28, 6, 3], [-480, 520, 30, 6, 4],
  [-565, 420, 32, 6, 4], [-610, 290, 32, 6, 4], [-590, 150, 27, 6, 4], [-490, 48, 18, 6, 4],
  [-350, 8, 8, 6.5, 4], [-170, 0, 1, 6.5, 0],
];
export const FACE_X = 430;   // the Sleeper's mouth stands here, facing the oncoming road
export const SKULL_X = 285;  // and the tunnel leaves the skull here

function sampleSpline(plan, scale) {
  const CTRL = plan.map(p => [p[0] * scale, p[1] * scale, ...p.slice(2)]);
  const n = CTRL.length, out = [], K = 40;
  for (let i = 0; i < n; i++) {
    const p = [-1, 0, 1, 2].map(k => CTRL[mod(i + k, n)]);
    const t = [0]; for (let k = 1; k < 4; k++) t[k] = t[k - 1] + Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    for (let j = 0; j < K; j++) {
      const u = lerp(t[1], t[2], j / K), r = [];
      for (let c = 0; c < 3; c++) {
        const L = (a, b, ta, tb) => ((tb - u) * a + (u - ta) * b) / (tb - ta);
        const A1 = L(p[0][c], p[1][c], t[0], t[1]), A2 = L(p[1][c], p[2][c], t[1], t[2]), A3 = L(p[2][c], p[3][c], t[2], t[3]);
        r[c] = L(L(A1, A2, t[0], t[2]), L(A2, A3, t[1], t[3]), t[1], t[2]);
      }
      r[3] = lerp(p[1][3], p[2][3], j / K); r[4] = p[1][4]; out.push(r);
    }
  }
  return out;
}
function resample(pts, count) {
  const n = pts.length, d = [0];
  for (let i = 0; i < n; i++) d.push(d[i] + Math.hypot(pts[(i + 1) % n][0] - pts[i][0], pts[(i + 1) % n][1] - pts[i][1]));
  const L = d[n], N = count || Math.round(L / 2), out = []; let k = 0;
  for (let i = 0; i < N; i++) {
    const s = i * L / N; while (d[k + 1] < s) k++;
    const f = (s - d[k]) / (d[k + 1] - d[k]), a = pts[k], b = pts[(k + 1) % n];
    out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f), lerp(a[3], b[3], f), a[4]]);
  }
  return [out, L];
}
const blur = (arr, passes) => { const n = arr.length; for (let p = 0; p < passes; p++) { const c = arr.slice(); for (let i = 0; i < n; i++) arr[i] = (c[(i + n - 1) % n] + 2 * c[i] + c[(i + 1) % n]) / 4; } return arr; };

// The first circuit. Every circuit is a plan like this one: control points, and what each stretch is made of.
//   verge: metres of run-off   narrow: walls close in, no extra room outside corners   hard: solid run-off, otherwise mu/roll
//   bridge: the road stands on nothing   echo: sound rings   tunnel(T, i): under cover, and dark
export const SEA = {
  id: 'sea', name: 'THE DRAINED SEA', laps: 3, ctrl: CTRL,
  zones: [{ name: ZONE_NAMES[0], verge: 6, mu: .62, roll: .11 }, { name: ZONE_NAMES[1], verge: 6 }, { name: ZONE_NAMES[2], verge: 6 }, { name: ZONE_NAMES[3], verge: 3, hard: 1 }, { name: ZONE_NAMES[4], verge: 6, bridge: 1 }],
  tunnel: (T, i) => T.zone[i] === Z.MOUTH && T.x[i] < FACE_X && T.x[i] > SKULL_X,
  tour: [[[2045, 5.5, 2.2], [40, 0, 6]], [[868, -5, 1.4], [980, 0, 26]], [[1500, 6, 6], [1640, -30, 30]], [[455, -4, 1.0], [520, 2, 9]], [[1180, 4.5, 1.4], [1262, 0, 16]], [[150, -5, 1.2], [215, 0, 6]], [[1700, 5, 2.5], [1610, -90, 34]]],
};

export function buildTrack(def = SEA) {
  let [pts, L] = resample(sampleSpline(def.ctrl, def.k || 1)); const zs = def.zones;
  for (const c of [0, 1, 2]) { const col = blur(pts.map(p => p[c]), c === 2 ? def.smoothY ?? 220 : def.smoothXZ ?? 60); pts.forEach((p, i) => p[c] = col[i]); }
  [pts, L] = resample(pts);
  const N = pts.length, ds = L / N, F = () => new Float32Array(N);
  const T = { N, L, ds, x: F(), y: F(), z: F(), tx: F(), tz: F(), hw: F(), k: F(), bank: F(), grade: F(), kerb: F(), wallL: F(), wallR: F(), zone: new Uint8Array(N), tunnel: F(), bridge: F(), echo: F() };
  pts.forEach((p, i) => { T.x[i] = p[0]; T.z[i] = p[1]; T.y[i] = p[2]; T.hw[i] = p[3]; T.zone[i] = def.zoneAt ? def.zoneAt(p[0] / (def.k || 1), p[1] / (def.k || 1), p[4]) : p[4]; });
  for (let i = 0; i < N; i++) {
    const a = (i + N - 1) % N, b = (i + 1) % N, dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a], l = Math.hypot(dx, dz);
    T.tx[i] = dx / l; T.tz[i] = dz / l; T.grade[i] = (T.y[b] - T.y[a]) / l;
  }
  const k = []; for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; k[i] = (T.tx[a] * T.tz[b] - T.tz[a] * T.tx[b]) / (2 * ds); }
  T.k.set(blur(k, 6));
  T.bank.set(blur(Array.from(T.k, v => -clamp(v * 6.5, -(def.bank ?? .085), def.bank ?? .085)), 40));
  const kb = blur(Array.from(T.k, v => Math.abs(v) > .0075 ? 1 : 0), 12);
  const br = blur(Array.from(T.zone, z => zs[z].bridge ? 1 : 0), 6);
  for (let i = 0; i < N; i++) {
    T.tunnel[i] = def.tunnel?.(T, i) ? 1 : 0; T.echo[i] = T.tunnel[i] || zs[T.zone[i]].echo ? 1 : 0;
    T.kerb[i] = kb[i] > .4 ? 1 : 0; T.bridge[i] = br[i];
  }
  // Verge: how much run-off before the wall. Generous outside corners, none on the viaduct.
  const vl = [], vr = [];
  for (let i = 0; i < N; i++) {
    const z = zs[T.zone[i]], tight = T.tunnel[i] || T.bridge[i] > .3, narrow = tight || z.narrow, base = tight ? 1.3 : z.verge;
    const out = narrow ? .5 : clamp(Math.abs(T.k[(i + N - 14) % N]) * 500, 0, 6);
    vl[i] = base + (T.k[(i + N - 14) % N] > 0 ? out : 0); vr[i] = base + (T.k[(i + N - 14) % N] < 0 ? out : 0);
  }
  blur(vl, 30); blur(vr, 30);
  for (let i = 0; i < N; i++) { T.wallL[i] = T.hw[i] + vl[i]; T.wallR[i] = T.hw[i] + vr[i]; }

  racingLine(T, Float32Array.from(T.zone, z => zs[z].grip ?? 1)); return equip(T, def);
}
// The parts that cannot be posted between threads.
export function equip(T, def) {
  const { N, ds } = T, zs = def.zones; T.def = def;
  // World position at sample index i (fractional), lateral d (+ = right).
  T.at = (fi, d = 0, h = 0) => {
    fi = mod(fi, N); const i = Math.floor(fi) % N, j = (i + 1) % N, f = fi - Math.floor(fi);
    const tx = lerp(T.tx[i], T.tx[j], f), tz = lerp(T.tz[i], T.tz[j], f);
    return [lerp(T.x[i], T.x[j], f) - tz * d, lerp(T.y[i], T.y[j], f) + lerp(T.bank[i], T.bank[j], f) * d + h, lerp(T.z[i], T.z[j], f) + tx * d];
  };
  // Locate a point. `r` carries the last index as a search hint and receives the result.
  T.query = (x, z, r) => {
    let i = r.i | 0, u = 0;
    for (let n = 0; n < 40; n++) {
      u = (x - T.x[i]) * T.tx[i] + (z - T.z[i]) * T.tz[i];
      if (u < 0) { i = i ? i - 1 : N - 1; if ((x - T.x[i]) * T.tx[i] + (z - T.z[i]) * T.tz[i] >= 0) { u = (x - T.x[i]) * T.tx[i] + (z - T.z[i]) * T.tz[i]; break; } }
      else if (u > ds) { const j = (i + 1) % N; if ((x - T.x[j]) * T.tx[j] + (z - T.z[j]) * T.tz[j] < 0) break; i = j; }
      else break;
    }
    const j = i + 1 < N ? i + 1 : 0, f = clamp(u / ds, 0, 1);
    const tx = lerp(T.tx[i], T.tx[j], f), tz = lerp(T.tz[i], T.tz[j], f);
    const cx = lerp(T.x[i], T.x[j], f), cz = lerp(T.z[i], T.z[j], f);
    const d = (z - cz) * tx - (x - cx) * tz, bank = lerp(T.bank[i], T.bank[j], f), g = lerp(T.grade[i], T.grade[j], f);
    const hw = T.hw[i], a = Math.abs(d);
    let y = lerp(T.y[i], T.y[j], f) + bank * d, mu = 1, roll = .013, surf = 0;
    const s = (i + f) * ds;
    if (T.kerb[i] && a > hw - .2 && a < hw + 1) { surf = 1; mu = .95; y += .018 + .013 * Math.sin(s * 5.2); }
    else if (a > hw + .15) {
      surf = 2; const Q = zs[T.zone[i]];
      if (T.bridge[i] > .3 || T.tunnel[i] || Q.hard) { mu = .9; roll = .02; surf = 3; }
      else { mu = Q.mu ?? .55; roll = Q.roll ?? .075; y += .02 * Math.sin(s * 1.7 + d) + .015 * Math.sin(s * .9 - d * 2.3); }
    } else { mu = zs[T.zone[i]].grip ?? 1; y += .0025 * Math.sin(s * 2.1 + d * 3) + .004 * Math.sin(s * .53 + d); } // worn asphalt
    // normal of the plane y = g*along + bank*d
    const nx = -(g * tx - bank * tz), nz = -(g * tz + bank * tx), l = 1 / Math.hypot(nx, 1, nz);
    r.i = i; r.f = f; r.s = s; r.d = d; r.y = y; r.nx = nx * l; r.ny = l; r.nz = nz * l; r.mu = mu; r.roll = roll; r.surf = surf; r.tx = tx; r.tz = tz;
    return r;
  };
  T.nearest = (x, z) => { let b = 0, bd = 1e18; for (let i = 0; i < N; i += 3) { const d = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (d < bd) bd = d, b = i; } return b; };
  return T;
}

// Racing line: pull a string tight inside the road, then find how fast it can be driven.
function racingLine(T, grip) {
  const { N, ds } = T, o = new Float32Array(N), M = 1.35;
  for (const step of [16, 8, 4, 2, 1]) for (let it = 0; it < 500; it++) for (let i = 0; i < N; i += 1) {
    if (i % step) continue;
    const a = mod(i - step, N), b = (i + step) % N;
    const ax = T.x[a] - T.tz[a] * o[a], az = T.z[a] + T.tx[a] * o[a], bx = T.x[b] - T.tz[b] * o[b], bz = T.z[b] + T.tx[b] * o[b];
    const d = ((az + bz) / 2 - T.z[i]) * T.tx[i] - ((ax + bx) / 2 - T.x[i]) * T.tz[i], lim = T.hw[i] - M;
    o[i] = clamp(lerp(o[i], d, .9), -lim, lim);
    if (step > 1) for (let q = 1; q < step; q++) o[(i + q) % N] = lerp(o[i], o[b], q / step);
  }
  const line = blur(Array.from(o), 30), v = new Float32Array(N), kk = [];
  for (let i = 0; i < N; i++) {
    const g = 5, p = q => { q = mod(q, N); return [T.x[q] - T.tz[q] * line[q], T.z[q] + T.tx[q] * line[q]]; };
    const [a, b, c] = [p(i - g), p(i), p(i + g)], abx = b[0] - a[0], abz = b[1] - a[1], bcx = c[0] - b[0], bcz = c[1] - b[1];
    kk[i] = 2 * (abx * bcz - abz * bcx) / (Math.hypot(abx, abz) * Math.hypot(bcx, bcz) * Math.hypot(c[0] - a[0], c[1] - a[1]));
  }
  blur(kk, 8);
  const MU = 1.12, G = 9.81;
  for (let i = 0; i < N; i++) {
    const k = Math.abs(kk[i]) + 1e-5, bk = -Math.sign(kk[i]) * T.bank[i];
    v[i] = Math.min(75, Math.sqrt(G * (MU * grip[i] + bk) / Math.max(k - .00038, 1e-4)));
  }
  for (let p = 0; p < 2; p++) {
    for (let i = N - 1; i >= 0; i--) { const j = (i + 1) % N, mu = MU * grip[j], lat = v[j] ** 2 * Math.abs(kk[j]) / (G * mu); v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * ds * G * (.92 * grip[j] * Math.sqrt(Math.max(.05, 1 - lat * lat)) + T.grade[i]))); }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; v[j] = Math.min(v[j], Math.sqrt(v[i] ** 2 + 2 * ds * Math.min(6.2, 170 / Math.max(v[i], 1)))); }
  }
  T.line = Float32Array.from(line); T.lineK = Float32Array.from(kk); T.lineV = v;
  let t = 0; for (let i = 0; i < N; i++) t += ds / v[i]; T.ideal = t;
}
