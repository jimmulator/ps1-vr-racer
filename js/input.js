// Pedals and steering from whatever is to hand: Touch controllers (thumbstick, or by
// gripping the wheel itself), a gamepad, the keyboard, or a phone's glass.
import { clamp, lerp } from './math.js';
import { WHEEL } from './models.js';
import { SPEC } from './car.js';
import { QUEST } from './gate.js';
import { PHONE } from './phone.js';
export const TURN = 3.4; // radians of wheel rotation at full lock
export class Input {
  constructor() {
    this.key = {}; this.edge = {}; this.wheel = 0; this.st = 0; this.hands = [null, null]; this.touch = { on: false, x: 0, thr: 0, brk: 0 }; this.prev = {}; this.device = PHONE ? 'touch' : 'key'; this.th = 0; this.br = 0;
    addEventListener('keydown', e => { if (e.repeat) return; this.key[e.code] = 1; this.edge[e.code] = 1; this.device = 'key'; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => this.key[e.code] = 0); addEventListener('blur', () => this.key = {});
    // One pointer, held: a mouse, or a Quest controller aimed at the flat page. Left and right of centre steers, high is throttle, low is brake.
    this.ray = { on: false, x: 0, y: 0 }; const isRay = e => QUEST || e.pointerType !== 'touch', aim = e => { const r = this.ray; r.x = clamp((e.clientX / innerWidth - .5) / .32, -1, 1); r.y = e.clientY / innerHeight; };
    addEventListener('pointerdown', e => { if (!isRay(e) || e.target.id !== 'c') return; aim(e); this.ray.on = true; this.device = 'ray'; }); addEventListener('pointermove', e => { if (isRay(e)) aim(e); }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => this.ray.on = false);
    const tp = e => { if (PHONE || isRay(e) || e.type === 'pointerdown' && e.target.id !== 'c') return; this.device = 'touch'; const w = innerWidth, t = this.touch; t.on = true; if (e.clientX < w * .5) { if (e.type === 'pointerdown') t.sx = e.clientX, t.sid = e.pointerId; if (e.pointerId === t.sid) t.x = clamp((e.clientX - t.sx) / (w * .14), -1, 1); } else if (e.pointerId !== t.sid) { const b = e.clientY > innerHeight * .62; t.thr = b ? 0 : 1; t.brk = b ? 1 : 0; t.pid = e.pointerId; } }, up = e => { const t = this.touch; if (e.pointerId === t.sid) t.x = 0, t.sid = null; if (e.pointerId === t.pid) t.thr = t.brk = 0; }; for (const n of ['pointerdown', 'pointermove']) addEventListener(n, e => { if (n === 'pointermove' && e.pointerId !== this.touch.sid && e.pointerId !== this.touch.pid) return; tp(e); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
  }
  hit(n, v) { const p = this.prev[n]; this.prev[n] = v; return v && !p; }
  // xr: list of {hand, gp, pos (cockpit space)}; returns this frame's controls.
  read(dt, car, xr) {
    const o = { up: 0, down: 0, ok: 0, back: 0, menuY: 0, menuX: 0, reset: 0, recentre: 0, pause: 0, view: 0, pixels: 0, hand: 0 }; let thr = 0, brk = 0, sx = 0, analog = false, grab = false; const E = this.edge, K = this.key, sp = Math.max(0, car.fwd || 0);
    if (xr) for (const c of xr) {
      const b = c.gp?.buttons || [], ax = c.gp?.axes || [], L = c.hand === 'left', q = i => (b[i]?.value || 0), pr = i => !!b[i]?.pressed, x = ax[2] ?? ax[0] ?? 0, y = ax[3] ?? ax[1] ?? 0, n = c.hand; this.device = 'xr'; if (Math.abs(x) > Math.abs(sx)) sx = x, analog = true; if (L) brk = Math.max(brk, q(0)); else thr = Math.max(thr, q(0));
      if (this.hit(n + 'a', pr(4))) { L ? o.down = 1 : o.up = 1; o.ok = 1; } if (this.hit(n + 'b', pr(5))) L ? o.pause = 1 : o.reset = 1; if (this.hit(n + 's', pr(3))) L ? o.pixels = 1 : o.recentre = 1; if (this.hit(n + 't', q(0) > .6)) o.ok = 1; const my = Math.abs(y) > .6 ? Math.sign(y) : 0, mx = Math.abs(x) > .6 ? Math.sign(x) : 0; if (this.hit(n + 'y' + my, my)) o.menuY = my; if (!my) this.prev[n + 'y1'] = this.prev[n + 'y-1'] = 0; if (this.hit(n + 'x' + mx, mx)) o.menuX = mx; if (!mx) this.prev[n + 'x1'] = this.prev[n + 'x-1'] = 0;
      // Taking hold of the wheel.
      const h = L ? 0 : 1; let H = this.hands[h]; if (c.pos && q(1) > .5) { const d = c.pos.map((v, i) => v - WHEEL.c[i]), ct = Math.cos(WHEEL.tilt), s = Math.sin(WHEEL.tilt), v = d[1] * ct - d[2] * s, depth = d[1] * s + d[2] * ct, a = Math.atan2(v, d[0]), r = Math.hypot(d[0], v); if (!H && r < .30 && r > .06 && Math.abs(depth) < .2) H = this.hands[h] = { a, r }; else if (H) { if (r > .05) { let da = a - H.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; H.da = da; H.a = a; } } } else this.hands[h] = null;
    } else this.hands = [null, null];
    const held = this.hands.filter(Boolean); if (held.length) { grab = true; let d = 0; for (const h of held) d += (h.da || 0) / held.length, h.da = 0; this.wheel = clamp(this.wheel + d, -TURN, TURN); }
    for (const g of navigator.getGamepads?.() || []) { if (!g || !g.connected || g.mapping !== 'standard') continue; const b = i => g.buttons[i]?.value || 0; if (Math.abs(g.axes[0]) > .08 || b(7) > .05 || b(6) > .05 || b(0)) this.device = 'pad'; if (Math.abs(g.axes[0]) > Math.abs(sx)) sx = Math.abs(g.axes[0]) > .06 ? g.axes[0] : 0, analog = true; thr = Math.max(thr, b(7)); brk = Math.max(brk, b(6)); o.hand = Math.max(o.hand, b(1)); const my = b(13) ? 1 : b(12) ? -1 : 0, mx = b(15) ? 1 : b(14) ? -1 : 0; if (this.hit('py' + my, my)) o.menuY = my; if (!my) this.prev.py1 = this.prev['py-1'] = 0; if (this.hit('px' + mx, mx)) o.menuX = mx; if (!mx) this.prev.px1 = this.prev['px-1'] = 0; if (this.hit('p0', b(0))) o.ok = 1; if (this.hit('p5', b(5))) o.up = 1; if (this.hit('p4', b(4))) o.down = 1; if (this.hit('p9', b(9))) o.pause = 1; if (this.hit('p3', b(3))) o.view = 1; if (this.hit('p8', b(8))) o.reset = 1; }
    const kx = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0); if (kx) sx = kx; const kt = K.ArrowUp || K.KeyW ? 1 : 0, kb = K.ArrowDown || K.KeyS ? 1 : 0; this.th += clamp(kt - this.th, -6 * dt, 4 * dt); this.br += clamp(kb - this.br, -8 * dt, 5 * dt); thr = Math.max(thr, this.th, this.touch.thr); brk = Math.max(brk, this.br, this.touch.brk); if (this.touch.x) sx = this.touch.x, analog = true; if (K.Space) o.hand = 1;
    const ry = this.ray; if (!xr && ry.on) { if (ry.y > .7) brk = 1; else thr = 1; } if (!xr && !kx && (ry.on || QUEST && this.device === 'ray')) { sx = Math.abs(ry.x) > .06 ? ry.x : 0; analog = true; }
    if (E.ArrowUp || E.KeyW) o.menuY = -1; if (E.ArrowDown || E.KeyS) o.menuY = 1; if (E.ArrowLeft || E.KeyA) o.menuX = -1; if (E.ArrowRight || E.KeyD) o.menuX = 1; if (E.Enter || E.NumpadEnter) o.ok = 1; if (E.Escape || E.KeyP) o.pause = 1; if (E.KeyE || E.ShiftRight) o.up = 1; if (E.KeyQ || E.ControlRight) o.down = 1, o.quit = 1; if (E.KeyR) o.reset = 1; if (E.KeyC || E.KeyV) o.view = 1; if (E.KeyX) o.pixels = 1; this.edge = {};
    let steer; if (grab) { steer = -this.wheel / TURN * 1.15; this.st = steer; } else {
      // Thumbs are quicker than arms: the useful range of lock shrinks with speed.
      const lim = clamp((2.56 * 12 / Math.max(20, sp * sp) + .15) / SPEC.lock, .2, 1), t = Math.sign(sx) * Math.pow(Math.abs(sx), 1.5) * lim; let help = 0; if (car.assist.steer && sp > 8) { const l = car.beta || 0; help = clamp(l * .75 - Math.sign(l) * .03, -.3, .3) / SPEC.lock * (Math.abs(l) > .04 ? 1 : 0); }
      const rate = (analog ? 5.5 : kx ? 1.9 : 3.2) * lerp(1, .6, clamp(sp / 60, 0, 1)); this.st += clamp(clamp(t + help, -1, 1) - this.st, -rate * dt, rate * dt); steer = this.st; this.wheel += (-steer * TURN / 1.15 - this.wheel) * Math.min(1, dt * 18); }
    o.throttle = thr; o.brake = brk; o.steer = clamp(steer, -1, 1); o.grab = grab; return o;
  }
}
