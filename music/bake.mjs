// Renders the songs in compose.js to .mp3 in a real browser: node music/bake.mjs [name ...]
// Needs ffmpeg, and Playwright as the tests do.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { open } from '../test/shot.mjs';
const here = import.meta.dirname, { p, done } = await open('music/blank.html'); p.setDefaultTimeout(0);
for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['sea', 'hotel', 'snow', 'garden', 'carnival', 'said', 'thought', 'singularity', 'behind', 'wayUp']) {
  const { rate, secs, data } = await p.evaluate(async name => {
    const { SONGS } = await import('/music/compose.js'), b = await SONGS[name](), n = b.length, half = b.sampleRate / 2, L = b.getChannelData(0), R = b.getChannelData(1), o = new Int16Array((n + 2 * half) * 2);
    for (let i = 0; i < n + 2 * half; i++) { const k = (i - half + n) % n; o[i * 2] = L[k] * 32767; o[i * 2 + 1] = R[k] * 32767; }
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { rate: b.sampleRate, secs: n / b.sampleRate, data: btoa(s) };
  }, name);
  const raw = path.join(os.tmpdir(), `${name}.raw`); fs.writeFileSync(raw, Buffer.from(data, 'base64')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', rate, '-ac', 2, '-i', raw, '-c:a', 'libmp3lame', '-b:a', name === 'sea' ? '160k' : '112k', path.join(here, `${name}.mp3`)]); console.log(name, secs.toFixed(2) + 's');
}
await done();
