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
    const smooth = (n: number) => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
    // Keep the original midway unchanged. The outer route climbs a broad western
    // berm, crosses the northern service ridge, then descends an eastern return.
    const west = 5 * smooth((-x - 18) / 13);
    const north = 6 * smooth((-z - 18) / 12) * (1 - 0.65 * smooth((x - 17) / 13));
    return bank + backHill + Math.max(west, north) + 0.09 * Math.sin(x * 0.28) * Math.sin(z * 0.26);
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
  const carouselGhosts: Prop[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const x = 14.3 + Math.sin(a) * 2.5, z = -13 + Math.cos(a) * 2.5;
    add(`carousel-column-${i}`, 'cylinder', x, 2.5, z, 0.15, 4.2, 0.15, '#ffd871');
    carouselGhosts.push(add(`carousel-ghost-${i}`, 'sphere', x, 2.0, z, 0.8, 1.2, 0.8, '#9cdcd4'));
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

  // The optional service circuit links two sides of the midway. The track paint
  // follows the real terrain; the high trestles are scenery, not ghost platforms.
  const servicePath: [number, number][] = [[-24, 8], [-28, -9], [-28, -28], [5, -28], [25, -28], [26, -13], [26, 9], [18, 13]];
  for (let segment = 0; segment < servicePath.length - 1; segment++) {
    const [ax, az] = servicePath[segment], [bx, bz] = servicePath[segment + 1];
    const length = Math.hypot(bx - ax, bz - az), steps = Math.ceil(length / 2);
    const nx = -(bz - az) / length, nz = (bx - ax) / length;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      for (const side of [-1, 1]) {
        const px = x + nx * side * 2.5, pz = z + nz * side * 2.5;
        add(`service-rail-${segment}-${i}-${side}`, 'sphere', px, ground(px, pz) + 0.06, pz, 0.35, 0.10, 0.35, '#dfb071');
      }
      if (i % 3 === 0) add(`service-tie-${segment}-${i}`, 'box', x, ground(x, z) + 0.03, z, 4.8, 0.055, 0.22, '#8c7b82', { rotation: Math.atan2(bx - ax, bz - az) });
    }
  }
  // Milly is a living human employed to make the ghost audience uncomfortable.
  const coach = { x: -24, z: 8 };
  const coachY = ground(coach.x, coach.z);
  add('milly-body', 'cylinder', coach.x, coachY + 0.9, coach.z, 0.85, 1.6, 0.7, '#76b6c4');
  add('milly-head', 'sphere', coach.x, coachY + 1.95, coach.z, 0.8, 0.8, 0.8, '#d8a387');
  add('milly-hair', 'sphere', coach.x, coachY + 2.2, coach.z, 0.86, 0.45, 0.8, '#613849');
  add('milly-clipboard', 'box', coach.x + 0.52, coachY + 1.1, coach.z + 0.3, 0.42, 0.65, 0.07, '#f4daa4', { rz: -0.2 });
  for (const dx of [-0.15, 0.15]) add(`milly-eye-${dx}`, 'sphere', coach.x + dx, coachY + 2, coach.z + 0.36, 0.09, 0.1, 0.06, '#352338');
  add('backstage-office', 'box', -32, ground(-32, 9) + 1.4, 9, 4, 2.8, 5, '#454e64');
  add('backstage-office-roof', 'cone', -32, ground(-32, 9) + 3.3, 9, 5.5, 1.8, 6.2, '#a85777');
  blockers.push({ x: -32, z: 9, sx: 4, sz: 5, y: ground(-32, 9), height: 4.2 });
  const coachMarker: Marker = { id: 'milly-quest', x: coach.x, y: coachY + 3.2, z: coach.z, text: 'MILLY / F: OPTIONAL REHEARSAL', color: '#9de4db' };
  markers.push(coachMarker);
  markers.push({ id: 'backstage-route', x: -27, y: ground(-27, -1) + 2, z: -1, text: 'SERVICE RIDGE / TWO WAYS HOME', color: '#9de4db' });

  const gongs = [
    { name: 'Understudy gong', x: -28, z: -18, dx: 0, dz: -1, padX: -28, padZ: -9 },
    { name: 'Encore gong', x: 14, z: -28, dx: 1, dz: 0, padX: 5, padZ: -28 },
  ].map((g, i) => {
    const y = ground(g.x, g.z);
    const gong = add(`rehearsal-gong-${i}`, 'cylinder', g.x, y + 0.95, g.z, 1.8, 0.32, 1.8, '#b27868', { rx: Math.PI / 2, rotation: i === 1 ? Math.PI / 2 : 0 });
    const lamp = add(`gong-light-${i}`, 'sphere', g.x, y + 2.65, g.z, 0.7, 0.7, 0.7, '#6b6274');
    for (const side of [-1, 1]) add(`gong-frame-${i}-${side}`, 'cylinder', g.x + (i === 0 ? side * 1.3 : 0), y + 1.3, g.z + (i === 1 ? side * 1.3 : 0), 0.18, 2.6, 0.18, '#8fb4b6');
    add(`rehearsal-pad-${i}`, 'cylinder', g.padX, ground(g.padX, g.padZ) + 0.04, g.padZ, 3.5, 0.07, 3.5, '#61aab3');
    const marker: Marker = { id: `gong-marker-${i}`, x: g.x, y: y + 3.5, z: g.z, text: `${g.name.toUpperCase()} / ${i === 0 ? 'BURST NORTH' : 'BURST EAST'}`, color: '#c7d9f0' };
    markers.push(marker);
    return { ...g, y, gong, lamp, marker, struck: false };
  });
  // An artificial mountain silhouette and shuttered backstage facades make the
  // ridge distinct without inserting colliders across either playable approach.
  for (let i = 0; i < 5; i++) {
    const x = -24 + i * 10, z = -32;
    add(`scenic-mountain-${i}`, 'cone', x, ground(x, z) + 2.6, z, 5.7, 5.2 + (i % 2), 3.8, i % 2 ? '#777c98' : '#715e81');
    add(`scenic-mountain-stitch-${i}`, 'box', x, ground(x, z) + 2, z + 1.8, 0.14, 3, 0.1, '#c4b8aa', { rz: i % 2 ? 0.25 : -0.25 });
  }
  add('haunted-facade', 'box', -32, ground(-32, -23) + 2.8, -23, 3.8, 5.6, 6, '#4b3e60');
  add('haunted-roof', 'cone', -32, ground(-32, -23) + 6.2, -23, 5, 2.4, 7, '#a15c81');
  add('haunted-window', 'box', -29.98, ground(-32, -23) + 3.2, -23, 0.06, 1.6, 1.3, '#9ed6bb', { glow: true });
  blockers.push({ x: -32, z: -23, sx: 3.8, sz: 6, y: ground(-32, -23), height: 6.8 });

  const audience = { x: 26, z: -13 };
  const audienceY = ground(audience.x, audience.z);
  const ghosts: { body: Prop; eyes: Prop[]; x: number; z: number; y: number }[] = [];
  for (let i = 0; i < 5; i++) {
    const x = 28 + (i % 2) * 1.3, z = -18 + i * 2.6, y = ground(x, z);
    const body = add(`audience-ghost-${i}`, 'sphere', x, y + 1.1, z, 1, 1.5, 1, '#b8d4d7', { opacity: 0.85 });
    const eyes = [-0.16, 0.16].map((offset, j) => add(`audience-eye-${i}-${j}`, 'sphere', x - 0.45, y + 1.3, z + offset, 0.08, 0.14, 0.13, '#3c3553'));
    ghosts.push({ body, eyes, x, z, y });
  }
  add('applause-stand', 'box', 26.8, audienceY + 0.5, -13, 0.6, 1, 0.8, '#aa8176');
  const reviewCard = add('ghost-review-card', 'box', 26.8, audienceY + 1.2, -13, 0.12, 0.7, 0.65, '#c4b3cc');
  const audienceMarker: Marker = { id: 'ghost-audience', x: audience.x, y: audienceY + 3.2, z: audience.z, text: 'GHOST FOCUS GROUP / F', color: '#c2d9e8' };
  markers.push(audienceMarker);
  markers.push({ id: 'east-return', x: 25, y: ground(25, 5) + 2, z: 5, text: 'EAST RAMP / MIDWAY RETURN', color: '#9de4db' });

  const showLamps = [-22, -12, -2, 8, 18].map((x, i) => add(`show-lamp-${i}`, 'sphere', x, ground(x, -29) + 1.7, -29, 0.6, 0.6, 0.6, '#615675'));
  let rehearsalAccepted = false, reviewCollected = false;
  let showChoice: 'quiet' | 'loud' | null = null;
  let gongHintAt = -20;
  const gongCount = () => gongs.filter(g => g.struck).length;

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
    description: 'Become the midway bowling ball, then climb the backstage service ridge for an optional ghost-audience rehearsal.',
    skill: 'Rib Rocket',
    skillHint: 'E / X: fold into a torso and burst in your facing direction. Hit pins while bursting.',
    traversal: 'Banked midway, torso bowling and a long backstage ridge circuit.',
    goal: 'Bowl three pins, collect their gold tickets, and redeem them at the prize counter.',
    palette: { sky: '#302440', ground: '#69536b', accent: '#ffcf78', fog: '#49354f' },
    bounds: { minX: -35, maxX: 31, minZ: -34, maxZ: 23 },
    spawn: { x: 0, z: 13, form: 'upright' }, props, markers, blockers,
    ground,
    groundColor(x, z) {
      if (z < -20) return '#79758c';
      if (x < -20 || x > 20) return '#647c7b';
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
        const a = c.angle + game.elapsed * (showChoice === 'loud' ? 0.23 : showChoice === 'quiet' ? 0.07 : 0.12);
        c.cabin.x = wheel.x + Math.sin(a) * 5;
        c.cabin.y = wheel.y + Math.cos(a) * 5 - 0.3;
        c.spoke.x = wheel.x + Math.sin(a) * 2.5;
        c.spoke.y = wheel.y + Math.cos(a) * 2.5;
        c.spoke.rz = -a;
      }
      if (input.skill) {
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
      if (dashTime > 0) {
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
      for (const gong of gongs) {
        if (!gong.struck && distance(p, gong.x, gong.z) < 1.5 && Math.abs(p.y - gong.y) < 1.1) {
          const aligned = dashX * gong.dx + dashZ * gong.dz > 0.7;
          if (rehearsalAccepted && p.form === 'torso' && dashTime > 0 && Math.hypot(p.vx, p.vz) > 10 && aligned) {
            gong.struck = true;
            gong.gong.color = '#e9ce80'; gong.gong.glow = true;
            gong.lamp.color = '#a6e4cd'; gong.lamp.glow = true;
            gong.marker.text = `${gong.name.toUpperCase()} / ON CUE`;
            gong.marker.color = '#a6e4cd';
            game.say(gongCount() === 2 ? 'Both cues landed. Follow the eastern ramp to the ghost focus group and press F.' : 'First cue landed. The north ridge leads to the east-facing Encore gong.', 5);
          } else {
            const dx = p.x - gong.x, dz = p.z - gong.z, length = Math.hypot(dx, dz);
            p.x = gong.x + (length > 0.001 ? dx / length : -gong.dx) * 1.51;
            p.z = gong.z + (length > 0.001 ? dz / length : -gong.dz) * 1.51;
            p.vx *= 0.2; p.vz *= 0.2;
            dashTime = 0; game.skillTime = 0;
            if (game.elapsed - gongHintAt > 2) {
              game.say(rehearsalAccepted ? `${gong.name}: burst from its cyan pad. The painted direction matters.` : 'Milly needs to hire you first. F beside the living coach at the western entrance.', 4);
              gongHintAt = game.elapsed;
            }
          }
        }
        if (gong.struck) gong.gong.rz = Math.sin(game.elapsed * 5) * 0.07;
      }
      ghosts.forEach((ghost, i) => {
        const bob = Math.sin(game.elapsed * (showChoice === 'loud' ? 4 : 1.8) + i) * (showChoice === 'loud' ? 0.28 : 0.10);
        ghost.body.y = ghost.y + 1.1 + bob;
        ghost.eyes.forEach(eye => { eye.y = ghost.y + 1.3 + bob; });
      });
      if (showChoice) {
        const color = showChoice === 'quiet' ? '#8ce7d8' : '#ffb965';
        showLamps.forEach(lamp => { lamp.color = color; lamp.glow = true; });
        carouselGhosts.forEach((ghost, i) => {
          ghost.y = 2 + Math.sin(game.elapsed * (showChoice === 'quiet' ? 1.4 : 3.1) + i) * 0.25;
          ghost.color = color;
        });
      }
      if (input.interact) {
        const groundedAt = (x: number, z: number, radius: number) => distance(p, x, z) < radius && p.grounded && Math.abs(p.y - ground(x, z)) < 1.4;
        if (groundedAt(coach.x, coach.z, 3)) {
          if (!rehearsalAccepted) {
            rehearsalAccepted = true;
            coachMarker.text = 'MILLY / BACKSTAGE REHEARSAL';
            game.say('Milly: "I am the living scare actor. They find my pension terrifying. Hit both ridge gongs from their cyan pads, then ask the eastern ghosts for a review."', 9);
          } else if (!reviewCollected) {
            game.say(gongCount() < 2 ? `Milly: "${gongCount()}/2 cues. West gong faces north; ridge gong faces east. Try to sound deliberate."` : 'Milly: "They heard the cues. Ask the eastern focus group for their review before we choose the show."', 6);
          } else if (!showChoice) {
            showChoice = p.form === 'torso' ? 'loud' : 'quiet';
            coachMarker.text = `MILLY / ${showChoice.toUpperCase()} SHOW BOOKED`;
            markers.find(marker => marker.id === 'carousel-sign')!.text = showChoice === 'quiet' ? 'MOONLIGHT MATINEE / SHOW ON' : 'PANIC ENCORE / SHOW ON';
            game.say(showChoice === 'quiet' ? 'Milly: "Legs planted, volume down. Moonlight Matinee it is." Cyan lamps come on and the wheel slows. Optional rehearsal complete.' : 'Milly: "A rolling ovation! Panic Encore it is." Amber lamps come on and the wheel picks up speed. Optional rehearsal complete.', 8);
          } else game.say(`Milly: "The ${showChoice === 'quiet' ? 'Moonlight Matinee' : 'Panic Encore'} is booked. For a different audience, restart the visit."`, 5);
        } else if (groundedAt(audience.x, audience.z, 3)) {
          if (!rehearsalAccepted) game.say('Ghost focus group: "We only review scheduled hauntings. The living woman at the west entrance does the paperwork."', 6);
          else if (gongCount() < 2) game.say(`Ghost focus group: "${gongCount()}/2 cues. We have been dead for ages. We can wait for an actual rehearsal."`, 6);
          else if (!reviewCollected) {
            reviewCollected = true; reviewCard.color = '#ffdf84'; reviewCard.glow = true;
            audienceMarker.text = 'GHOST FOCUS GROUP / REVIEW COLLECTED'; audienceMarker.color = '#9de4db';
            coachMarker.text = 'RETURN TO MILLY / LEGS: QUIET / TORSO: LOUD';
            game.say('Ghost focus group: "Finally, live entertainment. The live part is unsettling." Review collected. Return to Milly: F on legs books a quiet show; F as torso books a loud show.', 9);
          } else game.say('Ghost focus group: "Our review is in your hands. Figuratively, given the staffing situation."', 5);
        } else if (groundedAt(0, 15.9, 3.1) || groundedAt(4.8, 16.5, 2.2)) {
          if (game.completed) game.say('Ringmaster: "Your rosette is still yours. Milly is hiring over the western bank if you want overtime."', 5);
          else attemptPrize(game);
        } else game.say('F beside the prize counter, western coach, or eastern ghost focus group.', 3);
      }
    },
    hud(game) {
      const { struck, tickets } = counts();
      return {
        objective: game.completed ? 'Unsafe At Any Speed rosette earned' : tickets === 3 ? 'Redeem your tickets at the south prize counter' : 'Burst into the three pins and pick up their tickets',
        progress: `${struck}/3 strikes · ${tickets}/3 tickets`,
        hint: distance(game.player, coach.x, coach.z) < 4 ? reviewCollected && !showChoice ? 'Choose the show with F: legs = quiet cyan matinee; torso = loud amber encore.' : 'F: Milly offers an optional backstage rehearsal.'
          : distance(game.player, audience.x, audience.z) < 4 ? 'F: ask the ghost audience for their review after both gong cues.'
          : game.completed ? 'Main prize earned. West bank: Milly and the optional service-ridge circuit.'
          : tickets === 3 ? 'Go back past the pink pads. F / B near the counter.'
          : dashTime > 0 ? 'RIB ROCKET ACTIVE · brake to stop'
          : cooldown > 0 ? `Winding up ${cooldown.toFixed(1)}s · line up another lane`
          : 'Pink pad → face north → E / X. Tab / LB changes body; Shift / RT brakes.',
      };
    },
    optionalGoals() {
      return [{
        id: 'scareground-after-hours', title: 'After-hours Rehearsal',
        description: 'Take the service ridge, burst both directional gongs, get a ghost review, then book a quiet or loud show with Milly.',
        progress: showChoice ? `${showChoice === 'quiet' ? 'Moonlight Matinee' : 'Panic Encore'} booked`
          : !rehearsalAccepted ? 'Meet Milly west of the midway / F to accept'
          : reviewCollected ? 'Review ready / return to Milly and choose by form'
          : `${gongCount()}/2 cues${gongCount() === 2 ? ' / visit eastern focus group' : ' / follow cyan pads'}`,
        complete: showChoice !== null,
      }];
    },
  };
}
