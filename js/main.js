import { PHONE, handheld } from './phone.js'; // first, so that it is ready before anything makes a sound
import { m4, quat, clamp, lerp, mod, smooth, TAU } from './math.js';
import { TRACKS } from './tracks.js';
import { load } from './loader.js';
import { Car, collide } from './car.js';
import { Driver } from './driver.js';
import { Renderer } from './render.js';
import { paintAll } from './tex.js';
import { Mesh } from './mesh.js';
import * as MD from './models.js';
import { Screen, drawTV, drawHUD, fmt, ORD } from './ui.js';
import { Input, TURN } from './input.js';
import { Sound } from './audio.js';
import { QUEST, SEND, check, why } from './gate.js';

// Opened as a channel of the Dead Air menu (js/channel.js), the page, its canvas and any running VR session belong to the menu, and are lent to us.
const HOST = window.DEADAIR_HOST || null, $ = id => id === 'c' && HOST ? HOST.canvas : (HOST?.root || document).querySelector('#' + id), q = new URLSearchParams(HOST ? '' : location.search); let parked = false;
const NAMES = ['YOU', 'M. HOLLOW', 'I. VESPER', 'ANSEL GREY', 'DR. TIDE', 'NO SIGNAL'], PAINT = [[1.15, .98, .55], [1.1, .28, .22], [.30, .62, .85], [.95, .92, .85], [.30, .72, .50], [.30, .27, .36]];
const START = 10, GRID = 5; // finish line and row spacing, in track samples
const save = { get: () => { try { return JSON.parse(localStorage.deadair || '{}'); } catch { return {}; } }, put: o => { try { localStorage.deadair = JSON.stringify(o); } catch {} } };

const CONTROLS = {
  xr: [['GAS', 'RIGHT TRIGGER'], ['BRAKE', 'LEFT TRIGGER'], ['STEER', 'EITHER STICK'], ['OR', 'GRIP + TURN WHEEL'], ['REVERSE', 'STOP, HOLD BRAKE'], ['RESET CAR', 'B'], ['MENU', 'Y'], ['RECENTRE', 'PRESS R STICK']],
  ray: [['GAS', 'HOLD TRIGGER / CLICK'], ['STEER', 'AIM LEFT OR RIGHT'], ['BRAKE', 'AIM LOW AND HOLD'], ['REVERSE', 'STOP, KEEP BRAKING'], ['MENU', 'BUTTON BELOW'], ['BETTER', 'PRESS ENTER VR']],
  touch: [['STEER', 'THE STICK'], ['GAS', 'BIG BUTTON'], ['BRAKE', 'SMALL ONE ABOVE'], ['REVERSE', 'STOP, KEEP BRAKING'], ['GEARS', 'AUTO, SEE SETTINGS']],
  pad: [['STEER', 'LEFT STICK'], ['GAS / BRAKE', 'RT / LT'], ['HANDBRAKE', 'B'], ['GEARS', 'RB / LB'], ['CAMERA', 'Y'], ['RESET CAR', 'BACK'], ['PAUSE', 'START']],
  key: [['STEER', 'A D OR ARROWS'], ['GAS / BRAKE', 'W S OR ARROWS'], ['HANDBRAKE', 'SPACE'], ['GEARS', 'E / Q'], ['CAMERA', 'C'], ['RESET CAR', 'R'], ['PAUSE', 'ESC']],
};

class Game {
  constructor() {
    const s = save.get(); this.opt = { auto: 1, tc: 1, abs: 1, help: 1, level: 1, nlap: 0, pix: 0, crt: 1, wob: 1, horizon: 1, units: 0, music: 6, ...(s.opt || {}) }; this.bests = s.bests || (s.best ? { sea: s.best } : {}); this.laps = 3; this.state = 'menu'; this.mode = 'race'; this.time = 0; this.count = 0; this.place = 1; this.zone = -1; this.zoneName = ''; this.zoneT = 0; this.view = 1; this.paused = false; this.sky = 0; this.shake = 0; this.whaleT = 9; this.ghost = null; this.dtS = 1 / 72;
  }
  async load(say) {
    const step = async (t, f) => { say(t); await new Promise(r => setTimeout(r, 20)); return f(); };
    this.R = new Renderer($('c')); const first = load(clamp(+(q.get('track') ?? this.opt.track ?? 0) || 0, 0, TRACKS.length - 1)); first.catch(() => {}); const tx = await step('MIXING PAINT', paintAll); this.R.textures(tx); say('BUILDING THE WORLD'); const w = await first; await step('LIGHTING LAMPS', () => w.W.upload(this.R)); this.adopt(w);
    const up = o => { const r = {}; for (const k in o) { const g = this.R.upload(o[k]); if (g) r[k] = g; } return r; }, b = MD.carBody(); this.g = { body: up({ op: b.op }), brake: up({ add: b.brake }), headl: up({ add: b.head }), wheel: up(MD.wheelMesh()), pit: up(MD.cockpit()), rim: up(MD.steeringWheel()), needle: up(MD.needle()), gl: [up(MD.glove(-1)), up(MD.glove(1))] };
    const sh = new Mesh().set({ tex: 'plain', col: [.13, .12, .17] }); sh.quad([-.84, 0, -1.95], [.84, 0, -1.95], [.84, 0, 1.95], [-.84, 0, 1.95], { out: [0, 1, 0] }); this.g.shadow = up({ op: sh });
    this.cars = NAMES.map((name, i) => { const car = new Car(this.T); return { name, car, ai: i ? new Driver(car, .9, i) : null, tint: PAINT[i], m: m4.create(), wm: [0, 1, 2, 3].map(() => m4.create()), sm: m4.create(), lap: 0, last: 0, best: null, lastLap: null, done: null, t0: 0 }; }); this.me = this.cars[0]; this.tv = new Screen(160, 120); this.hud = new Screen(320, 240); this.input = new Input(); this.snd = new Sound(); this.flagMeshes(up); this.menuMain(); this.lineUp(); this.apply(); this.M = { pit: m4.create(), rim: m4.create(), ndl: m4.create(), h: [m4.create(), m4.create()], tv: m4.create(), mir: m4.create(), t: m4.create() }; this.qc = [...this.me.car.q]; this.heave = 0;
  }
  adopt({ n, def, T, W }) { const old = this.W; this.n = n; this.def = def; this.T = T; this.W = W; this.ghost = null; this.camY = undefined; this.clock0 = this.clock || 0; if (this.cars) for (const r of this.cars) { r.car.T = T; r.car.hint = { i: 0 }; } if (old?.bag) this.R.free(old.bag); if (this.g?.marshal) this.dressMarshal(); }
  get best() { return this.bests[this.def.id] || null; }
  set best(t) { this.bests[this.def.id] = t; }
  // How far into the dream we are: 0 before the start, then 1, 2, 3 and on. Laps on a short circuit, thirds of a long one.
  get deep() { const l = this.me.lap; return l < 1 ? 0 : this.laps > 1 || l > 1 ? l + (this.laps > 1 ? 0 : 2) : 1 + Math.floor(this.sIdx(this.me.car) / this.T.N * 3); }
  // Change circuits. The one you are on stays up until the next is ready.
  async tune(n, then) {
    if (n === this.n) return then(); const def = TRACKS[n], back = this.menu; this.menu = { id: 'tune', sel: 0, title: () => 'TUNING IN', sub: () => def.name, items: () => [] }; const job = this.job = {};
    try { const w = await load(n); if (this.job !== job) return; for (const _ of w.W.uploading(this.R)) { await this.nextFrame(); if (this.job !== job) return this.R.free(w.W.bag); } this.job = null; this.adopt(w); this.opt.track = n; this.mode = 'race'; this.apply(); this.lineUp(); this.sky = 0; this.snd.play?.(n); then(); } catch (e) { console.error(e); this.job = null; this.menu = { id: 'oops', sel: 0, title: () => 'NO SIGNAL', sub: () => 'COULD NOT LOAD THIS TRACK', items: () => [{ label: 'BACK', go: () => { this.menu = back; } }] }; }
  }
  nextFrame() { return new Promise(r => { this.waiters = this.waiters || []; this.waiters.push(r); }); }
  menuTrack(mode) { if (TRACKS.length < 2) return this.ready(mode); this.menu = { id: 'track', sel: this.n, title: () => 'WHERE TO?', items: () => [...TRACKS.map((d, n) => ({ label: d.name, note: this.bests[d.id] ? fmt(this.bests[d.id]) : '', go: () => this.tune(n, () => this.ready(mode)) })), { label: 'BACK', go: () => this.menuMain() }] }; }
  // The marshal: a figure on the wall by the line, and a flag on a pole that lifts and drops.
  flagMeshes(up) { const m = new Mesh().set({ tex: 'plain', col: [.5, .42, .4] }), c = new Mesh().set({ tex: 'checker', fog: .4 }); m.tube([[0, 5.2, 0, .05], [0, -.4, 0, .07]], 5); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const p = (a, b) => { c.sway = a * .06; return [a * .62, 5.1 - b * .62, Math.sin(a * 1.1 + b * .3) * .16 * a / 3]; }; c.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), { two: true, uv: [i / 4, j / 4, (i + 1) / 4, (j + 1) / 4] }); } this.g.pole = up({ op: m, cut: c }); this.dressMarshal(); this.flagA = 1.35; this.fm = [m4.create(), m4.create()]; }
  // Whoever holds it belongs to the place.
  dressMarshal() { const f = new Mesh().set({ tex: this.def.marshal || 'watcher', col: [1.1, 1.1, 1.1] }); f.quad([-1.7, 0, 0], [1.7, 0, 0], [1.7, 3.6, 0], [-1.7, 3.6, 0], { two: true }); this.g.marshal = { cut: this.R.upload(f) }; }
  flag(d) {
    const T = this.T, i = START + 1, s = this.def.flagSide ?? -1, w = s < 0 ? T.wallL[i] : T.wallR[i], p = T.at(i, s * (w + .15), 1.05), yaw = quat.axis(0, 1, 0, Math.atan2(-T.tx[i], -T.tz[i])), t = this.clock || 0, last = Math.max(...this.cars.map(r => this.rivalsOn || r === this.me ? this.prog(r) / T.N : 0)), idle = this.state === 'menu';
    // Up at the lights, down on GO. Up again and waving as the winner comes home, and down as they cross.
    const up = idle || this.state === 'count' || (this.mode === 'race' && last > this.laps + .9 && last < this.laps + 1), aim = up ? .12 + Math.sin(t * (last > this.laps + .9 && !idle ? 7 : 1.6)) * .22 : 1.32; this.flagA += (aim - this.flagA) * Math.min(1, this.dtS * (up ? 5 : 11));
    m4.fromQP(this.fm[1], yaw, p); m4.fromQP(this.fm[0], quat.mul(yaw, quat.axis(0, 0, 1, s * this.flagA)), [p[0], p[1] + 1.9, p[2]]); d.push({ g: this.g.marshal, m: this.fm[1], affine: .3 }, { g: this.g.pole, m: this.fm[0], affine: .3 });
  }
  get rivalsOn() { return this.mode === 'race'; }
  apply() { const o = this.opt; Object.assign(this.me.car.assist, { auto: !!o.auto, tc: !!o.tc, abs: !!o.abs, steer: !!o.help }); this.R.opt.crt = o.crt; this.R.opt.snap = o.wob ? 1 : 0; this.R.opt.affine = o.wob ? .8 : 0; if (this.snd) this.snd.mus = o.music / 10; const lv = [[.78, .86], [.86, .93], [.92, .99]][o.level]; this.cars.forEach((r, i) => { if (r.ai) r.ai.base = lerp(lv[1], lv[0], (i - 1) / 4); }); save.put({ opt: o, bests: this.bests }); }
  lineUp() { this.cars.forEach((r, i) => { const slot = i ? i - 1 : 5; r.car.place(START - 7 - slot * GRID + this.T.N, slot & 1 ? 2.6 : -2.6); r.car.in = { throttle: 0, brake: 1, steer: 0, clutch: 0, hand: 0 }; r.lap = 0; r.best = r === this.me && this.mode === 'trial' ? this.best : null; r.lastLap = r.done = null; r.prev = this.sIdx(r.car); r.t0 = 0; r.max = 0; if (r.ai) r.ai.off = 0; }); if (this.mode === 'trial') this.me.car.place(START - 60 + this.T.N, 0), this.me.prev = this.sIdx(this.me.car); this.input && (this.input.wheel = this.input.st = 0); this.qc = [...this.me.car.q]; this.rec = []; }
  sIdx(c) { return mod(c.hint.i - START, this.T.N); }
  prog(r) { return r.lap * this.T.N + this.sIdx(r.car); }
  lapTime() { return this.state === 'race' || this.state === 'done' ? (this.me.done ?? this.time) - this.me.t0 : 0; }

  // --- menus -------------------------------------------------------------------
  menuMain() { this.menu = { id: 'main', sel: 0, items: () => [...(this.vrDoor && !this.xr ? [{ label: 'ENTER VR', go: () => this.vrDoor() }] : []), { label: this.vrDoor && !this.xr ? 'RACE ON THIS SCREEN' : 'RACE', go: () => this.menuTrack('race') }, { label: 'TIME TRIAL', go: () => this.menuTrack('trial') }, { label: 'CONTROLS', go: () => this.menuCtl() }, { label: 'SETTINGS', go: () => this.menuSet() }, { label: 'CHANGE CHANNEL', go: () => home() }] }; }
  // The first start on each kind of controller goes by way of this page.
  ready(mode) { const k = this.ctlKind(); if (this.seen?.[k]) this.begin(mode); else this.menuCtl(mode); }
  ctlKind() { return this.xr ? 'xr' : this.input.device; }
  menuCtl(mode) { this.menu = { id: 'ctl', sel: 0, title: () => 'CONTROLS', lines: () => (CONTROLS[this.ctlKind()] || CONTROLS.key).filter(l => l[0] !== 'BETTER' || this.vrDoor), items: () => [mode ? { label: this.xr ? 'PULL TRIGGER TO START' : 'START', go: () => { (this.seen ||= {})[this.ctlKind()] = 1; this.begin(mode); } } : { label: 'BACK', go: () => this.menuMain() }] }; }
  menuSet() { const o = this.opt, yn = (label, k) => ({ label, val: () => o[k] ? 'ON' : 'OFF', ch: () => o[k] = o[k] ? 0 : 1 }), pick = (label, k, v) => ({ label, val: () => v[o[k]], ch: d => o[k] = mod(o[k] + d, v.length) }); this.menu = { id: 'set', sel: 0, title: () => 'SETTINGS', items: () => [pick('RIVALS', 'level', ['NOVICE', 'CLUB', 'PRO']), { label: 'LAPS', val: () => o.nlap || 'TRACK', ch: d => o.nlap = mod(o.nlap + d, 11) }, pick('GEARS', 'auto', ['MANUAL', 'AUTO']), yn('TRACTION', 'tc'), yn('ABS', 'abs'), yn('SLIDE HELP', 'help'), pick('PICTURE', 'pix', ['320X240', '480X360', '640X480']), yn('TV GLOW', 'crt'), yn('WOBBLE', 'wob'), yn('CALM VIEW', 'horizon'), pick('SPEED', 'units', ['KM/H', 'MPH']), { label: 'MUSIC', val: () => o.music, ch: d => o.music = clamp(o.music + d, 0, 10) }, { label: 'BACK', go: () => this.menuMain() }] }; }
  menuDone() { const order = this.order(); this.menu = { id: 'done', sel: 0, title: () => this.place === 1 ? 'YOU WIN' : ORD[this.place - 1] + ' PLACE', sub: () => 'BEST LAP ' + fmt(this.me.best), table: () => order.map((r, i) => ({ pos: ORD[i], name: r.name, time: r.done ? fmt(r.done) : '- - -', me: r === this.me })), items: () => [{ label: 'RACE AGAIN', go: () => this.begin('race') }, ...(TRACKS.length > 1 ? [{ label: 'NEXT: ' + TRACKS[(this.n + 1) % TRACKS.length].name, go: () => this.tune((this.n + 1) % TRACKS.length, () => this.begin('race')) }] : []), { label: 'MAIN MENU', go: () => this.toMenu() }] }; this.state = 'menu'; }
  hint() { return this.input.device === 'ray' ? 'POINT AND CLICK TO CHOOSE' : this.input.device === 'touch' ? 'TAP TO CHOOSE' : this.input.device === 'pad' ? 'D-PAD: CHOOSE   A: SELECT' : 'ARROWS: CHOOSE   ENTER: SELECT'; }
  menuInput(o) { if (this.clock < this.deaf) return; const m = this.menu, it = m.items(); if (o.menuY) { m.sel = mod(m.sel + o.menuY, it.length); this.snd.beep(520, .05, .12); } const c = it[m.sel]; if (!c) return; if (c.ch && (o.menuX || o.ok)) { c.ch(o.menuX || 1); this.apply(); this.snd.beep(700, .06, .12); } else if (c.go && o.ok) { this.snd.beep(880, .12, .18); c.go(); } else if (o.pause && m.id !== 'main') this.toMenu(); }
  toMenu() { this.job = null; this.state = 'menu'; this.paused = false; this.mode = 'race'; this.menuMain(); this.lineUp(); this.sky = 0; }
  begin(mode) { this.mode = mode; this.laps = this.opt.nlap || this.def.laps; this.lineUp(); this.state = mode === 'race' ? 'count' : 'race'; this.countT = 4.2; this.count = 4; if (this.def.scary) this.snd.brace?.(); this.time = 0; this.msg = null; this.paused = false; this.sky = mode === 'trial' ? .0 : 0; this.zone = -1; this.place = 6; this.ghostPlay = null; }
  say(t, c, s = 2.4) { this.msg = [t, c]; this.msgT = s; }
  order() { return [...this.cars].filter(r => this.rivalsOn || r === this.me).sort((a, b) => (a.done ?? 1e9) - (b.done ?? 1e9) || this.prog(b) - this.prog(a)); }

  // --- one frame of game time ---------------------------------------------------
  tick(dt, xr) {
    const me = this.me, car = me.car, T = this.T, o = this.input.read(dt, car, xr); this.ctl = o; if (o.pixels) { this.opt.pix = mod(this.opt.pix + 1, 3); this.apply(); } if (o.view) this.view ^= 1; if (o.recentre) this.wantCentre = true;
    if (this.state === 'menu') this.menuInput(o); else { if (o.pause) { if (xr) return this.toMenu(); this.paused = !this.paused; } if (this.paused) { if (o.quit) this.toMenu(); return; } }
    this.clock = (this.clock || 0) + dt; if (this.msgT > 0 && (this.msgT -= dt) <= 0) this.msg = null; if (this.zoneT > 0) this.zoneT -= dt;
    const live = this.state === 'race' || this.state === 'done'; if (live) this.time += dt;
    if (this.state === 'count') { this.countT -= dt; const n = Math.ceil(this.countT - .2); if (n !== this.count) { this.count = n; this.snd.beep(n > 0 ? 440 : 880, n > 0 ? .18 : .6); } if (this.countT <= .2) { this.state = 'race'; this.count = 0; this.say('GO', '#ffc84c', 1); this.time = 0; if (this.T.def.sync) this.snd.restart?.(); } }
    const c = car.in, idle = this.state === 'menu', cd = this.state === 'count'; for (const r of this.cars) r.car.park = idle || cd; if (idle) Object.assign(c, { throttle: 0, brake: 1, steer: 0, hand: 0 }); else if (this.state === 'done') Object.assign(c, { throttle: 0, brake: .35, steer: o.steer, hand: 0 }); else Object.assign(c, { throttle: o.throttle, brake: cd ? 1 : o.brake, steer: o.steer, hand: cd ? 1 : o.hand }); if (cd) c.brake = 1, c.throttle = 0; if (!this.opt.auto && live) { if (o.up) car.shift(1); if (o.down) car.shift(-1); }
    if (o.reset && live) this.rescue(car); if (car.stuck > 2.5) this.rescue(car);
    const lv = quat.irot(car.q, car.v); car.beta = Math.abs(car.fwd) > 4 ? Math.atan2(lv[0], Math.abs(car.fwd)) : 0;
    // Slipstream.
    for (const r of this.cars) { let d = 0; if (this.rivalsOn) for (const k of this.cars) if (k !== r) { const l = quat.irot(r.car.q, [k.car.p[0] - r.car.p[0], 0, k.car.p[2] - r.car.p[2]]); if (l[2] < -3 && l[2] > -34 && Math.abs(l[0]) < 1.7) d = Math.max(d, 1 - (-l[2] - 3) / 31); } r.car.draft = d; }
    const n = Math.max(1, Math.ceil(dt / .002)), h = dt / n, g = this.rivalsOn ? this.cars.slice(1) : []; const all = g.map(r => r.car).concat(car);
    for (const r of g) { if (this.state === 'race' || this.state === 'done') { const gap = (this.prog(me) - this.prog(r)) * T.ds; r.ai.skill = r.ai.base + clamp(gap * .00016, -.025, .03); r.ai.update(dt, all); if (r.done) r.car.in.throttle *= .5; } else Object.assign(r.car.in, { throttle: 0, brake: 1, steer: 0 }); }
    for (let i = 0; i < n; i++) { car.step(h); if (i & 1 || n === 1) for (const r of g) r.car.step(n === 1 ? h : h * 2); }
    if (n & 1 && n > 1) for (const r of g) r.car.step(h);
    if (g.length) for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) collide(all[i], all[j]);
    if (live) for (const r of this.rivalsOn ? this.cars : [me]) this.laps_(r);
    if (this.rivalsOn && live) this.place = this.order().indexOf(me) + 1;
    if (car.hit > .12 && !(this.lastHit > .12)) { this.snd.thud(car.hit); this.pulse = 1; } this.lastHit = car.hit;
    const zn = T.zone[car.hint.i]; if (zn !== this.zone && !idle) { this.zone = zn; this.zoneName = this.def.zones[zn].name; this.zoneT = 3.2; }
    // The sky follows the race: one lap, one phase of the day.
    const tgt = idle ? .12 : Math.max(0, this.prog(me) / T.N - (me.lap ? 1 : 1)) * (this.def.laps < 2 && this.laps < 2 ? 1 : this.mode === 'race' ? 3 / this.laps * .72 : .6) + .05; this.sky += (Math.max(tgt, 0) - this.sky) * Math.min(1, dt * 1.5); if (!Number.isFinite(this.sky)) this.sky = 0;
    if ((this.whaleT -= dt) < 0) { this.whaleT = 14 + Math.random() * 22; let d = 1e9; for (const w of this.W.wh || []) d = Math.min(d, Math.hypot(w.m[12] - car.p[0], w.m[14] - car.p[2])); if (d < 700) this.snd.song(0, d); }
    // Ghost of your best lap.
    if (this.mode === 'trial' && live && me.lap > 0) { const t = this.time - me.t0; if (t * 12 > this.rec.length) this.rec.push([...car.p, ...car.q]); }
    const near = g.map(r => ({ r, d: Math.hypot(r.car.p[0] - car.p[0], r.car.p[2] - car.p[2]) })).sort((a, b) => a.d - b.d).slice(0, 2).map(({ r, d }) => { const rel = r.car.p.map((v, i) => v - car.p[i]), vr = rel.reduce((a, v, i) => a + v / (d + .1) * (r.car.v[i] - car.v[i]), 0); return { p: quat.irot(car.q, rel), rpm: r.car.rpm, vr }; }); this.snd.update(car, near, T.echo[car.hint.i], idle);
  }
  laps_(r) {
    const s = this.sIdx(r.car), N = this.T.N, me = r === this.me; if (r.prev > N * .8 && s < N * .2) { r.lap++; if (r.lap > (r.max || 0)) { r.max = r.lap; if (r.lap > 1) { const t = this.time - r.t0; r.lastLap = t; if (!r.best || t < r.best) { r.best = t; if (me) { if (!this.best || t < this.best) { this.best = t; this.say('RECORD ' + fmt(t), '#ffc84c', 4); if (this.mode === 'trial') this.ghost = this.rec; save.put({ opt: this.opt, bests: this.bests }); } else this.say(fmt(t), '#68c8b8', 3); } } else if (me) this.say(fmt(t), '#f4e8c8', 3); } r.t0 = this.time; if (me) { this.rec = []; if (this.mode === 'race' && r.lap === this.laps && this.laps > 1) this.say('FINAL LAP', '#ff7848', 3); }
      if (this.mode === 'race' && r.lap > this.laps && !r.done) { r.done = this.time; if (me) { this.place = this.order().indexOf(r) + 1; this.state = 'done'; this.say(ORD[this.place - 1], '#ffc84c', 4); this.snd.beep(660, .5); setTimeout(() => { if (this.state === 'done') this.menuDone(); }, 5000); } } } } else if (r.prev < N * .2 && s > N * .8) r.lap--; r.prev = s;
    if (r === this.me && Math.abs(r.car.fwd) > 6) { const T = this.T, h = r.car.hint, d = r.car.v[0] * h.tx + r.car.v[2] * h.tz; if (d < -5) this.say('WRONG WAY', '#ff7848', .5); }
  }
  rescue(car) { const i = car.hint.i; car.place(i, clamp(this.T.line[i], -3, 3)); this.input.st = this.input.wheel = 0; }

  // --- drawing --------------------------------------------------------------------
  scene(eye, inside, dt) {
    const { M, me, W, g, T } = this, car = me.car; W.car = car; W.inside = inside; const d = W.dyn(this.clock || 0, eye, this.state === 'menu' && !me.lap ? 2 : this.deep), env = W.env(this.sky, car.hint.i); W.curStars = env.stars; if (W.cues?.length) for (const c of W.cues.splice(0)) if (this.state === 'race') this.snd.scare?.(c); const expo = c => T.tunnel[c.hint.i] ? .12 : 1, tint = r => { const e = env.lamp; return r.tint; };
    for (const r of this.rivalsOn ? this.cars : [me]) { if (r === me && inside) continue; const c = r.car, e = expo(c), far = Math.hypot(c.p[0] - eye[0], c.p[2] - eye[2]); if (far > env.fogR[1]) continue; m4.fromQP(r.m, c.q, c.p); d.push({ g: g.body, m: r.m, exp: e, tint: r.tint, affine: .3, snap: .6 }); if (c.in.brake > .05 || env.stars > .4) d.push({ g: g.brake, m: r.m, tint: c.in.brake > .05 ? [1, .16, .1] : [.35, .05, .03], glow: c.in.brake > .05 ? .9 : .35 }); if (env.stars > .4 || e < 1) d.push({ g: g.headl, m: r.m, glow: .9 }); this.wheels(r, d, e, far); }
    this.flag(d); if (this.mode === 'trial' && this.ghost && this.state === 'race' && me.lap > 0) { const t = (this.time - me.t0) * 12, i = Math.floor(t), a = this.ghost[i], b = this.ghost[i + 1]; if (b) { const f = t - i; m4.fromQP(M.t, quat.nlerp(a.slice(3), b.slice(3), f), [0, 1, 2].map(k => lerp(a[k], b[k], f))); d.push({ g: { add: g.body.op }, m: M.t, tint: [.12, .3, .3], affine: .3 }); } }
    if (inside) { const e = expo(car), z = { exp: e, snap: 0, affine: 0 }; d.unshift({ g: g.pit, m: M.pit, tint: me.tint.map(v => .82 + v * .16), ...z }, { g: g.rim, m: M.rim, ...z }, { g: g.needle, m: M.ndl, ...z, env: { uAmb: [1, 1, 1], uGnd: [1, 1, 1] } }); for (const h of [0, 1]) d.unshift({ g: g.gl[h], m: M.h[h], ...z }); }
    const hd = quat.rot(car.q, [0, -.045, -1]), hp = car.p.map((v, i) => v + quat.rot(car.q, [0, .3, -1.6])[i]); return { env, time: this.clock || 0, chunks: W.chunksFor(this.state === 'menu' ? 1 : this.deep), dyn: d.filter(q => !q.mirror), back: d.filter(q => q.mirror), head: { p: hp, d: hd, k: Math.max(smooth(.4, .9, env.stars), T.tunnel[car.hint.i] ? .9 : 0) * (env.head ?? 1) } };
  }
  wheels(r, d, e, far) { const c = r.car, { g } = this; if (far < 160) c.wheels.forEach((w, i) => { const p = quat.rot(c.q, [w.x, -.14 + (w.comp - .06) - .0, w.z]).map((v, k) => v + c.p[k]), q = quat.mul(quat.mul(c.q, quat.axis(0, 1, 0, -w.steer)), quat.axis(1, 0, 0, -w.ang % TAU)); m4.fromQP(r.wm[i], q, p); d.push({ g: g.wheel, m: r.wm[i], exp: e, affine: .2, snap: .6 }); }); const h = c.hint; m4.fromQP(r.sm, quat.look([h.tx, 0, h.tz].map((v, i) => quat.rot(c.q, [0, 0, -1])[i]), [h.nx, h.ny, h.nz]), [c.p[0], h.y + .03, c.p[2]]); d.push({ g: this.g.shadow, m: r.sm, exp: 1, affine: 0, snap: .3 }); }
  // The cabin you sit in. `calm` lets the car pitch and roll beneath you while the horizon stays put.
  cabin(dt, hands) {
    const c = this.me.car, { M } = this, f = quat.rot(c.q, [0, 0, -1]), h = c.hint, calm = this.opt.horizon ? 1 : 0; let tgt = c.q; if (calm) { const up = quat.rot(c.q, [0, 1, 0]), u = up.map((v, i) => lerp([0, 1, 0][i], v, .3)), ff = [f[0], f[1] * .55, f[2]]; tgt = up[1] > .4 ? quat.look(ff, u) : c.q; }
    this.qc = quat.nlerp(this.qc, tgt, 1 - Math.exp(-dt * (calm ? 16 : 45))); { const a = quat.rot(this.qc, [0, 0, -1]), da = Math.atan2(a[0] * f[2] - a[2] * f[0], a[0] * f[0] + a[2] * f[2]); this.qc = quat.norm(quat.mul(quat.axis(0, 1, 0, -da), this.qc)); } // heading is never delayed
    const yt = c.p[1] - h.y; this.heave += (yt - this.heave) * (1 - Math.exp(-dt * (calm ? 7 : 40))); const p = [c.p[0], h.y + clamp(this.heave, .3, .8), c.p[2]]; if (Math.abs(yt - .46) > .5) p[1] = c.p[1]; m4.fromQP(M.pit, this.qc, p);
    const tl = quat.axis(1, 0, 0, -MD.WHEEL.tilt), qw = quat.mul(tl, quat.axis(0, 0, 1, this.input.wheel)), L = (o, q, pos) => m4.mul(o, M.pit, m4.fromQP(M.t, q, pos)); L(M.rim, qw, MD.WHEEL.c); const na = 2.356 - Math.min(8400, c.rpm) / 8000 * 4.712; L(M.ndl, quat.axis(0, 0, 1, na), [MD.WHEEL.c[0], .3155, -.474]);
    for (const s of [0, 1]) { const H = this.input.hands[s], pose = hands && hands[s]; if (H || !pose) { const home = s ? 0 : Math.PI, a = H ? H.a : this.input.wheel + home, r = MD.WHEEL.r, off = quat.rot(tl, [Math.cos(a) * r, Math.sin(a) * r, 0]); L(M.h[s], quat.mul(tl, quat.axis(0, 0, 1, a - home + (s ? 1 : -1) * Math.PI / 2)), MD.WHEEL.c.map((v, i) => v + off[i])); } else L(M.h[s], quat.mul(pose.q, s ? [-.5, .5, .5, .5] : [-.5, -.5, -.5, .5]), pose.p); }
    const face = (o, D) => { const q = quat.mul(quat.axis(0, 1, 0, D.yaw), quat.axis(1, 0, 0, D.pitch)); const m = m4.mul(o, M.pit, m4.fromQP(M.t, q, D.c)); for (let i = 0; i < 3; i++) { m[i] *= D.w / 2; m[4 + i] *= D.h / 2; } return m; }; face(M.tv, this.xr && this.state === 'menu' ? MD.PANEL : MD.TV); face(M.mir, MD.MIRROR);
  }
}

// ---------------------------------------------------------------------------------
const G = new Game(); let gl, xrS = null, ref = null, base = null, last = 0, lastD = 0, tvT, hudT, frame = 0, mirT = null;
const dens = () => [1, 1.5, 2][G.opt.pix];
const step = t => { let dt = last ? (t - last) / 1000 : 1 / 72; last = t; dt = clamp(dt, .001, .06); G.dtS += (dt - G.dtS) * .06; if (Math.abs(dt - G.dtS) < G.dtS * .35) dt = lerp(dt, G.dtS, .8); return dt; };
function screens() { const w = G.waiters; if (w?.length) { G.waiters = []; for (const r of w) r(); } if (frame % 6 === 0 || !tvT) { drawTV(G.tv, G); tvT = G.R.canvasTex(G.tv.cv, tvT); } }

function mirror(sc) { // a third, tiny camera looking back over your shoulder
  const { M, R } = G, D = MD.MIRROR; if (frame % 3 === 0 || !mirT) { const c = G.me.car, w = m4.create(), p = m4.pt(M.pit, [0, .72, 1.2]), P = m4.persp(m4.create(), .30, D.w / D.h, .3, 1200); m4.fromQP(w, quat.mul(G.qc, quat.axis(0, 1, 0, Math.PI)), p); const o = R.opt.crt; mirT = R.draw(3, { pos: p, world: w, proj: P }, m4.invRigid(m4.create(), w), { ...sc, dyn: [...sc.back, ...sc.dyn].filter(d => d.g !== G.g.pit && d.g !== G.g.rim && d.g !== G.g.needle && !G.g.gl.includes(d.g)), hud: null }, 22 / Math.tan(.15)); }
}

function xrFrame(t, f) {
  if (!xrS) return; xrS.requestAnimationFrame(xrFrame); try { xrDraw(t, f); } catch (e) { console.error(e); fault = e; xrS?.end().catch(() => {}); }
}
function xrDraw(t, f) {
  const pose = f.getViewerPose(ref); if (!pose) return; if (last) pace((t - last) / 1000); const dt = step(t); frame++; G.xr = true; const { M, R } = G;
  if (!base || G.wantCentre) { const p = pose.transform.position, o = pose.transform.orientation, z = quat.rot([o.x, o.y, o.z, o.w], [0, 0, -1]), yaw = Math.atan2(-z[0], -z[2]), q = quat.axis(0, 1, 0, -yaw), h = quat.rot(q, [p.x, p.y, p.z]); base = m4.fromQP(m4.create(), q, MD.SEAT.map((v, i) => v - h[i])); G.wantCentre = false; } // XR space -> cabin space
  const src = [], hands = [null, null]; for (const s of xrS.inputSources) { let pos = null; if (s.gripSpace) { const g = f.getPose(s.gripSpace, ref); if (g) { const m = m4.mul(m4.create(), base, g.transform.matrix); pos = [m[12], m[13], m[14]]; const o = g.transform.orientation, yq = matQuat(base); if (s.handedness !== 'none') hands[s.handedness === 'left' ? 0 : 1] = { p: pos, q: quat.mul(yq, [o.x, o.y, o.z, o.w]) }; } } src.push({ hand: s.handedness, gp: s.gamepad, pos }); }
  G.noPads = !src.some(s => s.gp?.buttons?.length); G.tick(dt, src); if (!xrS) return; G.cabin(dt, hands); buzz(dt); screens();
  const rig = m4.mul(m4.create(), M.pit, base), lay = xrS.renderState.baseLayer, vs = pose.views.map(v => { const w = m4.mul(m4.create(), rig, v.transform.matrix); return { v, world: w, pos: [w[12], w[13], w[14]], proj: v.projectionMatrix }; });
  const cw = new Float32Array(vs[0].world); if (vs[1]) for (const i of [12, 13, 14]) cw[i] = (vs[0].world[i] + vs[1].world[i]) / 2; const cen = m4.invRigid(m4.create(), cw), sc = G.scene([cw[12], cw[13], cw[14]], true, dt); mirror(sc);
  const tg = vs.map((v, i) => R.draw(i, v, cen, sc, 277 * dens())); gl.bindFramebuffer(gl.FRAMEBUFFER, lay.framebuffer);
  vs.forEach((v, i) => { const vp = lay.getViewport(v.v); R.show(tg[i], lay.framebuffer, [vp.x, vp.y, vp.width, vp.height], false, t / 1000, G.fade ?? 1); glass(v); });
}
function matQuat(m) { return [0, Math.sin(Math.atan2(m[8], m[0]) / 2), 0, Math.cos(Math.atan2(m[8], m[0]) / 2)]; }
// The dashboard television and mirror are drawn after the picture tube, at full sharpness, so they can be read.
function glass(v) { const { M, R } = G, V = m4.invRigid(m4.create(), v.world), VP = m4.mul(m4.create(), v.proj, V); R.overlay(tvT, [160, 120], m4.mul(m4.create(), VP, M.tv), null, 1); if (mirT) R.overlay(mirT.tex, [mirT.w, mirT.h], m4.mul(m4.create(), VP, M.mir), null, 2); }
// Ask for 90 Hz, but settle for a steady 72 if this headset cannot hold it.
let rate = 0, low = 0, slow = 0; function pace(raw) { if (!low || raw > .1) return; slow = clamp(slow + (raw > 1.35 / rate ? 6 : -1), 0, 400); if (slow > 220) { xrS.updateTargetFrameRate(low).catch(() => {}); low = 0; } }
let bz = 0; function buzz(dt) { if ((bz -= dt) > 0) return; bz = .045; const c = G.me.car; let k = 0; for (const w of c.wheels) { if (w.surf === 1 && Math.abs(c.fwd) > 4) k = Math.max(k, .5); if (w.surf === 2 && Math.abs(c.fwd) > 3) k = Math.max(k, .35); if (w.front) k = Math.max(k, smooth(.85, 1.6, w.rho) * smooth(5, 15, Math.abs(c.fwd)) * .45); } if (G.pulse) k = 1, G.pulse = 0; if (k > .04) for (const s of xrS.inputSources) s.gamepad?.hapticActuators?.[0]?.pulse?.(k, 50); }

// Thumbs, on a phone.
let pad = null; function thumbs() {
  const I = G.input, go = () => G.state !== 'menu' && !G.paused, menu = () => G.state === 'menu', hit = k => () => { I.edge[k] = 1; }, gears = () => go() && !G.opt.auto;
  pad = handheld(HOST?.root || document.body, { skin: { page: '#0c0812', ink: '#fff4d8', face: '#302848', edge: '#ff7848', main: '#a83430', well: '#ff784855', round: '14px', small: '4px', font: '"Courier New",monospace' }, stick: { on: () => !G.paused, menu, nav: (x, y) => hit(x ? x < 0 ? 'ArrowLeft' : 'ArrowRight' : y < 0 ? 'ArrowUp' : 'ArrowDown')(), to: x => { I.touch.x = x; } },
    keys: { a: { text: () => menu() ? 'Choose' : G.paused ? 'Carry on' : 'GAS', down: () => { if (menu()) hit('Enter')(); else if (G.paused) hit('KeyP')(); else I.touch.thr = 1; }, up: () => { I.touch.thr = 0; } }, b: { text: () => G.paused ? 'Quit' : 'Brake', on: () => !menu(), down: () => { if (G.paused) hit('KeyQ')(); else I.touch.brk = 1; }, up: () => { I.touch.brk = 0; } }, c: { text: 'View', on: go, down: hit('KeyC') }, l1: { text: 'Gear down', on: gears, down: hit('KeyQ') }, l2: { text: 'Gear up', on: gears, down: hit('KeyE') }, menu: { text: 'Menu', on: go, down: hit('KeyP') } } });
}
let loop = 0, fault = null; const restart = () => { cancelAnimationFrame(loop); loop = requestAnimationFrame(flat); };
function flat(t) {
  if (xrS) return; loop = requestAnimationFrame(flat); $('menu').hidden = PHONE || G.state === 'menu'; pad?.(); if (G.state !== 'menu' && !QUEST) tell(''); const dt = step(t); frame++; G.xr = false; const cv = $('c'), w = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(cv.clientHeight * Math.min(devicePixelRatio, 2)); if (cv.width !== w || cv.height !== h) cv.width = w, cv.height = h;
  G.tick(dt, null); G.cabin(dt, null); screens(); const { M, R } = G, c = G.me.car; drawHUD(G.hud, G); hudT = R.canvasTex(G.hud.cv, hudT); render(dt);
}
function render(dt) {
  const { M, R } = G, c = G.me.car; let wm = m4.create(), fov = 58, inside = false, pos;
  if (G.state === 'menu') { const TOUR = G.def.tour, k = ((G.clock || 0) - (G.clock0 || 0)) / 9, i = Math.floor(k) % TOUR.length, f = k % 1, [a, b] = TOUR[i], p = G.T.at(a[0] + f * 9, a[1], a[2] + f * .5), q = G.T.at(b[0], b[1], b[2]); pos = p; m4.fromQP(wm, quat.look(q.map((v, n) => v - p[n]), [0, 1, 0]), p); G.fade = smooth(0, .07, f) * (1 - smooth(.94, 1, f)); fov = 50; }
  else if (G.view) { G.fade = 1; const f = quat.rot(c.q, [0, 0, -1]), l = Math.hypot(f[0], f[2]); let y = Math.atan2(-f[0], -f[2]); G.camY ??= y; let d = y - G.camY; d -= Math.round(d / TAU) * TAU; G.camY += d * Math.min(1, dt * 6.5); if (Math.abs(d) > 2) G.camY = y; const s = Math.sin(G.camY), k = Math.cos(G.camY); pos = [c.p[0] + s * 4.7, c.p[1] + 1.25, c.p[2] + k * 4.7]; m4.fromQP(wm, quat.look([-s, -.13 + c.hint.y * 0 + G.T.grade[c.hint.i] * .8, -k], [0, 1, 0]), pos); }
  else { G.fade = 1; inside = true; const v = m4.fromQP(m4.create(), quat.mul(quat.axis(0, 1, 0, -.13), quat.axis(1, 0, 0, -.06)), MD.SEAT); m4.mul(wm, M.pit, v); pos = [wm[12], wm[13], wm[14]]; fov = 66; }
  const P = m4.persp(m4.create(), fov / 57.2958, 4 / 3, .05, 2500), v = { pos, world: wm, proj: P }, cen = m4.invRigid(m4.create(), wm), sc = G.scene(pos, inside, dt); if (inside) mirror(sc); sc.hud = null; const D = 120 / Math.tan(fov / 114.5916) * dens(), T = R.draw(0, v, cen, sc, D); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, T.w, T.h); gl.disable(gl.DEPTH_TEST); if (inside) glassLow(v); R.overlay(hudT, [320, 240], null, [-1, -1, 2, 2], 0); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.generateMipmap(gl.TEXTURE_2D); const cv = $('c'); R.show(T, null, [0, 0, cv.width, cv.height], true, G.clock, G.fade);
}
function glassLow(v) { glass(v); }

const tell = t => { const n = $('note'); n.textContent = t || ''; n.hidden = !t; };
let opening = false;
// Started from the icon in the Quest library: the headset hands this page a VR session, so take it without waiting for a press.
const APP = q.has('app'); let granted = false; navigator.xr?.addEventListener?.('sessiongranted', () => { granted = true; if (window.READY && !xrS && !HOST) enter(); });
async function launch() { for (let n = 0; n < 4 && !xrS; n++) { await enter(); if (!xrS) await new Promise(r => setTimeout(r, 700)); } if (!xrS) tell('Press Enter VR to start.'); }
async function enter() {
  if (xrS) return xrS.end(); if (opening || parked) return; opening = true; let s = null;
  try {
    if (!navigator.xr) throw Error(await check());
    // Ask first and do everything else after: the browser only honours the request while the press is fresh.
    const asked = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); tell('Starting VR. If the headset asks for permission, choose Allow.'); G.snd.start().catch(console.error); G.snd.play?.(G.n);
    s = await asked; await attach(s); if (HOST) HOST.session = s; tell('');
  } catch (e) { console.error(e); if (s) await s.end().catch(() => {}); tell(navigator.xr ? why(e, !!s) : e.message); } finally { opening = false; }
}
// Draw into this session from now on, whoever started it.
async function attach(s) {
    s.addEventListener('end', () => leave(s)); await gl.makeXRCompatible(); if (gl.isContextLost()) throw Error('the graphics were reset');
    let L; try { L = new XRWebGLLayer(s, gl, { antialias: false, depth: false, stencil: false, alpha: false, framebufferScaleFactor: .9 }); } catch (e) { console.warn(e); L = new XRWebGLLayer(s, gl); }
    try { if ('fixedFoveation' in L) L.fixedFoveation = .35; } catch {}
    s.updateRenderState({ baseLayer: L, depthNear: .05, depthFar: 2500 }); ref = await s.requestReferenceSpace('local'); ref.addEventListener?.('reset', () => G.wantCentre = true); base = null; last = 0; rate = low = slow = 0;
    const fr = s.supportedFrameRates; if (fr && s.updateTargetFrameRate) { rate = [...fr].filter(v => v <= 90).sort((a, b) => b - a)[0] || 0; low = [...fr].filter(v => v >= 71 && v < rate).sort((a, b) => a - b)[0] || 0; if (rate) s.updateTargetFrameRate(rate).catch(() => {}); }
    s.addEventListener('visibilitychange', () => { if (xrS !== s) return; last = 0; if (s.visibilityState !== 'visible') G.snd.cx?.suspend(); else G.snd.cx?.resume(); });
    xrS = s; fault = null; G.xr = true; G.toMenu(); document.body.classList.add('in'); s.requestAnimationFrame(xrFrame);
}
// Back to the television with all the channels on it. Lent a page, we keep the world loaded and wait to be picked again; on our own page, it is a link.
function home() {
  if (!HOST) { location.href = new URL('../../', import.meta.url).href; return; }
  parked = true; cancelAnimationFrame(loop); xrS = null; G.xr = G.noPads = false; G.toMenu(); G.snd.cx?.suspend(); HOST.home();
}
// Our turn: the menu has stopped drawing.
export async function resume() {
  await HOST.take(); parked = false; last = 0; G.input.key = {}; G.input.edge = {}; G.toMenu(); G.deaf = (G.clock || 0) + .4; // the press that picked the channel is not meant for our menu
  G.snd.start().catch(console.error); G.snd.play?.(G.n); if (HOST.session) await attach(HOST.session); else restart();
}
function leave(s) { if (xrS !== s) return; xrS = null; last = 0; G.xr = G.noPads = false; G.toMenu(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); document.body.classList.remove('in'); if (fault) tell('VR stopped because of a fault in the game. ' + why(fault, true)); if (!q.has('hold')) restart(); }

export const ready = (async () => {
  try { await G.load(t => HOST ? HOST.say(t) : $('say').textContent = t); } catch (e) { if (HOST) throw e; $('say').textContent = 'COULD NOT START: ' + e.message; console.error(e); return; }
  gl = G.R.gl; window.GAME = G; $('load')?.remove(); $('ui').hidden = false; if (PHONE) thumbs(); gl.canvas.addEventListener('webglcontextlost', () => tell('The headset reset the graphics. Reload this page to carry on.'));
  // On a Quest the door to VR is always there, even if the browser is unsure: trying it is how we find out why.
  if (QUEST) $('full').textContent = 'Flat full screen'; $('vr').onclick = enter; $('menu').onclick = () => G.toMenu(); const door = async first => { const bad = await check(), show = !bad || QUEST; if (xrS) return; $('vr').hidden = !show; $('send').hidden = show || PHONE; $('send').href = SEND; if (show !== !!G.vrDoor) { G.vrDoor = show ? enter : null; if (G.menu.id === 'main') G.menuMain(); } if (bad && (first && !PHONE || QUEST)) tell(bad); else if (!opening) tell(''); };
  if (QUEST) G.input.device = 'ray'; door(!HOST); navigator.xr?.addEventListener?.('devicechange', () => door(false));
  const go = () => { if (parked) return; G.snd.start(); G.snd.play?.(G.n); }; addEventListener('pointerdown', go); addEventListener('keydown', go); let ty = 0; $('c').addEventListener('pointerup', e => { if (G.state !== 'menu' || xrS || parked) return; const r = $('c').getBoundingClientRect(), a = r.width / r.height, A = 4 / 3, H = a > A ? r.height : r.width / A, y = ((e.clientY - r.top - r.height / 2) / H * 1.03 + .5) * 240, m = G.menu, n = m.items().length, st = m.lines ? 196 : m.table ? 158 : m.id === 'track' ? 92 : 122, top = Math.max(0, Math.min(m.sel - 4, n - 9)), i = Math.floor((y - st + 3) / 13) + top; if (i >= 0 && i < n) { m.sel = i; G.menuInput({ ok: 1 }); } });
  $('full').hidden = PHONE; $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); document.addEventListener('visibilitychange', () => { if (parked) return; last = 0; if (document.hidden) G.snd.cx?.suspend(); else G.snd.cx?.resume(); }); window.STEP = { flat: dt => { frame++; G.tick(dt, null); G.cabin(dt, null); screens(); drawHUD(G.hud, G); hudT = G.R.canvasTex(G.hud.cv, hudT); }, render, enter }; if (HOST) await resume(); else if (!q.has('hold')) restart(); window.READY = true; if (!HOST && (APP || granted) && !PHONE) launch();
})();
