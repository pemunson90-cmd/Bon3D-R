import { clamp, distance, type Marker, type Prop, type World } from '../types';

// Reversible atlas #4 vignette. Every asset is a local procedural primitive.
export function createResort(): World {
  const waterline = 0.45;
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const ground = (x: number, z: number) => {
    const shore = clamp((z + 1) / 10, 0, 1);
    const original = -4.2 + 6.2 * smooth(shore) + (1 - shore) * 0.24 * Math.sin(x * 0.34) * Math.cos(z * 0.27);
    // The old lagoon remains exact at x >= -17. The western shelf rises into
    // a continuous promenade, then descends north into the new drowned cove.
    const cliff = 7.2 * smooth(clamp((-x - 17) / 9, 0, 1)) * smooth(clamp((z + 24) / 22, 0, 1));
    return original + cliff;
  };
  const props: Prop[] = [];
  function prop(id: string, shape: Prop['shape'], x: number, y: number, z: number,
    sx: number, sy: number, sz: number, color: string, extra: Partial<Prop> = {}) {
    const value: Prop = { id, shape, x, y, z, sx, sy, sz, color, ...extra };
    props.push(value);
    return value;
  }
  prop('lagoon-water', 'box', 0, waterline, -7, 34, 0.08, 22, '#5dc9cd', { opacity: 0.24 });
  prop('cove-water', 'box', -26, waterline, -13, 18, 0.08, 34, '#61bfc5', { opacity: 0.24 });
  prop('north-channel-water', 'box', 0, waterline, -24, 34, 0.08, 12, '#6dcace', { opacity: 0.24 });
  for (let i = 0; i < 15; i++) {
    const x = -15 + i * 2.1;
    const z = 6.6 + Math.sin(i * 0.65) * 0.7;
    prop(`boardwalk-${i}`, 'box', x, ground(x, z) + 0.07, z, 1.9, 0.12, 2, '#b78660', { rotation: Math.sin(i * 0.65) * 0.1 });
  }
  for (let i = 0; i < 24; i++) {
    const x = -15 + ((i * 11) % 30);
    const z = -16 + ((i * 7) % 15);
    if (Math.abs(x) < 2 || Math.abs(x + 8) < 1.8 || Math.abs(x - 8) < 1.8) continue;
    const y = ground(x, z);
    prop(`coral-${i}`, 'cone', x, y + 0.65, z, 1.1, 1.3, 1.1, i % 2 ? '#f48fa0' : '#876da8');
    prop(`coral-arm-${i}`, 'sphere', x + 0.42, y + 0.65, z, 0.55, 0.4, 0.55, '#f4b5aa');
  }
  for (let i = 0; i < 8; i++) {
    const x = i % 2 ? 14 : -14;
    const z = 8 + Math.floor(i / 2) * 2.1;
    const y = ground(x, z);
    prop(`palm-trunk-${i}`, 'cylinder', x, y + 2.2, z, 0.32, 4.4, 0.32, '#a77958', { rz: (i % 2 ? 1 : -1) * 0.15 });
    for (let k = 0; k < 3; k++) {
      prop(`palm-leaf-${i}-${k}`, 'sphere', x, y + 4.3, z, 4.6, 0.25, 0.8, '#527b69', { rotation: k * Math.PI / 3 });
    }
  }
  const lighthouseY = ground(0, 13);
  prop('lighthouse-base', 'cylinder', 0, lighthouseY + 3.7, 13, 3.6, 7.4, 3.6, '#f5e6cb');
  for (let i = 0; i < 3; i++) prop(`lighthouse-band-${i}`, 'cylinder', 0, lighthouseY + 1.6 + i * 2, 13, 3.67, 0.6, 3.67, '#ce7765');
  prop('lighthouse-cap', 'cone', 0, lighthouseY + 8.3, 13, 4.5, 1.7, 4.5, '#527587');
  const lamp = prop('lighthouse-lamp', 'sphere', 0, lighthouseY + 7.2, 12.8, 2.1, 1.5, 2.1, '#788c90');
  const sun = prop('restored-sun', 'sphere', 0, 16.8, 10.4, 3.1, 3.1, 3.1, '#ffe291', { visible: false, glow: true });
  const sunRing = prop('restored-sun-ring', 'torus', 0, 16.8, 10.4, 4.5, 4.5, 0.4, '#ffbd63', { visible: false, glow: true });
  prop('lighthouse-console', 'box', 0, lighthouseY + 0.55, 10, 1.5, 1.1, 0.8, '#567682');
  const consoleLenses = [-0.45, 0, 0.45].map((x, i) => prop(`console-lens-${i}`, 'sphere', x, lighthouseY + 1.14, 9.95, 0.3, 0.3, 0.3, '#697c83'));
  prop('crab-hotel', 'box', -10.5, 4.2, 11.5, 6.3, 4.3, 4.5, '#f0c7ad');
  prop('crab-hotel-roof', 'cone', -10.5, 7.2, 11.5, 7.8, 2.3, 6, '#638c86');
  for (let i = 0; i < 3; i++) prop(`hotel-window-${i}`, 'box', -12.2 + i * 1.7, 4.7, 9.23, 0.8, 1.2, 0.08, '#b3e3df');
  prop('hermit-shell', 'sphere', -9, 2.8, 8.2, 1.6, 1.3, 1.4, '#bd8da8');
  prop('hermit-face', 'sphere', -9, 2.55, 7.5, 1.15, 0.6, 0.7, '#dc8977');
  for (const sign of [-1, 1]) {
    prop(`hermit-eye-${sign}`, 'sphere', -9 + sign * 0.3, 3.08, 7.48, 0.15, 0.3, 0.15, '#273e49');
    prop(`hermit-claw-${sign}`, 'sphere', -9 + sign * 0.8, 2.5, 7.5, 0.48, 0.36, 0.6, '#eaa18b');
  }
  // A wreck forms the lagoon silhouette without making the swim route a maze.
  prop('wreck-hull', 'box', 12, ground(12, -12) + 1, -12, 5.2, 1.7, 8, '#776a63', { rotation: -0.35, rz: 0.16 });
  prop('wreck-mast', 'cylinder', 12, -0.1, -12, 0.28, 8.5, 0.28, '#918171', { rz: 0.15 });
  prop('wreck-sail', 'box', 11.5, 1.5, -12, 3.2, 2.4, 0.08, '#d2ceb9', { rotation: -0.35 });
  const lenses = [
    { name: 'Reef lens', x: -8, z: -6 },
    { name: 'Deep lens', x: 0, z: -13 },
    { name: 'Wreck lens', x: 8, z: -7 },
  ].map((site, i) => {
    const y = ground(site.x, site.z) + 0.65;
    prop(`salvage-plinth-${i}`, 'cylinder', site.x, ground(site.x, site.z) + 0.15, site.z, 2.5, 0.3, 2.5, '#738f91');
    const ring = prop(`salvage-ring-${i}`, 'torus', site.x, y, site.z, 2.3, 2.3, 0.25, '#f4c76e', { rx: Math.PI / 2 });
    const orb = prop(`sun-lens-${i}`, 'sphere', site.x, y, site.z, 0.95, 0.95, 0.95, '#ffd67c', { glow: true });
    return { ...site, y, lifting: false, collected: false, orb, ring };
  });
  const lift = prop('buoyant-column', 'cylinder', 0, -1, 0, 3.8, 5.8, 3.8, '#f8a5cd', { opacity: 0.16, visible: false });
  const bubbles = Array.from({ length: 6 }, (_, i) => prop(`lift-bubble-${i}`, 'sphere', 0, 0, 0, 0.16, 0.16, 0.16, '#f4fcdd', { visible: false, glow: true }));
  let floatTime = 0;
  let cooldown = 0;
  let installed = false;
  let introduced = false;
  const count = () => lenses.filter(lens => lens.collected).length;
  const markers: Marker[] = [
    { id: 'resort-lighthouse', x: 0, y: 4.3, z: 10, text: 'SUN KEEPER  |  F to install', color: '#ffe291' },
    { id: 'resort-hermit', x: -9, y: 4.5, z: 8.2, text: 'Hermit hotelier  |  F', color: '#f5c7d3' },
    ...lenses.map((lens, i) => ({ id: `resort-lens-${i}`, x: lens.x, y: lens.y + 1.4, z: lens.z, text: `${i + 1}. ${lens.name}  |  E to lift`, color: '#ffe291', visible: true })),
  ];

  // West promenade: a climb, sea-facing overlook, long descent and low return
  // channel reconnect to the original lagoon. Planks mark terrain, not bridges.
  const westRoute = [
    { x: -16, z: 7 }, { x: -19, z: 9 }, { x: -25, z: 10 },
    { x: -30, z: 3 }, { x: -29, z: -8 }, { x: -27, z: -16 },
    { x: -27, z: -23 }, { x: -19, z: -25 }, { x: -12, z: -24 }, { x: -5, z: -20 },
  ];
  for (let section = 0; section < westRoute.length - 1; section++) {
    const a = westRoute[section], b = westRoute[section + 1];
    const length = distance(a, b.x, b.z), steps = Math.ceil(length / 1.2);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      const y = ground(x, z), underwater = y < waterline;
      prop(`west-trail-${section}-${j}`, 'box', x, y + 0.05, z, 1.6, 0.06, 0.5,
        underwater ? '#c3bd91' : '#d7af76', { rotation: Math.atan2(b.x - a.x, b.z - a.z) });
      if (j % 3 === 0) {
        prop(`west-post-${section}-${j}`, 'cylinder', x - 1.3, y + 0.65, z, 0.13, 1.3, 0.13, '#486d78');
        prop(`west-light-${section}-${j}`, 'sphere', x - 1.3, y + 1.35, z, 0.26, 0.26, 0.26, underwater ? '#acdcd4' : '#ffe2a5', { glow: true });
      }
    }
  }
  const clerkX = -26, clerkZ = 9, clerkY = ground(clerkX, clerkZ);
  prop('lookout-platform-rim', 'torus', clerkX, clerkY + 0.09, clerkZ, 5.6, 5.6, 0.12, '#e3cfa8', { rx: Math.PI / 2 });
  prop('lookout-desk', 'box', clerkX - 1.3, clerkY + 0.7, clerkZ, 1.9, 1.4, 0.7, '#789494');
  prop('lookout-ghost', 'sphere', clerkX - 1.4, clerkY + 1.75, clerkZ + 0.4, 1.3, 1.7, 1.1, '#dce8de', { opacity: 0.8 });
  for (const sign of [-1, 1]) prop(`lookout-eye-${sign}`, 'sphere', clerkX - 1.4 + sign * 0.2, clerkY + 2, clerkZ - 0.11, 0.16, 0.2, 0.1, '#365565');
  prop('lookout-parasol-pole', 'cylinder', clerkX + 1.8, clerkY + 1.8, clerkZ + 1.8, 0.12, 3.6, 0.12, '#697f84');
  prop('lookout-parasol', 'cone', clerkX + 1.8, clerkY + 3.6, clerkZ + 1.8, 4.5, 1, 4.5, '#e5a890');
  const leasePlaque = prop('lease-plaque', 'box', -10.5, 3.8, 9.14, 2.5, 0.9, 0.09, '#ffe0a1', { visible: false, glow: true });
  const balconyLight = prop('lease-balcony-light', 'sphere', -12.2, 4.7, 9.13, 0.35, 0.35, 0.15, '#ffe0a1', { visible: false, glow: true });
  const guestProps: Prop[] = [];
  for (let i = 0; i < 3; i++) {
    const x = -14 + i * 1.5, z = 6.2, y = ground(x, z);
    prop(`guest-chair-${i}`, 'box', x, y + 0.35, z, 0.9, 0.55, 1.2, '#9aabb0');
    guestProps.push(prop(`lease-guest-${i}`, 'sphere', x, y + 1, z, 0.85, 1.4, 0.8, i % 2 ? '#d6bde1' : '#b6ded6', { visible: false, opacity: 0.8 }));
  }
  // A cracked shell arch is only scenery; its central gap is an open terrain path.
  for (const sign of [-1, 1]) {
    const x = -27 + sign * 4;
    prop(`cove-shell-foot-${sign}`, 'sphere', x, ground(x, -19) + 2, -19, 3.4, 5.5, 3, '#b1b5a4');
    prop(`cove-shell-arch-${sign}`, 'box', -27 + sign * 2.2, ground(-27, -19) + 4.8, -19, 5, 1.3, 2.2, '#d5cfb1', { rz: sign * 0.28 });
  }
  for (let i = 0; i < 9; i++) {
    const x = -32 + i * 1.9, z = -27 + Math.sin(i) * 1.3, y = ground(x, z);
    prop(`cove-fan-${i}`, 'cone', x, y + 0.8, z, 1.6, 1.6, 0.3, i % 2 ? '#b594ba' : '#c4c5a1', { rz: Math.sin(i) * 0.25 });
  }
  for (let i = 0; i < 7; i++) {
    const x = -32.5, z = 12 - i * 4.4, y = ground(x, z);
    prop(`west-sea-stack-${i}`, 'cone', x, y + 1.7, z, 3.5, 5.5 + i % 2, 3.7, '#8dafa7');
    prop(`west-stack-cap-${i}`, 'sphere', x, y + 4.4, z, 2.8, 0.7, 2.5, '#d1d7b3');
  }
  const crateX = -27, crateZ = -23;
  let crateY = ground(crateX, crateZ) + 0.65;
  const postboxY = ground(crateX - 2.7, crateZ + 0.5);
  prop('drowned-postbox-post', 'cylinder', crateX - 2.7, postboxY + 0.6, crateZ + 0.5, 0.17, 1.2, 0.17, '#637e80');
  prop('drowned-postbox', 'box', crateX - 2.7, postboxY + 1.35, crateZ + 0.5, 1.2, 0.85, 0.75, '#b8797b', { rz: 0.12 });
  prop('drowned-postbox-slot', 'box', crateX - 2.7, postboxY + 1.45, crateZ + 0.1, 0.7, 0.12, 0.03, '#344e60');
  const crate = prop('lease-crate', 'box', crateX, crateY, crateZ, 1.25, 0.85, 0.95, '#b77766');
  const crateBand = prop('lease-crate-band', 'box', crateX, crateY + 0.02, crateZ, 1.3, 0.16, 1.02, '#ffe0a1');
  const crateSeal = prop('lease-crate-seal', 'sphere', crateX, crateY + 0.55, crateZ, 0.42, 0.42, 0.42, '#f5a4c0', { glow: true });
  const crateRing = prop('lease-crate-ring', 'torus', crateX, ground(crateX, crateZ) + 0.2, crateZ, 3.2, 3.2, 0.16, '#f1b3ce', { rx: Math.PI / 2 });
  let requestHeard = false, crateLifting = false, leaseCarried = false;
  let leaseDelivered: 'hotel' | 'guests' | null = null;
  let lookoutHeard = false, coveSeen = false;
  const trailMarker: Marker = { id: 'west-trail-sign', x: -17, y: ground(-17, 7) + 2.2, z: 7, text: 'WEST PROMENADE / OPTIONAL COVE LOOP', color: '#f0c7ad' };
  const lookoutMarker: Marker = { id: 'lookout-clerk-label', x: clerkX, y: clerkY + 3.5, z: clerkZ, text: 'LOOKOUT CLERK / F', color: '#dce8de' };
  const leaseMarker: Marker = { id: 'lease-crate-label', x: crateX, y: crateY + 2, z: crateZ, text: 'DROWNED LEASE / E TO LIFT', color: '#f5b4d1' };
  markers.push(trailMarker, lookoutMarker, leaseMarker);

  const atGround = (p: { x: number; y: number; z: number }, x: number, z: number, radius: number) => distance(p, x, z) < radius && Math.abs(p.y - ground(x, z)) < 1.8;
  const deliverLease = (game: Parameters<World['update']>[0], recipient: 'hotel' | 'guests') => {
    leaseDelivered = recipient; leaseCarried = false;
    crate.visible = crateBand.visible = crateSeal.visible = false;
    leasePlaque.visible = true;
    leasePlaque.color = recipient === 'hotel' ? '#ffe0a1' : '#a7e0d1';
    balconyLight.visible = recipient === 'hotel';
    guestProps.forEach(guest => { guest.visible = recipient === 'guests'; });
    markers[1].text = recipient === 'hotel' ? 'FIXED RENT / F TO TALK' : 'GUEST CO-OP / F TO TALK';
    lookoutMarker.text = 'LEASE FILED / F';
    leaseMarker.visible = false;
    game.say(recipient === 'hotel'
      ? 'Hermit: "A fixed lease! Finally, a shell I can afford to stay in." A warm room is reserved for your next collapse.'
      : 'Clerk: "Filed as shared lodging. Three ghosts now have an address to haunt." The guest co-op opens its beach chairs.', 8);
  };
  const world: World = {
    id: 4,
    title: 'Dead Sea Resort',
    subtitle: 'The sun has sunk. So have room rates.',
    description: 'Restore the sun, then climb the western promenade and dive through a shell arch to recover a disputed hotel lease.',
    skill: 'Heart On: buoyant salvage',
    skillHint: 'E / X near a seabed lens: raise it and yourself. Touch it at the surface.',
    traversal: 'Seabed rolling, buoyant ascent, west cliff and cove loop',
    goal: 'Surface with 3 sun lenses, then F at the lighthouse console.',
    palette: { sky: '#b7dfdd', ground: '#e8d5ad', accent: '#ffbd63', fog: '#b1d9d6' },
    bounds: { minX: -35, maxX: 17, minZ: -30, maxZ: 18 },
    spawn: { x: 0, z: 8, form: 'torso' },
    props,
    markers,
    blockers: [
      { x: 0, z: 13, sx: 3.6, sz: 3.6, y: 2, height: 8 },
      { x: -10.5, z: 11.5, sx: 6.3, sz: 4.5, y: 2, height: 5.5 },
      { x: 12, z: -12, sx: 4, sz: 6, y: -4.2, height: 1.7 },
    ],
    ground,
    groundColor(x, z) {
      const height = ground(x, z);
      if (x < -18 && height > 1.5) return '#c2c9a3';
      if (x < -20 && z < -17) return '#759e9e';
      if (height < -3.4) return '#79a6a0';
      if (height < waterline) return '#b6c7ac';
      return '#e8d5ad';
    },
    motion(game) {
      if (game.player.y < waterline + 0.3) {
        return { speed: game.player.form === 'torso' ? 5.6 : 4.1, acceleration: 10, drag: 5, gravity: floatTime > 0 ? 0.5 : 6, jump: 4.5, slope: 0 };
      }
      return { slope: 0 };
    },
    update(game, input, dt) {
      const p = game.player;
      cooldown = Math.max(0, cooldown - dt);
      floatTime = Math.max(0, floatTime - dt);
      if (!introduced) {
        introduced = true;
        game.say('The artificial sun fell into the lagoon. Roll down the beach. E beside a gold lens raises both of you.', 7);
      }
      if (input.skill && cooldown === 0) {
        cooldown = 0.65;
        if (p.y < waterline + 0.45) {
          floatTime = 3.4;
          game.skillTime = 3.4;
          const target = lenses.find(lens => !lens.collected && !lens.lifting && distance(p, lens.x, lens.z) < 2.8 && Math.abs(p.y + 0.7 - lens.y) < 2.2);
          if (target) {
            target.lifting = true;
            target.ring.color = '#f8a5cd';
            game.say(`${target.name} released. Rise with it and touch the floating light.`, 4);
          } else if (!leaseCarried && !leaseDelivered && !crateLifting && distance(p, crateX, crateZ) < 2.8 && Math.abs(p.y + 0.7 - crateY) < 1.8) {
            crateLifting = true;
            crateRing.color = '#a9e1ce';
            leaseMarker.text = 'LEASE RELEASED / TOUCH AT SURFACE';
            game.say('The lease is free of its anchor. Rise with the red crate and touch it at the surface.', 5);
          } else {
            game.say('Buoyancy borrowed. E beside a seabed lens or the red lease crate releases its anchor.', 3);
          }
          game.cue++;
        } else {
          game.say('Heart On needs water here. Gold rings mark sun lenses; the pink cove ring marks the lease crate.', 3);
        }
      }
      if (floatTime > 0) {
        if (p.y < waterline + 0.2) {
          p.vy = Math.max(p.vy, 2.8);
          p.grounded = false;
        } else if (p.y < waterline + 0.9) {
          p.vy = Math.max(p.vy, 0.4);
        }
      }
      lift.visible = floatTime > 0 && p.y < waterline + 1;
      lift.x = p.x;
      lift.z = p.z;
      lift.y = (ground(p.x, p.z) + waterline) / 2;
      lift.sy = Math.max(0.4, waterline - ground(p.x, p.z));
      bubbles.forEach((bubble, i) => {
        bubble.visible = lift.visible;
        bubble.x = p.x + Math.cos(game.elapsed * 2.5 + i) * 0.9;
        bubble.z = p.z + Math.sin(game.elapsed * 2.5 + i) * 0.9;
        bubble.y = ground(p.x, p.z) + ((game.elapsed * 2.4 + i * 0.8) % Math.max(0.6, lift.sy));
      });
      lenses.forEach((lens, i) => {
        if (lens.collected) return;
        if (lens.lifting) lens.y = Math.min(waterline + 0.8, lens.y + dt * 2.1);
        lens.orb.y = lens.y + Math.sin(game.elapsed * 2 + i) * 0.07;
        lens.orb.rotation = game.elapsed;
        markers[i + 2].y = lens.y + 1.4;
        if (lens.lifting) markers[i + 2].text = `${i + 1}. ${lens.name}  |  touch at surface`;
        if (lens.lifting && lens.y >= waterline + 0.75 && p.y >= waterline - 0.3 && distance(p, lens.x, lens.z) < 2.2 && Math.abs(p.y + 0.65 - lens.y) < 1.7) {
          lens.collected = true;
          lens.orb.visible = false;
          lens.ring.color = '#8acdb5';
          markers[i + 2].visible = false;
          consoleLenses[i].color = '#ffd67c';
          consoleLenses[i].glow = true;
          game.cue++;
          game.say(count() === 3 ? 'Three lenses safe. Follow the shore ramp back to the lighthouse. F installs the sun.' : `${count()}/3 sun lenses. Sink toward the next gold ring, then E to raise it.`, 5);
        }
      });
      if (!coveSeen && distance(p, crateX, crateZ) < 7 && Math.abs(p.y - ground(crateX, crateZ)) < 3) {
        coveSeen = true;
        game.say('A drowned postbox reads: PROPERTY RIGHTS DO NOT FLOAT. The red lease crate is still chained to the shell floor.', 7);
      }
      if (crateLifting && !leaseCarried && !leaseDelivered) {
        crateY = Math.min(waterline + 0.8, crateY + dt * 2.1);
        crate.y = crateY;
        crateBand.y = crateY + 0.02;
        crateSeal.y = crateY + 0.55;
        leaseMarker.y = crateY + 2;
        if (crateY >= waterline + 0.75 && p.y >= waterline - 0.3 && distance(p, crateX, crateZ) < 2.2 && Math.abs(p.y + 0.65 - crateY) < 1.7) {
          leaseCarried = true;
          leaseMarker.visible = false;
          markers[1].text = 'F: FILE A FIXED HOTEL LEASE';
          lookoutMarker.text = 'F: FILE A GUEST CO-OP LEASE';
          game.say('Lease recovered. Choose its filing: F at the hotelier for a fixed private lease, or F at the clifftop clerk for a guest co-op.', 9);
        }
      }
      if (leaseCarried) {
        crate.x = crateBand.x = crateSeal.x = p.x - Math.sin(p.yaw) * 0.65;
        crate.z = crateBand.z = crateSeal.z = p.z - Math.cos(p.yaw) * 0.65;
        crate.y = p.y + 0.8;
        crateBand.y = crate.y + 0.02;
        crateSeal.y = crate.y + 0.55;
        crate.rotation = crateBand.rotation = p.yaw;
      }
      if (input.interact && atGround(p, -9, 8.2, 3)) {
        if (leaseCarried) deliverLease(game, 'hotel');
        else if (leaseDelivered === 'hotel') game.say('Hermit: "Fixed rent. In this economy, that is the most supernatural thing here." Your room light stays on.', 7);
        else if (leaseDelivered === 'guests') game.say('Hermit: "A co-op? Fine. Three tenants, three deposits. I can work with democracy." The beach chairs are occupied at last.', 7);
        else if (!requestHeard) {
          requestHeard = true;
          game.say('Hermit: "My lease sank in the west cove. Take the cliff promenade, down through the shell arch, then lift the red crate. Bring it to me, or ask the lookout clerk who else is on it."', 10);
          markers[1].text = 'LEASE REQUEST / WEST COVE';
        } else game.say('Hermit: "Pink ring, red crate. Heart On lifts the paperwork. Take the low channel home if your knees object to the cliff."', 7);
      } else if (input.interact && atGround(p, clerkX, clerkZ, 3.2)) {
        if (leaseCarried) deliverLease(game, 'guests');
        else if (leaseDelivered) game.say(leaseDelivered === 'guests' ? 'Clerk: "Three ghosts, one address. The hauntowners association begins Tuesday."' : 'Clerk: "A fixed private lease. At least one resident can stop moving every full moon."', 7);
        else if (!lookoutHeard) {
          lookoutHeard = true;
          game.say('Lookout clerk: "That red crate lists the guests too. Recover it from the north cove, then choose: the hotelier can keep a fixed private lease, or I can register guest ownership."', 10);
        } else game.say('Clerk: "The trail curls down to the shell arch. The seabed channel returns to the lagoon. We call it a circular because no one reads it."', 7);
      } else if (input.interact && atGround(p, crateX, crateZ, 3) && !crateLifting && !leaseCarried && !leaseDelivered) {
        game.say('The red crate is anchored. Heart On can lift it; reading the fine print cannot.', 4);
      } else if (input.interact && atGround(p, 0, 10, 3)) {
        if (count() === 3 && !installed) {
          installed = true;
          lamp.color = '#ffe291';
          lamp.glow = true;
          sun.visible = true;
          sunRing.visible = true;
          markers[0].text = 'DAYLIGHT RESTORED';
          game.finish('Sun restored. The vampires have filed a complaint. Dead Sea Resort complete.');
        } else if (!installed) {
          game.say(`Sun Keeper: ${count()}/3 lenses installed in the tray. Raise all three from the seabed before restarting the sun.`, 5);
        }
      }
      sunRing.rotation = game.elapsed * 0.16;
    },
    hud(game) {
      const remaining = lenses.find(lens => !lens.collected);
      const p = game.player;
      const nearby = lenses.find(lens => !lens.collected && distance(p, lens.x, lens.z) < 3);
      const onWestLoop = p.x < -17 || p.z < -19;
      return {
        objective: installed ? 'Daylight restored. The west promenade and cove remain open.' : count() === 3 ? 'Return up the shore ramp. F at the lighthouse console.' : 'Raise the three sun lenses from the lagoon.',
        progress: `${count()}/3 lenses${floatTime > 0 ? ` | buoyant ${floatTime.toFixed(1)}s` : p.y < waterline ? ' | seabed mode' : ' | shore mode'}`,
        hint: leaseCarried ? 'Carrying the lease. F hotelier: fixed rent. F lookout clerk: guest co-op.'
          : onWestLoop && !leaseDelivered ? crateLifting ? 'Touch the red crate at the surface. E renews buoyancy.' : 'Follow the west trail through the shell arch. E at the pink seabed ring lifts the lease.'
          : installed ? leaseDelivered ? 'The sun and lease are settled. Revisit either resident for the result, or try another destination.' : 'F at the hotelier starts the optional west-cove request. The sun is back; paperwork remains.'
          : nearby ? nearby.lifting ? 'Touch the floating lens at the surface. E renews your buoyancy.' : 'E beside this gold ring, then rise with the lens.'
          : count() === 3 ? 'The console is on the beach, just in front of the lighthouse.' : `Next: ${remaining?.name}. Roll down the beach; no oxygen limit.`,
      };
    },
    optionalGoals() {
      return [{
        id: 'resort-lease', title: "A room of one's own",
        description: 'Take the west cliff and cove loop. Raise the red lease crate, then choose fixed hotel rent or a guest co-op.',
        progress: leaseDelivered === 'hotel' ? 'Complete: fixed hotel lease; room light restored'
          : leaseDelivered === 'guests' ? 'Complete: guest co-op; three beach chairs occupied'
          : leaseCarried ? 'Lease carried: choose hotelier or lookout clerk'
          : crateLifting ? 'Lease floating: touch it at the surface'
          : requestHeard || lookoutHeard ? 'Recover the anchored red crate in the west cove'
          : 'Optional: F at hotelier or lookout clerk; pink ring marks the cove crate',
        complete: leaseDelivered !== null,
      }];
    },
  };
  return world;
}
