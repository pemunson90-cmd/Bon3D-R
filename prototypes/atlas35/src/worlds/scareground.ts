import { clamp, distance, type GameState, type Marker, type Prop, type World } from '../types';

// Atlas 3 candidate. All rides, characters and rules here are reversible prototype choices.
export function createScareground(): World {
  const props: Prop[] = [];
  const markers: Marker[] = [];
  const blockers: World['blockers'] = [];
  const add = (id: string, shape: Prop['shape'], x: number, y: number, z: number,
    sx: number, sy: number, sz: number, color: string, extra: Partial<Prop> = {}) => {
    const prop: Prop = { id, shape, x, y, z, sx, sy, sz, color, ...extra };
    props.push(prop);
    return prop;
  };
  const ground = (x: number, z: number) => {
    const bank = 1.9 * Math.exp(-((Math.abs(x) - 16) ** 2) / 25 - ((z - 4) ** 2) / 120);
    const backHill = 1.2 * Math.exp(-(x * x) / 100 - ((z + 17) ** 2) / 18);
    return bank + backHill + 0.09 * Math.sin(x * 0.28) * Math.sin(z * 0.26);
  };
  const lanes = [-8, 0, 8].map((x, index) => {
    const z = -5 + (index === 1 ? -2 : 0);
    const floor = ground(x, z);
    const body = add(`pin-${index}`, 'cylinder', x, floor + 0.8, z, 1.05, 1.6, 1.05, '#fff0ca');
    const head = add(`pin-head-${index}`, 'sphere', x, floor + 1.8, z, 1.0, 1.0, 1.0, '#fff5d6');
    add(`pin-eye-left-${index}`, 'sphere', x - 0.18, floor + 1.88, z + 0.45, 0.18, 0.2, 0.1, '#321b38');
    add(`pin-eye-right-${index}`, 'sphere', x + 0.18, floor + 1.88, z + 0.45, 0.18, 0.2, 0.1, '#321b38');
    add(`pin-collar-${index}`, 'cylinder', x, floor + 1.25, z, 1.09, 0.22, 1.09, '#eb5066');
    const ticket = add(`ticket-${index}`, 'box', x, floor + 0.9, z, 0.85, 0.55, 0.16, '#ffd871', { visible: false, glow: true });
    const marker: Marker = { id: `lane-${index}`, x, y: floor + 3, z, text: `${index + 1}. BOWL`, color: '#ffd871' };
    markers.push(marker);
    for (let strip = -10; strip <= 5; strip += 1) {
      add(`lane-${index}-${strip}`, 'box', x, ground(x, strip) + 0.018, strip,
        4.4, 0.035, 1.02, (strip + 10) % 2 ? '#be825b' : '#c78b61');
      for (const side of [-1, 1]) {
        add(`edge-${index}-${strip}-${side}`, 'box', x + side * 2.25, ground(x + side * 2.25, strip) + 0.07,
          strip, 0.12, 0.14, 0.95, '#f4ce8a');
      }
    }
    add(`launch-${index}`, 'cylinder', x, ground(x, 4) + 0.035, 4, 3.4, 0.06, 3.4, '#d74868');
    add(`launch-arrow-${index}`, 'cone', x, ground(x, 3.8) + 0.08, 3.8, 0.9, 0.2, 1.5, '#ffe1a3', { rx: -Math.PI / 2 });
    return { x, z, floor, body, head, ticket, marker, struck: false, collected: false, hitAt: 0 };
  });

  // The observation wheel is a compact landmark beside the lanes, not an enormous playable shell.
  const wheel = { x: -15, y: 7.5, z: -13 };
  add('wheel-rim', 'torus', wheel.x, wheel.y, wheel.z, 10.4, 10.4, 0.38, '#eb5678');
  add('wheel-hub', 'sphere', wheel.x, wheel.y, wheel.z, 1.1, 1.1, 0.8, '#ffd871', { glow: true });
  for (const sign of [-1, 1]) {
    add(`wheel-leg-${sign}`, 'cylinder', wheel.x + sign * 1.2, 3.8, wheel.z, 0.35, 7.6, 0.35, '#70c6c0', { rz: sign * -0.25 });
    blockers.push({ x: wheel.x + sign * 2, z: wheel.z, sx: 1.0, sz: 1.0, y: 0, height: 3 });
  }
  const cabins = Array.from({ length: 8 }, (_, i) => {
    const angle = i / 8 * Math.PI * 2;
    const cabin = add(`wheel-cabin-${i}`, 'box', 0, 0, wheel.z + 0.3, 1.25, 1.1, 1.1,
      i % 2 ? '#63c8c4' : '#f4ad5e');
    const spoke = add(`wheel-spoke-${i}`, 'cylinder', 0, 0, wheel.z, 0.10, 5.0, 0.1, '#dc9b91');
    return { angle, cabin, spoke };
  });
  // Shuttered carousel, a reminder that the local park needs a better attraction.
  add('carousel-base', 'cylinder', 14.3, ground(14.3, -13) + 0.3, -13, 7.4, 0.6, 7.4, '#5b354f');
  add('carousel-roof', 'cone', 14.3, 5.4, -13, 8.3, 3.0, 8.3, '#cf5678');
  add('carousel-finial', 'sphere', 14.3, 7.0, -13, 0.65, 0.65, 0.65, '#ffd871');
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const x = 14.3 + Math.sin(a) * 2.5, z = -13 + Math.cos(a) * 2.5;
    add(`carousel-column-${i}`, 'cylinder', x, 2.5, z, 0.15, 4.2, 0.15, '#ffd871');
    add(`carousel-ghost-${i}`, 'sphere', x, 2.0, z, 0.8, 1.2, 0.8, '#9cdcd4');
  }
  blockers.push({ x: 14.3, z: -13, sx: 7.4, sz: 7.4, y: 0, height: 6.8 });
  markers.push({ id: 'carousel-sign', x: 14.3, y: 6.7, z: -13, text: 'TOO SAFE. CLOSED.', color: '#f2a7bc' });

  // Prize counter and the living ringmaster. The player remains silent and headless.
  add('booth-body', 'box', 0, 1.1, 18.6, 7.2, 2.2, 2.0, '#593f62');
  add('booth-counter', 'box', 0, 1.9, 17.4, 7.7, 0.25, 1.0, '#f5cb86');
  add('booth-roof', 'cone', 0, 4.0, 18.6, 8.6, 2.6, 4.0, '#c34a6a');
  for (const x of [-3.2, 3.2]) add(`booth-post-${x}`, 'cylinder', x, 2.6, 17.7, 0.18, 2.1, 0.18, '#ffd871');
  blockers.push({ x: 0, z: 18.6, sx: 7.2, sz: 2, y: 0, height: 4.5 });
  add('ringmaster-body', 'cylinder', 4.8, ground(4.8, 16.5) + 0.8, 16.5, 0.9, 1.5, 0.9, '#d94163');
  add('ringmaster-head', 'sphere', 4.8, ground(4.8, 16.5) + 1.9, 16.5, 0.85, 0.85, 0.8, '#e8b18b');
  add('ringmaster-hat', 'cylinder', 4.8, ground(4.8, 16.5) + 2.5, 16.5, 0.9, 0.65, 0.9, '#3c284c');
  add('ringmaster-brim', 'cylinder', 4.8, ground(4.8, 16.5) + 2.23, 16.5, 1.35, 0.12, 1.35, '#3c284c');
  markers.push({ id: 'prize', x: 0, y: 4.8, z: 17, text: 'F: PRIZE COUNTER', color: '#ffd871' });
  markers.push({ id: 'coach', x: 0, y: 1.0, z: 6.5, text: 'FACE A PIN. E TO BOWL.', color: '#ffdec0' });
  for (const x of [-13, 13]) {
    for (const z of [1, 10, 19]) {
      const y = ground(x, z);
      add(`lamp-pole-${x}-${z}`, 'cylinder', x, y + 1.6, z, 0.12, 3.2, 0.12, '#77556e');
      add(`lamp-${x}-${z}`, 'sphere', x, y + 3.25, z, 0.65, 0.65, 0.65, '#ffd67d', { glow: true });
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = -17 + i * 3.4;
    add(`back-fence-${i}`, 'box', x, ground(x, -18.3) + 1.0, -18.3, 0.17, 2.0, 0.17, '#8f697c');
    add(`bunting-${i}`, 'cone', x, 4.4 + Math.cos(i * 0.55) * 0.35, 10.2, 0.8, 0.9, 0.08,
      i % 2 ? '#66c7c1' : '#ed6487', { rz: Math.PI });
  }

  let dashTime = 0, cooldown = 0, dashX = 0, dashZ = -1;
  let lastPinHint = -20;
  const counts = () => ({ struck: lanes.filter(l => l.struck).length, tickets: lanes.filter(l => l.collected).length });
  function attemptPrize(game: GameState) {
    const { tickets } = counts();
    if (tickets === 3) game.finish('Ringmaster: "A customer in pieces. Finally, an honest review!" You earned the Unsafe At Any Speed rosette.');
    else game.say(`Ringmaster: "${tickets}/3 tickets? Three lanes, three proper impacts. Pick up the gold tickets, then come back."`, 5);
  }

  return {
    id: 3,
    title: 'Scareground',
    subtitle: 'Unsafe at any speed',
    description: 'An undead midway with a customer-satisfaction problem. Become the bowling ball and give its anxious ringmaster three proper impacts.',
    skill: 'Rib Rocket',
    skillHint: 'E / X: fold into a torso and burst in your facing direction. Hit pins while bursting.',
    traversal: 'Banked midway, fast torso bursts and three short bowling lanes.',
    goal: 'Bowl three pins, collect their gold tickets, and redeem them at the prize counter.',
    palette: { sky: '#302440', ground: '#69536b', accent: '#ffcf78', fog: '#49354f' },
    bounds: { minX: -19, maxX: 19, minZ: -19, maxZ: 21 },
    spawn: { x: 0, z: 13, form: 'upright' }, props, markers, blockers,
    ground,
    groundColor(x, z) {
      if (z > 7 && z < 16 && Math.abs(x) < 12) return '#9c6e6c';
      if (Math.abs(x) > 12) return '#6b6a63';
      return '#72566d';
    },
    motion(game) {
      if (dashTime > 0) return { speed: 14, acceleration: 2, drag: 0.5, slope: 0 };
      return game.player.form === 'torso'
        ? { speed: 7.2, acceleration: 16, drag: 8, slope: 7 }
        : { speed: 5.8, acceleration: 34, drag: 25, slope: 0 };
    },
    update(game, input, dt) {
      const p = game.player;
      cooldown = Math.max(0, cooldown - dt);
      dashTime = Math.max(0, dashTime - dt);
      for (const c of cabins) {
        const a = c.angle + game.elapsed * 0.12;
        c.cabin.x = wheel.x + Math.sin(a) * 5;
        c.cabin.y = wheel.y + Math.cos(a) * 5 - 0.3;
        c.spoke.x = wheel.x + Math.sin(a) * 2.5;
        c.spoke.y = wheel.y + Math.cos(a) * 2.5;
        c.spoke.rz = -a;
      }
      if (input.skill && !game.completed) {
        if (cooldown > 0) game.say(`Rib Rocket is winding up. ${cooldown.toFixed(1)}s.`, 1.2);
        else if (!p.grounded) game.say('Land before bowling. The pins charge extra for air mail.', 2);
        else {
          const length = Math.hypot(input.x, input.z);
          dashX = length > 0.1 ? input.x / length : Math.sin(p.yaw);
          dashZ = length > 0.1 ? input.z / length : Math.cos(p.yaw);
          p.form = 'torso';
          dashTime = 0.8;
          cooldown = 1.25;
          game.skillTime = dashTime;
          game.say('RIB ROCKET! Steer before the burst. Brake to stop.', 1.1);
        }
      }
      if (dashTime > 0 && !game.completed) {
        if (input.brake) { dashTime = 0; p.vx *= 0.3; p.vz *= 0.3; }
        else {
          p.form = 'torso';
          p.vx = dashX * 14;
          p.vz = dashZ * 14;
          p.yaw = Math.atan2(dashX, dashZ);
          game.skillTime = dashTime;
        }
      }
      for (let i = 0; i < lanes.length; i++) {
        const l = lanes[i];
        if (!l.struck && distance(p, l.x, l.z) < 1.45 && Math.abs(p.y - l.floor) < 1.0) {
          if (p.form === 'torso' && dashTime > 0 && Math.hypot(p.vx, p.vz) > 10) {
            l.struck = true;
            l.hitAt = game.elapsed;
            l.ticket.visible = true;
            l.marker.text = 'GOLD TICKET';
            l.marker.y = l.floor + 2.2;
            for (const part of props) {
              if (part.id.startsWith('pin-eye-') && part.id.endsWith(`-${i}`)) part.visible = false;
              if (part.id === `pin-collar-${i}`) part.visible = false;
            }
            game.say('STRIKE! Grab the gold ticket.', 2.5);
          } else {
            // An unstruck pin remains solid even without the skill. Resolve its
            // round footprint here so the successful strike can remove it immediately.
            const dx = p.x - l.x, dz = p.z - l.z;
            const d = Math.hypot(dx, dz);
            p.x = l.x + (d > 0.001 ? dx / d : 0) * 1.46;
            p.z = l.z + (d > 0.001 ? dz / d : 1) * 1.46;
            p.vx *= 0.25; p.vz *= 0.25;
            if (game.elapsed - lastPinHint > 2) {
              game.say('These pins are insured. Use Rib Rocket from the pink launch pad.', 3);
              lastPinHint = game.elapsed;
            }
          }
        }
        if (l.struck) {
          const t = clamp((game.elapsed - l.hitAt) * 5, 0, 1);
          l.body.rz = t * 1.5;
          l.body.x = l.x + t * 1.2;
          l.body.y = l.floor + 0.8 - t * 0.3;
          l.head.x = l.x + t * 2.2;
          l.head.y = l.floor + 1.8 - t * 1.25;
          l.ticket.rotation = game.elapsed * 1.5;
          l.ticket.y = l.floor + 0.95 + Math.sin(game.elapsed * 3) * 0.15;
          if (!l.collected && distance(p, l.x, l.z) < 1.3 && Math.abs(p.y - l.floor) < 1.6) {
            l.collected = true;
            l.ticket.visible = false;
            l.marker.text = 'PAID';
            l.marker.color = '#79d8bb';
            const { tickets } = counts();
            game.say(tickets === 3 ? 'Three tickets! Return to the prize counter and interact.' : `Ticket ${tickets}/3. The next lane is open.`, 3.5);
          }
        }
      }
      if (input.interact && !game.completed) {
        if (distance(p, 0, 15.9) < 3.1 || distance(p, 4.8, 16.5) < 2.2) attemptPrize(game);
        else game.say('Ringmaster: "I am by the prize counter. Being alive is already enough exercise."', 4);
      }
    },
    hud(game) {
      const { struck, tickets } = counts();
      return {
        objective: game.completed ? 'Unsafe At Any Speed rosette earned' : tickets === 3 ? 'Redeem your tickets at the south prize counter' : 'Burst into the three pins and pick up their tickets',
        progress: `${struck}/3 strikes · ${tickets}/3 tickets`,
        hint: tickets === 3 ? 'Go back past the pink pads. F / B near the counter.'
          : dashTime > 0 ? 'RIB ROCKET ACTIVE · brake to stop'
          : cooldown > 0 ? `Winding up ${cooldown.toFixed(1)}s · line up another lane`
          : 'Pink pad → face north → E / X. Tab / LB changes body; Shift / RT brakes.',
      };
    },
  };
}
