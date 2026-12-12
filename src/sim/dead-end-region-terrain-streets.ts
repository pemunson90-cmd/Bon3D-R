import { DEAD_END_ANCHORS, type DeadEndAnchor } from './dead-end-region-terrain-anchors';

type Knot = readonly [x: number, y: number, z: number];
type Street = {
  name: string;
  knots: readonly Knot[];
  halfWidth: number;
  material: 'cobble' | 'stone' | 'dirt';
  bank: number;
};
const a = (name: DeadEndAnchor): Knot => {
  const [x, y, z] = DEAD_END_ANCHORS[name];
  return [x, y, z];
};

function street(name: string, halfWidth: number, material: Street['material'], knots: readonly Knot[], bank = 0): Street {
  return { name, knots, halfWidth, material, bank };
}

/** Continuous traversable paving. A positive bank raises the right side facing the next knot. */
export const DEAD_END_STREETS: readonly Street[] = [
  street('North Roof Street', 4.2, 'cobble', [
    a('townSquare'), [43.55, 0, -7], [43.55, 0, -16], [51, .65, -20], [60, 1, -22], a('northBackstreet'), [92, 2.6, -30],
    [112, 3.35, -23], a('eastRailTerrace'), [146, 5.1, -3], a('eastMarket'),
  ]),
  street('Station Cart Street', 5.1, 'cobble', [
    [54.9, 0, -15.8], [65, .45, -12.2], [71, .1, -5], a('sortingSiding'), [109, 2.2, .5], [132, 4.1, 4], a('eastMarket'),
  ]),
  street('Booking Hall Road', 3.3, 'cobble', [
    [92, 2.6, -30], [100.4, 2.9, -37], [101.4, 3, -44], [99.1, 3, -49],
  ]),
  street('Exchange Lane', 4.0, 'cobble', [
    [187, 3.6, 13], [195, 4, 15.3], [203, 4, 13.2], [209, 4, 10.8],
  ]),
  street('Rain Court Road', 3.3, 'cobble', [
    a('residentialCourt'), [198, 20, 83], [204, 19.5, 80.8], [207, 19.5, 77.8],
  ]),
  street('Rail Yard Crossings', 3.2, 'stone', [
    a('northBackstreet'), [80, 1.65, -16], a('sortingSiding'), [94, .55, 4], [108, .6, 8],
  ]),
  street('Market Lift Street', 4.1, 'cobble', [
    a('eastMarket'), [181, 5.2, 26], [179, 5.9, 43], a('residentialFoot'), [151, 8.8, 72], a('residentialRidge'),
  ]),
  street('Lower Market Passage', 3.5, 'stone', [
    [146, 5.1, -3], [156, 3.7, 19], [153, 4.7, 40], a('residentialFoot'),
  ]),
  street('Kiln Cart Street', 5.3, 'cobble', [
    a('eastMarket'), [187, 3.6, 13], [206, 1.9, 19], a('eastKilnCourt'), [237, 4.3, 34], a('terraceTurning'),
  ]),
  street('Kiln Low Street', 4.1, 'stone', [
    [206, 1.9, 19], [208, .4, 38], [228, .7, 49], [231, 3.3, 61], a('terraceTurning'),
  ]),
  street('Laundry Cart Lane', 3, 'stone', [[216.6, 19.5, 45.9], [221, 18, 45], [225, 14.5, 47], [230, 12, 51], [237, 9.5, 54], [242, 8.5, 52], a('terraceTurning')]),
  street('East Terrace Walk', 3.1, 'stone', [
    a('terraceTurning'), [257, 11.6, 65], [260, 13.4, 84], a('eastOverlook'),
  ]),
  street('Ridge Residential Street', 4.7, 'cobble', [
    a('residentialRidge'), [163, 15.9, 97], a('residentialCourt'), [197, 21.1, 83], a('ridgeCrown'),
  ]),
  street('Ridge Back Lanes', 3.0, 'stone', [
    a('residentialFoot'), [177, 10.4, 61], [181, 14, 69], a('residentialCourt'),
  ]),
  street('Overlook Street', 3.6, 'stone', [
    a('ridgeCrown'), [225, 22, 85], [238, 18.4, 94], a('eastOverlook'),
  ]),
  street('Downhill Cart Grade', 5.1, 'dirt', [
    a('ridgeCrown'), [220, 20.2, 92], [216, 16.2, 103], [206, 12.3, 109],
    a('riverSteps'), [178, 3.9, 122], a('lowerWeir'),
  ], .46),
  street('East Roll Grade', 5.2, 'dirt', [
    a('eastOverlook'), [252, 13, 113], [244, 8.1, 124], [232, 2.4, 132], a('kilnRunout'),
  ], -.46),
  street('Runout Walk Back', 3.2, 'stone', [
    a('kilnRunout'), [218, .7, 121], [225, 3.3, 109], [232, 6.7, 116], [240, 10.8, 111], a('eastOverlook'),
  ]),
  street('Low Yards Cart Road', 5.0, 'stone', [
    a('cartwrightYard'), [62, -.35, 76], a('pumpYard'), [97, -3.45, 100],
    a('drainCourt'), a('lowerWeir'), [188, -4.15, 140], a('kilnRunout'),
  ]),
  street('Southern Ridge Foot Road', 3.0, 'stone', [
    a('drainCourt'), [124, -1.7, 102], [133, 2, 110], [144, 5, 105],
    [136, 8.9, 95], a('residentialRidge'),
  ]),
  street('Weir Walk Back', 3.0, 'stone', [
    a('lowerWeir'), [159, -2.6, 117], [171, -.45, 111], [170, 2, 102],
    [181, 4.5, 104], a('riverSteps'),
  ]),
  street('Francis Public Bypass', 4.0, 'cobble', [
    [42, 0, 14.4], [48, 0, 20], [51, 0, 28], a('yardEastApron'), [53, .2, 49], a('cartwrightYard'),
  ]),
  street('Common Outer Return', 3.6, 'stone', [
    a('yardEastApron'), [49.5, 0, 51], [41, -.3, 57], [28, -.9, 64], [19, -1.6, 72], a('westWash'),
  ]),
  street('West Yard Link', 3.4, 'stone', [
    a('westWash'), [19, -1.55, 87], [37, -.4, 88], [45, .1, 78], a('cartwrightYard'),
  ]),
  street('Arena Outer Walk', 3.0, 'stone', [
    [27, -.75, 4.8], [24, -1.3, 16.4], [22, -1.45, 24], [15, -1.65, 34], [2, -1.65, 49],
    [-14, -.65, 57], a('westSlope'), [-27, 1.8, 63], [-21, -.45, 72], a('westWash'),
  ]),
  street('West Wash Side Road', 2.8, 'stone', [
    a('westWash'), [-4, -.1, 88], [9, -.8, 94], [20, -1.2, 90], [37, -.4, 88],
  ]),
  street('Pump Yard Foot Rise', 3.2, 'stone', [
    a('pumpYard'), [91, .6, 79], [107, 2.2, 83], [117, 6.0, 95],
    [129, 10.0, 93], a('residentialRidge'),
  ]),
  street('Allotment East Walk', 2.6, 'stone', [
    [153, 4.7, 40], [154.8, 4.8, 47.1], [159.4, 5.2, 53], a('residentialFoot'),
  ]),
  street('Allotment South Walk', 2.6, 'stone', [
    [107, 2.2, 83], [111.9, 2.5, 79], [119.7, 3.9, 83], [129, 10.0, 93],
  ]),
  street('Repair Yard Lane', 3.0, 'cobble', [
    a('cartwrightYard'), [45, -.35, 70], [53, -1.0, 80], [62, -.35, 76],
  ]),
];

/** This is the public rail access seam. Route splines, signals, station IDs and carts remain shared. */
export const DEAD_END_RAIL_HANDOFF = {
  passenger: 'stationA',
  orderBoard: [57.1, .5, -3.6],
  lineBed: ['seg_a', 'seg_direct', 'seg_scenic', 'seg_b', 'seg_post', 'seg_post_central', 'seg_terrace'],
  rightOfWay: 5.25,
  shoulder: 5,
  minimumClearanceBelowRail: .72,
} as const;
