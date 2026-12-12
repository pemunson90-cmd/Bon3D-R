import type { Line } from '../data/defs';
import type { Collider } from './colliders';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { clamp, v3, type V3 } from './math';

export const CARTWRIGHT_FLAGS = {
  returned: 'dead_end_cartwright_wheel_returned',
  fitted: 'dead_end_cartwright_wheel_fitted',
  parked: 'dead_end_cartwright_cart_parked',
} as const;

const WHEELWRIGHT = 'dead_end_resident_wheelwright';
const PREFIX = 'dead_end_cartwright_';
const TURN = Math.PI / 2;
export const CARTWRIGHT_WITNESS = { rimAngle: -Math.PI / 2, axleAngle: Math.PI / 2 } as const;
const MATCH = (CARTWRIGHT_WITNESS.axleAngle - CARTWRIGHT_WITNESS.rimAngle) / TURN;
const RETURN_TIME = 2.25;
const PARK_SPEED = 2.15;

export const CARTWRIGHT_CART = {
  halfWidth: 1.37, halfLength: 2.08, solidHeight: 1.38,
  wheelRadius: .67, wheelX: 1.19, axleZ: .52, axleY: .72,
} as const;

type Point = readonly [number, number];
type ControlName = 'returnLatch' | 'wheelTurn' | 'axlePin' | 'parkCrank';
type Consider = (pos: V3, reach: number, label: string, kind: string, act: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export interface CartwrightLayout {
  readonly cartHome: V3;
  readonly cartSiding: V3;
  readonly returnRack: V3;
  readonly inspection: { readonly stand: V3; readonly bench: V3 };
  readonly controls: Readonly<Record<ControlName, V3>>;
}

interface Registration {
  readonly layout: CartwrightLayout;
  readonly solid: Collider;
}

interface Session {
  returning: boolean;
  returnProgress: number;
  quarterTurn: number;
  turnAngle: number;
  turnTarget: number;
  parking: boolean;
  travel: number;
  stoppedForPlayer: boolean;
}

const registrations = new WeakMap<Level, Registration>();
const sessions = new WeakMap<Game, Session>();

const layoutControl: Readonly<Record<ControlName, Point>> = {
  returnLatch: [-6, -.35],
  wheelTurn: [-7.85, 2.14],
  axlePin: [-7.85, 4.45],
  parkCrank: [-7.6, 6.8],
};

function position([x, z]: Point, y: number): V3 {
  const point = deadEndAt('cartwrightYard', x, 0, z);
  return v3(point.x, y, point.z);
}

const crossing = {
  common: [-14.82, -3.9], west: [-15.04, 3.05], east: [-5.46, 3.05], repair: [-2.58, 1.83],
} as const;
export const CARTWRIGHT_CROSSING_PLAN = [crossing.common, crossing.west, crossing.east, crossing.repair]
  .map(point => position(point, 0));

function ground(level: Level, local: Point): V3 {
  const { x, z } = position(local, 0);
  const y = deadEndTerrainHeight(x, z, level);
  if (y === null) throw new Error('Cartwright yard lies off the installed terrain at ' + x + ', ' + z);
  return v3(x, y, z);
}

export function appendDeadEndCartwright(level: Level, b: Builder) {
  if (registrations.has(level)) return;
  const y = Math.max(
    ground(level, [-15, 1.55]).y, ground(level, [-6, 1.55]).y,
    ground(level, [-15, 5.5]).y, ground(level, [-6, 5.5]).y,
    ground(level, [-10.6, 10.8]).y,
  ) + .12;
  const cartHome = position([-10.6, 3.05], y);
  const cartSiding = position([-10.6, 11.3], y);
  const returnRack = position([-10.6 + CARTWRIGHT_CART.wheelX, -2.25], y + 1.18);
  const controls = {
    returnLatch: position(layoutControl.returnLatch, y),
    wheelTurn: position(layoutControl.wheelTurn, y),
    axlePin: position(layoutControl.axlePin, y),
    parkCrank: position(layoutControl.parkCrank, y),
  };

  const box = (id: string, local: Point, top: number, hx: number, hy: number, hz: number, material: string) => {
    const p = position(local, top - hy);
    return b.box(p.x, p.y, p.z, hx, hy, hz, material, 0, PREFIX + id);
  };
  const floor = (id: string, local: Point, hx: number, hz: number, material: string) =>
    box(id, local, y, hx, .25, hz, material);
  const ramp = (id: string, from: V3, to: V3, width: number, mat = 'cobble') => {
    const col = b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, mat, .34);
    col.id = PREFIX + id;
    return col;
  };

  // The old public roads remain on either side of this optional west/east short crossing.
  floor('through_bay', [-10.25, 3.05], 4.8, 2.27, 'plank');
  floor('keeper_apron', [-7.11, -.97], 1.57, 1.77, 'cobble');
  floor('operator_walk', [-7.24, 6.45], 1.14, 1.62, 'plank');
  floor('siding', [-10.6, 9.4], 2.14, 4.08, 'plank');
  ramp('east_to_repair_lane', position(crossing.east, y), ground(level, crossing.repair), 3.2);
  ramp('west_to_common', position(crossing.west, y), ground(level, crossing.common), 3.05);
  ramp('keeper_path', position([-6.04, -.47], y), ground(level, [-4.75, -2.58]), 2.65);

  for (const [i, [x, z]] of ([[-13.7, .64], [-7.55, .64], [-13.7, 5.64], [-7.55, 5.64]] as const).entries()) {
    const plinth = ground(level, [x, z]).y;
    const top = y + 3.25;
    box('awning_post_' + i, [x, z], top, .14, (top - plinth) / 2, .14, 'wood');
  }
  ramp('awning', position([-10.64, 3.47], y + 3.98), position([-10.64, .41], y + 3.12), 6.72, 'roof');
  ramp('awning_back', position([-10.64, 3.47], y + 3.98), position([-10.64, 5.78], y + 3.23), 6.72, 'roof');

  // Fences bind the covered crossing to the cart opening and keep foot traffic out of the siding.
  box('crossing_north_rail', [-12.03, .76], y + .95, 1.32, .475, .09, 'wood');
  box('crossing_south_rail', [-12.3, 5.32], y + .95, 1.24, .475, .09, 'wood');
  box('siding_guard', [-8.55, 9.6], y + 1.02, .10, .51, 2.23, 'wood');
  box('siding_end_stop', [-10.6, 13.48], y + .5, 1.5, .25, .10, 'iron');
  for (const [i, side] of [-1, 1].entries()) {
    const x = -10.6 + side * CARTWRIGHT_CART.wheelX;
    // The cart wheels run level along these iron strips; the strips are short enough to step over.
    box('siding_runner_' + i, [x, 8.34], y + .07, .095, .035, 5.14, 'iron');
  }
  const rackBase = position([-10.6 + CARTWRIGHT_CART.wheelX, -2.25], returnRack.y - CARTWRIGHT_CART.wheelRadius);
  const catchZ = 3.05 + CARTWRIGHT_CART.axleZ;
  const catchBase = position([-10.6 + CARTWRIGHT_CART.wheelX, catchZ], y + CARTWRIGHT_CART.axleY - CARTWRIGHT_CART.wheelRadius);
  ramp('return_runner', rackBase, catchBase, .49, 'wood');
  for (const [i, offset] of [-.24, .24].entries()) {
    ramp('return_lip_' + i, v3(rackBase.x + offset, rackBase.y + .12, rackBase.z),
      v3(catchBase.x + offset, catchBase.y + .12, catchBase.z), .09, 'iron');
  }
  box('rack_pier', [-10.6 + CARTWRIGHT_CART.wheelX, -2.21], rackBase.y, .21, .50, .24, 'wood');

  // Keep both ends open. The apron enters from the north and the two
  // operating posts are reached from the west along the original deck.
  const inspectionY = y + .026;
  const stand = position([-6.95, 1.92], inspectionY);
  const bench = position([-6.30, 1.04], inspectionY + .83);
  box('inspection_deck', [-7.29, .46], inspectionY, 1.46, .18, 1.79, 'plank');
  box('inspection_bench', [-6.30, 1.04], bench.y, .36, .415, .37, 'wood').noCam = true;
  for (const [i, z] of [.58, 1.50].entries()) {
    box('inspection_eave_post_' + i, [-5.98, z], inspectionY + 2.83, .080, 1.415, .080, 'wood');
  }
  ramp('inspection_eave', position([-7.13, 1.04], inspectionY + 3.18),
    position([-5.84, 1.04], inspectionY + 2.88), 1.46, 'roof');

  const fittingSign = position([-6.42, .93], inspectionY + 2.46);
  b.prop('shopsign', fittingSign.x, fittingSign.y, fittingSign.z, -Math.PI / 2, .70, { text: 'WHEEL FITTING' });
  level.signs.push({
    id: PREFIX + 'inspection_note', pos: position([-6.77, .78], inspectionY), yaw: -Math.PI / 2, title: 'Wheel fitting bench',
    text: ['From the brass tread, look at the near rim. Turn the yellow spoke until its notch sits under the fixed brass fork.',
      'The fork belongs to the axle bracket. Step back to the handle for another turn, or seat the pin when the two marks meet.'],
  });

  const fascia = position([-10.65, .14], y + 2.92);
  b.prop('shopsign', fascia.x, fascia.y, fascia.z, Math.PI, 1.15, { text: 'WHEEL RETURNS' });
  const sign = ground(level, [-7.9, -2.95]);
  b.prop('sign', sign.x, sign.y, sign.z, Math.PI, .92, { text: 'RETURN CRADLE' });
  level.signs.push({
    id: PREFIX + 'yard_direction', pos: sign, yaw: Math.PI, title: 'RETURN CRADLE',
    text: ['Release the tagged wheel at the brass peg. The runner takes it to the axle. Locate the matching marks before seating the pin.',
      'The covered crossing goes to the Common side. Use the old public roads while the cart is on blocks.'],
  });

  const metrics = CARTWRIGHT_CART;
  const solid = b.box(cartHome.x, cartHome.y + metrics.solidHeight / 2, cartHome.z,
    metrics.halfWidth, metrics.solidHeight / 2, metrics.halfLength, 'wood', 0, PREFIX + 'handcart');
  solid.hidden = true;

  registrations.set(level, { layout: { cartHome, cartSiding, returnRack, inspection: { stand, bench }, controls }, solid });
}

export function cartwrightLayout(level: Level): CartwrightLayout | undefined {
  return registrations.get(level)?.layout;
}

function progress(game: Game) {
  const parked = game.flags.has(CARTWRIGHT_FLAGS.parked);
  const fitted = parked || game.flags.has(CARTWRIGHT_FLAGS.fitted);
  const returned = fitted || game.flags.has(CARTWRIGHT_FLAGS.returned);
  return { returned, fitted, parked };
}

function getSession(game: Game): Session {
  let session = sessions.get(game);
  if (!session) {
    const fitted = progress(game).fitted;
    session = { returning: false, returnProgress: 0, quarterTurn: fitted ? MATCH : 0,
      turnAngle: fitted ? MATCH * TURN : 0, turnTarget: fitted ? MATCH * TURN : 0,
      parking: false, travel: 0, stoppedForPlayer: false };
    sessions.set(game, session);
  }
  return session;
}

function setCartPosition(reg: Registration, z: number) {
  reg.solid.c.z = z;
}

export function resetDeadEndCartwright(game: Game) {
  sessions.delete(game);
  const reg = registrations.get(game.level);
  if (!reg) return;
  setCartPosition(reg, progress(game).parked ? reg.layout.cartSiding.z : reg.layout.cartHome.z);
}

function saveStage(game: Game, flag: string, text: string) {
  game.flags.add(flag);
  if (game.save()) game.toast(text);
}

export function stepDeadEndCartwright(game: Game, dt: number) {
  const reg = registrations.get(game.level);
  const session = sessions.get(game);
  if (!reg || !session) return;
  const { cartHome, cartSiding, controls } = reg.layout;

  if (session.returning) {
    session.returnProgress = Math.min(1, session.returnProgress + dt / RETURN_TIME);
    if (session.returnProgress === 1) {
      session.returning = false;
      game.sfx('lever', cartHome.x, cartHome.y, cartHome.z + CARTWRIGHT_CART.axleZ);
      saveStage(game, CARTWRIGHT_FLAGS.returned, 'Wheel caught. Turn the marked spoke up to the brass pointer.');
    }
  }

  if (session.turnAngle < session.turnTarget)
    session.turnAngle = Math.min(session.turnAngle + dt * 4.8, session.turnTarget);

  if (!session.parking) return;
  const distance = cartSiding.z - cartHome.z;
  const next = Math.min(distance, session.travel + dt * PARK_SPEED);
  const p = game.player;
  const ahead = cartHome.z + next;
  const insideSweep = Math.abs(p.pos.x - cartHome.x) < CARTWRIGHT_CART.halfWidth + p.r + .13
    && p.pos.z + p.r > reg.solid.c.z - CARTWRIGHT_CART.halfLength
    && p.pos.z - p.r < ahead + CARTWRIGHT_CART.halfLength + .14
    && p.pos.y + p.r > cartHome.y && p.pos.y - p.r < cartHome.y + CARTWRIGHT_CART.solidHeight + .12;
  if (insideSweep) {
    if (!session.stoppedForPlayer) {
      session.stoppedForPlayer = true;
      game.toast('The capstan is braked. Step out of the runners to let the cart pass.');
    }
    return;
  }
  session.stoppedForPlayer = false;
  session.travel = next;
  setCartPosition(reg, ahead);
  if (next < distance) return;
  session.parking = false;
  game.sfx('unlock', controls.parkCrank.x, controls.parkCrank.y, controls.parkCrank.z);
  game.emit({ t: 'rumble', a: .22 });
  saveStage(game, CARTWRIGHT_FLAGS.parked, 'Cart parked. The covered crossing is clear in both directions.');
}

export function deadEndCartwrightInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const layout = cartwrightLayout(game.level);
  const p = game.player;
  if (!layout || !p.grounded || Math.abs(p.pos.x - layout.cartHome.x) > 10
    || Math.abs(p.pos.z - layout.cartHome.z) > 10) return;
  const { controls } = layout;
  const stage = progress(game);
  const session = getSession(game);
  const offer = (name: ControlName, label: string, action: () => void) => {
    const pos = controls[name], reach = 1.36;
    if (Math.abs(p.pos.y - p.r - pos.y) > .61 || Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) >= reach) return;
    if (clearLine(p.pos, v3(pos.x, pos.y + .73, pos.z))) consider(pos, reach, label, 'lever', action);
  };
  if (!stage.returned && !session.returning) offer('returnLatch', 'Release the tagged wheel', () => {
    session.returning = true;
    session.returnProgress = 0;
    const { x, y, z } = controls.returnLatch;
    game.sfx('lever', x, y, z);
  });
  if (stage.returned && !stage.fitted) {
    offer('wheelTurn', 'Turn the wheel one notch', () => {
      if (session.turnAngle < session.turnTarget) return;
      session.quarterTurn = (session.quarterTurn + 1) % 4;
      session.turnTarget += TURN;
      const { x, y, z } = controls.wheelTurn;
      game.sfx('lever', x, y, z);
    });
    offer('axlePin', 'Seat the axle pin', () => {
      if (session.turnAngle < session.turnTarget) return;
      if (session.quarterTurn !== MATCH) {
        game.sfx('deny');
        game.hint('The yellow spoke and the fixed brass pointer have to meet. Use the turning handle beside the wheel.');
        return;
      }
      const { x, y, z } = controls.axlePin;
      game.sfx('latch', x, y, z);
      saveStage(game, CARTWRIGHT_FLAGS.fitted, 'Pin seated. Walk down to the capstan and pull the cart into the siding.');
    });
  }
  if (stage.fitted && !stage.parked && !session.parking) offer('parkCrank', 'Pull the cart into the siding', () => {
    session.parking = true;
    const { x, y, z } = controls.parkCrank;
    game.sfx('lever', x, y, z);
  });
}

export function cartwrightWheelwrightLines(game: Game, id: string): Line[] {
  if (id !== WHEELWRIGHT || !registrations.has(game.level)) return [];
  const stage = progress(game);
  if (stage.parked) return [{ who: 'Wheelwright', text: 'Straight through to the Common now. I put the brake on, so if anything else rolls down that road it belongs to somebody else.' }];
  if (stage.fitted) return [{ who: 'Wheelwright', text: 'That pin sounds right. Take the capstan by the south end and pull the handcart clear of the crossing.' }];
  if (stage.returned) return [{ who: 'Wheelwright', text: 'Turn the yellow spoke up to the brass pointer. The pin has a flat face. It goes in easy when the flat faces match.' }];
  return [{ who: 'Wheelwright', text: 'That wheel on the runner came back from the Common. Pull the peg on the apron. It can get as far as its own axle without you carrying it.' }];
}

export function cartwrightVisual(game: Game) {
  const reg = registrations.get(game.level);
  if (!reg) return undefined;
  const { cartHome, cartSiding, returnRack } = reg.layout;
  const metrics = CARTWRIGHT_CART, stage = progress(game);
  const session = sessions.get(game);
  const travel = stage.parked ? cartSiding.z - cartHome.z : (session?.travel ?? 0);
  const cart = v3(cartHome.x, cartHome.y, cartHome.z + travel);
  const axle = v3(cart.x + metrics.wheelX, cart.y + metrics.axleY, cart.z + metrics.axleZ);
  const rolling = session?.returnProgress ?? 0;
  const distance = axle.z - returnRack.z;
  const wheel = stage.returned ? axle : v3(returnRack.x,
    returnRack.y + (axle.y - returnRack.y) * rolling, returnRack.z + distance * rolling);
  const controlAngle = session?.turnAngle ?? (stage.fitted ? MATCH * TURN : 0);
  const angle = stage.returned ? controlAngle + travel / metrics.wheelRadius : distance * (rolling - 1) / metrics.wheelRadius;
  const raised = clamp((session?.returnProgress ?? 0) * 3, 0, 1);
  return { ...stage, cart, wheel, angle, controlAngle, travel, latchAngle: stage.returned ? .85 : raised * .85,
    parking: session?.parking ?? false, brakeOn: !session?.parking || session.stoppedForPlayer };
}
