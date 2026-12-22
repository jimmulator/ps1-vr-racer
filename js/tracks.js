// The programme guide: every circuit, and who builds its world.
import { SEA } from './track.js';
import { World } from './world.js';
import { HOTEL, Hotel } from './hotel.js';
import { SNOW, Snow } from './snow.js';
import { SAID, Said } from './said.js';
import { THOUGHT, Thought } from './thought.js';
import { SINGULARITY, Singularity } from './singularity.js';
import { NOBODY, Nobody } from './nobody.js';
import { ASCENT, Ascent } from './ascent.js';
import { CARNIVAL, Carnival } from './carnival.js';
import { GARDEN, Garden } from './garden.js';
export const TRACKS = [{ ...SEA, World }, { ...HOTEL, World: Hotel }, { ...SNOW, World: Snow }, { ...GARDEN, World: Garden }, { ...CARNIVAL, World: Carnival }, { ...SAID, World: Said }, { ...THOUGHT, World: Thought }, { ...SINGULARITY, World: Singularity }, { ...NOBODY, World: Nobody }, { ...ASCENT, World: Ascent }];
