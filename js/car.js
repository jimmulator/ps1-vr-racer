// The car. A rigid body on four sprung wheels, brush-style combined-slip tyres with
// load sensitivity and heat, a clutch, a six-speed box, a limited-slip diff and aero.
// Local axes: +x right, +y up, -z forward. SI units. Step it at 250 Hz or faster.
import { clamp, lerp, smooth, quat } from './math.js';

export const SPEC = {
  m: 1240, I: [1780, 1960, 520], h: .46,
  a: 1.26, b: 1.30, tw: .76, R: .32, Iw: 1.25,          // axle offsets, half track, wheel
  kF: 54000, kR: 58000, cb: [3600, 3900], cr: [5600, 5900], arbF: 21000, arbR: 9500,
  travel: .13, mount: .10,                               // spring hardpoint above the CG-to-hub line
  gears: [3.15, 2.12, 1.58, 1.24, 1.01, .84], rev: -3.1, final: 3.92, eff: .92,
  Ie: .15, idle: 950, redline: 7800, clutch: 620,
  torque: [[0, 130], [1000, 185], [2000, 238], [3000, 276], [4000, 305], [5200, 326], [6200, 318], [7000, 296], [7800, 258], [8400, 160]],
  brake: 4300, bias: .62, cda: .64, clF: .30, clR: .55,
  muF: 1.21, muR: 1.27, F0: 3100, sens: .055,
  px: .105, pyF: .135, pyR: .122, lock: .56,
};
const G = 9.81, RPM = 60 / (2 * Math.PI);
const S = SPEC;
const curve = r => { const t = S.torque; for (let i = 1; i < t.length; i++) if (r < t[i][0]) return lerp(t[i - 1][1], t[i][1], (r - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return 0; };
// Normalised tyre curve: rises to 1 at rho = 1, then falls away to about .78.
const magic = r => Math.sin(1.44 * Math.atan(1.915 * r));

export class Car {
  constructor(track) {
    this.T = track; this.hint = { i: 0 };
    this.assist = { abs: true, tc: true, auto: true, steer: true };
    this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0];
    this.wheels = [0, 1, 2, 3].map(i => ({
      x: i & 1 ? S.tw : -S.tw, z: i < 2 ? -S.a : S.b, front: i < 2, om: 0, ang: 0, sx: 0, sy: 0, comp: .06, pc: .06,
      Fz: 3000, Fx: 0, Fy: 0, rho: 0, temp: 75, slip: 0, surf: 0, g: { i: 0 }, steer: 0, y: 0,
    }));
    this.in = { throttle: 0, brake: 0, steer: 0, clutch: 0, hand: 0 };
    this.gear = 1; this.we = S.idle / RPM; this.locked = false; this.shiftT = 0; this.nextGear = 1; this.hold = 0;
    this.hit = 0; this.draft = 0; this.fwd = 0; this.acc = [0, 0, 0]; this.steer = 0; this.Mz = 0; this.stuck = 0; this.t = 0; this.locked = false;
  }
  place(fi, d = 0) {
    const T = this.T, i = Math.floor(fi) % T.N, g = T.grade[i], f = [T.tx[i], g, T.tz[i]], n = [-(g * T.tx[i] - T.bank[i] * T.tz[i]), 1, -(g * T.tz[i] + T.bank[i] * T.tx[i])];
    this.q = quat.look(f, n); this.p = T.at(fi, d, S.h + .01); this.v = [0, 0, 0]; this.w = [0, 0, 0];
    this.hint.i = i; this.gear = 1; this.nextGear = 1; this.shiftT = 0; this.we = S.idle / RPM; this.locked = false; this.steer = 0;
    for (const w of this.wheels) { w.g.i = i; w.om = w.sx = w.sy = 0; w.comp = w.pc = .06; }
    T.query(this.p[0], this.p[2], this.hint);
  }
  get rpm() { return this.we * RPM; }
  get speed() { return Math.hypot(...this.v); }
  shift(d) {
    if (this.shiftT > 0) return;
    let n = this.gear + d; if (n < -1 || n > 6) return;
    const fwd = -quat.irot(this.q, this.v)[2];
    if (n === -1 && fwd > 3 || n === 1 && fwd < -3) return;
    if (d < 0 && n > 0 && fwd / S.R * S.gears[n - 1] * S.final * RPM > S.redline + 500) return; // money-shift guard
    this.nextGear = n; this.shiftT = d > 0 ? .13 : .17; this.locked = false;
  }
  ratio(g = this.gear) { return g === 0 ? 0 : g < 0 ? S.rev * S.final : S.gears[g - 1] * S.final; }

  step(dt) {
    const T = this.T, I = this.in, W = this.wheels, q = this.q, v = this.v, w = this.w, p = this.p;
    this.t += dt;
    const lv = quat.irot(q, v), fwd = -lv[2], spd = Math.hypot(...v);
    // --- gearbox ---------------------------------------------------------
    let thr = clamp(I.throttle, 0, 1), brk = clamp(I.brake, 0, 1);
    if (this.assist.auto) {
      if (this.gear < 0) { [thr, brk] = [brk, thr]; }
      const want = this.gear < 0 ? I.throttle > .1 && I.brake < .1 : I.brake > .3 && I.throttle < .1;
      this.hold = !this.park && Math.abs(fwd) < .7 && want ? this.hold + dt : 0;
      if (this.hold > .35) { this.gear = this.nextGear = this.gear < 0 ? 1 : -1; this.locked = false; this.hold = 0; }
      if (this.gear > 0 && this.shiftT <= 0) {
        const r = this.rpm, down = this.gear > 1 ? Math.max(0, fwd) / S.R * this.ratio(this.gear - 1) * RPM : 9e9;
        const drive = Math.max(0, fwd) / S.R * this.ratio() * RPM;
        if (r > 7550 && drive > 7000 && this.gear < 6 && thr > .1) this.shift(1);
        else if (down < lerp(3900, 6500, Math.max(thr, brk))) this.shift(-1);
      }
    }
    if (this.shiftT > 0) { this.shiftT -= dt; if (this.shiftT <= 0) this.gear = this.nextGear; }
    // --- steering --------------------------------------------------------
    const rate = 9 * dt; this.steer += clamp(clamp(I.steer, -1, 1) - this.steer, -rate, rate);
    const st = this.steer * S.lock;

    // --- suspension ------------------------------------------------------
    const up = quat.rot(q, [0, 1, 0]);
    let F = [0, -S.m * G, 0], M = [0, 0, 0]; // world force, world torque
    const push = (r, f) => { F[0] += f[0]; F[1] += f[1]; F[2] += f[2]; M[0] += r[1] * f[2] - r[2] * f[1]; M[1] += r[2] * f[0] - r[0] * f[2]; M[2] += r[0] * f[1] - r[1] * f[0]; };
    const ww = quat.rot(q, w);
    for (const wh of W) {
      const top = quat.rot(q, [wh.x, S.mount, wh.z]), hx = p[0] + top[0], hy = p[1] + top[1], hz = p[2] + top[2];
      const reach = S.mount + S.h + .06; // droop length to the tread, below the hardpoint
      const g = T.query(hx - up[0] * .5, hz - up[2] * .5, wh.g);
      // Distance along -up to the local ground plane.
      const cx = p[0] + top[0] - up[0] * reach, cz = p[2] + top[2] - up[2] * reach;
      const gy = g.y - (g.nx * (cx - (hx - up[0] * .5)) + g.nz * (cz - (hz - up[2] * .5))) / g.ny;
      const pen = (gy - (hy - up[1] * reach)) * g.ny / Math.max(.3, up[0] * g.nx + up[1] * g.ny + up[2] * g.nz);
      wh.comp = clamp(pen, 0, S.travel + .1); wh.surf = g.surf;
      wh.r = [top[0] - up[0] * (reach - wh.comp), top[1] - up[1] * (reach - wh.comp), top[2] - up[2] * (reach - wh.comp)];
    }
    for (let i = 0; i < 4; i++) {
      const wh = W[i], o = W[i ^ 1], f = wh.front; let Fz = 0;
      if (wh.comp > 0) {
        const vel = (wh.comp - wh.pc) / dt, k = f ? S.kF : S.kR;
        Fz = k * wh.comp + (vel > 0 ? S.cb : S.cr)[f ? 0 : 1] * clamp(vel, -2.5, 2.5) + (f ? S.arbF : S.arbR) * (wh.comp - o.comp);
        if (wh.comp > S.travel) Fz += 260000 * (wh.comp - S.travel);
      }
      wh.Fz = clamp(Fz, 0, 26000); 
    }
    for (const wh of W) wh.pc = wh.comp;

    // --- tyres -----------------------------------------------------------
    let slipMax = 0; this.Mz = 0;
    for (const wh of W) {
      const g = wh.g, r = wh.r, a = wh.front ? st * (1 + .06 * Math.sign(st) * Math.sign(wh.x)) : 0; wh.steer = a;
      // Wheel forward direction (positive steer = right), projected on the ground.
      let d = quat.rot(q, [Math.sin(a), 0, -Math.cos(a)]); const n = [g.nx, g.ny, g.nz];
      const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d = [d[0] - n[0] * dn, d[1] - n[1] * dn, d[2] - n[2] * dn];
      const l = 1 / Math.hypot(...d); d[0] *= l; d[1] *= l; d[2] *= l;
      const s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]; // right
      const vc = [v[0] + ww[1] * r[2] - ww[2] * r[1], v[1] + ww[2] * r[0] - ww[0] * r[2], v[2] + ww[0] * r[1] - ww[1] * r[0]];
      const vx = vc[0] * d[0] + vc[1] * d[1] + vc[2] * d[2], vy = vc[0] * s[0] + vc[1] * s[1] + vc[2] * s[2];
      wh.d = d; wh.s = s; wh.vx = vx; wh.vy = vy;
      if (wh.Fz <= 0) { wh.sx *= .9; wh.sy *= .9; wh.Fx = wh.Fy = 0; wh.rho = 0; wh.slip = 0; wh.roll = 0; continue; }
      const py = wh.front ? S.pyF : S.pyR, relX = .16, relY = .32, avx = Math.abs(vx);
      const vs = wh.om * S.R - vx;
      const dsx = (vs - avx * wh.sx) / relX, dsy = (-vy - avx * wh.sy) / relY;
      wh.sx += dsx * dt / (1 + avx * dt / relX); wh.sy += dsy * dt / (1 + avx * dt / relY);
      wh.sx = clamp(wh.sx, -1.1, 1.1); wh.sy = clamp(wh.sy, -.9, .9);
      const damp = 1 / (1 + avx * .5); // carcass damping keeps a parked car still
      const kx = (wh.sx + clamp(dsx * .006, -.05, .05) * damp) / S.px, ky = (wh.sy + clamp(dsy * .012, -.05, .05) * damp) / py, rho = Math.hypot(kx, ky);
      const heat = 1 - .0000155 * clamp(wh.temp - 88, -70, 80) ** 2;
      const mu = (wh.front ? S.muF : S.muR) * g.mu * heat * (1 - S.sens * (wh.Fz / S.F0 - 1));
      const f = rho > 1e-6 ? mu * wh.Fz * magic(rho) / rho : 0;
      wh.Fx = f * kx; wh.Fy = f * ky; wh.rho = rho; wh.mu = mu;
      wh.slip = Math.hypot(vs, vy); slipMax = Math.max(slipMax, rho);
      wh.temp += dt * (Math.hypot(wh.Fx * vs, wh.Fy * vy) * .00085 + avx * .06 - (wh.temp - 28) * (.035 + avx * .0010));
      wh.roll = g.roll * wh.Fz * clamp(vx * 2, -1, 1);
      if (wh.front) this.Mz -= wh.Fy * (.035 * Math.max(0, 1 - rho * .8) + .012);
      // Lateral force acts near the roll centre, so not all of it becomes body roll.
      const lift = .09, fx = wh.Fx - wh.roll;
      push([r[0] + up[0] * .05, r[1] + up[1] * .05, r[2] + up[2] * .05], [d[0] * fx, d[1] * fx, d[2] * fx]);
      push([r[0] + up[0] * lift, r[1] + up[1] * lift, r[2] + up[2] * lift], [s[0] * wh.Fy, s[1] * wh.Fy, s[2] * wh.Fy]);
      push(r, [n[0] * wh.Fz, n[1] * wh.Fz, n[2] * wh.Fz]);
    }
    this.slip = slipMax;

    // --- engine, clutch, differential, brakes ----------------------------
    const RL = W[2], RR = W[3], GR = this.shiftT > 0 ? 0 : this.ratio();
    let t = thr; if (this.assist.tc && Math.abs(fwd) > 1) { const sl = Math.max(RL.sx, RR.sx) / S.px, yaw = Math.max(Math.abs(RL.sy), Math.abs(RR.sy)) / S.pyR; t *= clamp(1 - (Math.max(sl, .75 * yaw + .55 * sl) - .95) * 1.7, .08, 1); }
    if (this.shiftT > 0) t = this.nextGear > this.gear ? 0 : .7;
    const rpm = this.rpm; if (rpm > S.redline) this.cut = .035; if (this.cut > 0) { this.cut -= dt; t = 0; }
    const drag = 14 + rpm * .0068; let Te = t * (curve(rpm) + drag) - drag; if (rpm < S.idle) Te += (S.idle - rpm) * .5;
    this.load = t;
    const Tl = -RL.Fx * S.R, Tr = -RR.Fx * S.R, wa = (RL.om + RR.om) / 2, diffIn = d => clamp((RL.om - RR.om) * 90, -(60 + .32 * Math.abs(d)), 60 + .32 * Math.abs(d)); 
    let axle = 0, Ia = 2 * S.Iw, tq = 0;
    if (GR) {
      const wg = wa * GR, dw = this.we - wg;
      const engage = Math.abs(wg) * RPM > 2300 ? 1 : clamp((rpm - 1500) / 3600, 0, .95), cap = S.clutch * engage * (1 - I.clutch);
      if (!this.locked) {
        tq = cap * clamp(dw * .25, -1, 1); this.we += (Te - tq) / S.Ie * dt; axle = tq * GR * S.eff;
        const nd = this.we - (wa + (Tl + Tr + axle) / Ia * dt) * GR;
        if (engage === 1 && (nd * dw <= 0 || Math.abs(nd) < 4)) this.locked = true;
      } else {
        const J = Ia + S.Ie * GR * GR; tq = Te; axle = Te * GR * S.eff; Ia = J;
        const al = (Tl + Tr + axle) / J * GR; if (Math.abs(Te - S.Ie * al) > cap || engage < 1) this.locked = false;
      }
    } else { this.locked = false; const tgt = this.nextGear > 0 ? Math.max(S.idle, Math.abs(wa) * this.ratio(this.nextGear) * RPM) / RPM : S.idle / RPM; this.we += clamp((tgt - this.we) * 14, -1500, 1500) * dt; }
    const da = (Tl + Tr + axle) / Ia * dt, lsd = diffIn(axle);
    let dd = ((Tl - Tr) / 2 - lsd) / S.Iw * dt; const dif = (RL.om - RR.om) / 2;
    if (Math.abs(lsd) > 50 && dif * (dif + dd) < 0 && Math.abs(Tl - Tr) / 2 < Math.abs(lsd)) dd = -dif;
    RL.om = wa + da + dif + dd; RR.om = wa + da - dif - dd;
    for (const wh of W) {
      if (wh.front) wh.om -= wh.Fx * S.R / S.Iw * dt;
      let Tb = brk * S.brake * (wh.front ? S.bias : 1 - S.bias) * .5 * 1.55; if (!wh.front && I.hand) Tb += 1700 * I.hand;
      if (this.assist.abs && fwd > 2.5 && !(I.hand && !wh.front)) { const o = -wh.sx / S.px; const ab = wh.abs ?? 1; wh.abs = clamp(ab + dt * (o > 1.02 ? -14 : 9), .15, 1); Tb *= wh.abs; }
      const J = wh.front ? S.Iw : Ia / 2, dB = Tb / J * dt; wh.om = Math.abs(wh.om) <= dB ? 0 : wh.om - Math.sign(wh.om) * dB;
      wh.ang += wh.om * dt;
    }
    if (this.locked) this.we = (RL.om + RR.om) / 2 * GR;
    this.we = clamp(this.we, 40, 1000); if (this.locked && this.we * RPM < 1200) this.locked = false;

    // --- aero --------------------------------------------------------------
    const qd = .5 * 1.2 * spd * spd, cd = S.cda * (1 - .32 * this.draft);
    if (spd > .1) { const k = -qd * cd / spd; F[0] += v[0] * k; F[1] += v[1] * k; F[2] += v[2] * k; }
    const lf = qd * S.clF * (1 - .2 * this.draft), lr = qd * S.clR;
    push(quat.rot(q, [0, 0, -S.a]), up.map(c => -c * lf)); push(quat.rot(q, [0, 0, S.b]), up.map(c => -c * lr));

    // --- body against ground (kerb strikes, rollovers) -----------------------
    const hg = T.query(p[0], p[2], this.hint);
    if (up[1] < .8 || p[1] - hg.y < .3) for (const bx of [-.8, .8]) for (const by of [-.32, .72]) for (const bz of [-1.9, 1.9]) {
      const r = quat.rot(q, [bx * (by > 0 ? .75 : 1), by, bz * (by > 0 ? .4 : 1)]), dx = r[0], dz = r[2];
      const gy = hg.y - (hg.nx * dx + hg.nz * dz) / hg.ny, pen = gy - (p[1] + r[1]);
      if (pen > 0) {
        const vc = [v[0] + ww[1] * r[2] - ww[2] * r[1], v[1] + ww[2] * r[0] - ww[0] * r[2], v[2] + ww[0] * r[1] - ww[1] * r[0]];
        const fn = Math.max(0, 90000 * Math.min(pen, .3) - 5000 * vc[1]), ft = .45 * fn / Math.max(.5, Math.hypot(vc[0], vc[2]));
        push(r, [-vc[0] * ft, fn, -vc[2] * ft]);
      }
    }
    // --- integrate ------------------------------------------------------------
    const im = dt / S.m; v[0] += F[0] * im; v[1] += F[1] * im; v[2] += F[2] * im;
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    const ml = quat.irot(q, M), [Ix, Iy, Iz] = S.I;
    w[0] += (ml[0] - (Iz - Iy) * w[1] * w[2]) / Ix * dt; w[1] += (ml[1] - (Ix - Iz) * w[2] * w[0]) / Iy * dt; w[2] += (ml[2] - (Iy - Ix) * w[0] * w[1]) / Iz * dt;
    const dq = quat.mul(q, [w[0] * dt / 2, w[1] * dt / 2, w[2] * dt / 2, 0]); for (let i = 0; i < 4; i++) q[i] += dq[i]; quat.norm(q);
    for (let i = 0; i < 3; i++) this.acc[i] += ([F[0], F[1] + S.m * G, F[2]][i] / S.m - this.acc[i]) * Math.min(1, dt * 12);
    this.walls();
    this.hit *= 1 - 4 * dt; this.stuck = up[1] < .35 && spd < 3 ? this.stuck + dt : 0;
    this.fwd = fwd;
    if (!Number.isFinite(p[0] + v[0] + w[1] + q[0] + this.we)) this.place(this.hint.i || 0);
  }
  // Barriers: each corner of the body is kept inside the walls with a frictional impulse.
  walls() {
    const T = this.T, h = this.hint, i = h.i;
    if (h.d + 2.4 < T.wallR[i] && h.d - 2.4 > -T.wallL[i]) return;
    for (const c of [[-.88, -2.05], [.88, -2.05], [-.88, 1.95], [.88, 1.95]]) {
      const r = quat.rot(this.q, [c[0], 0, c[1]]), dn = -r[0] * h.tz + r[2] * h.tx, d = h.d + dn;
      const over = d > T.wallR[i] ? d - T.wallR[i] : d < -T.wallL[i] ? d + T.wallL[i] : 0; if (!over) continue;
      const sg = -Math.sign(over), n = [-h.tz * sg, 0, h.tx * sg]; // pointing back to the road
      this.p[0] += n[0] * Math.abs(over); this.p[2] += n[2] * Math.abs(over); h.d -= over;
      this.impulse(r, n, .2, .22);
    }
  }
  impulse(r, n, e, fr, ov) {
    const ww = quat.rot(this.q, this.w), v = this.v, yaw = ww[1], vc = [v[0] + yaw * r[2] - (ov ? ov[0] : 0), v[2] - yaw * r[0] - (ov ? ov[2] : 0)];
    const vn = vc[0] * n[0] + vc[1] * n[2]; if (vn >= 0) return 0;
    const rn = r[2] * n[0] - r[0] * n[2], j = -(1 + e) * vn / (1 / S.m + rn * rn / S.I[1]) * (ov ? .5 : 1);
    const t = [-n[2], n[0]], vt = vc[0] * t[0] + vc[1] * t[1], jt = -clamp(vt * S.m * .3, -fr * j, fr * j), rt = r[2] * t[0] - r[0] * t[1];
    v[0] += (n[0] * j + t[0] * jt) / S.m; v[2] += (n[2] * j + t[1] * jt) / S.m;
    const dw = (rn * j + rt * jt) / S.I[1], l = quat.irot(this.q, [0, dw, 0]); for (let k = 0; k < 3; k++) this.w[k] += l[k];
    this.hit = Math.max(this.hit, Math.min(1, -vn / 9)); return j;
  }
}
// Car against car: three discs along each body.
export function collide(a, b) {
  if (Math.abs(a.p[1] - b.p[1]) > 2 || Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) > 4.6) return;
  for (const az of [-1.25, 0, 1.25]) for (const bz of [-1.25, 0, 1.25]) {
    const ra = quat.rot(a.q, [0, 0, az]), rb = quat.rot(b.q, [0, 0, bz]);
    const dx = a.p[0] + ra[0] - b.p[0] - rb[0], dz = a.p[2] + ra[2] - b.p[2] - rb[2], d = Math.hypot(dx, dz); if (d > 1.82 || d < 1e-4) continue;
    const n = [dx / d, 0, dz / d], m = n.map(c => -c), push = (1.82 - d) / 2;
    a.p[0] += n[0] * push; a.p[2] += n[2] * push; b.p[0] -= n[0] * push; b.p[2] -= n[2] * push;
    const at = (c, r) => { const y = quat.rot(c.q, c.w)[1]; return [c.v[0] + y * r[2], 0, c.v[2] - y * r[0]]; };
    const pa = [ra[0] - n[0] * .9, 0, ra[2] - n[2] * .9], pb = [rb[0] + n[0] * .9, 0, rb[2] + n[2] * .9], va = at(a, pa), vb = at(b, pb);
    a.impulse(pa, n, .15, .15, vb); b.impulse(pb, m, .15, .15, va);
  }
}
