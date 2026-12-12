import { makeTerrain } from './colliders';
import type { Builder, Level } from './level';
import { lerp, v3, type V3 } from './math';
import { createTerrain, terrainFace, terrainHeight, type Terrain } from './terrain';

export const TIMBER_COUNTRY_ZONE = 'wood_timber_country';
export const TIMBER_COUNTRY_NAME = 'Mourning Wood / Crossed Stems';
export const TIMBER_TRAM_READY = 'wood_grading_run_done';
const CHECKPOINT = 'wood_cp_lower_tram';
const timberLanding = v3(293, 0, -168);

interface Section {
  x: number;
  skidZ: number;
  skidY: number;
  footZ: number;
  footY: number;
  bank: number;
  divide: number;
}

const tram = { x: 544, skidZ: -145, skidY: 1, footZ: -130, footY: 1, bank: .1, divide: 0 };
const lowerTram = v3(tram.x, tram.footY, tram.footZ);
// Reserved approach for the Receiving-side integration. The existing Timber Landing return also works.
export const TIMBER_RECEIVING_HANDOFF = { pos: v3(tram.x, tram.footY, tram.footZ + 3.5), checkpoint: CHECKPOINT };

// Cross sections laid out from the crown hill through the grading bends to the tram.
const sections: readonly Section[] = [
  { x: 372, skidZ: -175, skidY: 7.6, footZ: -155, footY: 7.5, bank: .25, divide: .15 },
  { x: 390, skidZ: -176, skidY: 12.1, footZ: -151, footY: 12.2, bank: .5, divide: .6 },
  { x: 408, skidZ: -169, skidY: 16.4, footZ: -148, footY: 15.7, bank: .35, divide: .15 },
  { x: 424, skidZ: -171, skidY: 12.7, footZ: -144, footY: 15.1, bank: .8, divide: 1.8 },
  { x: 446, skidZ: -171, skidY: 7.8, footZ: -133, footY: 12.4, bank: .8, divide: 2.5 },
  { x: 466, skidZ: -157, skidY: 3.0, footZ: -129, footY: 10.4, bank: 1.5, divide: 1.8 },
  { x: 486, skidZ: -160, skidY: .8, footZ: -122, footY: 8.1, bank: 1.0, divide: .3 },
  { x: 510, skidZ: -149, skidY: -.45, footZ: -126, footY: 5.0, bank: .75, divide: 1.4 },
  { x: 528, skidZ: -146, skidY: .25, footZ: -130, footY: 1.9, bank: .45, divide: .45 },
  tram,
  { x: 552, skidZ: -145, skidY: 1, footZ: -130, footY: 1, bank: .1, divide: 0 },
  { x: 556, skidZ: -145, skidY: 7.8, footZ: -130, footY: 7.8, bank: .25, divide: .6 },
];

function sectionAt(x: number): Section {
  const next = sections.findIndex(section => section.x >= x);
  if (next < 0) return sections[sections.length - 1];
  if (next === 0) return sections[0];
  const a = sections[next - 1], b = sections[next];
  const t = (x - a.x) / (b.x - a.x);
  return {
    x,
    skidZ: lerp(a.skidZ, b.skidZ, t), skidY: lerp(a.skidY, b.skidY, t),
    footZ: lerp(a.footZ, b.footZ, t), footY: lerp(a.footY, b.footY, t),
    bank: lerp(a.bank, b.bank, t), divide: lerp(a.divide, b.divide, t),
  };
}

const SKID_HALF = 3.6;
const FOOT_HALF = 3.5;
const CROSSBANK_X = 486;

export const timberNorthBankZ = (x: number) => sectionAt(x).skidZ - 18;

function crossSection(s: Section, turn: number) {
  const { x, skidZ, skidY, footZ, footY, bank, divide } = s;
  const skidEdge = skidZ + SKID_HALF, footEdge = footZ - FOOT_HALF;
  const left = bank * (1 - turn * .65) * .35;
  const right = bank * (1 + turn * .65) * .35;
  return [
    v3(x, skidY + 8.5, skidZ - 18),
    v3(x, skidY + 4.9, skidZ - 13),
    v3(x, skidY + 1 + left, skidZ - 7),
    v3(x, skidY + left, skidZ - SKID_HALF),
    v3(x, skidY, skidZ),
    v3(x, skidY + right, skidEdge),
    v3(x, lerp(skidY + right, footY, .26) + divide * .35, lerp(skidEdge, footEdge, .26)),
    v3(x, lerp(skidY, footY, .67) + divide, lerp(skidEdge, footEdge, .67)),
    v3(x, footY, footEdge),
    v3(x, footY, footZ),
    v3(x, footY, footZ + FOOT_HALF),
    v3(x, footY + .45, footZ + 10),
    v3(x, footY + 7, footZ + 16),
  ];
}

const seamX = 356;
const bottom = -9;

function paintGround(level: Level, crown: Terrain) {
  const ground = createTerrain(bottom);
  // Use the existing eastern edge at the same vertices. No separate bridge slab or seam collision.
  const seam = Array.from({ length: 25 }, (_, i) => {
    const z = -196 + i * 2;
    const y = terrainHeight(crown, seamX, z);
    if (y === null) throw new Error('Timber country needs the tributary east edge');
    return v3(seamX, y, z);
  });
  const rows = [seam];
  for (const [i, end] of sections.entries()) {
    const startX = i === 0 ? seamX : sections[i - 1].x;
    const steps = Math.ceil((end.x - startX) / 4);
    for (let j = 1; j <= steps; j++) {
      const x = lerp(startX, end.x, j / steps);
      const turn = x < 432 ? 0 : x < 476 ? .85 : -.5;
      const cross = crossSection(sectionAt(x), turn);
      const authored = cross.flatMap((p, k) => {
        const next = cross[k + 1];
        return next ? [p, v3(x, (p.y + next.y) / 2, (p.z + next.z) / 2)] : [p];
      });
      const t = (x - seamX) / (sections[0].x - seamX);
      rows.push(i === 0 ? authored.map((p, k) => v3(x, lerp(seam[k].y, p.y, t), lerp(seam[k].z, p.z, t))) : authored);
    }
  }

  const materials = ['rock', 'grass', 'grass', 'dirt', 'dirt', 'grass', 'grass', 'grass', 'dirt', 'dirt', 'grass', 'rock'];
  const end = seam.length - 1;
  const under = (p: V3) => v3(p.x, bottom, p.z);
  for (let row = 1; row < rows.length; row++) {
    const west = rows[row - 1], east = rows[row];
    const crossbank = Math.abs((west[0].x + east[0].x) / 2 - CROSSBANK_X) <= 5;
    for (let j = 1; j < east.length; j++) {
      const a = west[j - 1], b = west[j], c = east[j], d = east[j - 1];
      const strip = Math.floor((j - 1) / 2);
      const mat = crossbank && strip >= 5 && strip <= 7 ? 'dirt' : materials[strip];
      terrainFace(ground, a, b, c, mat);
      terrainFace(ground, a, c, d, mat);
    }
    const a = under(west[0]), b = under(west[end]), c = under(east[end]), d = under(east[0]);
    terrainFace(ground, a, c, b, 'rock');
    terrainFace(ground, a, d, c, 'rock');
  }
  const last = rows.length - 1;
  const rim = [
    ...rows.map(row => row[0]), ...rows[last].slice(1),
    ...rows.slice(0, last).reverse().map(row => row[end]), ...rows[0].slice(1, end).reverse(),
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    terrainFace(ground, a, b, under(b), 'rock');
    terrainFace(ground, a, under(b), under(a), 'rock');
  }
  level.colliders.push(makeTerrain('wood_country_ground', ground));
  return ground;
}

export function timberCountryZone(p: V3): string | null {
  if (p.x < seamX || p.x > sections[sections.length - 1].x || p.y < bottom || p.y > 40) return null;
  const s = sectionAt(p.x);
  const t = Math.min(1, (p.x - seamX) / (sections[0].x - seamX));
  const north = lerp(-196, s.skidZ - 18, t), south = lerp(-148, s.footZ + 16, t);
  return p.z >= north && p.z <= south ? TIMBER_COUNTRY_ZONE : null;
}

export function timberCountryObjective(flags: ReadonlySet<string>): string {
  return flags.has(TIMBER_TRAM_READY)
    ? 'The lower tram serves Timber Landing. The empty timber car beside it runs to the Crypt bank below Receiving. The high road leads back to the crown.'
    : 'Climb the foot road to the crossed stems. Fold and try the grading marks to open the lower tram.';
}

export function appendTimberCountry(level: Level, b: Builder) {
  const crown = level.colliders.find(c => c.id === 'tributary_ground')?.terrain;
  if (!crown) throw new Error('Append timber country after the tributary');
  const ground = paintGround(level, crown);
  const at = (x: number, z: number) => {
    const height = terrainHeight(ground, x, z);
    if (height === null) throw new Error('Timber country prop outside sculpted ground');
    return v3(x, height, z);
  };
  const skid = (x: number) => at(x, sectionAt(x).skidZ);
  const foot = (x: number, offset = 0) => at(x, sectionAt(x).footZ + offset);
  const own = (col: ReturnType<Builder['box']>, id: string) => { col.id = 'wood_country_' + id; };
  const sign = (id: string, pos: V3, title: string, text: string[], yaw = 0) => {
    level.signs.push({ id: 'wood_country_' + id, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, 1, { text: title });
  };
  const post = (id: string, x: number, z: number, top: number, radius: number) => {
    const base = at(x, z);
    own(b.cyl(x, top, z, radius, top - base.y, 'wood'), id);
  };

  const entrance = v3(350, terrainHeight(crown, 350, -166) ?? 3.2, -166);
  sign('crown_turn', entrance, 'CROSSED STEMS', [
    'The foot road climbs east past the crossed trunks. The skid road goes on from the top.',
    'The old timber drag and the nursery are back across the crown bridge.',
  ], Math.PI / 2);

  // Two crossed trunks on buttress posts mark the high landing from either grade.
  const crossedStems = [
    { a: v3(396, 22, -181.5), z: v3(423, 30, -136) },
    { a: v3(396, 30, -143), z: v3(423, 22, -179.8) },
  ];
  for (const [i, timber] of crossedStems.entries()) {
    const { a, z } = timber;
    own(b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, 2, 'wood', 1.65), 'stem_' + i);
    post('stem_foot_' + i, a.x, a.z, a.y - .4, .95);
    post('stem_head_' + i, z.x, z.z, z.y - .4, .95);
  }
  sign('launch', at(408, -173.9), 'SKID ROAD', [
    'Fold for the low crib and follow the grading marks to the lower tram. The bank turns with the run.',
    'For the foot road, stay high past the wedge bench. It joins the skid road at the tram yard.',
  ], -Math.PI / 2);

  // A continuous low opening follows the same longitudinal grade as the skid bed below.
  const cribIn = skid(432), cribOut = skid(442);
  own(b.ramp(cribIn.x, cribIn.y + 1.61, cribIn.z, cribOut.x, cribOut.y + 1.61, cribOut.z, 8.3, 'plank', .25), 'low_crib');
  for (const x of [433, 441]) {
    const bed = skid(x);
    for (const side of [-1, 1]) post('crib_' + x + '_' + side, x, bed.z + side * 4.03, bed.y + 1.46, .23);
  }
  sign('crib_notice', at(429, -175.2), 'KEEP THE BUTTS LOW', [
    'The roof follows the skid. Fold before you go under. Walkers use the high road.',
  ], -Math.PI / 2);

  // Work bays leave their road clear and reward getting out of the main travel line.
  const wedgeBench = foot(458, 7.5);
  b.prop('bench', wedgeBench.x, wedgeBench.y, wedgeBench.z, Math.PI, 1.15);
  sign('wedge_bench', foot(454, 7), 'WEDGE BENCH', [
    'You can see the crib from here. Leave a space between the stacks for anything that still has roots.',
    'Past the next bend, follow the crossbank down to the short-ends shed, or stay high for the tram.',
  ], Math.PI);
  const footReward = foot(460, 7.8);
  level.collectibles.push({ id: 'wood_country_bench_mark', type: 'fragment', pos: v3(footReward.x, footReward.y + .6, footReward.z), zone: TIMBER_COUNTRY_ZONE, optional: true });

  sign('crossbank_upper', foot(CROSSBANK_X, -3.2), 'CROSSBANK', [
    'The diagonal bank reaches the short-ends shed. Stay east for the foot road to the tram.',
  ], Math.PI / 2);
  sign('crossbank_lower', at(CROSSBANK_X + 2, sectionAt(CROSSBANK_X + 2).skidZ + 5.4), 'FOOT ROAD', [
    'Climb the crossbank beside the track for the wedge bench and the crown.',
  ], -Math.PI / 2);

  const shed = at(516, -139.7);
  const top = shed.y + 3.8;
  for (const dx of [-3.6, 3.6]) for (const dz of [-2.7, 2.7])
    post('shed_' + dx + '_' + dz, shed.x + dx, shed.z + dz, top, .24);
  own(b.box(shed.x, top, shed.z, 4.25, .22, 3.2, 'plank'), 'shed_roof');
  for (const dx of [-2.8, 2.8]) {
    const stock = at(shed.x + dx, shed.z + 1.65);
    own(b.box(stock.x, stock.y + .28, stock.z, .48, .3, .94, 'wood'), 'lengths_' + dx);
  }
  sign('short_ends', at(512, -140.3), 'SHORT ENDS', [
    'Anything too short for the city is stacked here. It still makes a decent bench.',
    'Tram yard east. Take the high bank west to the crown.',
  ], -Math.PI / 2);
  level.collectibles.push({ id: 'wood_country_shed_mark', type: 'fragment', pos: v3(shed.x, shed.y + .6, shed.z), zone: TIMBER_COUNTRY_ZONE, optional: true });

  // Continuous rows of first-growth trunks mark the two outside banks, clear of the travel lanes.
  const groves = [
    [376, 385, 399, 425, 449, 459, 479, 499, 521, 539],
    [377, 393, 409, 427, 446, 464, 487, 503, 522, 548],
  ];
  for (const [side, grove] of groves.entries()) for (const [i, x] of grove.entries()) {
    const s = sectionAt(x);
    const pos = at(x, side === 0 ? s.skidZ - 12 : s.footZ + 12.2);
    const scale = 1.45 + ((i * 7 + side * 3) % 6) * .15;
    b.prop('tributary_tree', pos.x, pos.y, pos.z, i * .9, scale);
    b.cyl(pos.x, pos.y + 3 * scale, pos.z, .56 * scale, 3 * scale, 'wood',
      'wood_country_tree_' + side + '_' + i).hidden = true;
  }

  const stages = [424, 437, 466, CROSSBANK_X, 510, 528, 542];
  level.activities.push({
    id: 'wood_country_grading_run', name: 'Run the grading marks', zone: TIMBER_COUNTRY_ZONE,
    flag: TIMBER_TRAM_READY, needCapability: 'stand', localFavor: false, reportTime: true,
    description: 'Fold at the crossed stems and roll the skid road. Go under the crib and follow each mark to the lower tram.',
    reward: 'The lower tram is open. Ride to Timber Landing for the Financial Crypt and Receiving.',
    stages: [{ pos: skid(408), radius: 1.8 }, ...stages.map(x => ({ pos: skid(x), radius: 3.3, form: 'torso' as const, grounded: true }))],
  });

  level.checkpoints.push({ id: CHECKPOINT, name: 'Mourning Wood / Lower Tram', pos: lowerTram, yaw: -Math.PI / 2 });
  const landingDoor = v3(296, terrainHeight(crown, 296, -171.9) ?? 0, -171.9);
  const barrierX = tram.x + 3.2;
  const barrier = b.box(barrierX, tram.footY + 1.3, tram.footZ, .2, 1.3, 1.7, 'wood', 0, 'wood_country_tram_barrier');
  barrier.hidden = true;
  level.gates.push({
    id: 'wood_country_tram_gate', cols: [barrier], rule: { flag: TIMBER_TRAM_READY },
    pos: v3(barrierX, tram.footY, tram.footZ), yaw: Math.PI / 2, w: 3.4, h: 2.6, style: 'wood',
  });
  for (const side of [-1, 1]) {
    const z = tram.footZ + side * 2.1;
    post('tram_post_' + side, barrierX, z, tram.footY + 4, .27);
    own(b.box(barrierX + 2, tram.footY + .77, z, 2, .14, .16, 'wood'), 'tram_rail_' + side);
  }
  own(b.box(barrierX + 1.35, tram.footY + 3.8, tram.footZ, 2.65, .21, 2.45, 'plank'), 'tram_canopy');
  level.doors.push(
    { id: 'wood_country_tram_out', label: 'Ride the tram to Timber Landing', at: v3(tram.x + 6.3, tram.footY, tram.footZ),
      to: timberLanding, yaw: Math.PI / 2, checkpoint: 'cp_tributary', needFlag: TIMBER_TRAM_READY, marker: 'lift',
      hint: 'Follow the grading marks down the skid road to clear the lower tram. The foot road always leads back.' },
    { id: 'wood_country_tram_in', label: 'Ride to the lower tram yard', at: landingDoor,
      to: lowerTram, yaw: -Math.PI / 2, checkpoint: CHECKPOINT, needFlag: TIMBER_TRAM_READY, marker: 'lift',
      hint: 'Clear the grading marks below the crossed stems first. Reach the foot road from the crown tree.' },
  );
  // The city terminal is on the Crypt bank. The earned root still owns the crossing to Receiving.
  const cityStop = v3(176.5, 0, -78.5);
  level.doors.push(
    { id: 'wood_country_bank_out', label: 'Send the timber car to the Crypt bank',
      at: TIMBER_RECEIVING_HANDOFF.pos, to: cityStop, yaw: Math.PI, checkpoint: 'cp_crypt', needFlag: TIMBER_TRAM_READY,
      hint: 'Clear the grading run before sending the car down to the city.' },
    { id: 'wood_country_bank_in', label: 'Ride the empty timber car to Crossed Stems',
      at: cityStop, to: TIMBER_RECEIVING_HANDOFF.pos, yaw: -Math.PI / 2, checkpoint: CHECKPOINT, needFlag: TIMBER_TRAM_READY,
      hint: 'Reach the crown by the timber run. Follow the grading marks to reopen this return.' },
  );
  b.prop('shopsign', cityStop.x, 1.85, cityStop.z + 1.3, Math.PI, .85, { text: 'CROSSED STEMS / EMPTIES' });
  b.prop('shopsign', tram.x, tram.footY + 1.85, tram.footZ + 5, Math.PI, .85, { text: 'CRYPT BANK' });
  b.prop('shopsign', 547, 2.2, -126, -Math.PI / 2, .82, { text: 'TIMBER LANDING' });
  b.prop('shopsign', 296, landingDoor.y + 1.4, -173, Math.PI / 2, .75, { text: 'LOWER TRAM' });
  sign('tram_yard', foot(540, 3), 'LOWER TRAM', [
    'The tram returns to Timber Landing. The car beside the Crypt Bank sign runs straight to the city after grading. The crown root at the canal carries foot traffic up to Receiving.',
    'The high road back starts beside this board. It passes the wedge bench and comes out at the crown.',
  ], Math.PI / 2);
}
