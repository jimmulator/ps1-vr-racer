// Getting through the door: which headset browser this is, and what to say when VR will not start.
const ua = navigator.userAgent;
export const QUEST = /OculusBrowser|Quest/i.test(ua) || new URLSearchParams(location.search).has('quest'); // wording and flat-page steering only; VR itself is always just tried
export const FRAMED = window.top !== window.self;
const ELSEWHERE = 'No VR or Quest controllers in this browser, even on a virtual display. Press Send to my Quest, or open the Quest\'s own Browser app and type: ' + location.host + location.pathname.replace(/(index\.html|\/)$/, '');
// Meta's Web Launch: hands a page from any browser to the headset on the same Meta account.
export const SEND = 'https://www.oculus.com/open_url/?url=' + encodeURIComponent(location.origin + location.pathname);
export const ALLOW = 'If you once chose Block or closed the permission box, the browser remembers it: open the browser\'s settings, find the permissions for this site, allow virtual reality, then reload this page.';

// null when there is no reason to expect trouble, otherwise plain words about what is in the way.
export async function check() {
  if (!window.isSecureContext) return 'VR needs a secure address. Open this page with https:// at the front.';
  if (!navigator.xr) return QUEST ? 'This browser window has no VR in it. Open the page in the Meta Quest Browser itself, not inside another app.' : ELSEWHERE;
  try { if (await Promise.race([navigator.xr.isSessionSupported('immersive-vr'), new Promise(r => setTimeout(r, 4000, true))])) return null; } catch (e) { return FRAMED ? 'This page is inside another page, which blocks VR. Open the game in its own tab.' : `The browser would not say whether it can do VR (${e.name}).`; }
  return QUEST ? 'The browser says VR is not ready. Press Enter VR to try anyway. If it fails, close other VR apps, restart the headset and come back.' : ELSEWHERE;
}
export function why(e, opened) {
  const n = e?.name || 'Error', tail = ` (${n}: ${e?.message || 'no details'})`;
  if (n === 'NotAllowedError' || n === 'SecurityError') return (FRAMED ? 'This page is inside another page, which can block VR. Open the game in its own tab. ' : 'The browser did not allow VR. Press Enter VR again and choose Allow. ' + ALLOW) + tail;
  if (n === 'NotSupportedError') return 'The browser says it cannot start VR here. Make sure this is the Meta Quest Browser, then restart the headset and try again.' + tail;
  if (n === 'InvalidStateError' && !opened) return 'VR is already running somewhere else. Close other VR tabs and apps, reload this page and try again.' + tail;
  return 'VR would not start. Reload the page and try again.' + tail;
}
