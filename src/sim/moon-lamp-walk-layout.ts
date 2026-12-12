import { v3, type V3 } from './math';

// These are the deck-height approaches in the casino.
export const SEAMS = {
  landing: v3(3265, 0, 86),
  publicFloor: v3(3280, 3, 119),
  gallery: v3(3279, 8, 156),
};

export const LANDING_ANNEX = { west: 3283, east: 3298, north: 80, south: 96, y: 0 };
export const LAMP_ROOM = { west: 3290, east: 3309, north: 110, south: 128, y: 4.75 };
export const BALCONY = { west: 3290, east: 3309, north: 143, south: 163, y: 9.75 };
export const CATCH = { west: 3286.9, east: 3302, north: 128.2, south: 144.2, y: 1.35 };
export const TURN = { west: 3286.9, east: 3291.3, north: 122.6, south: 125.2, y: LAMP_ROOM.y };
export const TAKEOFF = { west: 3293, east: 3300, north: 140, south: 143.15, y: BALCONY.y };
export const WING_LANDING = { west: 3293, east: 3300, north: 123.7, south: 128, y: LAMP_ROOM.y };

interface WalkRun {
  id: string;
  points: readonly V3[];
  width: number;
  material: string;
}

export const WALK_RUNS: readonly WalkRun[] = [
  {
    id: 'ballast_crossing', points: [SEAMS.landing, v3(3271, 1.72, 86), v3(3277, 1.72, 86), v3(3283.5, 0, 86)],
    width: 4.8, material: 'stone',
  },
  {
    id: 'annex_grade', points: [v3(3293, LANDING_ANNEX.y, 96), v3(3293, LAMP_ROOM.y, 110)],
    width: 5, material: 'stone',
  },
  {
    id: 'public_crossing', points: [SEAMS.publicFloor, v3(3284, LAMP_ROOM.y, 119), v3(3291, LAMP_ROOM.y, 119)],
    width: 4.5, material: 'deck',
  },
  {
    id: 'gallery_crossing', points: [SEAMS.gallery, v3(3283.5, BALCONY.y, 156), v3(3291, BALCONY.y, 156)],
    width: 4.8, material: 'deck',
  },
  {
    id: 'long_walk', points: [v3(3305.5, BALCONY.y, 143), v3(3305.5, LAMP_ROOM.y, 128)],
    width: 5.6, material: 'stone',
  },
  {
    id: 'catch_ramp', points: [v3(3288.4, CATCH.y, 136), v3(3288.4, LAMP_ROOM.y, 125)],
    width: 3, material: 'deck',
  },
];

export const CHAIR_KEYS = {
  ring: { name: 'Ring', destination: 'Night Observatory' },
  square: { name: 'Square', destination: 'Appointment Deck' },
  bar: { name: 'Bar', destination: 'Blank shutter' },
} as const;
export type ChairKey = keyof typeof CHAIR_KEYS;
export const DIAL_STOPS: readonly ChairKey[] = ['bar', 'ring', 'square'];

export const LAMP_CONTROLS = [
  { name: 'Landing drum', at: v3(3296.7, LAMP_ROOM.y, 115.5), face: v3(3296.7, LAMP_ROOM.y + 1.1, 116.6), key: 'ring' },
  { name: 'House drum', at: v3(3300.6, LAMP_ROOM.y, 115.5), face: v3(3300.6, LAMP_ROOM.y + 1.1, 116.6), key: 'square' },
] as const;
export const CABINET = v3(3298.65, LAMP_ROOM.y, 120.15);
export const CABINET_APPROACH = v3(3298.65, LAMP_ROOM.y, 121.4);

export const RESIDENTS = [
  {
    id: 'moon_lamp_landing_porter', title: 'Landing porter', at: v3(3289, LANDING_ANNEX.y, 83), yaw: 0,
    first: 'Ring means the Observatory. I put a biscuit in the tin every time I send somebody back to the wrong desk.',
    discovered: 'Back to the Observatory or back to the desk? Both are back. That is why I point to the plates.',
  },
  {
    id: 'moon_lamp_tender', title: 'Lamp tender', at: v3(3305.5, LAMP_ROOM.y, 112.8), yaw: Math.PI / 2,
    first: 'Use the ring on the landing drum. The house chair has a plate of its own. The blank stop was for a door we never bought.',
    discovered: 'The card in that slide is the order I use when I clean the cutouts. Until then I keep the blank facing out.',
  },
  {
    id: 'moon_lamp_balcony_auditor', title: 'Balcony auditor', at: v3(3295.3, BALCONY.y, 160.4), yaw: Math.PI,
    first: 'The house chair is squared off. Take the long grade or glide toward the striped landing. There is a climb out from the catch deck.',
    discovered: 'That is the original pair of marks. I can stop holding the card upside down to prove a point.',
  },
] as const;
