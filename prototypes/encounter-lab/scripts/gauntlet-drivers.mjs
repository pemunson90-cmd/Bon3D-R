// Ordinary-input navigation reused from the preserved first-candidate route evidence.
// These drivers never assign to player, encounter, reward or checkpoint state.
export const emptyInput = () => ({ mx: 0, mz: 0, jump: false, jumpHeld: false, attack: false, charge: false, interact: false, ability: false, form: false, railX: 0, menuY: 0, skip: false });
export function require(condition, message) { if (!condition) throw new Error(message); }

export function driver(lab, record) {
  function step(input = {}) {
    lab.step(1 / 60, { ...emptyInput(), ...input });
    record(lab, input); lab.events.length = 0;
  }
  function steer(x, z, scale = 1) {
    const dx = x - lab.player.pos.x, dz = z - lab.player.pos.z, distance = Math.hypot(dx, dz);
    const speed = Math.min(scale, distance * 1.6);
    return distance < .10 ? {} : { mx: dx / distance * speed, mz: dz / distance * speed };
  }
  function at(x, z, radius = .24) { return Math.hypot(lab.player.pos.x - x, lab.player.pos.z - z) < radius; }
  function go(x, z, limit = 900) {
    for (let i = 0; i < limit; i++) {
      step(steer(x, z));
      if (at(x, z) && lab.player.speedH() < .8) return;
    }
    throw new Error(`Could not reach ${x},${z}. Actual ${JSON.stringify(lab.player.pos)}`);
  }
  function wait(seconds) { for (let i = 0; i < seconds * 60; i++) step(); }
  function poke(x, z) {
    const move = steer(x, z, .4), desired = Math.atan2(x - lab.player.pos.x, z - lab.player.pos.z);
    const aligned = Math.cos(desired - lab.player.yaw) > .98;
    return { ...move, attack: aligned && lab.player.thrustCd <= 0 };
  }
  function pokeTarget(id, limit = 500) {
    const target = lab.targets.find(t => t.id === id);
    require(target, `No target ${id}`);
    for (let i = 0; i < limit && !target.complete; i++) step(poke(target.pos.x, target.pos.z));
    require(target.complete, `Target ${id} did not complete. Position ${JSON.stringify(lab.player.pos)}`);
  }
  function form(next) { if (lab.player.form !== next) step({ form: true }); require(lab.player.form === next, `Unable to change to ${next}`); }
  function clapper() {
    go(0, 1);
    let oldPhase = '', evade = { x: 4, z: 0 };
    for (let i = 0; i < 2400 && !lab.states[0].complete; i++) {
      const s = lab.states[0];
      if (s.phase === 'warning' && oldPhase !== 'warning') evade = { x: lab.player.pos.x > 0 ? -4 : 4, z: -2 };
      oldPhase = s.phase;
      let input;
      if (s.phase === 'warning' || s.phase === 'slam') input = steer(evade.x, evade.z);
      else if (s.phase === 'recovery') input = Math.hypot(lab.player.pos.x, lab.player.pos.z + 4) < 2.25 ? poke(0, -4) : steer(0, -2.1);
      else input = steer(0, 0);
      step(input);
    }
    require(lab.states[0].complete, `Clapper did not clear: ${JSON.stringify(lab.states[0])}`);
  }
  function relay(which) {
    const approach = which ? -2.4 : 3.5, exit = which ? -5.9 : .4;
    go(32, approach);
    let crossing = false;
    for (let i = 0; i < 1200; i++) {
      const target = lab.targets.find(t => t.id === (which ? 'relay-b' : 'relay-a'));
      if (target.complete) return;
      const bar = lab.hazards.find(h => h.id === `bar-${which}`);
      if (!bar && lab.states[1].phase === 'bars') crossing = true;
      let input = {};
      if (crossing) {
        if (lab.player.pos.z > exit + .2) input = steer(32, exit);
        else input = poke(target.pos.x, target.pos.z);
      }
      step(input);
      if (lab.player.pos.z > approach + .5) { go(32, approach); crossing = false; }
    }
    throw new Error(`Relay ${which} did not latch, ${JSON.stringify(lab.player.pos)}`);
  }
  function hop(x, z, extraAt = .32, limit = 240) {
    const startRecoveries = lab.recoveries;
    for (let i = 0; i < limit; i++) {
      const input = steer(x, z, .95), flying = !lab.player.grounded;
      step({ ...input, jump: i === 0 || i === Math.round(extraAt * 60), jumpHeld: flying || i === 0 });
      require(lab.recoveries === startRecoveries, `Hop to ${x},${z} recovered at frame ${i}. Safe position ${JSON.stringify(lab.player.pos)}`);
      if (i > 15 && lab.player.grounded && at(x, z, 1.35)) return;
    }
    throw new Error(`Hop failed ${x},${z}. Actual ${JSON.stringify(lab.player.pos)}`);
  }
  function doubleCore() {
    for (let i = 0; i < 1200 && !lab.states[2].complete; i++) {
      const s = lab.states[2]; let input = {};
      if (s.phase === 'recovery') input = poke(64, -6);
      else if (s.phase === 'warning' && s.phaseTime > 1.75 && lab.player.grounded) input = { jump: true, jumpHeld: true };
      else if (!lab.player.grounded) input = { jumpHeld: true, jump: lab.player.airJumps === 0 && lab.player.vel.y < 0 };
      step(input);
    }
    require(lab.states[2].complete, `Double Take did not clear: ${JSON.stringify(lab.player.pos)}`);
  }
  function doubleTake() {
    form('upright'); go(60, 7.2); hop(60, 3, .30); hop(66, -1, .38); hop(64, -5.1, .36); doubleCore();
  }
  function walkToNext(index) { go(lab.encounters[lab.active].spawn.x, 8); go(lab.encounters[index].spawn.x, 8); step({ interact: true }); require(lab.active === index, `Did not enter encounter ${index}`); }
  return { step, steer, at, go, wait, poke, pokeTarget, form, clapper, relay, hop, doubleCore, doubleTake, walkToNext };
}
