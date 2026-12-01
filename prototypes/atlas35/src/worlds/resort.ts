import { clamp, distance, type Marker, type Prop, type World } from '../types';

// Reversible atlas #4 vignette. Every asset is a local procedural primitive.
export function createResort(): World {
  const waterline = 0.45;
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const ground = (x: number, z: number) => {
    const shore = clamp((z + 1) / 10, 0, 1);
    return -4.2 + 6.2 * smooth(shore) + (1 - shore) * 0.24 * Math.sin(x * 0.34) * Math.cos(z * 0.27);
  };
  const props: Prop[] = [];
  function prop(id: string, shape: Prop['shape'], x: number, y: number, z: number,
    sx: number, sy: number, sz: number, color: string, extra: Partial<Prop> = {}) {
    const value: Prop = { id, shape, x, y, z, sx, sy, sz, color, ...extra };
    props.push(value);
    return value;
  }
  prop('lagoon-water', 'box', 0, waterline, -7, 34, 0.08, 22, '#5dc9cd', { opacity: 0.24 });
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
  const world: World = {
    id: 4,
    title: 'Dead Sea Resort',
    subtitle: 'The sun has sunk. So have room rates.',
    description: 'Walk beneath the lagoon, raise three lost sun lenses with Heart On, then bring daylight back to an undead holiday.',
    skill: 'Heart On: buoyant salvage',
    skillHint: 'E / X near a seabed lens: raise it and yourself. Touch it at the surface.',
    traversal: 'Seabed rolling, buoyant ascent, shore ramp',
    goal: 'Surface with 3 sun lenses, then F at the lighthouse console.',
    palette: { sky: '#b7dfdd', ground: '#e8d5ad', accent: '#ffbd63', fog: '#b1d9d6' },
    bounds: { minX: -17, maxX: 17, minZ: -18, maxZ: 16 },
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
      if (input.skill && cooldown === 0 && !installed) {
        cooldown = 0.65;
        if (p.y < waterline + 0.45) {
          floatTime = 3.4;
          game.skillTime = 3.4;
          const target = lenses.find(lens => !lens.collected && !lens.lifting && distance(p, lens.x, lens.z) < 2.8 && Math.abs(p.y + 0.7 - lens.y) < 2.2);
          if (target) {
            target.lifting = true;
            target.ring.color = '#f8a5cd';
            game.say(`${target.name} released. Rise with it and touch the floating light.`, 4);
          } else {
            game.say('Buoyancy borrowed. E on the seabed beside an anchored lens releases it.', 3);
          }
          game.cue++;
        } else {
          game.say('Heart On needs water here. Find the three gold rings on the seabed.', 3);
        }
      }
      if (floatTime > 0 && !installed) {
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
      if (input.interact && distance(p, -9, 8.2) < 3 && p.y > 0) {
        game.say('Hermit hotelier: "I moved into a hotel. Same shell, worse deposit. Fix the sun and I can charge for sea views again."', 7);
      } else if (input.interact && distance(p, 0, 10) < 3 && p.y > 0.6) {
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
      return {
        objective: installed ? 'Daylight restored. Compare another destination or restart.' : count() === 3 ? 'Return up the shore ramp. F at the lighthouse console.' : 'Raise the three sun lenses from the lagoon.',
        progress: `${count()}/3 lenses${floatTime > 0 ? ` | buoyant ${floatTime.toFixed(1)}s` : p.y < waterline ? ' | seabed mode' : ' | shore mode'}`,
        hint: installed ? 'The sun is back, and so are the sunscreen surcharges.' : nearby ? nearby.lifting ? 'Touch the floating lens at the surface. E renews your buoyancy.' : 'E beside this gold ring, then rise with the lens.' : count() === 3 ? 'The console is on the beach, just in front of the lighthouse.' : `Next: ${remaining?.name}. Roll down the beach; no oxygen limit.`,
      };
    },
  };
  return world;
}
