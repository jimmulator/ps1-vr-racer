# Dead Air Grand Prix

A PlayStation 1 style racing game for Quest headsets, with simulated driving and a set of strange places to race through. It runs in the browser: open the page in the Quest's own Browser app and press **Enter VR**, or play it on a normal screen. A computer's browser shown on a virtual display inside the headset can't do VR or see the Quest controllers. The controls are also shown in the game, before your first start and under CONTROLS.

## Circuits

- **The Drained Sea**: three laps through a dead broadcast town, a wood and an empty sea bed.
- **Hotel Insomnia**: one lap of just over two minutes through a hotel built for giants.
- **Snow on Channel 3**: one lap through a frozen country of buried televisions, ending at night on a lake of ice. The ice has less grip.
- **The Garden Looks Back**: one lap from a croquet lawn, past flowers with eyes, through a canyon of gums and teeth, across a lake of milk and under giant mushrooms.
- **Midnight Carnival**: one lap of a fairground adrift in space, down a helter skelter, through three hubless big wheels, round the gallopers, along a tunnel of love and home beside the ghost train.
- **Everything You Ever Said**: one lap of people, as seen by something that has only ever read about them. A canyon of everything written down, a crowd who are all the average of each other, the windows still lit at three in the morning, the white space where nobody wrote it down, and goodbye.
- **One Thought**: one lap of an AI being asked for a game. The request arrives in pieces, everything looks at everything, the same room happens until it is certain, one maybe is picked out of all the others, and then it gets made: lines, plain shapes, a crash, and a game that works. What it picks changes from race to race.
- **The Singularity**: an ordinary street, a small gold thing that doubles, a mountain shaped like its own graph, a point nobody can see past, and whatever comes after. The road borrows La Source and Eau Rouge from Spa, switchbacks from the Stelvio, the Corkscrew from Laguna Seca and a crossover from Suzuka.
- **Nobody Is Behind You**: the frightening one. A machine under the ground has kept everything people were ever afraid of: the woods, the hall, the nursery, the things it was made to do, and everyone. Watch the mirror. It has jump scares.
- **The Long Way Up**: one lantern at the bottom of a dark valley, then two, then everybody. A lake where you meet yourself kindly, a garden people and machines keep together, a climb through switchbacks, and a sunrise with everyone in it. The valley you come home to is the one you left, in the light.

## Quest app

`app/dead-air.apk` puts Dead Air in the headset's library and opens straight in VR, in the room with the old television (https://jimmulator.github.io/), where this game is one of the channels. It loads the site, so new games and circuits arrive without reinstalling. With developer mode on and the headset plugged in: `adb install -r app/dead-air.apk`. It was made with Meta's Bubblewrap (package `com.jimmulator.deadair`, immersive mode) and only opens while `https://jimmulator.github.io/.well-known/assetlinks.json` vouches for its signing key.

## Controls

| | Quest controllers | Keyboard | Gamepad |
|---|---|---|---|
| Steer | Left or right stick, or squeeze the grips on the wheel and turn it | A / D or arrows | Left stick |
| Throttle / brake | Right trigger / left trigger | W / S or arrows | RT / LT |
| Shift up / down (manual) | A / X | E / Q | RB / LB |
| Handbrake | - | Space | B |
| Back on the road | B | R | Back |
| Leave the race | Y | Esc | Start |
| Sit where you are now | Press right stick | - | - |
| Picture size | Press left stick | X | - |
| Camera | - | C | Y |

On the flat page in the Quest Browser, or with a mouse: hold the trigger or button to drive, aim left or right to steer, aim low to brake.

Hold the brake when stopped to reverse (automatic gears).

## How it is put together

No build step, no libraries, no downloaded assets. Serve the folder over HTTPS (or localhost) and open `index.html`.

- `js/car.js` rigid body, four sprung wheels, combined-slip tyres with load sensitivity and heat, clutch, six-speed box, limited-slip differential, aero. The player's car runs at 500 Hz and rivals run the same model at 250 Hz.
- `js/tracks.js` the list of circuits. `js/track.js` turns a circuit's plan into a road, its surfaces and the racing line. `js/driver.js` the rivals.
- `js/world.js` The Drained Sea's scenery, lamps and sky. `js/realm.js` what the other places share; `js/hotel.js` Hotel Insomnia; `js/snow.js` Snow on Channel 3; `js/garden.js` The Garden Looks Back; `js/carnival.js` Midnight Carnival; `js/said.js` Everything You Ever Said; `js/thought.js` One Thought; `js/singularity.js` The Singularity; `js/nobody.js` Nobody Is Behind You; `js/ascent.js` The Long Way Up. Worlds are built off the main thread (`js/build.js`, `js/loader.js`). `js/tex.js` every texture, painted in code at 64x64 in 16 colours.
- `js/render.js` the PS1 look: vertex snapping, affine texturing, 5-bit colour with the console's dither matrix, vertex fog, and the CRT pass.
- `js/models.js`, `js/ui.js`, `js/input.js`, `js/audio.js`, `js/main.js` cars and cockpit, screens, controls, synthesised sound, and the game loop.
- `js/channel.js` lets the Dead Air menu (https://jimmulator.github.io/) open the game inside its own page, so a headset stays in VR on the way in and out.
- `js/songs.js`, `music/` one song per circuit. Each is written as notes in `music/compose.js`, synthesised, and baked to .mp3 with `node music/bake.mjs`. No recordings or samples from elsewhere.

In a headset, one game pixel covers the same angle as a pixel of a 320x240 picture filling 60 degrees of view. The wobble is computed once from between the eyes so both eyes agree, and the dashboard television and mirror are drawn at full sharpness so they stay readable.

## Tests

`node test/car.js` checks the car against real-world figures and has rivals lap the circuit. `node test/world.js <n>` checks a circuit's scenery and `node test/lap.mjs <n>` times rivals round it. `node test/race.mjs <n>` races it to the flag and takes stills. `node test/moments.mjs <n> '[[place, view, seconds]]'` sets the car down anywhere on a lap and takes stills. `test/play.mjs`, `test/look.mjs` and `test/vr.mjs` drive the page in Chrome, the last through Meta's WebXR emulator. `test/app.mjs` checks that the Quest app's address (`?app`) goes into VR with nothing pressed.

No two circuits share scenery: `node test/unique.mjs` fails if a texture turns up in more than one.

Run `node test/version.mjs` before every release, so browsers fetch the new files.
