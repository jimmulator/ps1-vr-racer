// Cars, the cockpit you sit in, the wheel you hold and the gloves you wear.
// Car space: origin at the centre of gravity, +x right, +y up, -z forward.
import { Mesh } from './mesh.js';
import { TAU } from './math.js';

export const SEAT = [-.37, .635, .22];                    // the driver's eyes
export const WHEEL = { c: [-.37, .30, -.20], tilt: .38, r: .178 };   // steering wheel
export const TV = { c: [.075, .335, -.53], w: .30, h: .225, yaw: -.46, pitch: 0 };
export const PANEL = { c: [-.37, .82, -1.0], w: .96, h: .72, yaw: 0, pitch: 0 }; // the menu, hung in the windscreen while you choose in VR
export const MIRROR = { c: [.02, .875, -.36], w: .27, h: .085, yaw: -.36, pitch: 0 };
const G = -.46;

export function carBody() {
  const m = new Mesh(), g = new Mesh(); m.set({ tex: 'paint' });
  //            z     half-width  sill   beltline  (nose to tail)
  const st = [[-2.12, .70, -.22, .02], [-1.95, .84, -.26, .11], [-1.35, .90, -.27, .22], [-.72, .90, -.28, .31], [.3, .91, -.28, .34], [1.1, .92, -.27, .37], [1.75, .88, -.24, .36], [2.08, .78, -.18, .30]];
  for (let i = 0; i + 1 < st.length; i++) { const [z, w, s, b] = st[i], [Z, W, S, B] = st[i + 1]; for (const q of [-1, 1]) { const v = i / 7; m.quad([q * w, s, z], [q * W, S, Z], [q * (W + .02), (S + B) * .55, Z], [q * (w + .02), (s + b) * .55, z], { out: [q, 0, 0], uv: [v, .55, v + .14, 1] }); m.quad([q * (w + .02), (s + b) * .55, z], [q * (W + .02), (S + B) * .55, Z], [q * W * .9, B, Z], [q * w * .9, b, z], { out: [q, .4, 0], uv: [v, .06, v + .14, .55] }); m.quad([0, b + .03, z], [0, B + .03, Z], [q * W * .9, B, Z], [q * w * .9, b, z], { out: [0, 1, 0], uv: [v, .1, v + .14, .4] }); } }
  m.set({ tex: 'nose' }); m.quad([-.70, -.22, -2.12], [.70, -.22, -2.12], [.63, .04, -2.12], [-.63, .04, -2.12], { out: [0, 0, -1], uv: [0, .12, 1, .9] }); m.set({ tex: 'tail' }); m.quad([-.78, -.18, 2.08], [.78, -.18, 2.08], [.70, .31, 2.08], [-.70, .31, 2.08], { out: [0, 0, 1], uv: [0, .1, 1, 1] });
  // Glasshouse, roof, wing.
  const lo = [[-.74, .31, -.62], [.74, .31, -.62], [.76, .37, 1.32], [-.76, .37, 1.32]], hi = [[-.55, .74, .02], [.55, .74, .02], [.55, .72, .72], [-.55, .72, .72]]; m.set({ tex: 'glass', col: [1.1, 1.1, 1.1] }); [[0, 1, [0, .5, -1]], [1, 2, [1, .3, 0]], [2, 3, [0, .5, 1]], [3, 0, [-1, .3, 0]]].forEach(([a, b, o]) => m.quad(lo[a], lo[b], hi[b], hi[a], { out: o })); m.set({ tex: 'paint', col: [1, 1, 1] }); m.quad(hi[0], hi[1], hi[2], hi[3], { out: [0, 1, 0], uv: [0, .1, 1, .4] });
  for (const s of [-1, 1]) m.box(s * .6, .36, 1.8, .06, .2, .12, { rep: 1 }); m.box(0, .55, 1.84, 1.5, .035, .26, { rep: 1, bottom: 1 }); m.set({ tex: 'dash' }); m.quad([-.9, -.28, -1.95], [.9, -.28, -1.95], [.9, -.26, 1.95], [-.9, -.26, 1.95], { out: [0, -1, 0] });
  g.set({ tex: 'glow', fog: 1 }); for (const s of [-1, 1]) g.bill(s * .6, .02, 2.12, .55, .55); const h = new Mesh().set({ tex: 'glow' }); for (const s of [-1, 1]) h.bill(s * .52, -.45, -2.14, 1.0, 1.0);
  return { op: m, brake: g, head: h };
}
export function wheelMesh(side) { const m = new Mesh().set({ tex: 'dash', col: [.8, .8, .8] }), R = .32, W = .11, n = 10, q = new Mesh().set({ tex: 'wheel' }); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (A, x) => [x, Math.sin(A) * R, Math.cos(A) * R]; m.quad(p(a, -W), p(a, W), p(b, W), p(b, -W), { out: [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)], uv: [0, 0, 1, .2] }); } for (const s of [-1, 1]) q.quad([s * W, -R, -R], [s * W, -R, R], [s * W, R, R], [s * W, R, -R], { out: [s, 0, 0] }); return { op: m, cut: q }; }

export function cockpit() {
  const m = new Mesh(), P = (c, o = {}) => m.set({ tex: 'dash', col: (c || [1.1, 1.05, 1.1]).map(v => v * 1.45), ...o });
  P(); // dashboard: a deep shelf, a cowl over the clock, a console
  m.quad([-.80, .235, -.52], [.80, .235, -.52], [.80, .27, -1.02], [-.80, .27, -1.02], { out: [0, 1, 0], uv: [0, 0, 4, 1.4], col: [[1.1, 1.05, 1.1], [1.1, 1.05, 1.1], [.55, .52, .58], [.55, .52, .58]] }); m.quad([-.80, .235, -.52], [.80, .235, -.52], [.80, .02, -.44], [-.80, .02, -.44], { out: [0, 0, 1], uv: [0, 0, 4, .8] }); m.quad([-.80, .02, -.44], [.80, .02, -.44], [.80, -.25, -.62], [-.80, -.25, -.62], { out: [0, 0, 1], uv: [0, 0, 4, .8] });
  P([1.3, 1.2, 1.2]); m.box(WHEEL.c[0], .235, -.56, .40, .165, .16, { rep: .5, top: .8 }); m.set({ tex: 'gauge', col: [1, 1, 1] }); const c = WHEEL.c[0]; m.quad([c - .072, .245, -.476], [c + .072, .245, -.476], [c + .072, .386, -.482], [c - .072, .386, -.482], { out: [0, 0, 1] }); 
  P([.95, .9, .95]); m.box(0, -.3, .1, .26, .22, 1.2, { rep: .6 }); m.set({ tex: 'leather', col: [1, 1, 1] }); m.tube([[.02, .10, -.06, .028], [.01, -.06, -.02, .018]], 6, { rep: .2 }); m.box(.02, .08, -.06, .05, .06, .05, { rep: .2, top: .8 });
  // doors
  for (const s of [-1, 1]) { P([1, .95, 1]); m.quad([s * .80, -.3, -.95], [s * .80, -.3, 1.1], [s * .80, .285, 1.1], [s * .80, .27, -.95], { out: [-s, 0, 0], uv: [0, 0, 5, 1.6] }); m.set({ tex: 'paint' }); m.quad([s * .80, .285, 1.1], [s * .80, .27, -1.0], [s * .87, .26, -1.0], [s * .87, .275, 1.1], { out: [0, 1, 0], uv: [0, .5, 1, .6] }); m.set({ tex: 'leather', col: [1.2, 1.1, 1.1] }); m.box(s * .76, .06, .12, .08, .05, .5, { rep: .5 }); }
  // pillars, roof, screen surround
  P([.75, .72, .8]); for (const s of [-1, 1]) { m.tube([[s * .60, .93, -.18, .032], [s * .70, .62, -.60, .036], [s * .80, .27, -1.0, .042]], 5, { rep: .6 }); m.tube([[s * .60, .93, -.18, .03], [s * .61, .945, .3, .03], [s * .60, .93, .85, .04], [s * .78, .3, 1.15, .05]], 5, { rep: .6 }); } m.tube([[-.60, .935, -.18, .03], [.60, .935, -.18, .03]], 5, { rep: .6 }); m.quad([-.60, .95, -.18], [.60, .95, -.18], [.60, .95, .9], [-.60, .95, .9], { out: [0, -1, 0], uv: [0, 0, 3, 3] }); m.quad([-.7, -.3, 1.12], [.7, -.3, 1.12], [.6, .55, 1.05], [-.6, .55, 1.05], { out: [0, 0, -1], uv: [0, 0, 3, 2] });
  // seats
  m.set({ tex: 'leather', col: [1.1, 1, 1.05] }); for (const x of [-.37, .37]) { m.box(x, -.3, .28, .46, .14, .5, { rep: .5 }); if (x > 0) { m.box(x, -.16, .56, .46, .66, .12, { rep: .5, top: .9, shz: .16 }); m.box(x, .5, .72, .24, .16, .09, { rep: .5 }); } } P([.5, .5, .55]); m.quad([-.8, -.3, -.7], [.8, -.3, -.7], [.8, -.3, 1.1], [-.8, -.3, 1.1], { out: [0, 1, 0], uv: [0, 0, 4, 4] });
  // the dashboard television and the mirror housing
  const T = TV; m.set({ tex: 'bark', col: [1.6, 1.35, 1.2] }); m.at(T.c[0], T.c[1] - T.h / 2 - .03, T.c[2], T.yaw); m.box(0, 0, -.07, T.w + .07, T.h + .06, .13, { rep: .4 }); m.set({ tex: 'dash', col: [.6, .6, .6] }); m.box(0, .012, -.012, T.w + .03, T.h + .03, .02, { rep: .5 }); m.set({ tex: 'bark', col: [1, .9, .9] }); for (const s of [-1, 1]) m.tube([[s * .15, .46, -.13, .0035], [s * .02, T.h + .05, -.07, .005]], 4); m.at(0, 0, 0);
  const M = MIRROR; P([.7, .7, .75]); m.at(M.c[0], M.c[1] - M.h / 2 - .01, M.c[2], M.yaw); m.box(0, 0, -.022, M.w + .02, M.h + .02, .03, { rep: .4 }); m.at(0, 0, 0); m.tube([[M.c[0], .945, M.c[2] + .1, .008], [M.c[0], M.c[1], M.c[2] - .02, .008]], 4);
  // what you can see of the car outside
  m.set({ tex: 'paint', col: [1, 1, 1] }); const st = [[-.98, .80, .275], [-1.35, .81, .225], [-1.75, .78, .15], [-2.05, .68, .05]]; for (let i = 0; i < 3; i++) { const [z, w, y] = st[i], [Z, W, Y] = st[i + 1]; for (const s of [-1, 1]) { m.quad([0, y + .03, z], [0, Y + .03, Z], [s * W * .62, Y + .035, Z], [s * w * .62, y + .035, z], { out: [0, 1, 0], uv: [0, .28 + i * .06, .5, .16 + i * .06] }); m.quad([s * w * .62, y + .035, z], [s * W * .62, Y + .035, Z], [s * W, Y - .03, Z], [s * w, y - .03, z], { out: [0, 1, 0], uv: [.5, .45, 1, .3] }); } }
  return { op: m };
}
export function steeringWheel() { const m = new Mesh().set({ tex: 'leather' }), n = 18, r = WHEEL.r, p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r, 0, .0155]); } m.tube(p, 6, { rep: .1 }); m.set({ tex: 'dash', col: [1.6, 1.5, 1.5] }); for (const a of [Math.PI * 1.02, -.02 * Math.PI, -Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), w = .018, q = (t, k, z) => [c * t - s * k, s * t + c * k, z]; m.quad(q(.03, -w, -.012), q(r, -w, 0), q(r, w, 0), q(.03, w, -.012), { two: true }); } m.set({ tex: 'glove', col: [1, 1, 1] }); m.cyl; m.box(0, -.035, -.012, .085, .07, .03, { rep: .1 }); m.set({ tex: 'plain', col: [1.9, 1.8, 1.4] }); m.box(0, r - .016, .002, .014, .032, .036, {}); return { op: m }; }
export function needle() { const m = new Mesh().set({ tex: 'plain', col: [2, .45, .25] }); m.quad([-.002, -.01, 0], [.002, -.01, 0], [.0014, .056, 0], [-.0014, .056, 0], { two: true }); return { op: m }; }
export function glove(s) { // s = +1 right, -1 left; held as a loose fist round a bar along +x
  const m = new Mesh().set({ tex: 'glove' }); m.box(0, -.045, .025, .085, .085, .035, { rep: .12, bottom: 1 }); for (let i = 0; i < 4; i++) { const x = -.033 + i * .022; m.box(x, .022, .004, .019, .022, .05, { rep: .12, bottom: 1 }); m.box(x, -.024, -.026, .018, .05, .02, { rep: .12, bottom: 1 }); } m.box(s * .048, -.012, -.004, .022, .022, .06, { rep: .12, bottom: 1 }); m.set({ tex: 'leather', col: [.9, .9, 1.1] }); m.tube([[0, -.062, .135, .043], [0, -.045, .085, .036], [0, -.03, .04, .03]], 7, { rep: .15 }); return { op: m }; }
