// The songs, one per track, in track order. They are written as notes in music/compose.js and baked to files.
// A file holds half a second of the song's end, the song, then half a second of its start,
// so looping `secs` from anywhere inside it is seamless whatever padding the decoder adds.
const baked = (name, secs) => async () => { const r = await fetch(new URL(`../music/${name}.mp3`, import.meta.url)); if (!r.ok) throw new Error(`${name}.mp3: ${r.status}`); const b = await new OfflineAudioContext(2, 1, 22050).decodeAudioData(await r.arrayBuffer()); b.from = .5; b.to = .5 + secs; return b; };

export const SONGS = [baked('sea', 32 * 4 * 60 / 166), baked('hotel', 88 * 4 * 60 / 168), baked('snow', 80 * 4 * 60 / 150), baked('garden', 88 * 7 * 60 / 284), baked('carnival', 88 * 4 * 60 / 164), baked('said', 80 * 4 * 60 / 150), baked('thought', 97 * 4 * 60 / 166), baked('singularity', 149), baked('behind', 150), baked('wayUp', 150)];
