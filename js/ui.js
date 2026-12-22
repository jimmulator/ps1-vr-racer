// Two pictures drawn in a 5x7 pixel font: the television on the dashboard (160x120),
// and the flat-screen overlay (320x240).
import { text, textW } from './tex.js';
export const fmt = t => t == null || !isFinite(t) ? "-'--\"---" : `${Math.floor(t / 60)}'${String(Math.floor(t % 60)).padStart(2, '0')}"${String(Math.floor(t * 1000 % 1000)).padStart(3, '0')}`;
export const ORD = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];
export class Screen {
  constructor(w, h) { this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext('2d', { willReadFrequently: true }); this.w = w; this.h = h; }
  clear(c) { if (c) { this.g.fillStyle = c; this.g.fillRect(0, 0, this.w, this.h); } else this.g.clearRect(0, 0, this.w, this.h); }
  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  t(s, x, y, c = '#f4e8c8', k = 1, a = 0, sh = '#140c18') { x = Math.round(x - (a === 1 ? textW(s, k) / 2 : a === 2 ? textW(s, k) : 0)); const g = this.g; if (sh) { g.fillStyle = sh; text((X, Y) => g.fillRect(X + (k > 1 ? 2 : 1), Y + (k > 1 ? 2 : 1), 1, 1), s, x, y, 0, k); } g.fillStyle = c; text((X, Y) => g.fillRect(X, Y, 1, 1), s, x, y, 0, k); }
  // Aliased line, drawn the way the hardware would have.
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); this.g.fillStyle = c; for (let i = 0; i <= n; i++) this.g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w); }
}
const INK = '#f4e8c8', HOT = '#ff7848', TEAL = '#68c8b8', DIM = '#8c7c84', GOLD = '#ffc84c';
function map(s, T, G, x, y, sz) {
  if (!T.box) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < T.N; i++) { a = Math.min(a, T.x[i]); b = Math.max(b, T.x[i]); c = Math.min(c, T.z[i]); d = Math.max(d, T.z[i]); } T.box = [a, c, Math.max(b - a, d - c)]; }
  const [a, c, k] = T.box, X = v => x + (v - a) / k * sz, Y = v => y + (v - c) / k * sz; for (const [o, w, q] of [['#140c18', 3, -1], [INK, 1, 0]]) for (let i = 0; i < T.N; i += 9) { s.g.fillStyle = o; s.g.fillRect(Math.round(X(T.x[i])) + q, Math.round(Y(T.z[i])) + q, w, w); }
  G.cars.forEach((r, i) => { if (i && !G.rivalsOn) return; const px = X(r.car.p[0]), py = Y(r.car.p[2]), e = i ? 2 : 3; s.rect(px - 1, py - 1, e + 1, e + 1, '#140c18'); s.rect(px - 1, py - 1, e, e, i ? TEAL : HOT); });
}
function tach(s, cx, cy, r, car) { for (let i = 0; i <= 24; i++) { const a = (.75 + i / 24 * 1.25) * Math.PI, b = i % 3 === 0; const c = i > 22 ? HOT : INK; s.line(cx + Math.cos(a) * (r - (b ? 6 : 3)), cy + Math.sin(a) * (r - (b ? 6 : 3)), cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); } const a = (.75 + Math.min(8400, car.rpm) / 8000 * 1.25) * Math.PI; s.line(cx + 1, cy + 1, cx + Math.cos(a) * (r - 5) + 1, cy + Math.sin(a) * (r - 5) + 1, '#140c18', 2); s.line(cx, cy, cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5), HOT, 2); }
const gear = c => c.gear < 0 ? 'R' : c.gear === 0 ? 'N' : c.gear;
const spd = (G, c) => Math.round(Math.abs(c.fwd) * (G.opt.units ? 2.23694 : 3.6));

function menu(s, G, tv) {
  const m = G.menu, w = s.w, y0 = tv ? (m.id === 'track' ? 30 : 46) : m.id === 'track' ? 92 : 122, items = m.items(); if (tv) s.clear('#1a1430');
  if (m.id === 'main') { const k = tv ? 2 : 5, y = tv ? 8 : 30; for (let i = 0; i < (tv ? 40 : 78); i++) if (tv) s.rect(0, i, w, 1, `rgb(${40 + i},${20 + i / 2},${56 + i / 3})`); s.t('DEAD AIR', w / 2 + 1, y, '#ff7848', k, 1); s.t('GRAND PRIX', w / 2, y + 8 * k + (tv ? 2 : 4), INK, tv ? 1 : 2, 1); if (G.best && !tv) s.t('BEST LAP ' + fmt(G.best), w / 2, 100, TEAL, 1, 1); }
  else { s.t(m.title(), w / 2, tv ? 8 : 40, HOT, 2, 1); if (m.sub) s.t(m.sub(), w / 2, tv ? 28 : 64, INK, 1, 1); if (m.table) m.table().forEach((r, i) => { const y = (tv ? 40 : 82) + i * (tv ? 9 : 11), c = r.me ? GOLD : INK, x0 = tv ? 4 : 66; s.t(r.pos, x0, y, c); s.t(r.name, x0 + 24, y, c); s.t(r.time, w - x0, y, c, 1, 2); }); }
  if (m.lines) m.lines().forEach(([a, b], i) => { const y = (tv ? 26 : 66) + i * (tv ? 9 : 13), x0 = tv ? 4 : 50; s.t(a, x0, y, TEAL); s.t(b, w - x0, y, INK, 1, 2); });
  const st = m.lines ? (tv ? 104 : 196) : m.table ? (tv ? 98 : 158) : y0, n = items.length, vis = m.lines ? 1 : tv ? (m.table ? 2 : m.id === 'track' ? 8 : 7) : 9, top = Math.max(0, Math.min(m.sel - (vis >> 1), n - vis)); items.slice(top, top + vis).forEach((it, k) => { const i = k + top, y = st + k * (tv ? 10 : 13), on = i === m.sel, x0 = tv ? 6 : 60; if (on) s.rect(x0 - 4, y - 2, w - 2 * x0 + 8, 11, '#a83430'); if (it.val) { s.t(it.label, x0, y, on ? '#fff4d8' : INK); s.t(it.val(), w - x0, y, on ? GOLD : TEAL, 1, 2); } else if (it.note && !tv) { s.t(it.label, x0, y, on ? '#fff4d8' : INK); s.t(it.note, w - x0, y, on ? GOLD : TEAL, 1, 2); } else s.t(it.label, w / 2, y, on ? '#fff4d8' : INK, 1, 1); });
  if (!tv) s.t(G.hint(), w / 2, 226, DIM, 1, 1); else if (G.xr && G.noPads) { s.rect(0, 106, w, 14, '#a83430'); s.t('PICK UP YOUR CONTROLLERS', w / 2, 110, '#fff4d8', 1, 1); } else if (G.xr && m.id === 'main') s.t('STICK: CHOOSE  TRIGGER: OK', w / 2, 110, DIM, 1, 1);
}
export function drawTV(s, G) {
  if (G.state === 'menu') return menu(s, G, true);
  if (G.state === 'race' && G.W.dashTV?.(s)) return;
  const c = G.me.car, w = s.w; s.clear(c.rpm > 7300 && G.time * 12 % 1 > .5 ? '#5c1820' : '#141026'); s.rect(0, 0, w, 11, '#a83430');
  s.t(G.mode === 'race' ? `LAP ${Math.max(1, Math.min(G.laps, G.me.lap))}/${G.laps}` : 'TIME TRIAL', 4, 2, '#fff4d8'); if (G.mode === 'race') s.t(ORD[G.place - 1], w - 4, 2, GOLD, 1, 2);
  s.t(spd(G, c), 92, 18, INK, 5, 2); s.t(G.opt.units ? 'MPH' : 'KM/H', 66, 58, DIM); s.t(gear(c), 100, 18, c.rpm > 7000 ? HOT : GOLD, 5); map(s, G.T, G, 116, 54, 38);
  const f = Math.min(1, c.rpm / 7800); for (let i = 0; i < 20; i++) s.rect(4 + i * 5, 70, 4, 6, i / 20 < f ? (i > 16 ? HOT : i > 12 ? GOLD : TEAL) : '#302848');
  s.t('TIME ' + fmt(G.lapTime()), 4, 82, INK); s.t('BEST ' + fmt(G.me.best), 4, 93, TEAL); c.wheels.forEach((q, i) => s.rect(132 + (i & 1) * 8, 18 + (i >> 1) * 13, 5, 10, q.temp < 60 ? '#5080c8' : q.temp < 104 ? '#58b868' : q.temp < 120 ? GOLD : HOT)); if (G.msg) s.t(G.msg[0], w / 2, 106, G.msg[1] || HOT, 1, 1); else s.t(G.zoneName, w / 2, 106, DIM, 1, 1);
  if (G.state === 'count') { s.rect(30, 26, 100, 60, '#a83430'); s.t(G.count > 0 ? G.count : 'GO', w / 2, 34, '#fff4d8', 6, 1); }
}
export function drawHUD(s, G) {
  s.clear(); if (G.state === 'menu') return menu(s, G, false); const c = G.me.car;
  if (G.mode === 'race') { s.t('LAP', 12, 10, INK); s.t(`${Math.max(1, Math.min(G.laps, G.me.lap))}/${G.laps}`, 12, 20, INK, 2); s.t(ORD[G.place - 1], 52, 10, GOLD, 3); } else { s.t('TIME', 12, 10, INK); s.t('TRIAL', 12, 20, INK, 2); }
  if (G.view) { s.t(fmt(G.lapTime()), 308, 10, INK, 1, 2); s.t('BEST ' + fmt(G.me.best), 308, 20, TEAL, 1, 2); map(s, G.T, G, 12, 172, 56);
  tach(s, 276, 196, 30, c); s.t(gear(c), 282, 186, c.rpm > 7000 ? HOT : GOLD, 3); s.t(spd(G, c), 300, 212, INK, 2, 2); s.t(G.opt.units ? 'MPH' : 'KM/H', 308, 229, INK, 1, 2); }
  if (G.msg) s.t(G.msg[0], 160, 58, G.msg[1] || HOT, 2, 1); if (G.zoneT > 0) s.t(G.zoneName, 160, 40, INK, 1, 1); if (G.state === 'count') s.t(G.count > 0 ? G.count : 'GO', 160, 74, HOT, 8, 1); if (G.input.device === 'ray' && G.state === 'count') { s.t('HOLD TO DRIVE, AIM TO STEER', 160, 148, INK, 1, 1); s.t('AIM LOW TO BRAKE', 160, 160, INK, 1, 1); } if (G.paused) { s.rect(90, 96, 140, 44, '#1a1430'); s.t('PAUSED', 160, 104, HOT, 2, 1); s.t(G.input.device === 'touch' ? 'CARRY ON, OR QUIT' : 'ESC: BACK   Q: QUIT', 160, 126, INK, 1, 1); }
}
