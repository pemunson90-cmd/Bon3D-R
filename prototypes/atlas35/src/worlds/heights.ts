import { clamp, distance } from '../types';
import type { GameState, Marker, Prop, World } from '../types';

// Atlas 5 candidate: every walkable surface comes from this same heightfield.
export function createHeights(): World {
  const ground = (x: number, z: number) => {
    const descent = 10 - clamp(z + 20, 0, 40) * 0.25;
    const bank = Math.max(0, Math.abs(x) - 6) * 0.08;
    return descent + bank;
  };
  const onIce = (x: number, z: number) => z > -17 && z < 16 && Math.abs(x - Math.sin(z * 0.12) * 1.5) < 6;
  const props: Prop[] = [];
  const markers: Marker[] = [];
  const add = (id: string, shape: Prop['shape'], x: number, y: number, z: number,
    sx: number, sy: number, sz: number, color: string, extra: Partial<Prop> = {}) => {
    const p: Prop = { id, shape, x, y, z, sx, sy, sz, color, ...extra };
    props.push(p);
    return p;
  };
  const bells = [
    { id: 'ridge', name: 'Ridge bell', x: -3, z: -11, cracked: false, rung: false },
    { id: 'cavern', name: 'Cavern bell', x: 4, z: 2, cracked: false, rung: false },
    { id: 'refuge', name: 'Refuge bell', x: -2, z: 12, cracked: false, rung: false },
  ];
  const shells: Prop[] = [];
  const bellHeads: Prop[] = [];
  const bellMarkers: Marker[] = [];
  for (const b of bells) {
    const y = ground(b.x, b.z);
    add(`${b.id}-collar`, 'cylinder', b.x, y + 0.05, b.z, 5.5, 0.08, 5.5, '#99e8f0', { opacity: 0.64 });
    add(`${b.id}-post`, 'cylinder', b.x, y + 1.4, b.z + 0.7, 0.24, 2.8, 0.24, '#494b7a');
    add(`${b.id}-arm`, 'box', b.x, y + 2.65, b.z + 0.2, 0.22, 0.18, 1.3, '#494b7a');
    bellHeads.push(add(`${b.id}-bell`, 'cone', b.x, y + 2.1, b.z - 0.2, 0.8, 0.75, 0.8, '#ffcb6b'));
    shells.push(add(`${b.id}-shell`, 'sphere', b.x, y + 0.7, b.z, 1.9, 1.9, 1.9, '#70c6ec', { opacity: 0.78 }));
    add(`${b.id}-rope`, 'cylinder', b.x, y + 1.1, b.z - 0.2, 0.06, 1.4, 0.06, '#e9d6aa');
    const marker: Marker = { id: `${b.id}-label`, x: b.x, y: y + 3.6, z: b.z, text: `${b.name}: JUMP + HEEL HAMMER`, color: '#b6f2ff' };
    markers.push(marker);
    bellMarkers.push(marker);
  }

  // A snow shelf frames the ice chute; trees and ridgelines are original primitives.
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 8; i++) {
      const x = side * (12 + (i % 2) * 2.5);
      const z = -21 + i * 6;
      const y = ground(x, z);
      add(`fir-trunk-${side}-${i}`, 'cylinder', x, y + 1.2, z, 0.4, 2.4, 0.4, '#525066');
      add(`fir-low-${side}-${i}`, 'cone', x, y + 2.5, z, 3, 3.2, 3, '#607b92');
      add(`fir-snow-${side}-${i}`, 'cone', x, y + 3.25, z, 2.4, 2.7, 2.4, '#ecf6ff');
    }
    for (let i = 0; i < 5; i++) {
      const x = side * (19 + (i % 2) * 3);
      const z = -23 + i * 12;
      const y = ground(x, z);
      add(`ridge-${side}-${i}`, 'cone', x, y + 4, z, 13, 14 + i % 3 * 3, 13, '#8893b7');
      add(`ridgecap-${side}-${i}`, 'cone', x, y + 9, z, 6, 6, 6, '#eff8ff');
    }
  }
  // A shallow open-front frozen cavern marks the second bell without hiding the camera.
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.05 + i / 7 * 0.9);
    const x = 4 + Math.cos(a) * 4;
    const z = 4 + Math.sin(a) * 2;
    const y = ground(x, z);
    add(`cavern-crystal-${i}`, 'cone', x, y + 2.3, z, 1.5, 4.6, 1.5, i % 2 ? '#8fb3d6' : '#b9e4f4', { rz: (i - 3) * -0.08 });
  }
  for (let i = 0; i < 12; i++) {
    const z = -15 + i * 2.5;
    for (const x of [-6.8, 6.8]) {
      const y = ground(x, z);
      add(`chute-stake-${x}-${i}`, 'cylinder', x, y + 0.55, z, 0.1, 1.1, 0.1, '#675a89');
      add(`chute-ribbon-${x}-${i}`, 'box', x, y + 1.05, z, 0.65, 0.3, 0.08, i % 2 ? '#d577b2' : '#ffc66b');
    }
  }

  const lodgeX = -11, lodgeZ = 20;
  const lodgeY = ground(lodgeX, lodgeZ);
  add('refuge-body', 'box', lodgeX, lodgeY + 1.7, lodgeZ, 7, 3.4, 5, '#605277');
  add('refuge-roof', 'cone', lodgeX, lodgeY + 4, lodgeZ, 9.5, 2.6, 8, '#eaf5ff', { rotation: Math.PI / 4 });
  add('refuge-door', 'box', lodgeX, lodgeY + 1.1, lodgeZ - 2.54, 1.5, 2.2, 0.12, '#ffc26b', { glow: true });
  for (const dx of [-2.2, 2.2]) add(`refuge-window-${dx}`, 'box', lodgeX + dx, lodgeY + 2.1, lodgeZ - 2.56, 1, 1, 0.13, '#ffdf9a', { glow: true });
  add('refuge-chimney', 'box', lodgeX + 2, lodgeY + 4.4, lodgeZ + 0.5, 0.7, 3, 0.8, '#746278');
  const smoke = add('refuge-smoke', 'sphere', lodgeX + 2, lodgeY + 6.7, lodgeZ + 0.5, 1, 1.5, 1, '#d6daef', { opacity: 0.4 });
  // Marm, the provisional yeti attendant, stands outside the finish approach.
  const nx = -6.7, nz = 19, ny = ground(nx, nz);
  add('marm-body', 'sphere', nx, ny + 1.1, nz, 1.6, 2, 1.4, '#e8eff7');
  add('marm-head', 'sphere', nx, ny + 2.25, nz, 1.2, 1.15, 1.1, '#f2f4ff');
  add('marm-face', 'sphere', nx, ny + 2.25, nz - 0.48, 0.85, 0.6, 0.2, '#68607c');
  add('marm-scarf', 'torus', nx, ny + 1.7, nz, 1.25, 1.25, 0.4, '#f5a46c', { rx: Math.PI / 2 });
  for (const dx of [-0.2, 0.2]) add(`marm-eye-${dx}`, 'sphere', nx + dx, ny + 2.32, nz - 0.61, 0.11, 0.11, 0.1, '#fff1cf');
  markers.push({ id: 'refuge-label', x: lodgeX, y: lodgeY + 5.4, z: lodgeZ - 1, text: 'LAST RESORT LODGE / RETURN 3 BELLS', color: '#ffcc84' });
  markers.push({ id: 'start-label', x: 0, y: ground(0, -20) + 3, z: -20, text: 'ICE RUN / TAB TO SKI / JUMP THEN E TO STAMP', color: '#f1ddff' });
  const pulse = add('hammer-pulse', 'torus', 0, 0, 0, 1, 1, 0.16, '#ffd98a', { rx: Math.PI / 2, visible: false, glow: true, opacity: 0.99 });
  let hammering = false;
  let cooldown = 0;
  let pulseTime = 0;
  let welcome = false;
  let lodgeSaid = false;
  const rungCount = () => bells.filter(b => b.rung).length;

  const world: World = {
    id: 5,
    title: 'Bone Chilling Heights',
    subtitle: 'The last resort',
    description: 'Ski a frozen rescue route. Hammer the ice from above, free three bells, and bring the warming lodge back on duty.',
    skill: 'Heel Hammer',
    skillHint: 'Stand, jump, then E in the air. The landing cracks nearby bell ice and stops your slide.',
    traversal: 'Downhill torso skiing, icy steering and snow shoulders',
    goal: 'Crack and ring three rescue bells; return to Last Resort Lodge.',
    palette: { sky: '#a9bfda', fog: '#b8d4e5', ground: '#e0eaf4', accent: '#ffc77b' },
    bounds: { minX: -17, maxX: 17, minZ: -23, maxZ: 23 },
    spawn: { x: 0, z: -20, form: 'upright' }, props, markers,
    blockers: [{ x: lodgeX, z: lodgeZ, sx: 7, sz: 5, y: lodgeY, height: 3.4 }],
    ground,
    groundColor(x, z) { return onIce(x, z) ? '#83bdd8' : '#e0eaf4'; },
    motion(game) {
      if (hammering) return { speed: 0, acceleration: 0, drag: 30, gravity: 34, slope: 0 };
      if (onIce(game.player.x, game.player.z)) return game.player.form === 'torso'
        ? { speed: 9, acceleration: 10, drag: 1.8, slope: 12 }
        : { speed: 5.4, acceleration: 13, drag: 2.7, slope: 5 };
      return game.player.form === 'torso'
        ? { speed: 7.8, acceleration: 15, drag: 8, slope: 6 }
        : { speed: 5.8, acceleration: 25, drag: 20, slope: 0 };
    },
    update(game, input, dt) {
      const p = game.player;
      cooldown = Math.max(0, cooldown - dt);
      pulseTime = Math.max(0, pulseTime - dt);
      pulse.visible = pulseTime > 0;
      if (pulseTime > 0) {
        const scale = 1 + (1 - pulseTime / 0.65) * 5;
        pulse.sx = scale; pulse.sy = scale; pulse.sz = 0.16;
        pulse.opacity = pulseTime / 0.65;
      }
      smoke.y = lodgeY + 6.7 + Math.sin(game.elapsed * 0.7) * 0.35;
      if (!welcome) {
        welcome = true;
        game.say('Marm: "The bells froze solid. Jump, then stamp. We pay in thawed fingers."', 7);
      }
      if (input.skill && !game.completed) {
        if (cooldown > 0 || hammering) game.say('Heel Hammer is settling. Jump again when ready.', 2);
        else if (p.form !== 'upright') game.say('Reassemble with TAB before using Heel Hammer.', 3);
        else if (p.grounded || p.y - ground(p.x, p.z) < 0.3) game.say('Jump first, then press E in the air to shatter a bell collar.', 3);
        else {
          hammering = true;
          p.vx *= 0.08; p.vz *= 0.08; p.vy = -18;
          game.skillTime = 0.8;
          game.say('HEEL HAMMER', 1);
          game.cue++;
        }
      }
      if (hammering && p.grounded) {
        hammering = false; cooldown = 0.55;
        p.vx = 0; p.vz = 0;
        pulse.x = p.x; pulse.z = p.z; pulse.y = ground(p.x, p.z) + 0.12; pulseTime = 0.65;
        let hit = false;
        for (let i = 0; i < bells.length; i++) {
          const b = bells[i];
          if (!b.cracked && distance(p, b.x, b.z) < 2.8) {
            b.cracked = true; shells[i].visible = false;
            bellMarkers[i].text = `${b.name}: F TO RING`;
            bellMarkers[i].color = '#ffcf7e';
            game.say(`${b.name} ice shattered. Press F beside the rope.`, 4);
            game.cue++; hit = true;
          }
        }
        if (!hit) game.say('Solid landing. Stamp inside a blue bell collar to crack it.', 3);
      }
      for (let i = 0; i < bells.length; i++) {
        const b = bells[i];
        if (b.rung) bellHeads[i].rz = Math.sin(game.elapsed * 4 + i) * 0.12;
        if (input.interact && distance(p, b.x, b.z) < 3 && p.grounded && !b.rung) {
          if (!b.cracked) game.say('The rope is frozen in. Jump, then E over this blue collar.', 4);
          else {
            b.rung = true;
            bellHeads[i].color = '#ffedac'; bellHeads[i].glow = true;
            bellMarkers[i].text = `${b.name}: RINGING`;
            bellMarkers[i].color = '#baf2ca';
            game.cue++;
            game.say(rungCount() === 3 ? 'All three bells ring. The lodge below has your reward.' : `${rungCount()} / 3 rescue bells. Follow the ice run downhill.`, 4);
          }
        }
      }
      if (distance(p, lodgeX, 16.3) < 3.5 && !lodgeSaid) {
        lodgeSaid = true;
        game.say('Marm: "This is the Last Resort. The first three had better cancellation policies."', 6);
      }
      if (input.interact && distance(p, lodgeX, 16.3) < 3.5 && p.grounded && !game.completed) {
        if (rungCount() === 3) game.finish('WARM WELCOME. Three rescue bells, one reopened lodge. Marm has saved you a seat by the radiator.');
        else game.say(`Marm: "I still need ${3 - rungCount()} bell${rungCount() === 2 ? '' : 's'}. Snow shoulders have grip for the climb back."`, 4);
      }
    },
    hud(game: GameState) {
      const nearest = bells.find(b => !b.rung && distance(game.player, b.x, b.z) < 4.5);
      const nearLodge = distance(game.player, lodgeX, 16.3) < 3.5;
      return {
        objective: rungCount() === 3 ? 'Return to the lower lodge and press F.' : 'Free and ring the three frozen rescue bells.',
        progress: `${rungCount()} / 3 bells ringing`,
        hint: game.completed ? 'Route complete. Restart to compare skiing and snow-shoulder approaches.'
          : nearLodge ? 'F: speak to Marm and claim the warming lodge reward'
          : nearest ? nearest.cracked ? 'F: ring the exposed bell' : 'Stand with TAB if needed. Jump, then E inside the blue collar.'
          : game.player.form === 'torso' ? 'Ski downhill. TAB restores legs; SHIFT brakes on ice.'
          : 'WASD to steer; snow shoulders grip. SPACE then E cracks bell ice.',
      };
    },
  };
  return world;
}
