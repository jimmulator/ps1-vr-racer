// This game as a channel of the Dead Air menu (jimmulator/jimmulator.github.io, js/main.js), which opens it inside its own page
// so that a headset never drops out of VR on the way in or out. host: { canvas, root, session, say(text), take(), home() }.
const at = p => new URL('../' + p, import.meta.url).href;
export async function open(host) {
  // The same check index.html makes: if there is a newer version, fetch all of it before starting, never half.
  try { const { v, files } = await (await fetch(at('version.json'), { cache: 'no-store' })).json(); if (localStorage.deadairVersion !== v) { await Promise.all(files.map(f => fetch(at(f), { cache: 'reload' }))); localStorage.deadairVersion = v; } } catch {}
  host.root.innerHTML = '<div id="ui"><button id="vr" hidden>Enter VR</button><a id="send" target="_blank" rel="noopener" hidden>Send to my Quest</a><button id="menu" hidden>Menu</button><button id="full">Full screen</button><p id="note" role="status" hidden></p></div>';
  window.DEADAIR_HOST = host; const { ready, resume } = await import('./main.js'); await ready; return { resume };
}
