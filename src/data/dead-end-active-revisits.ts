import type { Line } from './defs';

export const DEAD_END_REVISIT_OUTCOMES = {
  queue: { flag: 'dead_end_revisit_queue_set', title: 'Set the station waiting line' },
  stock: { flag: 'dead_end_revisit_stock_displayed', title: 'Posted the signed stock count' },
  landing: { flag: 'dead_end_revisit_dry_landing', title: 'Made the dry landing' },
  outlets: { flag: 'dead_end_revisit_outlets_tagged', title: 'Tagged the two outlets' },
} as const;

export const DEAD_END_REVISIT_STEPS = {
  stockInPocket: 'dead_end_revisit_stock_in_pocket',
  matUnrolled: 'dead_end_revisit_mat_unrolled',
  pumpTagged: 'dead_end_revisit_pump_tagged',
} as const;

export const DEAD_END_REVISIT_POINTS = {
  queueLever: [50.65, -4.65],
  passengersWaiting: [[50.15, -2.8], [51.6, -3.22]],
  passengersInLine: [[52.45, -5.25], [53.35, -5.23]],
  stockDesk: [352.35, 343.55],
  stockClip: [36.5, -8.69],
  matRoll: [46.05, 8.05],
  landing: [49.2, 5.25],
  landingHalf: [1.0, .82],
  pumpTags: [-2.4, 5.5],
  weirTags: [3.1, 7.2],
} as const;

export const DEAD_END_RETURN_ACTS = {
  queue: {
    label: 'Turn the waiting-line arrow', speech: [
      { who: 'Gourdon', text: "Yes, keep the queue on that side. The cart comes in where their feet were." },
      { who: 'First in line', text: 'I was standing next to him before. How am I behind him?' },
    ],
  },
  stockPickup: {
    label: 'Take the signed stock slip', speech: [
      { who: 'Signed stock slip', text: 'Count checked by Tapster. Please post outside for Barb. Use the loading hatch or go back through the bar.' },
    ],
  },
  stockClip: {
    label: 'Clip up the signed stock slip', speech: [
      { who: 'Barb', text: "Good. It's up where I can point to it. Next person who says we never counted the barrel can read the name of the person who did." },
    ],
  },
  mat: {
    label: "Unroll Overdraft's landing mat", speech: [
      { who: 'Count Overdraft', text: 'Canvas on the dry stones. Come down on that, would you? Keep your wings out until you touch. I want to see if the water moves.' },
    ],
  },
  outlets: {
    label: 'Fit both pipe tags', speech: [
      { who: 'Pump keeper', text: 'Strip on the house outlet, round tag on the yard wash. Do the same on the plate down by the weir. The water can carry on doing what it likes.' },
    ],
  },
  weirFit: {
    label: 'Fit the matching weir tags', speech: [{ who: 'Weir plate', text: 'The same strip and round tag are fixed at both ends.' }],
  },
  outletRead: {
    label: 'Read the fitted outlet tags', speech: [
      { who: 'Weir plate', text: 'Strip: house water. Round: yard wash. Both repairs go on the same work sheet.' },
    ],
  },
} as const satisfies Record<string, { label: string; speech: readonly Line[] }>;
