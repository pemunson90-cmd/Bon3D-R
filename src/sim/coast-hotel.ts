import type { Builder, Level } from './level';
import type { Game } from './game';
import { coastGalleyInteract } from './coast-galley';
import { v3, type V3 } from './math';

export const CK_HOTEL = {
  quiet: 'ck_hotel_quiet', draft: 'ck_hotel_draft', repaired: 'ck_hotel_air_separated',
  selector: v3(1130, 0, 411), bypass: v3(1225, 6, 374),
};
export const hotelGuestPosition = (quiet: boolean) => quiet ? v3(1149, 2.65, 378.5) : v3(1140, 2, 385);
export const HOTEL_HEM = v3(1136, 0, 416);
type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;

// The selector only changes this room's bed and drying air. It uses the shared choice UI.
export function coastHotelInteract(game: Game, consider: Consider) {
  coastGalleyInteract(game, consider);
  const p = game.player, flags = game.flags;
  if (p.pos.x < 1109 || p.pos.x > 1249 || p.pos.z < 349 || p.pos.z > 436) return;
  const foldedBed = game.level.colliders.find(c => c.id === 'ck_hotel_bed_folded')!;
  foldedBed.on = !flags.has(CK_HOTEL.quiet);
  const control = (pos: V3, label: string, action: () => void) => {
    if (Math.abs(p.pos.y - p.r - pos.y) < .7) consider(pos, 1.7, label, 'lever', action);
  };
  const speak = (id: string, name: string, at: V3) => {
    if (Math.abs(p.pos.y - p.r - at.y) < 1.6) consider(at, 2.8, 'Talk to ' + name, 'talk', () => game.say(coastHotelLines(id, flags)!.map(text => ({ who: name, text }))));
  };
  speak('ck_hotel_hem_talk', 'Hem', HOTEL_HEM);
  speak('ck_hotel_blott_talk', 'Mr. Blott', hotelGuestPosition(flags.has(CK_HOTEL.quiet)));
  const seatRoom = () => {
    foldedBed.on = !flags.has(CK_HOTEL.quiet);
    for (const walk of game.level.rootWalks) {
      if (walk.col.id.startsWith('ck_hotel_')) walk.col.on = flags.has(walk.flag);
    }
  };
  control(CK_HOTEL.selector, flags.has(CK_HOTEL.repaired) ? 'Inspect separated hotel air' : 'Set bed and laundry air', () => {
    if (flags.has(CK_HOTEL.repaired)) {
      game.toast('The bed stays down while clean air reaches the linen loft. Both residents have their own service now. The inside hatch reaches the kitchen.'); return;
    }
    if (p.form !== 'upright') { game.toast('Stand to reach the two large selector paddles.'); game.sfx('deny'); return; }
    game.choice = {
      title: 'One duct, two complaints', i: flags.has(CK_HOTEL.draft) ? 1 : 0, cool: .25,
      options: ['Lay the quiet bed', 'Dry the loft linens', 'Leave the selector alone'],
      onPick: i => {
        if (i > 1) return;
        flags.delete(i === 0 ? CK_HOTEL.draft : CK_HOTEL.quiet);
        flags.add(i === 0 ? CK_HOTEL.quiet : CK_HOTEL.draft); seatRoom();
        game.sfx('lever', CK_HOTEL.selector.x, 1, CK_HOTEL.selector.z); game.save();
        game.toast(i === 0
          ? 'The bed lowers across the wash channel. Mr. Blott settles down. The far bolster hides a low maintenance passage.'
          : 'The bed folds up and the drying air reaches the loft. Hem spreads the linens. With the Wing, ride the round floor vent to the high linen walk.');
      },
    };
    game.mode = 'choice';
  });
  control(CK_HOTEL.bypass, flags.has(CK_HOTEL.repaired) ? 'Inspect fitted duct sleeve' : 'Separate the bedroom and laundry air', () => {
    if (flags.has(CK_HOTEL.repaired)) { game.toast('The sleeve is seated. Quiet room, dry linens, and the service hatch stays open.'); return; }
    if (p.form !== 'upright') { game.toast('Stand on the maintenance landing to seat the high duct sleeve.'); game.sfx('deny'); return; }
    flags.add(CK_HOTEL.repaired).add(CK_HOTEL.quiet).add(CK_HOTEL.draft); seatRoom();
    game.sfx('unlock', CK_HOTEL.bypass.x, 7, CK_HOTEL.bypass.z);
    game.emit({ t: 'rumble', a: .25 }); game.save();
    game.toast('Two separate ducts. Hem can dry the linens while Mr. Blott sleeps. His gratuity cupboard and the hotel kitchen hatch stay open.');
  });
}

export function coastHotelLines(id: string, flags: ReadonlySet<string>): string[] | undefined {
  if (id === 'ck_hotel_hem_talk') {
    if (flags.has(CK_HOTEL.repaired)) return [
      'Listen. A room full of laundry and nobody shouting through it. You separated the dryer from the bedroom. I can hang sheets without getting a complaint about the weather.',
      'The high linen walk still reaches my last dry shelf. Your Wing can visit when you like. The service hatch takes the clean load straight to Baste, and brings you back here.',
    ];
    if (flags.has(CK_HOTEL.draft)) return ['There. The linens are lifting. Mr. Blott says his ears are ringing. He has no ears; he means the whole front of him.', 'The round vent carries a Wing up to the linen walk. Cross the hanging racks and reach the inside sleeve. Separate these ducts and we can both stop taking turns.'];
    if (flags.has(CK_HOTEL.quiet)) return ['He is asleep. My sheets are still wet. I do not mind a quiet guest; I mind being told to dry laundry quietly in the sea.', 'Walk along the spare side of his lowered bed. Fold under the far bolster, follow the maintenance pipe and stand at the high sleeve.'];
    return ['Hem. Laundry. If you see a hole in a sheet, it was there before I arrived. I have excellent references and very small teeth.', 'One duct runs the bed and my dryer. The tall selector can lay his bed or dry my linens. Either way gets you toward the inside sleeve. Split the air there and we both get a room that works.'];
  }
  if (id === 'ck_hotel_blott_talk') {
    if (flags.has(CK_HOTEL.repaired)) return ['Quiet at last. I booked a sea view, not a demonstration of how air works.', 'The gratuity cupboard on the maintenance landing is yours. One bone. The hotel service hatch stays open, so you may leave without brushing past my dressing gown.'];
    if (flags.has(CK_HOTEL.quiet)) return ['Bed down. Dryer off. Yes, walk along the spare side. I shall charge you for only one footprint.', 'The low opening beyond my bolster is maintenance. Please separate the ducts. Hem has started hanging wet sheets over my complaints.'];
    if (flags.has(CK_HOTEL.draft)) return ['My bed is vertical and my room is a hair dryer. I do not have hair either. It is a remarkably unsuitable machine.', 'Use that loft if you must, but do fit the sleeve. I would like to lie down while somebody else works.'];
    return ['Mr. Blott. I am staying until the weather improves. The receptionist has marked me as a permanent fixture.', 'Lay the bed with that selector and you may use its spare side. The laundry route is taller. I recommend the option involving less laundry.'];
  }
  return undefined;
}

export function appendCoastHotel(level: Level, b: Builder) {
  const start = b.cols.length;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat = 'plank') => {
    const c = b.floor(x0, z0, x1, z1, y, depth, mat); c.id = 'ck_hotel_' + id; return c;
  };
  const ramp = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: number, mat = 'plank') => {
    const c = b.ramp(x0, y0, z0, x1, y1, z1, w, mat); c.id = 'ck_hotel_' + id; return c;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat = 'plaster') => b.box(x, y, z, hx, hy, hz, mat, 0, 'ck_hotel_' + id);
  const sign = (id: string, x: number, y: number, z: number, title: string, text: string[], yaw = 0) => {
    level.signs.push({ id: 'ck_hotel_' + id, pos: v3(x, y, z), yaw, title, text });
    b.prop('sign', x, y, z, yaw, .85, { text: title });
  };
  floor('basin', 1110, 350, 1248, 435, -5, 6, 'ck_tile');
  floor('lobby', 1112, 400, 1246, 433, 0, 5, 'ck_tile');
  floor('bedroom_floor', 1112, 352, 1140, 400, 0, 5, 'plank');
  for (const x of [1110.5, 1247.5]) box('side_' + x, x, 9, 392.5, .5, 14, 42.5, 'plaster2');
  for (const z of [350.5, 434.5]) box('end_' + z, 1179, 9, z, 69, 14, .5, 'plaster2');
  floor('ceiling', 1110, 350, 1248, 435, 21.5, 1.2, 'plaster');
  // A shallow service wash channel catches misses and leads back to the lobby.
  ramp('wash_walkout', 1160, -4.96, 390, 1160, .08, 412, 6, 'ck_tile');
  ramp('bedroom_step', 1120, .04, 404, 1120, 2.08, 390, 6);
  floor('bedside', 1114, 374, 1146, 390, 2, 2, 'plank');
  const bed = floor('bed_walk', 1146, 376, 1162, 384, 2, .7, 'plank'); bed.on = false; bed.hidden = true;
  level.rootWalks.push({ flag: CK_HOTEL.quiet, col: bed });
  const foldedBed = box('bed_folded', 1146.35, 10, 380, .35, 8, 4, 'plank'); foldedBed.hidden = true;
  floor('far_bolster', 1162, 374, 1170, 388, 2, 7, 'plank');
  floor('pipe_floor', 1168, 377, 1197, 383, 2, 1, 'copper');
  box('pipe_roof', 1181, 3.65, 380, 13, .35, 3, 'copper');
  for (const z of [376.8, 383.2]) box('pipe_side_' + z, 1181, 2.65, z, 13, .65, .2, 'copper');
  floor('pipe_exit', 1194, 375, 1201, 385, 2, 7, 'ck_tile');
  ramp('inside_climb', 1198, 2.04, 380, 1219, 6.08, 380, 5, 'copper');
  floor('maintenance', 1219, 367, 1239, 386, 6, 11, 'ck_tile');
  // The alternative is the actual drying loft, not a second copy of the bedroom route.
  level.updrafts.push({ id: 'ck_hotel_dryer', pos: v3(1200, 0, 405), r: 7, height: 17, needFlag: CK_HOTEL.draft });
  floor('linen_landing', 1208, 397, 1218, 412, 6.5, .65, 'plank');
  ramp('linen_walk', 1213, 6.54, 398, 1213, 10.58, 386, 4);
  floor('linen_far', 1223, 384, 1232, 391, 10.5, .65, 'plank');
  ramp('loft_descent', 1227, 10.54, 385, 1227, 6.08, 375, 4);
  for (const [x, z] of [[1209, 410], [1217, 410], [1209, 398], [1231, 390]]) box('loft_post_' + x + '_' + z, x, 3.25, z, .14, 3.25, .14, 'copper');
  // Closed gratuity cupboard has one finite reward. No switch state is a separate quest.
  box('tip_back', 1233, 8, 368, 2.6, 2, .2, 'plank');
  for (const x of [1230.5, 1235.5]) box('tip_side_' + x, x, 8, 370, .2, 2, 2, 'plank');
  const tipGate = box('tip_gate', 1233, 8, 372, 2.5, 2, .2, 'gate'); tipGate.hidden = true; tipGate.tag = 'gate';
  level.gates.push({ id: 'ck_hotel_tip_gate', cols: [tipGate], pos: v3(1233, 6, 372), yaw: Math.PI / 2, w: 5, h: 4, style: 'bars', rule: { flag: CK_HOTEL.repaired } });
  for (const [id, x, y, z, type] of [
    ['tip', 1233, 7.1, 370, 'funny'], ['linen_fragment', 1212, 7.6, 408, 'fragment'], ['pipe_fragment', 1195, 3.05, 379, 'fragment'],
  ] as const) level.collectibles.push({ id: 'ck_hotel_' + id, pos: v3(x, y, z), type, zone: 'ck_pair', optional: true });
  level.checkpoints.push({ id: 'ck_cp_hotel', pos: v3(1118, 0, 418), yaw: Math.PI, name: 'Dead Sea Resort / Occupied Hotel' });
  level.doors.push(
    { id: 'ck_hotel_in', at: v3(1136, .12, 285.5), to: v3(1118, 0, 418), yaw: Math.PI, checkpoint: 'ck_cp_hotel', label: 'Enter the occupied hotel' },
    { id: 'ck_hotel_out', at: v3(1118, 0, 422), to: v3(1136, .12, 285.5), yaw: Math.PI, checkpoint: 'ck_cp_shore', label: 'Return to the hotel veranda' },
    { id: 'ck_hotel_service_out', at: v3(1235, 6, 381), to: v3(1240, 6, 292), yaw: Math.PI / 2, checkpoint: 'ck_cp_kitchen', label: 'Use the hotel kitchen service hatch', needFlag: CK_HOTEL.repaired, hint: 'Separate the laundry and bedroom air at the inside sleeve first.' },
    { id: 'ck_hotel_service_in', at: v3(1240, 6, 292), to: v3(1235, 6, 381), yaw: Math.PI, checkpoint: 'ck_cp_hotel', label: 'Return through the occupied hotel', needFlag: CK_HOTEL.repaired, hint: 'Open this hotel connection from its inside maintenance landing.' },
  );
  b.prop('shopsign', 1136, 2.9, 287.1, Math.PI, .7, { text: 'HOTEL / OCCUPIED ROOMS' });
  b.prop('shopsign', 1120, 3.6, 430, Math.PI, 1, { text: 'SEA VIEW / LAUNDRY INCLUDED' });
  b.prop('shopsign', 1135, 2.5, 419, Math.PI, .65, { text: 'HEM / LAUNDRY' });
  b.prop('shopsign', 1137, 4.3, 389, Math.PI, .65, { text: 'MR. BLOTT / DO NOT FOLD' });
  sign('selector_sign', 1126, 0, 410, 'BED / DRYER', ['Stand at the two selector paddles. Bed lowers a crossing to the far bolster; fold through its maintenance pipe. Dryer sends a Wing to the high linen walk.', 'The inside sleeve separates both services permanently. You can change your choice here until that repair. The veranda exit is always behind you.']);
  sign('bolster_sign', 1165, 2, 385, 'LOW MAINTENANCE PIPE', ['Fold under the bolster and follow the copper pipe. Stand on the high landing to seat the sleeve.', 'The wash-channel ramp returns to the lobby if you miss the bed edge.']);
  sign('loft_sign', 1195, 0, 411, 'DRYING AIR / WING', ['With the dryer selected, jump over the round floor vent and hold {jump}. Land on the high linen shelf, climb its narrow walk and cross to the inside sleeve.', 'No Wing? Select the bed and use the low maintenance pipe instead.']);
  // Visible furniture supports the occupants and gives the wide lobby smaller occupied edges.
  for (const [i, x] of [1148, 1165, 1182].entries()) {
    box('laundry_table_' + i, x, 1.1, 425, 3, .15, 1.1, 'plank');
    for (const side of [-1, 1]) box('laundry_leg_' + i + '_' + side, x + side * 2.6, .5, 425, .13, .5, .8, 'copper');
  }
  for (const c of b.cols.slice(start)) if (!c.id.startsWith('ck_')) c.id = 'ck_hotel_' + c.id;
}
