// A handheld made of glass: a thumbstick and buttons in the empty space beside (or under) the picture, for phones and tablets.
// Every game keeps its own copy of this file, like gate.js; js/phone.js at the top is the one to edit, and test/phone.mjs copies and checks the rest.
// Nothing here runs on a Quest or a computer. Add ?phone to an address to see it with a mouse.
const ask = new URLSearchParams(location.search);
export const PHONE = !/OculusBrowser|Quest/i.test(navigator.userAgent) && !ask.has('quest') && (ask.has('phone') || !!globalThis.matchMedia?.('(pointer: coarse)').matches);

if (PHONE && !window.HANDHELD) {
  window.HANDHELD = true;
  // iPhones only let sound start when a finger lifts, and stop it again for a call or a locked screen. So remember which sounds should be running, and start them at the next chance.
  const Was = window.AudioContext || window.webkitAudioContext, live = new Map();
  if (Was) {
    const rouse = () => { for (const [c, on] of live) if (on && c.state !== 'running' && c.state !== 'closed') Was.prototype.resume.call(c).catch(() => {}); };
    window.AudioContext = class extends Was { constructor(...a) { super(...a); live.set(this, true); } resume() { live.set(this, true); return super.resume(); } suspend() { live.set(this, false); return super.suspend(); } close() { live.delete(this); return super.close(); } };
    for (const n of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(n, rouse, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(rouse, 60); });
  }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // heard even when the ring switch is on silent
  // No zooming, no magnifier, no menus over a held thumb.
  for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  let lock = null; const stay = async () => { try { if (!document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen'); } catch {} }; window.addEventListener('pointerup', stay); // the screen stays lit while somebody plays
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
html,body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
@media (orientation:portrait){html.handheld canvas#c{height:calc(75vw + env(safe-area-inset-top) + 40px)}}
.hh{position:fixed;inset:0;pointer-events:none;z-index:3;--l:max(12px,env(safe-area-inset-left));--r:max(12px,env(safe-area-inset-right));--b:max(14px,env(safe-area-inset-bottom));font:bold 14px/1.05 var(--font,Verdana,sans-serif)}
.hh>*{position:absolute;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none}
.hh [hidden]{display:none!important}
.hh button{display:grid;place-content:center;text-align:center;padding:2px;border:2px solid var(--edge,#fff);background:var(--face,#222);color:var(--ink,#fff);border-radius:var(--round,50%);width:62px;height:62px;font:inherit;opacity:.86;box-sizing:border-box;box-shadow:none;min-height:0}
.hh button.held{opacity:1;transform:translateY(2px);filter:brightness(1.25)}
.hh .a{right:var(--r);bottom:calc(var(--b) + 6px);width:84px;height:84px;font-size:15px;background:var(--main,var(--face,#222));color:var(--mainink,var(--ink,#fff))}
.hh .b{right:calc(var(--r) + 12px);bottom:calc(var(--b) + 100px)}
.hh .c{right:calc(var(--r) + 12px);bottom:calc(var(--b) + 172px)}
.hh .d{right:calc(var(--r) + 92px);bottom:var(--b)}
.hh .l1{left:calc(var(--l) + 2px);bottom:calc(var(--b) + 146px)}
.hh .l2{left:calc(var(--l) + 72px);bottom:calc(var(--b) + 146px)}
.hh .menu{right:var(--r);top:max(10px,env(safe-area-inset-top));width:auto;height:44px;min-width:64px;padding:0 12px;border-radius:var(--small,10px);font-size:13px}
.hh .stick{left:var(--l);bottom:var(--b);width:136px;height:136px;border-radius:50%;background:radial-gradient(circle,transparent 40%,var(--well,#0006));border:2px solid var(--edge,#fff);opacity:.8;box-sizing:border-box}
.hh .stick::before{content:'';position:absolute;inset:-22px} .hh .stick i{position:absolute;left:50%;top:50%;width:60px;height:60px;margin:-30px;border-radius:50%;background:var(--face,#222);border:2px solid var(--edge,#fff);box-sizing:border-box;pointer-events:none}
.hh .look{display:none}
@media (orientation:portrait){.hh::before{content:'';position:absolute;left:0;right:0;bottom:0;top:calc(75vw + env(safe-area-inset-top) + 40px);background:var(--page,#0c0a14)} .hh .menu{top:calc(75vw + env(safe-area-inset-top) + 52px)} .hh .stick,.hh .a{margin-bottom:34px} .hh .b,.hh .c,.hh .d,.hh .l1,.hh .l2{margin-bottom:34px} .hh .look{display:block;left:0;right:0;bottom:0;top:calc(75vw + env(safe-area-inset-top) + 40px)}}
@media (orientation:landscape) and (max-height:330px){.hh .stick{width:116px;height:116px} .hh .a{width:72px;height:72px} .hh .b{bottom:calc(var(--b) + 82px)} .hh .c{bottom:calc(var(--b) + 148px)} .hh .l1,.hh .l2{bottom:calc(var(--b) + 124px)}}` }));
}

// Puts the controls into `root`. skin: { page (behind the controls when upright), ink, face, edge, main, mainink, well, round, small, font }, all CSS values.
// stick: { to(x, y), on(), nav(x, y), menu() }, each way -1 to 1 with down as +y; while menu() is true each push gives one step to nav instead. look: { by(dx, dy), on() }, a drag on the space under an upright picture, in pixels.
// keys: { slot: { text, down(), up(), on() } }, with slots a (big, right thumb), b, c, d, l1 and l2 (above the stick) and menu. text may be a function.
// Returns tick(), to be called once a frame: it shows what is wanted now and lets go of what is not.
export function handheld(root, { skin = {}, stick, look, keys = {} }) {
  if (!PHONE) return () => {}; document.documentElement.classList.add('handheld');
  const box = Object.assign(document.createElement('div'), { className: 'hh' }), parts = []; for (const k in skin) box.style.setProperty('--' + k, skin[k]);
  // One finger at a time on each part, and it keeps that finger wherever it slides.
  const part = (el, on, press, move, free) => {
    const P = { el, on, id: null, drop() { if (P.id === null) return; P.id = null; el.classList.remove('held'); free?.(); } }; parts.push(P); el.hidden = true; box.append(el);
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // or a thumb near the edge would leaf back a page
    el.addEventListener('pointerdown', e => { e.preventDefault(); if (P.id !== null) return; P.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('held'); press?.(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === P.id) move?.(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId === P.id) P.drop(); }); el.addEventListener('contextmenu', e => e.preventDefault());
  };
  if (look) { let x, y; part(Object.assign(document.createElement('div'), { className: 'look' }), look.on, e => { x = e.clientX; y = e.clientY; }, e => { look.by(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); }
  if (stick) { const el = Object.assign(document.createElement('div'), { className: 'stick' }), nub = el.appendChild(document.createElement('i')); let was = '', to = e => { const r = el.getBoundingClientRect(), R = r.width * .36; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = `translate(${x * R}px,${y * R}px)`; const dead = Math.hypot(x, y) < .14; if (stick.menu?.()) { const s = Math.max(Math.abs(x), Math.abs(y)) < .5 ? '' : Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]; if (s && String(s) !== was) stick.nav(...s); was = String(s); stick.to(0, 0); } else stick.to(dead ? 0 : x, dead ? 0 : y); }; part(el, stick.on, to, to, () => { nub.style.transform = ''; was = ''; stick.to(0, 0); }); }
  for (const slot in keys) { const k = keys[slot], el = Object.assign(document.createElement('button'), { className: slot, type: 'button', textContent: typeof k.text === 'function' ? '' : k.text }); part(el, k.on, () => k.down?.(), null, () => k.up?.()); if (typeof k.text === 'function') parts.at(-1).text = k.text; }
  root.append(box); const all = () => parts.forEach(p => p.drop()); window.addEventListener('blur', all);
  return () => { document.documentElement.classList.add('handheld'); for (const p of parts) { const on = p.on ? !!p.on() : true; if (p.el.hidden === on) { p.el.hidden = !on; if (!on) p.drop(); } if (on && p.text) { const t = p.text(); if (p.el.textContent !== t) p.el.textContent = t; } } };
}
