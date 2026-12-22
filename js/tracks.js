// The programme guide: every circuit, and who builds its world.
import { SEA } from './track.js';
import { World } from './world.js';
import { HOTEL, Hotel } from './hotel.js';
export const TRACKS = [{ ...SEA, World }, { ...HOTEL, World: Hotel }];
