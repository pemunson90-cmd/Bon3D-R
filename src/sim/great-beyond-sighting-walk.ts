import type { Collider } from './colliders';
import type { Game } from './game';
import { GB_ALIGNED, GB_HAUL, GB_UPPER_PAD, type GbConsider } from './great-beyond';
import { Builder, type Level } from './level';
import { clamp, v3, type V3 } from './math';

const PREFIX = 'gb_sighting_walk_';
const WALK_Y = 4.45;

export const SIGHTING_WALK = {
  visitor: v3(2064.2, -2.97, 279),
  bend: v3(2074, 1.25, 291),
  boardwalk: v3(2084, WALK_Y, 292.25),
  returnHead: v3(2094.6, WALK_Y, 294.1),
  returnBend: v3(2094.6, .40, 303.50),
  returnFoot: v3(2084.7, -2.97, 298.05),
  operator: v3(2096.2, 11, 293),
  operatorFoot: v3(2112.1, WALK_Y, 301.05),
};

const upperFoot = v3(2097.2, WALK_Y, 291.42);
const upperDx = upperFoot.x - GB_UPPER_PAD.x, upperDz = upperFoot.z - GB_UPPER_PAD.z;
const upperRim = 6.10 / Math.hypot(upperDx, upperDz);
export const SIGHTING_READERS = [
  {
    id: 'runners', name: 'Counterweight deck', foot: v3(2086.2, WALK_Y, 291.78),
    // This load marker is inside the original X=2053 west edge. The center
    // runners themselves sit behind the lowered bridge from this angle.
    target: v3(2054.8, 5.74, 255.6),
  },
  {
    id: 'upper', name: 'Upper receiving pad', foot: upperFoot,
    // Terminate on a near-face stripe against the six-unit radius, below
    // the top rim which would hide a mark on the center of the landing.
    target: v3(GB_UPPER_PAD.x + upperDx * upperRim, GB_UPPER_PAD.y - .58, GB_UPPER_PAD.z + upperDz * upperRim),
  },
] as const;

const finderPivot = v3(2094.53, WALK_Y + 1.46, 290.61);
export const PUBLIC_FINDER = {
  pivot: finderPivot,
  base: v3(finderPivot.x, WALK_Y, finderPivot.z),
  control: v3(2094.33, WALK_Y, 292.08),
  baseRadius: .31,
  postRadius: .135,
  postHeight: 1.12,
  settleTime: .68,
  stops: SIGHTING_READERS.map(({ id, name, target }) => {
    const dx = target.x - finderPivot.x, dz = target.z - finderPivot.z;
    const flat = Math.hypot(dx, dz);
    return {
      id, name, target,
      yaw: Math.atan2(dx, dz),
      elevation: Math.atan2(target.y - finderPivot.y, flat),
      eye: v3(finderPivot.x - .83 * dx / flat, WALK_Y, finderPivot.z - .83 * dz / flat),
    };
  }),
} as const;

type Stop = 0 | 1;
type FinderTurn = { session: Game['bones']; from: Stop; to: Stop; started: number };
const turns = new WeakMap<Game, FinderTurn>();

export function publicFinderState(game: Game) {
  const turn = turns.get(game);
  // New Game and Continue replace the bones set. Keep the finder transient without a new reset hook.
  if (!turn || turn.session !== game.bones || game.time < turn.started) {
    return { from: 0 as Stop, to: 0 as Stop, progress: 1, turning: false };
  }
  const progress = clamp((game.time - turn.started) / PUBLIC_FINDER.settleTime, 0, 1);
  return { from: turn.from, to: turn.to, progress, turning: progress < 1 };
}

function finderInteract(game: Game, consider: GbConsider) {
  const state = publicFinderState(game);
  const stop = PUBLIC_FINDER.stops[state.to];
  const next: Stop = state.to === 0 ? 1 : 0;
  if (state.turning) {
    consider(PUBLIC_FINDER.control, .96, 'Finder turning', 'read', () => {
      game.toast('Wait for the pointer to reach its stop.');
    });
    return;
  }
  consider(PUBLIC_FINDER.control, .96, 'Turn finder / ' + PUBLIC_FINDER.stops[next].name, 'lever', () => {
    turns.set(game, { session: game.bones, from: state.to, to: next, started: game.time });
    const { x, y, z } = PUBLIC_FINDER.pivot;
    game.sfx('lever', x, y, z);
  });
  consider(stop.eye, .83, 'Read finder / ' + stop.name, 'read', () => {
    const aligned = game.flags.has(GB_ALIGNED);
    const hauled = game.flags.has(GB_HAUL);
    const detail = stop.id === 'runners'
      ? ['The ring picks out the long brass load plate on the west end of the counterweight deck.',
        hauled ? 'The weight is seated. The operator tread now joins this walk to the main instrument.'
          : 'For the counterweight, walk down to the receiving bowl, then take its wide ramp back to the sprung pad.']
      : ['The upper fork frames the stripe on the landing rim. The bellows are on the low deck below it.',
        aligned ? 'The main eyecup is seated. Reach the bellows by the instrument deck and use Wing to land above the stripe.'
          : 'The stripe is already visible. The bellows will open after the main telescope is aligned on the instrument deck.'];
    game.say([...detail, 'For the public return, take the marked south grade into the receiving bowl.']
      .map(text => ({ who: 'Public finder / ' + stop.name, text })));
  });
}

function guardedRamp(b: Builder, from: V3, to: V3, width: number) {
  b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, 'metal', .52);
  const dx = to.x - from.x, dz = to.z - from.z;
  const edge = (width / 2 + .11) / Math.hypot(dx, dz);
  for (const side of [-1, 1]) {
    const x = dz * edge * side, z = -dx * edge * side;
    b.ramp(from.x + x, from.y + .86, from.z + z, to.x + x, to.y + .86, to.z + z, .22, 'iron', .84);
  }
}

function guard(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number) {
  b.floor(x0, z0, x1, z1, y + .86, .89, 'iron');
}

export function appendSightingWalk(level: Level) {
  const b = new Builder(), o = new Builder();
  const { visitor, bend, boardwalk, returnHead, returnBend, returnFoot, operator, operatorFoot } = SIGHTING_WALK;
  b.floor(2061.8, 276.5, 2066.6, 281.45, visitor.y, .60, 'stone');
  guardedRamp(b, visitor, bend, 4.4);
  b.floor(2071.4, 288.50, 2076.50, 294.66, bend.y, .68, 'metal');
  guard(b, 2071.17, 290.45, 2071.40, 294.66, bend.y);
  guard(b, 2071.40, 294.66, 2076.50, 294.89, bend.y);
  guardedRamp(b, v3(2074, bend.y, 292.25), boardwalk, 4.4);

  b.floor(2083.87, 289.98, 2102.75, 294.65, WALK_Y, .68, 'metal');
  guard(b, 2084.0, 289.75, 2102.75, 289.98, WALK_Y);
  guard(b, 2084.0, 294.65, 2092.63, 294.88, WALK_Y);
  guard(b, 2096.59, 294.65, 2099.90, 294.88, WALK_Y);
  guard(b, 2102.75, 289.75, 2102.98, 294.65, WALK_Y);
  // The existing counterweight also lowers the short safety bar over the
  // operator seam. Public traffic keeps a continuous rail until its tread is in place.
  const safetyBar = b.box(2101.325, WALK_Y + .43, 294.76, 1.425, .43, .115, 'iron');
  safetyBar.hidden = true;
  level.gates.push({
    id: PREFIX + 'operator_safety_bar', cols: [safetyBar], rule: { flag: GB_HAUL },
    pos: v3(2101.325, WALK_Y, 294.76), yaw: Math.PI / 2, w: 2.85, h: .86, style: 'bars',
  });

  guardedRamp(b, returnHead, returnBend, 3.8);
  b.floor(2091.05, 301.45, 2097.0, 305.55, returnBend.y, .58, 'metal');
  guard(b, 2091.50, 305.55, 2097.0, 305.78, returnBend.y);
  guard(b, 2097.0, 301.75, 2097.23, 305.55, returnBend.y);
  guardedRamp(b, v3(2093.0, returnBend.y, 303.60), returnFoot, 4.0);
  b.floor(2082.45, 296.0, 2087.15, 300.25, returnFoot.y, .57, 'stone');

  // These loose bridges are locked out by the existing counterweight line
  // until it seats. They join the instrument deck well below the Wing landing.
  o.floor(2093.9, 287.80, 2098.40, 294.1, operator.y, .58, 'metal');
  guard(o, 2093.67, 289.65, 2093.90, 294.1, operator.y);
  guardedRamp(o, operator, operatorFoot, 3.7);
  o.floor(2109.90, 298.48, 2114.45, 303.25, WALK_Y, .68, 'metal');
  o.floor(2100.1, 299.34, 2112.15, 303.25, WALK_Y, .48, 'metal');
  o.floor(2099.9, 293.65, 2104.25, 301.13, WALK_Y, .62, 'metal');
  guard(o, 2099.67, 294.65, 2099.90, 303.25, WALK_Y);
  guard(o, 2104.25, 294.65, 2104.48, 299.34, WALK_Y);
  guard(o, 2104.25, 299.11, 2110.05, 299.34, WALK_Y);
  guard(o, 2100.1, 303.25, 2114.45, 303.48, WALK_Y);
  guard(o, 2114.45, 298.48, 2114.68, 303.25, WALK_Y);

  for (const [x, y, z] of [[2073.7, bend.y, 292.9], [2084.4, WALK_Y, 292.3],
    [2094, WALK_Y, 293.65], [2095.1, returnBend.y, 303.35]]) {
    b.box(x, (y - 7.25) / 2, z, .52, (y + 6.55) / 2, .57, 'rock');
  }

  b.prop('shopsign', visitor.x - 1.85, -.96, visitor.z - .48, Math.PI, .83, { text: 'PUBLIC SIGHTING WALK' });
  b.prop('shopsign', 2092.15, WALK_Y + 1.05, 294.41, Math.PI, .63, { text: 'BOWL RETURN' });
  b.prop('shopsign', 2094.55, operator.y + 1.55, 288.68, Math.PI, .65, { text: 'OPERATOR TREAD / LOWER WALK' });
  b.prop('shopsign', returnFoot.x - 1.55, -.99, returnFoot.z + .45, Math.PI, .71, { text: 'SIGHTING WALK / LOWER GRADE' });

  level.signs.push({
    id: PREFIX + 'entry', pos: v3(visitor.x - 1.57, visitor.y, visitor.z - 1.04), yaw: Math.PI,
    title: 'Public sighting walk',
    text: ['Follow the two grated grades to the small sights under the instrument deck.',
      'The far rail turns down to the receiving bowl. The operator tread above comes down when the telescope counterweight seats.',
      'The public finder sits between the fixed sights. Turn it from the south side, then read from the brass toe mark.'],
  });

  // Rail-side mount only. The existing deck, both readers and south grade
  // stay open past the finder. Its metalwork is drawn by the regional view.
  const { base, postHeight, postRadius, baseRadius } = PUBLIC_FINDER;
  b.cyl(base.x, base.y + .14, base.z, baseRadius, .14, 'iron', 'finder_foot').hidden = true;
  const post = b.cyl(base.x, base.y + postHeight, base.z, postRadius, postHeight, 'metal', 'finder_post');
  post.hidden = true;

  for (const c of b.cols) c.id = PREFIX + c.id;
  for (const c of o.cols) {
    c.id = PREFIX + 'operator_' + c.id;
    c.hidden = true;
    c.on = false;
    level.rootWalks.push({ flag: GB_HAUL, col: c });
  }
  level.colliders.push(...b.cols, ...o.cols);
  level.props.push(...b.props);
}

export function sightingOperatorColliders(level: Level): Collider[] {
  return level.rootWalks.filter(w => w.col.id.startsWith(PREFIX + 'operator_')).map(w => w.col);
}

export function sightingWalkInteract(game: Game, consider: GbConsider) {
  if (game.zone !== 'gb_observatory' || !game.player.grounded
      || Math.abs(game.player.pos.y - game.player.r - WALK_Y) > .65) return;
  for (const reader of SIGHTING_READERS) {
    consider(reader.foot, 1.48, 'Read sight / ' + reader.name, 'read', () => {
      const aligned = game.flags.has(GB_ALIGNED);
      const text = reader.id === 'runners'
        ? ['Line up the ring and the brass nick. They pick out the brass load plate at the west edge of the counterweight deck.',
          aligned ? 'The little sight still checks the loading deck. The working glass has turned away from them toward the upper pad.'
            : 'The instrument is still parked on its own loading deck. The bowl and its return ramps sit below the runners.']
        : ['The notch meets the hanging stripe on the near face of the upper receiving pad. The bellows are lower, in front of it.',
          aligned ? 'The eyecup is seated. The operator vane is up and the live bellows at the instrument deck carry Wing up to the floor above that stripe.'
            : 'The sight shows the upper pad even with the glass parked. Its bellows stay shut until the eyecup seats.'];
      game.say(text.map(line => ({ who: reader.name, text: line })));
    });
  }
  finderInteract(game, consider);
}
