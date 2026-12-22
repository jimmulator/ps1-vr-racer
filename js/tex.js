// Every surface in the game is painted here: 64x64 texels, each reduced to a
// 16-colour palette, the way a PS1 texture page with a 4-bit CLUT was.
// Alpha is a code, not opacity: 0 = hole, 128 = lit by the world, 255 = glows.
import { clamp, lerp, rng, TAU } from './math.js';
export const S = 64;
const hex = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const mix = (a, b, t) => { t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
// Tileable value noise; px,py = cells across the tile.
function noiser(seed) {
  const R = rng(seed), P = Array.from({ length: 4096 }, R);
  const n = (x, y, w, h) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (((b % h) + h) % h) * 131 + w * 17) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  return (x, y, w, h = w, o = 3) => { let s = 0, a = .55, t = 0; for (let k = 0; k < o; k++) { s += a * n(x / S * w, y / S * h, w, h); t += a; a *= .55; w *= 2; h *= 2; } return s / t; };
}
const defs = {}; export const TEX = {}; const order = [];
const def = (name, pal, fn) => { TEX[name] = order.length; order.push(name); defs[name] = { pal, fn }; };
const ramp = (cols, t) => { const c = cols.map(hex); if (c.length < 2) return c[0]; t = clamp(t, 0, .9999) * (c.length - 1); const i = Math.floor(t); return mix(c[i], c[i + 1], t - i); };
const box = (x, y, a, b, c, d) => x >= a && x < c && y >= b && y < d;
const HOLE = [0, 0, 0, 0];

def('plain', 0, () => [128, 128, 128]);
def('road', 0, (x, y, n, r) => { const v = n(x, y, 16, 4) * .5 + r() * .3 + .12 * Math.sin(x / S * TAU * 2 + .6), crack = Math.abs(n(x, y, 4, 4, 2) - .5) < .009; return crack ? hex('4a4852') : ramp(['4a4852', '5c5a62', '6c6970', '807c80'], v); });
def('edge', 0, (x, y, n, r) => { const w = x > 6 && x < 13 && r() > .16 + .5 * (n(x, y, 4, 8) > .66); return w ? ramp(['a8a49a', 'dedac8'], r()) : ramp(['403e48', '555259', '66626a'], n(x, y, 12, 6) * .7 + r() * .3); });
def('kerb', 0, (x, y, n, r) => { const a = y < 32; return ramp(a ? ['7a1c20', 'b8322c', 'd24a3a'] : ['a09a8c', 'd8d0bc', 'eee6d0'], n(x, y, 8) * .8 + r() * .25 - (y % 32 < 2 ? .5 : 0)); });
def('sand', 0, (x, y, n, r) => { const w = Math.sin((y + 9 * n(x, y, 3, 3, 2)) / S * TAU * 7) * .22; return r() > .992 ? hex('e8d8c0') : ramp(['6e5a52', '8c7464', 'a68c74', 'c2a98a'], .5 + w + (n(x, y, 6) - .5) * .7); });
def('grass', 0, (x, y, n, r) => ramp(['2c3a2a', '40542e', '5a7038', '7c8c48'], n(x, y, 5, 5) * .55 + n(x, y, 28, 9, 1) * .35 + r() * .16));
def('rock', 0, (x, y, n, r) => { const c = Math.abs(n(x, y, 5, 3) - .5); return ramp(['3e3a40', '5c565a', '7c7470', '9a9084'], n(x, y, 4) * .8 + r() * .14 + .08 - (c < .025 ? .4 : 0)); });
def('skin', 0, (x, y, n, r) => { const c = Math.abs(n(x, y, 3, 4) - .5), st = n(x, y, 14, 2); return ramp(['564c50', '7a6c68', '9a8a7e', 'b8a690', 'cdbd9f'], n(x, y, 5) * .5 + st * .4 + r() * .1 - (c < .014 ? .35 : 0)); });
def('barrier', 0, (x, y, n, r) => { const v = n(x, y, 6) * .5 + r() * .2; if (y > 58) return ramp(['26242c', '3a363e'], v); if (y > 24 && y < 38) return ramp((x + y) % 32 < 16 ? ['8c2a24', 'c24434'] : ['b8ae98', 'e2d8c0'], v + .2); return ramp(['6a666a', '8a8684', 'a8a298'], v + .25 - (y < 3 ? -.4 : 0)); });
def('rail', 0, (x, y, n, r) => { if (y > 34 && !(x % 32 < 4)) return HOLE; if (y > 34) return hex('4a4448'); const b = Math.abs(((y / 34) * 2) % 1 - .5) * 2; return ramp(['4c4c58', '8088a0', 'c4ccd8'], b * .8 + r() * .2); });
def('leaf', 0, (x, y, n, r) => { const dx = (x - 32) / 31, dy = (y - 31) / 31, d = Math.hypot(dx, dy) + (n(x, y, 7) - .5) * .85; if (d > .82 || n(x, y, 13, 13, 1) > .8) return HOLE; return ramp(['1c2a26', '2c4434', '48643c', '788a4c'], n(x, y, 10) * .7 - dy * .35 + r() * .2); });
def('bark', 0, (x, y, n, r) => ramp(['2a2226', '44363a', '64504a'], n(x, y, 12, 2) * .85 + r() * .2));
def('tower', 0, (x, y, n, r) => { const cx = x % 16, cy = y % 16; if (box(cx, cy, 5, 4, 11, 13)) { const id = (x >> 4) + (y >> 4) * 4; if ([2, 7, 9, 12].includes(id)) return [...ramp(['ff9a3c', 'ffd278', 'fff0b8'], (13 - cy) / 9 + r() * .15), 255]; return ramp(['1a1c2c', '2c3044'], cy / 16); } if (box(cx, cy, 4, 3, 12, 14)) return hex('3c3844'); return ramp(['5a5260', '766c74', '928684'], n(x, y, 8) * .8 + r() * .16 - (cy === 0 ? .4 : 0)); });
def('block', 0, (x, y, n, r) => { const row = y >> 4, bx = (x + (row & 1) * 16) % 32; return y % 16 === 0 || bx === 0 ? hex('48424c') : ramp(['686068', '867c7c', 'a49888'], n(x, y, 7) * .75 + r() * .15 + (y % 16 === 1 ? .2 : 0)); });
def('door', 0, (x, y, n, r) => { if (x < 5 || x > 58 || y < 5) return ramp(['48383c', '6c5450'], n(x, y, 3, 14)); const px = (x - 5) % 27, py = (y - 5) % 29, e = px < 5 || py < 5 || px > 22 || py > 24; const v = n(x, y, 10, 2) * .6 + (px === 5 || py === 5 ? -.3 : 0) + (px === 22 || py === 24 ? .4 : 0); if (Math.hypot(x - 53, y - 36) < 2.6) return hex('f0c860'); return ramp(['54201e', '8c3428', 'b85038'], v + (e ? .3 : .12)); });
def('doorlit', 0, (x, y, n, r) => { if (x < 3 || x > 60 || y < 3) return hex('6c5450'); const d = Math.hypot((x - 32) / 34, (y - 44) / 46); return [...ramp(['fff4c8', 'ffd070', 'f08838', 'a83c30'], d + r() * .1), 255]; });
def('bars', 0, (x, y, n, r) => { const c = ['c8c8c8', 'c8c020', '20c0c0', '20b830', 'c030c0', 'c02828', '2830c0', '101018'][x >> 3]; if (y < 42) return [...hex(c), 255]; if (y < 48) return [...hex(['2830c0', '101018', 'c030c0', '101018', '20c0c0', '101018', 'c8c8c8', '101018'][x >> 3]), 255]; return [...hex(x < 20 ? 'f0f0f0' : x < 40 ? '302060' : '101018'), 255]; });
def('static', 0, (x, y, n, r) => { const v = r() * .8 + .25 * Math.sin(y * .4); return [...ramp(['10141c', '58687c', 'c8d8e0'], v), 255]; });
def('hull', 0, (x, y, n, r) => { const rust = n(x, y, 4, 7), st = n(x, y, 18, 2); if (y % 21 === 0) return hex('241c22'); if (y % 21 === 2 && x % 8 === 3) return hex('b08868'); return rust + st * .3 > .72 ? ramp(['4c2820', '84442c', 'b46a3c'], st) : ramp(['28343c', '3c5054', '587068'], n(x, y, 8) + r() * .1 - .1); });
def('steps', 0, (x, y, n, r) => { const s = y % 8; return ramp(['3c3642', '665c66', '94868a', 'c0ae9c'], (s < 3 ? .85 : .3 - s * .02) + (n(x, y, 8) - .5) * .4 + r() * .08); });
def('water', 0, (x, y, n, r) => { const v = n(x, y, 4, 9), g = Math.abs(v - .5) < .025; return g ? hex('b8c8d0') : ramp(['4c5c74', '64788c', '8094a4'], v + r() * .08); });
def('cloud', 0, (x, y, n, r) => { const v = n(x, y, 4, 6) - Math.abs(y - 36) / 46 - (y > 52 ? .3 : 0); return v < .24 ? HOLE : ramp(['787080', 'a49aa4', 'd8ccc8', 'fff4e4'], (v - .2) * 2.2 + (32 - y) / 90); });
def('watcher', 0, (x, y, n, r) => { // a quiet figure with a television for a head
  if (box(x, y, 19, 2, 45, 22)) { if (box(x, y, 22, 5, 42, 19)) { const e = Math.hypot(x - 32, (y - 12) * 1.4); return [...(e < 2.2 ? hex('102030') : e < 5 ? hex('f4fcff') : ramp(['406878', '78a8b0', 'b8e0dc'], .6 - e / 26 + (y % 2) * .25)), 255]; } return hex(y < 4 ? '6c5848' : '443630'); }
  if (box(x, y, 29, 22, 35, 25)) return hex('9c8878'); const w = y < 30 ? 8 + (y - 24) : y < 46 ? 13 : 9; if (Math.abs(x - 32) > w || (y > 47 && Math.abs(x - 32) < 1.5)) return HOLE;
  if (Math.abs(x - 32) < 1.6 && y < 40) return hex(y < 38 ? 'a83430' : '2c2430'); if (Math.abs(x - 32) < (38 - y) * .3) return hex('c4bcae'); return ramp(['16141c', '262230', '3c3644'], n(x, y, 7) * .8 + (x - 24) / 60); });
def('moon', 0, (x, y, n, r) => { // the moon has almost a face
  const dx = (x - 31.5) / 30, dy = (y - 31.5) / 30, d = Math.hypot(dx, dy); if (d > 1) return HOLE; let v = .72 - (n(x, y, 5) - .4) * .7 - d * d * .22; for (const [a, b, c, e] of [[-.34, -.16, .17, .08], [.34, -.16, .17, .08], [0, .42, .24, .05]]) v -= .42 * Math.exp(-(((dx - a) / c) ** 2 + ((dy - b) / e) ** 2)); v -= .12 * Math.exp(-(((dx - .05) / .05) ** 2 + ((dy - .1) / .2) ** 2)); return [...ramp(['6c6480', 'a89cac', 'e0d4c8', 'fffae4'], v + r() * .05), 255]; });
def('girder', 0, (x, y, n, r) => { const a = x < 7 || x > 56, u = y % 32, z = Math.abs(x - 8 - u * 1.5) < 4 || Math.abs(56 - x - u * 1.5) < 4 || u < 4; return a || z ? ramp(['38303c', '5c505c', '8c7c80'], n(x, y, 10) * .8 + r() * .2) : HOLE; });
def('paint', 0, (x, y, n, r) => { const h = Math.exp(-(((y - 15) / 5) ** 2)); return ramp(['484848', '7c7c7c', '9c9c9c', 'ffffff'], .55 - y / 130 + h * .5 + r() * .03); });
def('glass', 0, (x, y, n) => { const s = Math.abs((x + y * .8) % 64 - 30) < 6 || Math.abs((x + y * .8) % 64 - 42) < 2; return ramp(['10141c', '242c3c', '50607c', '90a4b8'], (1 - y / 64) * .55 + (s ? .3 : 0)); });
def('nose', 0, (x, y, n, r) => { if (box(x, y, 3, 14, 17, 27) || box(x, y, 47, 14, 61, 27)) { const c = x < 32 ? 10 : 54, d = Math.hypot(x - c, y - 20); return d < 6 ? [...ramp(['ffffff', 'fff0b8', 'd8b860'], d / 7), 255] : hex('2c2c34'); } if (box(x, y, 18, 38, 46, 54)) return y % 4 < 2 ? hex('101014') : hex('34343c'); if (box(x, y, 22, 29, 42, 35)) return hex('d8d4c8'); return ramp(['686868', '8c8c8c', 'b0b0b0'], .7 - y / 90); });
def('tail', 0, (x, y, n, r) => { if (box(x, y, 3, 16, 61, 29)) { if (x > 22 && x < 42) return hex('28242c'); const d = Math.min(Math.hypot(x - 10, y - 22), Math.hypot(x - 54, y - 22)); return [...ramp(['ff9070', 'e02818', '80100c'], d / 9), 255]; } if (box(x, y, 23, 34, 41, 42)) return (x * 3 + y) % 7 < 3 ? hex('283048') : hex('e4dcc4'); if (y > 52) return hex('201c24'); return ramp(['606060', '888888', 'a4a4a4'], .7 - y / 90); });
def('wheel', 0, (x, y, n) => { const dx = x - 31.5, dy = y - 31.5, d = Math.hypot(dx, dy); if (d > 31.5) return HOLE; if (d > 21) return ramp(['121216', '24242a'], n(x, y, 8)); const a = ((Math.atan2(dy, dx) / TAU * 5 + 5) % 1); if (d < 5) return hex('d4d0c4'); return Math.abs(a - .5) < .2 || d > 18.5 ? ramp(['7c7c88', 'c4c4cc', 'f0f0f0'], .6 - dy / 50) : hex('26262e'); });
def('dash', 0, (x, y, n, r) => ramp(['1c1a22', '2a2830', '3a363e'], n(x, y, 20, 20, 1) * .6 + r() * .35 + (y < 3 ? .3 : 0)));
def('leather', 0, (x, y, n, r) => (x % 16 === 7 && y % 4 < 2) ? hex('b85038') : ramp(['221e24', '38323a', '544a50'], n(x, y, 14) * .8 + r() * .1));
def('glove', 0, (x, y, n, r) => (x % 22 < 2) ? hex('5c1c1c') : ramp(['8c2c28', 'b84434', 'd86848'], n(x, y, 10) * .7 + r() * .12 + .1));
def('eye', 0, (x, y, n, r) => { const d = Math.hypot(x - 32, y - 32); if (d < 7) return [...hex('0c0810'), 255]; if (d < 17) return [...ramp(['7c2410', 'e87828', 'ffe078'], n(x, y, 16) * .5 + (d - 7) / 16), 255]; if (d < 18.5) return [...hex('301010'), 255]; return [...ramp(['e8d8b8', 'c8a088', '8c5048'], (d - 18) / 34 + (Math.abs(n(x, y, 9) - .5) < .02 ? .4 : 0)), 255]; });
def('whale', 0, (x, y, n, r) => { if (y > 40) return ramp(['a89ca4', 'd4c8c0'], (x % 8 < 2 ? 0 : .7) + r() * .2); const st = n(x, y, 22, 22, 1) > .82; return st ? [...hex('b8f0e4'), 255] : ramp(['2c3450', '445074', '647498'], n(x, y, 5) + r() * .1); });
def('flesh', 0, (x, y, n, r) => { const rib = Math.sin(y / S * TAU * 2) * .35; return ramp(['2c1018', '5c2028', '8c3c38', 'b86850'], .45 + rib + (n(x, y, 6) - .5) * .7 + r() * .08); });
def('glow', 0, (x, y) => { const d = Math.hypot(x - 31.5, y - 31.5) / 31.5; return [...ramp(['000000', '30281c', '907048', 'fff4d0'], Math.max(0, 1 - d) ** 1.4), 255]; });
def('lampface', 0, (x, y, n, r) => [...ramp(['ffe8b0', 'fff8e0'], r()), 255]);
def('checker', 0, (x, y, n, r) => ((x >> 3) + (y >> 3)) & 1 ? ramp(['c8c0b0', 'f0e8d8'], r()) : ramp(['18161c', '2c2830'], r()));
def('chevron', 0, (x, y, n, r) => { const k = (x + Math.abs(y - 32)) % 32 < 15; return y < 3 || y > 60 ? hex('2c2830') : k ? [...hex('ffc83c'), 255] : hex('241c24'); });
def('crowd', 0, (x, y, n, r) => { const cx = x % 8, cy = y % 12, R = rng((x >> 3) * 31 + Math.floor(y / 12) * 77 + 5), a = R(), b = R(); if (cy < 5 && cx > 0 && cx < 7) return cx > 1 && cx < 6 && cy > 0 && cy < 4 ? [...ramp(['406878', 'b8e0dc', 'ffffff'], a), 255] : hex('443630'); return ramp(['201c28', '5c3438', '38485c', '6c6050'], b); });
def('flower', 0, (x, y, n, r) => { const R = rng((x >> 2) * 91 + (y >> 2) * 57), a = R(), d = Math.hypot(x % 4 - 1.5, y % 4 - 1.5); if (a > .72 && d < 1.7) return hex(a > .93 ? 'f8f0d0' : a > .84 ? 'd8485c' : 'e88c4c'); return ramp(['24322c', '38502f', '50683c'], n(x, y, 9) * .8 + r() * .2); });
def('sign', 0, () => [20, 18, 26, 255]);     // lettering is stamped on afterwards
def('sign2', 0, () => [150, 44, 38, 255]);
def('gauge', 0, () => [16, 14, 20, 255]);
def('stars', 0, (x, y, n, r) => [0, 0, 0, 255]);
def('lattice', 0, (x, y, n, r) => (x % 16 < 3 || y % 16 < 3) ? ramp(['3c3440', '6c5c60'], n(x, y, 9)) : HOLE);
def('bone', 0, (x, y, n, r) => ramp(['7c6c68', 'ac9c88', 'd8ccb0', 'f0e8cc'], n(x, y, 3, 12) * .8 + r() * .14 + .05));
def('house', 0, (x, y, n, r) => { if (box(x, y, 24, 34, 40, 64)) return box(x, y, 26, 36, 38, 64) ? hex('6c2c28') : hex('ece0c8'); for (const a of [6, 46]) if (box(x, y, a, 22, a + 12, 40)) return (x - a) % 6 === 0 || y === 31 ? hex('ece0c8') : [...ramp(['ffd878', 'ff9c48'], (y - 22) / 18), 255]; return ramp(['8c8494', 'b4a8a8', 'd4c8bc'], (y % 6 ? .7 : .1) + (n(x, y, 6) - .5) * .5); });
def('roof', 0, (x, y, n, r) => ramp(['3c2430', '6c343c', '94504c'], ((x + (y >> 3 & 1) * 4) % 8 ? .6 : 0) + (y % 8 < 2 ? -.3 : 0) + n(x, y, 8) * .4));

// --- Hotel Insomnia ---
def('carpet', 0, (x, y, n, r) => { const a = x % 32 - 16, b = (y + (x >> 5) * 16) % 32 - 16, d = Math.hypot(a, b * .8), k = Math.hypot(a, (b + 6) * 1.3); return d > 11 && d < 13.5 ? ramp(['c88a34', 'e0a848'], r()) : k < 3 ? hex('e8c878') : d < 11 && Math.abs(Math.atan2(a, b)) % .8 < .22 ? hex('7c1c28') : ramp(['4a1020', '64182a', '7a2030'], n(x, y, 12) * .7 + r() * .3); });
def('carpet2', 0, (x, y, n, r) => { const a = (x + y) % 32, b = (x - y + 64) % 32, l = a < 3 || b < 3, c = Math.abs(a - 16) + Math.abs(b - 16) < 7; return c ? ramp(['c04038', 'd86850'], r()) : l ? hex('d8b468') : ramp(['183c44', '20505a', '2a6068'], n(x, y, 10) * .7 + r() * .3); });
def('paper', 0, (x, y, n, r) => { // damask, until you look at it
  const X = Math.abs(x % 32 - 16), Y = (y + (x >> 5) * 32) % 64, e = Math.hypot(X * .8, (Y - 22) * 1.7), base = ramp(['8c7434', 'a48a40', 'b89c50'], n(x, y, 4, 9) * .7 + r() * .25); if (e < 3) return hex('3c2418'); if (e < 6.5) return hex('dcc88c'); if (e < 8.5) return hex('5c4420'); const v = Math.abs(X - 5 - 5 * Math.sin(Y / 64 * TAU * 2)) < 1.4; return v ? hex('6c5424') : x % 32 === 0 ? hex('7c6428') : base; });
def('panel', 0, (x, y, n, r) => { const e = x < 5 || x > 58 || y < 6 || y > 57, g = (x === 5 || y === 6), h = (x === 58 || y === 57); return ramp(['24100e', '481e18', '6c3020', '94502c'], n(x, y, 3, 14) * .6 + r() * .12 + (e ? .25 : .08) + (h ? .3 : 0) - (g ? .3 : 0)); });
def('skirting', 0, (x, y, n, r) => ramp(['7c6c54', 'b8a888', 'e4d8b8'], n(x, y, 14, 3) * .5 + (y < 6 ? .5 : y < 9 ? -.1 : y < 14 ? .4 : .22) + r() * .1));
def('ceiling', 0, (x, y, n, r) => { const d = Math.hypot(x % 32 - 16, y % 32 - 16); return ramp(['8c7c58', 'b4a47c', 'd4c8a0'], n(x, y, 5) * .6 + r() * .1 + (Math.abs(d - 11) < 1.3 || d < 3 ? -.2 : .15) - (n(x, y, 3, 3, 2) > .68 ? .25 : 0)); });
def('roomdoor', 0, (x, y, n, r) => { if (y > 61) return [...hex('ffd890'), 255]; if (x < 4 || x > 59 || y < 3) return ramp(['b89c60', 'e0c888'], n(x, y, 4, 9)); if (Math.hypot(x - 53, y - 36) < 2.5) return [...hex('f8d470'), 255]; if (box(x, y, 25, 9, 39, 17)) return hex('d8b050'); const px = box(x, y, 11, 22, 52, 33) || box(x, y, 11, 39, 52, 57), ed = px && (x < 13 || y === 22 || y === 39); return ramp(['14282c', '1e4448', '2c6060', '44807c'], n(x, y, 8, 2) * .6 + (px ? .05 : .25) + (ed ? -.2 : 0) + r() * .08); });
def('tiles', 0, (x, y, n, r) => { const e = x % 8 === 0 || y % 8 === 0, R = rng((x >> 3) * 31 + (y >> 3) * 97 + 9), a = R(); return e ? hex('5c8c90') : a > .95 ? hex('48989c') : ramp(['9ccac8', 'c4e4dc', 'e4f4ec'], a * .6 + r() * .15 + (y % 8 === 1 ? .2 : 0)); });
def('tileline', 0, (x, y, n, r) => (x % 8 === 0 || y % 8 === 0) ? hex('183848') : ramp(['1c4c68', '286888', '3484a0'], rng((x >> 3) * 31 + (y >> 3) * 97)() * .8 + r() * .2));
def('caustic', 0, (x, y, n, r) => { const v = Math.min(Math.abs(n(x, y, 4, 4, 2) - .5), Math.abs(n(y + 9, x, 5, 5, 2) - .5)); return [...(v < .022 ? hex('f0fff0') : v < .05 ? hex('98e8dc') : ramp(['1c7c94', '2c98a4', '48b4b0'], n(x, y, 3) + r() * .08)), 255]; });
def('parquet', 0, (x, y, n, r) => { const q = ((x >> 4) + (y >> 4)) & 1, a = q ? x : y, b = q ? y : x; return ramp(['3c1c14', '6c3820', '945830', 'b47c48'], n(a * 1 + (b >> 2) * 17 & 63, b, 4, 16) * .8 + (b % 4 === 0 ? -.3 : .05) + r() * .08); });
def('ballfloor', 0, (x, y, n, r) => { const v = Math.abs(n(x, y, 4, 4, 3) - .5) < .02; return ((x >> 5) + (y >> 5)) & 1 ? (v ? hex('c8b8a8') : ramp(['e4d8c8', 'f8f0e0'], r())) : (v ? hex('6c5868') : ramp(['1c1420', '2c2030'], r())); });
def('brass', 0, (x, y, n, r) => ramp(['5c3410', 'a06c20', 'd8a840', 'fff0a0'], .5 + .42 * Math.sin(x / S * TAU * 2) + (r() - .5) * .16));
def('rope', 0, (x, y, n, r) => { if (x < 5) return y < 7 ? hex('fff0a0') : ramp(['a06c20', 'd8a840'], x / 5); const s = 16 + 18 * (1 - ((x - 34) / 30) ** 2); return Math.abs(y - s) < 5 ? ramp(['58101c', '8c1c2c', 'c03840'], .8 - (y - s + 5) / 11 + r() * .1) : y > 60 ? hex('d8a840') : HOLE; });
def('wood', 0, (x, y, n, r) => ramp(['2c140c', '54281a', '7c4426', 'a46a3c'], n(x, y, 3, 18) * .85 + r() * .12));
def('shade', 0, (x, y, n, r) => [...ramp(['e88838', 'ffc060', 'ffe8a8', 'fff8d8'], .25 + .6 * Math.sin(y / S * Math.PI) - (x % 8 < 1 ? .25 : 0) + r() * .05), 255]);
def('gown', 0, (x, y, n, r) => ramp(['4c0c28', '8c1c48', 'c84070', 'f08898'], .45 + .4 * Math.sin(x / S * TAU * 4) + (n(x, y, 8, 3) - .5) * .4 + (y > 58 ? .4 : 0)));
def('tails', 0, (x, y, n, r) => { const c = Math.abs(x - 32); return y < 34 && c < 10 - y * .22 ? (c < 1.5 && y % 8 < 3 ? hex('201820') : hex('ece4d4')) : ramp(['08080c', '181620', '2c2834'], n(x, y, 9) * .7 + (Math.abs(c - (13 - y * .2)) < 2 ? .5 : 0)); });
def('quilt', 0, (x, y, n, r) => { const id = (x >> 5) + (y >> 5) * 2, c = [['3c5478', '5c78a0'], ['b8a078', 'd8c8a0'], ['7c3040', 'a85058'], ['48685c', '6c8c78']][id], a = x % 32, b = y % 32; return a === 0 || b === 0 ? hex('e4d8c0') : Math.abs(a - 16) + Math.abs(b - 16) < 9 ? hex('d8c8a0') : ramp(c, n(x, y, 9) * .8 + r() * .2); });
def('sheet', 0, (x, y, n, r) => ramp(['8c8898', 'b8b4c0', 'e0dcdc', 'f8f4ec'], n(x, y, 3, 8) * .9 + r() * .1));
def('stripes', 0, (x, y, n, r) => ramp(x % 16 < 6 ? ['506898', '6c84b0'] : ['d0ccc8', 'ece4d8'], n(x, y, 6) * .7 + r() * .3));
def('clockface', 0, (x, y, n, r) => { const a = x - 31.5, b = y - 31.5, d = Math.hypot(a, b), t = Math.atan2(a, -b) / TAU; if (d > 31) return HOLE; if (d > 28) return hex('a06c20'); const h = (g, len, w) => { const u = a * Math.sin(g * TAU) - b * Math.cos(g * TAU), v = a * Math.cos(g * TAU) + b * Math.sin(g * TAU); return u > -3 && u < len && Math.abs(v) < w; }; if (h(10 / 60, 23, 1.2) || h(3.17 / 12, 15, 1.9)) return hex('181018'); if (d > 21 && d < 27 && ((t * 12 + 12.5) % 1) > .38 && ((t * 12 + 12.5) % 1) < .62) return hex('302028'); return [...ramp(['e8dcb0', 'fff8dc'], n(x, y, 5)), 255]; });
def('neon', 0, () => [16, 10, 18, 255]);
def('dust', 0, (x, y, n, r) => { const d = Math.hypot(x - 32, y - 36) / 28 + (n(x, y, 9) - .5) * .7; return d > .85 || n(x, y, 20, 20, 1) > .7 ? HOLE : ramp(['5c5458', '8c8480', 'b4a8a0'], n(x, y, 12) + r() * .2 - d * .2); });
def('lurk', 0, (x, y) => { const e = Math.min(Math.hypot((x - 18) / 9, (y - 32) / 5), Math.hypot((x - 46) / 9, (y - 32) / 5)); return e < .35 ? [...hex('100808'), 255] : e < .8 ? [...hex('ffd860'), 255] : e < 1.05 ? [...hex('c86420'), 255] : HOLE; });
def('swimmer', 0, (x, y, n, r) => ramp(['14303c', '204450', '2c5862'], n(x, y, 6) + r() * .1));
def('concrete', 0, (x, y, n, r) => { const st = n(x, y, 14, 2) > .66; return y % 32 === 0 ? hex('343830') : ramp(st ? ['4c4c3c', '605c48'] : ['606458', '7c8070', '949884'], n(x, y, 5) * .8 + r() * .16); });
def('pipe', 0, (x, y, n, r) => ramp(['342c24', '6c4c34', '98683c'], .55 + .4 * Math.sin(y / S * TAU) + (n(x, y, 6) - .5) * .5));
def('strip', 0, (x, y, n, r) => y > 20 && y < 44 ? [...ramp(['c8f0c0', 'f4fff0'], r()), 255] : hex('58605c'));

// --- Snow on Channel 3 ---
def('snow', 0, (x, y, n, r) => { const w = Math.sin((y + 14 * n(x, y, 3, 3, 2)) / S * TAU * 3) * .16; return r() > .994 ? hex('ffffff') : ramp(['8c9cb4', 'b0bcd0', 'd0d8e4', 'eef2f6'], .56 + w + (n(x, y, 5) - .5) * .7 + r() * .06); });
def('snowroad', 0, (x, y, n, r) => { const t = n(x, y, 9, 3) * .55 + n(x, y, 22, 5, 1) * .3 + r() * .14; return ramp(['4c5468', '68728a', '8892a8', 'b4bccc'], t); });
def('ice', 0, (x, y, n, r) => { const c = Math.min(Math.abs(n(x, y, 4, 4, 2) - .5), Math.abs(n(y + 17, x, 6, 6, 2) - .52)); return c < .012 ? hex('d8ecf8') : c < .03 ? hex('6c98b8') : ramp(['182c48', '28446c', '3c6088', '5c84a4'], n(x, y, 3) * .9 + r() * .06); });
def('fence', 0, (x, y, n, r) => { const s = x % 8; if (y > 20 && y < 25 || y > 46 && y < 51) return hex(y % 5 < 2 ? '302830' : '1c181e'); return s < 5 && y > 3 + (rng((x >> 3) * 7 + 3)() * 7) ? (y < 16 ? ramp(['98201c', 'c83028', 'e04838'], n(x, y, 9) + .1) : ramp(['1c1a20', '34303a', '4c464e'], n(x, y, 12, 4))) : HOLE; });
def('birch', 0, (x, y, n, r) => { const m = n(x, y, 3, 14, 2), e = n(x, y, 2, 4, 2); return m > .62 || Math.hypot((x - 34) / 7, (y - 30) / 4) < 1 ? ramp(['14141a', '34323a'], r()) : ramp(['a8a8ac', 'd0d0d0', 'f0ece4'], e * .9 + r() * .12 - Math.abs(x - 32) / 90); });
def('bakelite', 0, (x, y, n, r) => ramp(['0c0a10', '1c1a22', '34323e', '8088a0'], .3 + .3 * Math.exp(-(((y - 16) / 7) ** 2)) + n(x, y, 6) * .25 + r() * .05));
def('lacquer', 0, (x, y, n, r) => ramp(['4c0808', '8c1414', 'c42420', 'ff8470'], .35 + .35 * Math.exp(-(((y - 16) / 6) ** 2)) + n(x, y, 6) * .25 + r() * .05));
def('dial', 0, (x, y, n, r) => { const a = x - 31.5, b = y - 31.5, d = Math.hypot(a, b); if (d > 31.5) return HOLE; if (d < 10) return d < 8.5 ? hex('f0e8d8') : hex('302830'); let k = 9; for (let q = 0; q < 10; q++) { const t = (q * 30 - 60) / 360 * TAU; k = Math.min(k, Math.hypot(a - Math.cos(t) * 21.5, b - Math.sin(t) * 21.5)); } return k < 4.6 ? ramp(['f0e8d8', 'fffaf0'], r()) : k < 5.6 ? hex('606878') : d > 29.5 ? hex('8088a0') : ramp(['141218', '28262e'], .5 - b / 60 + r() * .2); });
def('grille', 0, (x, y) => Math.hypot(x % 8 - 3.5, y % 8 - 3.5) < 2.2 ? hex('08060a') : hex('2c2a34'));
def('fur', 0, (x, y, n, r) => ramp(['1c1618', '30282a', '4c4040', '746460'], n(x, y, 26, 5) * .7 + n(x, y, 3, 3) * .3 + r() * .12));
def('keys', 0, (x, y, n, r) => { const k = x % 9, b = [1, 1, 0, 1, 1, 1, 0][(x / 9) | 0]; return y < 38 && b && (k > 5 || k < 0) ? hex('100e14') : k === 0 ? hex('504c54') : ramp(['d0ccc4', 'f4f0e8'], n(x, y, 6) + r() * .2); });
def('pianokerb', 0, (x, y, n, r) => { const k = y % 16; return k < 1 ? hex('28242c') : x > 24 && (k > 11 || k < 5) && ((y >> 4) !== 2) ? ramp(['0c0a10', '201e26'], r()) : ramp(['c8c4bc', 'f4f0e8'], n(x, y, 6) * .8 + r() * .3); });
def('aurora', 0, (x, y, n, r) => { const s = n(x, 5, 9, 1, 3), h = y / 64, v = Math.max(0, s * 1.5 - .3) * Math.min(1, (1 - h) * 9) * h ** 1.6; const c = ramp(['5020a0', '2090a0', '40f8a0', 'b0ffc8'], h); return [...c.map(q => q * Math.min(1, v * 1.3)), 255]; });
def('flake', 0, (x, y) => { for (const [a, b, s] of [[8, 10, 2.2], [40, 6, 1.6], [56, 30, 2.4], [22, 36, 1.7], [44, 52, 2.2], [6, 56, 1.5]]) if (Math.hypot(x - a, y - b) < s) return [...hex('f0f6ff'), 255]; return HOLE; });
def('ch3', 0, (x, y, n, r) => [...ramp(['0c1018', '283444', '506478'], r() * .8 + .2 * Math.sin(y * .5)), 255]);
def('stare', 0, (x, y, n, r) => { const a = (x - 32) / 25, b = (y - 32) / (15 * Math.sqrt(Math.max(.02, 1 - ((x - 32) / 26) ** 2))), d = Math.hypot(x - 32, y - 32), l = y % 3 === 0 ? .15 : 0; if (Math.abs(a) > 1 || Math.abs(b) > 1) return [...ramp(['0c1018', '3c4c60'], r() * .7 + (Math.abs(b) < 1.25 && Math.abs(a) < 1 ? -.3 : 0)), 255]; return [...(d < 4.5 ? hex('08080c') : d < 11 ? ramp(['a81c18', 'f04830'], (d - 4) / 7 - l) : ramp(['f0f8ff', '90a8b8'], (d - 11) / 22 + l)), 255]; });
def('underface', 0, (x, y, n, r) => { // asleep, or at least lying very still, under a foot of ice
  const a = (x - 32) / 25, b = (y - 32) / 31, d = a * a + b * b; if (d > 1 + (n(x, y, 5) - .5) * .3) return HOLE; let v = .62 - d * .35; for (const s of [-.42, .42]) { v -= .5 * Math.exp(-(((a - s) / .26) ** 2 + ((b + .15) / .055) ** 2)); v -= .2 * Math.exp(-(((a - s) / .3) ** 2 + ((b + .2) / .14) ** 2)); } v -= .45 * Math.exp(-((a / .3) ** 2 + ((b - .5) / .05) ** 2)); v += .18 * Math.exp(-((a / .08) ** 2 + ((b - .05) / .26) ** 2)); v -= Math.abs(n(x, y, 5, 5, 2) - .5) < .012 ? -.4 : 0; return ramp(['1c3454', '3c6488', '7ca4bc', 'c0dce4'], v + r() * .04); });
def('press', 0, (x, y, n, r) => { let d = Math.hypot((x - 32) / 13, (y - 42) / 13); for (const [a, l] of [[-.62, 20], [-.22, 27], [.12, 28], [.48, 24]]) for (let q = 0; q < 1; q += .12) d = Math.min(d, Math.hypot(x - 32 - Math.sin(a) * (12 + l * q * .8), y - 40 + Math.cos(a) * (10 + l * q * .8)) / 4.2); for (let q = 0; q < 1; q += .15) d = Math.min(d, Math.hypot(x - 20 + q * 11, y - 42 + q * 9) / 4.4); return d > 1 ? HOLE : ramp(['e8f4f8', 'a8c8d8', '5c88a4'], d + r() * .1); });
def('drift', 0, (x, y, n, r) => { const h = 34 + 10 * Math.sin(x / S * TAU) + 7 * Math.sin(x / S * TAU * 3 + 1); return y < h - 6 && !(r() > .86 && y > h - 22) ? HOLE : ramp(['a0b0c8', 'd0dae6', 'f4f8fc'], n(x, y, 6) * .8 + (64 - y) / 120); });
def('redmoon', 0, (x, y, n, r) => { const a = (x - 31.5) / 30.5, b = (y - 31.5) / 30.5, d = Math.hypot(a, b); if (d > 1) return HOLE; return [...ramp(['6c1018', 'b02420', 'e84830', 'ff9068'], .8 - d * d * .35 - (n(x, y, 4) - .4) * .6 + r() * .04), 255]; });
def('fish', 0, (x, y, n, r) => { const a = (x - 26) / 24, b = (y - 32) / (13 * Math.sqrt(Math.max(.03, 1 - a * a))), tail = x > 44 && Math.abs(y - 32) < (x - 42) * .75 && Math.abs(y - 32) > (x - 54) * .8, fin = x > 18 && x < 36 && y > 12 && y < 24 && y > 12 + Math.abs(x - 24) * .7; if (Math.hypot(x - 11, y - 29) < 3.4) return Math.hypot(x - 11, y - 29) < 1.6 ? hex('181020') : [...hex('ffe8b0'), 255]; if (Math.abs(a) < 1 && Math.abs(b) < 1) return ramp(['585878', '9890a8', 'd8ccd0', 'f8f0e8'], .75 - b * .35 + (((x + (y >> 2 & 1) * 3) % 6 < 1 || y % 4 === 0) && x > 18 ? -.3 : 0)); return tail || fin ? ramp(['806880', 'c0a0a8'], (x + y) % 5 / 5) : HOLE; });
def('bulbs', 0, (x, y) => { const s = 8 + 14 * (1 - ((x - 32) / 32) ** 2), k = x % 16 - 8, d = Math.hypot(k, y - (8 + 14 * (1 - ((x - k - 32) / 32) ** 2)) - 5); return d < 3.4 ? [...hex(['ff3828', 'fff0c0', 'ff3828', 'ffc048'][x >> 4]), 255] : Math.abs(y - s) < 1 ? hex('181418') : HOLE; });

// 5x7 column font, ASCII 32..90.
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43'.split(' ');
export function text(px, str, x, y, col, sc = 1) { // px(x, y, col)
  for (const ch of String(str).toUpperCase()) {
    const g = F[ch.charCodeAt(0) - 32]; if (g) for (let c = 0; c < 5; c++) { const b = parseInt(g.substr(c * 2, 2), 16); for (let r = 0; r < 7; r++) if (b >> r & 1) for (let i = 0; i < sc; i++) for (let j = 0; j < sc; j++) px(x + c * sc + i, y + r * sc + j, col); }
    x += 6 * sc;
  } return x;
}
export const textW = (s, sc = 1) => String(s).length * 6 * sc - sc;

function quantise(img) { // median cut to 16 colours, alpha codes untouched
  const px = []; for (let i = 0; i < img.length; i += 4) if (img[i + 3]) px.push([img[i], img[i + 1], img[i + 2], i]);
  let boxes = [px];
  while (boxes.length < 16) {
    let bi = -1, bs = 0, bc = 0; boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } const s = (hi - lo) * Math.sqrt(b.length); if (s > bs) bs = s, bi = i, bc = c; } });
    if (bi < 0) break; const b = boxes[bi].sort((a, c) => a[bc] - c[bc]), m = b.length >> 1; boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  for (const b of boxes) { const a = [0, 0, 0]; for (const p of b) for (let c = 0; c < 3; c++) a[c] += p[c] / b.length; for (const p of b) for (let c = 0; c < 3; c++) img[p[3] + c] = Math.round(a[c] / 8.226) * 8.226; }
}
export function paintAll() {
  const out = new Uint8Array(S * S * 4 * order.length);
  order.forEach((name, k) => {
    const img = out.subarray(k * S * S * 4, (k + 1) * S * S * 4), n = noiser(k * 7 + 3), r = rng(k + 11);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = defs[name].fn(x, y, n, r), i = (y * S + x) * 4; img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = c.length > 3 ? c[3] : 128; }
    const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < S && y < S) { const i = ((y | 0) * S + (x | 0)) * 4; [img[i], img[i + 1], img[i + 2]] = c; img[i + 3] = 255; } };
    const mid = (s, y, c, sc = 1) => text(px, s, Math.round(32 - textW(s, sc) / 2), y, c, sc);
    if (name === 'sign') { mid('PLEASE', 6, hex('f0e4c0'), 1); mid('STAND', 18, hex('ff7848'), 2); mid('BY', 36, hex('ff7848'), 2); for (let x = 4; x < 60; x++) px(x, 55, hex('60c0b8')); }
    if (name === 'sign2') { mid('DEAD', 9, hex('ffe8b0'), 2); mid('AIR', 27, hex('ffe8b0'), 2); mid('CH.0', 48, hex('401014')); }
    if (name === 'neon') { mid('NO', 7, hex('602830'), 2); mid('VACANCY', 30, hex('ff5060'), 1); mid('HOTEL', 44, hex('60f0d8'), 2); }
    if (name === 'roomdoor') { mid(9, 10, hex('301808')); }
    if (name === 'ch3') { mid('CH', 8, hex('ff5040'), 2); mid('3', 27, hex('ff5040'), 4); }
    if (name === 'gauge') { for (let a = 0; a <= 40; a++) { const t = (.75 + a / 40 * 1.5) * Math.PI, big = a % 5 === 0; for (let q = big ? 21 : 25; q < 29; q++) px(32 + Math.cos(t) * q, 32 + Math.sin(t) * q, a > 35 ? hex('ff4830') : hex('f0e4c0')); } for (let d = 0; d < 9; d++) { const t = (.75 + d / 8 * 1.5) * Math.PI; text(px, d, Math.round(30 + Math.cos(t) * 15), Math.round(29 + Math.sin(t) * 15), d > 7 ? hex('ff6848') : hex('f0b860')); } mid('X1000', 46, hex('887c70')); }
    if (name === 'stars') { const R = rng(4); for (let q = 0; q < 26; q++) { const v = 90 + R() * 165; px(R() * 64, R() * 64, [v, v * .95, v * (.8 + R() * .2)]); } }
    quantise(img);
  });
  return { data: out, layers: order.length, names: order };
}
