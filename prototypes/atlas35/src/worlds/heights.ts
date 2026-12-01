import { clamp, distance } from '../types';
import type { GameState, Marker, Prop, World } from '../types';

// Atlas 5 candidate: every walkable surface comes from this same heightfield.
export function createHeights(): World {
  const ground = (x: number, z: number) => {
    const descent = 10 - clamp(z + 20, 0, 40) * 0.25;
    const bank = Math.max(0, Math.abs(x) - 6) * 0.08;
    const west = clamp((-x - 17) / 7, 0, 1);
    const shelf = west * (1.8 + Math.sin((z + 13) * 0.12) * 0.55);
    return descent + bank + shelf;
  };
  const onIce = (x: number, z: number) => z > -17 && z < 16 && Math.abs(x - Math.sin(z * 0.12) * 1.5) < 6;
  const shelfRoute = [[-12, -20], [-28, -18], [-36, -3], [-32, 10], [-23, 16], [-17, 15], [-11, 16.3]];
  const distanceToShelf = (x: number, z: number) => {
    let closest = Infinity;
    for (let i = 1; i < shelfRoute.length; i++) {
      const [ax, az] = shelfRoute[i - 1], [bx, bz] = shelfRoute[i];
      const dx = bx - ax, dz = bz - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      closest = Math.min(closest, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return closest;
  };
  const onWestIce = (x: number, z: number) => x < -18 && z > -23 && z < 21 && distanceToShelf(x, z) > 3;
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
      const x = side < 0 ? -47 - (i % 2) * 3 : 19 + (i % 2) * 3;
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
  markers.push({ id: 'lodge-label', x: lodgeX, y: lodgeY + 5.4, z: lodgeZ - 1, text: 'LAST RESORT LODGE / RETURN 3 BELLS', color: '#ffcc84' });
  markers.push({ id: 'start-label', x: 0, y: ground(0, -20) + 3, z: -20, text: 'ICE RUN / TAB TO SKI / JUMP THEN E TO STAMP', color: '#f1ddff' });

  // A second continuous route wraps the western thermal shelf and rejoins the lodge.
  // Its terrain is physical; scattered crystals and distant ridges frame the open path.
  const porter = { x: -23, z: 16 };
  const porterY = ground(porter.x, porter.z);
  add('porter-coat', 'cylinder', porter.x, porterY + 0.85, porter.z, 0.95, 1.7, 0.9, '#d17d6e');
  add('porter-head', 'sphere', porter.x, porterY + 1.95, porter.z, 0.72, 0.85, 0.7, '#c3dcde');
  add('porter-hat', 'cone', porter.x, porterY + 2.54, porter.z, 1, 0.7, 1, '#635479');
  for (const dx of [-0.16, 0.16]) add(`porter-eye-${dx}`, 'sphere', porter.x + dx, porterY + 2, porter.z + 0.34, 0.1, 0.1, 0.08, '#303e56');
  add('porter-scarf', 'torus', porter.x, porterY + 1.6, porter.z, 1, 1, 0.32, '#ffca6b', { rx: Math.PI / 2 });
  add('porter-sled', 'box', -26, ground(-26, 17) + 0.28, 17, 3.7, 0.35, 1.6, '#9e7964');
  for (const x of [-27.3, -24.7]) add(`sled-runner-${x}`, 'box', x, ground(x, 17) + 0.1, 17, 0.1, 0.1, 2.2, '#bddae7');
  const lunchLantern = add('porter-lunch-lantern', 'sphere', -23, porterY + 3.2, 16, 0.6, 0.75, 0.6, '#728898', { glow: false });
  markers.push({ id: 'porter-label', x: porter.x, y: porterY + 3.9, z: porter.z, text: 'PORTER RIME / F: HOT LUNCH, COLD FEET', color: '#ffd397' });
  markers.push({ id: 'shelf-entry', x: -17, y: ground(-17, -20) + 2.8, z: -20, text: 'THERMAL SHELF / OPTIONAL WEST LOOP', color: '#d5eec2' });
  markers.push({ id: 'shelf-return', x: -18, y: ground(-18, 15) + 2.8, z: 15, text: 'LODGE RETURN / EAST', color: '#d5eec2' });
  const vents = [
    { id: 'supply', title: 'Supply vent', x: -28, z: -18, opened: false },
    { id: 'grotto', title: 'Grotto vent', x: -36, z: -3, opened: false },
  ].map(v => {
    const y = ground(v.x, v.z);
    const tiltX = -Math.atan((ground(v.x, v.z + 0.1) - ground(v.x, v.z - 0.1)) / 0.2);
    const tiltZ = Math.atan((ground(v.x + 0.1, v.z) - ground(v.x - 0.1, v.z)) / 0.2);
    const cap = add(`vent-cap-${v.id}`, 'sphere', v.x, y + 0.26, v.z, 3.3, 0.65, 3.3, '#83c9e8', { opacity: 0.85 });
    const collar = add(`vent-collar-${v.id}`, 'torus', v.x, y + 0.12, v.z, 4.8, 4.8, 0.2, '#96d9eb', { rx: Math.PI / 2 });
    const warm = add(`vent-warm-${v.id}`, 'cylinder', v.x, y + 0.045, v.z, 7.5, 0.06, 7.5, '#dfa37c', { visible: false, rx: tiltX, rz: tiltZ });
    const steam = add(`vent-steam-${v.id}`, 'cylinder', v.x, y + 3.5, v.z, 2.5, 7, 2.5, '#eaf9dc', { opacity: 0.12, visible: false });
    const puffs = Array.from({ length: 4 }, (_, i) => add(`vent-puff-${v.id}-${i}`, 'sphere', v.x, y, v.z, 0.7, 0.6, 0.7, '#edf9e0', { opacity: 0.45, visible: false }));
    const marker: Marker = { id: `vent-marker-${v.id}`, x: v.x, y: y + 2.8, z: v.z, text: `${v.title}: JUMP THEN E`, color: '#d4edff' };
    markers.push(marker);
    return { ...v, y, cap, collar, warm, steam, puffs, marker };
  });
  const kettleHome = { x: -36, z: -3, y: ground(-36, -3) + 5.8 };
  const kettleBody = add('thermal-kettle', 'sphere', kettleHome.x, kettleHome.y, kettleHome.z, 1.05, 0.8, 1.05, '#f7c97b');
  const kettleLid = add('thermal-kettle-lid', 'cylinder', kettleHome.x, kettleHome.y + 0.4, kettleHome.z, 0.75, 0.1, 0.75, '#bd8563');
  const kettleHandle = add('thermal-kettle-handle', 'torus', kettleHome.x, kettleHome.y + 0.47, kettleHome.z, 0.9, 0.9, 0.18, '#536477');
  const kettleMarker: Marker = { id: 'kettle-marker', x: kettleHome.x, y: kettleHome.y + 1.5, z: kettleHome.z, text: 'KETTLE / OPEN BOTH VENTS', color: '#ffde9c' };
  markers.push(kettleMarker);
  let kettleCarried = false, lunchDelivered = false, porterMet = false;
  let grottoSeen = false;
  const openedCount = () => vents.filter(v => v.opened).length;
  // A steam observatory with an open front keeps the airborne pickup readable.
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * 0.2 + i * Math.PI * 1.25 / 7;
    const x = -36 + Math.cos(a) * 5, z = -3 + Math.sin(a) * 5;
    const y = ground(x, z);
    add(`thermal-crystal-${i}`, 'cone', x, y + 2.1, z, 1.6, 4.2 + (i % 3) * 0.7, 1.6, i % 2 ? '#8aadb9' : '#b0dcd5', { rz: Math.cos(a) * -0.15 });
    add(`thermal-crystal-tip-${i}`, 'cone', x, y + 3.6, z, 0.6, 1.2, 0.6, '#e7f5eb');
  }
  // Wayfinding posts trace the long route, not an imaginary passage through a mountain.
  for (let i = 1; i < shelfRoute.length; i++) {
    const [ax, az] = shelfRoute[i - 1], [bx, bz] = shelfRoute[i];
    const length = Math.hypot(bx - ax, bz - az), steps = Math.ceil(length / 4);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      for (const side of [-1, 1]) {
        const px = x + (bz - az) / length * 3.1 * side, pz = z - (bx - ax) / length * 3.1 * side;
        const py = ground(px, pz);
        add(`shelf-post-${i}-${j}-${side}`, 'cylinder', px, py + 0.5, pz, 0.11, 1, 0.11, '#755f78');
        add(`shelf-post-light-${i}-${j}-${side}`, 'sphere', px, py + 1.06, pz, 0.3, 0.24, 0.3, '#ccebc5', { glow: true });
      }
    }
  }
  for (const [x, z] of [[-40, -20], [-40, 12], [-29, 23], [-22, -25], [-37, 22]]) {
    const y = ground(x, z);
    add(`shelf-cairn-${x}-${z}`, 'sphere', x, y + 0.8, z, 2.8, 1.6, 2.6, '#8296af');
    add(`shelf-cairn-snow-${x}-${z}`, 'sphere', x, y + 1.3, z, 2.5, 0.6, 2.2, '#f1f7fb');
  }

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
    description: 'Free the frozen rescue bells, or follow the western thermal shelf to bring a stranded porter his airborne lunch.',
    skill: 'Heel Hammer',
    skillHint: 'Stand, jump, then E in the air. The landing cracks nearby bell ice and stops your slide.',
    traversal: 'Downhill skiing plus a long thermal shelf loop and steam ascent',
    goal: 'Crack and ring three rescue bells; return to Last Resort Lodge.',
    palette: { sky: '#a9bfda', fog: '#b8d4e5', ground: '#e0eaf4', accent: '#ffc77b' },
    bounds: { minX: -43, maxX: 17, minZ: -27, maxZ: 28 },
    spawn: { x: 0, z: -20, form: 'upright' }, props, markers,
    blockers: [{ x: lodgeX, z: lodgeZ, sx: 7, sz: 5, y: lodgeY, height: 3.4 }],
    ground,
    groundColor(x, z) {
      if (onWestIce(x, z)) return '#7d9ebc';
      if (x < -17 && distanceToShelf(x, z) < 3) return '#d7e5da';
      return onIce(x, z) ? '#83bdd8' : '#e0eaf4';
    },
    motion(game) {
      if (hammering) return { speed: 0, acceleration: 0, drag: 30, gravity: 34, slope: 0 };
      const p = game.player;
      const warm = vents.some(v => v.opened && distance(p, v.x, v.z) < 3.7);
      if (!warm && (onIce(p.x, p.z) || onWestIce(p.x, p.z))) return p.form === 'torso'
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
      if (input.skill) {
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
        for (const vent of vents) {
          if (!vent.opened && distance(p, vent.x, vent.z) < 2.4 && Math.abs(p.y - vent.y) < 1.1) {
            vent.opened = true;
            vent.cap.visible = false; vent.warm.visible = true; vent.steam.visible = true;
            vent.collar.color = '#ffd59b';
            vent.marker.text = `${vent.title}: STEAM LIFT`;
            vent.marker.color = '#ffddb0';
            game.say(openedCount() === 2 ? 'Both vents breathe. Ride the grotto steam to the golden kettle.' : 'Supply vent open. The next plume is around the western shelf.', 5);
            game.cue++; hit = true;
          }
        }
        if (!hit) game.say('Solid landing. Stamp inside a blue bell collar or thermal vent cap to crack it.', 3);
      }
      for (const vent of vents) {
        if (!vent.opened) continue;
        vent.puffs.forEach((puff, i) => {
          puff.visible = true;
          puff.y = vent.y + (game.elapsed * 2.2 + i * 1.65) % 7;
          puff.x = vent.x + Math.sin(game.elapsed + i * 1.7) * 0.5;
          puff.z = vent.z + Math.cos(game.elapsed + i * 1.7) * 0.5;
        });
        if (distance(p, vent.x, vent.z) < 1.9 && p.y < vent.y + 7.1 && p.y >= vent.y - 0.2 && !hammering) {
          p.vy = Math.max(p.vy, 5.2); p.grounded = false;
        }
      }
      if (!grottoSeen && distance(p, -36, -3) < 7) {
        grottoSeen = true;
        game.say('A kettle whistles above the grotto. Its tag reads: "Deliver to Rime. Do not leave in a warm place."', 6);
      }
      if (openedCount() === 2 && !kettleCarried && !lunchDelivered && distance(p, kettleHome.x, kettleHome.z) < 1.8 && Math.abs(p.y + 0.8 - kettleHome.y) < 1.2) {
        kettleCarried = true;
        kettleMarker.text = 'HOT LUNCH / RETURN TO PORTER RIME';
        game.say('Kettle caught. Carry it along the lower shelf to Porter Rime. F hands it over.', 6);
      }
      const kettleX = lunchDelivered ? porter.x + 0.9 : kettleCarried ? p.x - Math.cos(p.yaw) * 0.75 : kettleHome.x;
      const kettleZ = lunchDelivered ? porter.z - 0.2 : kettleCarried ? p.z + Math.sin(p.yaw) * 0.75 : kettleHome.z;
      const kettleY = lunchDelivered ? porterY + 0.8 : kettleCarried ? p.y + 0.9 : kettleHome.y + Math.sin(game.elapsed * 2) * 0.08;
      for (const part of [kettleBody, kettleLid, kettleHandle]) { part.x = kettleX; part.z = kettleZ; }
      kettleBody.y = kettleY; kettleLid.y = kettleY + 0.4; kettleHandle.y = kettleY + 0.47;
      kettleMarker.x = kettleX; kettleMarker.z = kettleZ; kettleMarker.y = kettleY + 1.5;
      if (lunchDelivered) kettleMarker.visible = false;
      const atPorter = distance(p, porter.x, porter.z) < 3 && p.grounded && Math.abs(p.y - porterY) < 1.4;
      if (input.interact && atPorter) {
        if (lunchDelivered) game.say('Rime: "The soup is alive. I am not. We have agreed to meet halfway."', 6);
        else if (kettleCarried) {
          lunchDelivered = true; kettleCarried = false;
          lunchLantern.color = '#ffd995'; lunchLantern.glow = true;
          game.say('Rime: "Hot lunch! Take the Thermal Service pin. Both steam lifts stay open for the trip home."', 7);
        } else {
          porterMet = true;
          game.say(openedCount() === 0 ? 'Rime: "My lunch went up. Crack both blue vent caps with Heel Hammer, ride the grotto steam and bring down my kettle."' : openedCount() === 1 ? 'Rime: "One vent is breathing. Open the other, then catch the kettle over the grotto. I am getting cold. Professionally."' : 'Rime: "The vents are open. Ride the grotto plume and touch my kettle in the air. I would fetch it, but I am on break."', 8);
        }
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
        objective: game.completed ? 'Lodge reopened. Explore the thermal shelf or compare another world.' : rungCount() === 3 ? 'Return to the lower lodge and press F.' : 'Free and ring the three frozen rescue bells.',
        progress: `${rungCount()} / 3 bells ringing`,
        hint: game.player.x < -18 ? lunchDelivered ? 'Thermal Service pin earned. Both vents remain usable; the lower shelf returns east to the lodge.' : kettleCarried ? 'Carry the gold kettle to Rime on the southeast shelf. F hands it over.' : 'Optional thermal route: open both vent caps, then ride the grotto plume to the kettle.'
          : game.completed ? 'West of the ice run: a larger thermal route and Porter Rime\'s optional lunch rescue.'
          : nearLodge ? 'F: speak to Marm and claim the warming lodge reward'
          : nearest ? nearest.cracked ? 'F: ring the exposed bell' : 'Stand with TAB if needed. Jump, then E inside the blue collar.'
          : game.player.form === 'torso' ? 'Ski downhill. TAB restores legs; SHIFT brakes on ice.'
          : 'WASD to steer; snow shoulders grip. SPACE then E cracks bell ice.',
      };
    },
    optionalGoals() {
      return [{
        id: 'heights-hot-lunch', title: 'Hot Lunch, Cold Feet',
        description: 'Follow the western thermal shelf, crack both vents, ride the grotto plume, catch the kettle and return it to Porter Rime.',
        progress: lunchDelivered ? 'Thermal Service pin earned' : kettleCarried ? 'Kettle carried: return to Rime' : `${openedCount()}/2 vents open${porterMet ? ' / Rime is waiting' : ' / find Rime on the lower shelf'}`,
        complete: lunchDelivered,
      }];
    },
  };
  return world;
}
