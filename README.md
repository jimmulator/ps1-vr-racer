# Dead Air Grand Prix

A PlayStation 1 style racing game for Quest headsets, with simulated driving and one long, strange circuit. It runs in the browser: open the page in the Quest's own Browser app and press **Enter VR**, or play it on a normal screen. A computer's browser shown on a virtual display inside the headset can't do VR or see the Quest controllers. The controls are also shown in the game, before your first start and under CONTROLS.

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
- `js/track.js` the circuit, its surfaces and the racing line. `js/driver.js` the rivals.
- `js/world.js` the scenery, lamps and sky. `js/tex.js` every texture, painted in code at 64x64 in 16 colours.
- `js/render.js` the PS1 look: vertex snapping, affine texturing, 5-bit colour with the console's dither matrix, vertex fog, and the CRT pass.
- `js/models.js`, `js/ui.js`, `js/input.js`, `js/audio.js`, `js/main.js` cars and cockpit, screens, controls, synthesised sound, and the game loop.

In a headset, one game pixel covers the same angle as a pixel of a 320x240 picture filling 60 degrees of view. The wobble is computed once from between the eyes so both eyes agree, and the dashboard television and mirror are drawn at full sharpness so they stay readable.

## Tests

`node test/car.js` checks the car against real-world figures and has rivals lap the circuit. `node test/world.js` checks the scenery. `test/play.mjs`, `test/look.mjs` and `test/vr.mjs` drive the page in Chrome, the last through Meta's WebXR emulator.
