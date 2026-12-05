// Isolated practice fixture. Both policies feed the same campaign simulation.
import {Game} from '../../src/sim/game.ts';
import {makeBox} from '../../src/sim/colliders.ts';
import {TUNE} from '../../src/sim/player.ts';

export const DT = 1 / 60;
export const BUFFER_TICKS = 6;

export function createLane(buffered, offAxis = false) {
  const game = new Game(); // Game defaults to an in-memory save adapter.
  game.newGame();
  game.mode = 'play';
  game.cutscene = null;
  game.bones.add('sword');
  game.recomputeCaps();
  game.cols = [makeBox('practice-floor', 200, -1, 120, 1000, 1, 1000, 'stone')];
  game.player.teleport(200, game.player.r, 120, 0);
  game.player.grounded = true;
  game.aimAssist = false;
  game.enemies.forEach(e => { e.alive = false; });
  const lane = {game, buffered, offAxis, tick: 0, pending: null, events: [], lastStart: null, target: game.enemies[0]};
  placeTarget(lane);
  return lane;
}

function placeTarget({game, offAxis, target}) {
  const p = game.player.pos;
  target.pos = {x: p.x + (offAxis ? 6 : 0), y: 0, z: p.z + 3.15};
  target.def = {...target.def, home: {...target.pos}, needFlag: undefined};
  target.alive = true;
  target.t = 1e9;
  target.state = 'stun';
}

// Count future ticks using the motor's actual decrement order and floating point values.
function ticksUntilReady(cooldown) {
  let future = 0;
  for (let cd = cooldown - DT; cd > 0; cd -= DT) future++;
  return future;
}

export function stepLane(lane, raw) {
  const {game, tick} = lane;
  const p = game.player;
  const log = (event, pressTick) => lane.events.push({tick, event, pressTick});
  const locked = game.mode !== 'play' || p.frozen || p.knockT > 0 || !p.caps.has('thrust');
  const wait = ticksUntilReady(p.thrustCd);
  if (lane.pending !== null && (locked || tick - lane.pending > BUFFER_TICKS)) {
    log('cancelled', lane.pending);
    lane.pending = null;
  }
  let candidate = raw.attack ? tick : null;
  if (raw.attack) {
    log('registered', tick);
    if (locked || wait > 0) {
      candidate = null;
      if (lane.buffered && !locked && wait <= BUFFER_TICKS && lane.pending === null) {
        lane.pending = tick;
        log('buffered', tick);
      } else log('dropped', tick);
    }
  }
  if (lane.pending !== null && wait === 0 && !locked) {
    if (candidate !== null) log('coalesced', candidate);
    candidate = lane.pending;
    lane.pending = null;
  }
  if (!lane.target.alive && p.thrustT <= 0) placeTarget(lane);
  game.events.length = 0;
  // Baseline receives every registered edge, including those the motor rejects.
  game.step(DT, {...raw, attack: lane.buffered ? candidate !== null : raw.attack});
  if (game.events.some(e => e.t === 'sfx' && e.id === 'thrust')) {
    lane.lastStart = candidate;
    log('start', candidate);
  }
  if (game.events.some(e => e.t === 'pokehit')) log('hit', lane.lastStart);
  lane.tick++;
}

export const cooldownSeconds = TUNE.thrustCooldown;
