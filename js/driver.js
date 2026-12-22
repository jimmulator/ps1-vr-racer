// Rivals drive the same car through the same pedals and wheel you do.
import { clamp, lerp, mod, quat, smooth } from './math.js';
import { SPEC } from './car.js';
export class Driver {
  constructor(car, skill = .93, seed = 0) { this.car = car; this.skill = skill; this.off = 0; this.seed = seed; car.assist = { abs: true, tc: true, auto: true }; }
  update(dt, cars) {
    const c = this.car, T = c.T, h = c.hint, sp = Math.max(0, c.fwd || 0), fi = h.i + (h.f || 0);
    // Go round whoever is ahead.
    let want = 0, brakeFor = 0;
    if (cars) for (const o of cars) if (o !== c) {
      let ds = (o.hint.i - h.i) * T.ds; if (ds > T.L / 2) ds -= T.L; if (ds < -T.L / 2) ds += T.L;
      const lat = o.hint.d - h.d, close = sp - (o.fwd || 0);
      if (ds > -4 && ds < 10 + Math.max(0, close) * 2.2 && Math.abs(lat) < 2.6) {
        const side = o.hint.d > T.line[h.i] * .4 ? -1 : 1; want = o.hint.d + side * 2.9 - T.line[(h.i + 8) % T.N];
        if (ds > 3 && Math.abs(lat) < 1.9 && close > 0) brakeFor = Math.max(brakeFor, clamp(close * close / (2 * Math.max(1, ds - 5)) / 9, 0, 1));
      }
    }
    this.off += clamp(want - this.off, -2.2 * dt, 2.2 * dt);
    const look = 5 + sp * .34, li = fi + look / T.ds, i = Math.floor(mod(li, T.N)), lim = T.hw[i] - 1.1;
    const wob = Math.sin(c.t * .37 + this.seed * 9) * .35, tgt = T.at(li, clamp(T.line[i] + this.off + wob, -lim, lim));
    const l = quat.irot(c.q, [tgt[0] - c.p[0], 0, tgt[2] - c.p[2]]), k = 2 * l[0] / (l[0] * l[0] + l[2] * l[2]);
    const lv = quat.irot(c.q, c.v), beta = sp > 4 ? Math.atan2(lv[0], sp) : 0;
    let st = Math.atan(k * 2.56) + k * sp * sp * .0021 + clamp(beta, -.3, .3) * .55 ;
    c.in.steer = clamp(st / SPEC.lock, -1, 1);
    const V = T.lineV, a = (h.i + 2) % T.N, target = V[a] * this.skill * (1 - .05 * Math.min(1, Math.abs(this.off) / 3));
    // Look down the road for the hardest stop we will need to make.
    let need = 0; for (let n = 2; n < 90; n += 4) { const j = (h.i + n) % T.N, vt = V[j] * this.skill; if (vt < sp) need = Math.max(need, (sp * sp - vt * vt) / (2 * n * T.ds)); }
    const e = target - sp; let thr = clamp(e * .5 + .25, 0, 1), br = 0;
    if (need > 6.6 || e < -2.5) { thr = 0; br = clamp(Math.max(need / 10.5, -e * .16), 0, 1); }
    if (brakeFor > .15) { thr = 0; br = Math.max(br, brakeFor); }
    if (sp < 1.5 && c.t > 3 && Math.abs(h.d) > T.hw[h.i]) thr = .6;
    c.in.throttle += clamp(thr - c.in.throttle, -8 * dt, 5 * dt); c.in.brake = br;
  }
}
