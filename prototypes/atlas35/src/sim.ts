import { clamp, type GameState, type InputFrame, type Motion, type World } from './types';

export function createGame(world: World): GameState {
  const { x, z } = world.spawn;
  const game: GameState = {
    player: { x, z, y: world.ground(x,z), vx: 0, vy: 0, vz: 0, yaw: Math.PI, grounded: true, form: world.spawn.form ?? 'upright' },
    elapsed: 0, completed: false, mainTime: null, falls: 0, skillTime: 0, message: world.skillHint, messageTime: 7, cue: 0,
    say(text, seconds = 4) { this.message = text; this.messageTime = seconds; this.cue++; },
    finish(text) { if (!this.completed) { this.completed = true; this.mainTime = this.elapsed; this.say(text, 12); } },
    recover(text) {
      const p = this.player;
      p.x = x; p.z = z; p.y = world.ground(x,z); p.vx = p.vy = p.vz = 0; p.grounded = true;
      this.skillTime = 0; this.falls++; this.say(text);
    },
  };
  return game;
}

export function step(world: World, game: GameState, input: InputFrame, dt = 1/60) {
  // The main goal ends its timer, not the visit. Optional routes remain playable.
  const p = game.player;
  game.elapsed += dt;
  game.messageTime = Math.max(0,game.messageTime-dt);
  game.skillTime = Math.max(0,game.skillTime-dt);
  if (input.form) { p.form = p.form === 'upright' ? 'torso' : 'upright'; game.say(p.form === 'torso' ? 'Torso: carry momentum through the terrain.' : 'Legs: precise steering and a higher jump.', 2); }
  const rolling = p.form === 'torso';
  const motion: Motion = { speed: rolling ? 8 : 5.5, acceleration: rolling ? 15 : 24, drag: rolling ? 9 : 18, gravity: 22, jump: rolling ? 6.5 : 8, slope: rolling ? 9 : 0, ...world.motion?.(game) };
  const mag = Math.hypot(input.x,input.z);
  const ix = input.x / Math.max(1,mag), iz = input.z / Math.max(1,mag);
  if (mag > .05) {
    const a = 1 - Math.exp(-motion.acceleration * dt / (p.grounded ? 1 : 3));
    p.vx += (ix*motion.speed-p.vx)*a; p.vz += (iz*motion.speed-p.vz)*a;
    p.yaw = Math.atan2(ix,iz);
  } else {
    const d = Math.exp(-motion.drag*dt*(p.grounded ? 1 : .12)); p.vx *= d; p.vz *= d;
  }
  if (p.grounded) {
    const gx = (world.ground(p.x+.15,p.z)-world.ground(p.x-.15,p.z))/.3;
    const gz = (world.ground(p.x,p.z+.15)-world.ground(p.x,p.z-.15))/.3;
    p.vx -= clamp(gx,-2,2)*motion.slope*dt; p.vz -= clamp(gz,-2,2)*motion.slope*dt;
  }
  if(input.brake) { const d=Math.exp(-20*dt); p.vx*=d; p.vz*=d; }
  if(input.jump && p.grounded) { p.vy=motion.jump; p.grounded=false; }
  const oldX=p.x, oldZ=p.z, previousFloor=world.ground(p.x,p.z);
  p.x=clamp(p.x+p.vx*dt,world.bounds.minX+.45,world.bounds.maxX-.45);
  p.z=clamp(p.z+p.vz*dt,world.bounds.minZ+.45,world.bounds.maxZ-.45);
  const radius=.38;
  for(const b of world.blockers) {
    if(p.y+(rolling?.7:1.6)<b.y || p.y>b.y+b.height) continue;
    if(Math.abs(p.x-b.x)<b.sx/2+radius && Math.abs(p.z-b.z)<b.sz/2+radius) {
      if(Math.abs(oldX-b.x)>=b.sx/2+radius) { p.x=oldX;p.vx=0; }
      else if(Math.abs(oldZ-b.z)>=b.sz/2+radius) { p.z=oldZ;p.vz=0; }
      else { p.x=oldX;p.z=oldZ;p.vx=p.vz=0; }
    }
  }
  const floor=world.ground(p.x,p.z);
  if(p.grounded && floor>=previousFloor-.3 && p.vy<=0) p.y=floor;
  else p.grounded=false;
  if(!p.grounded) { p.vy-=motion.gravity*dt;p.y+=p.vy*dt; }
  if(p.y<=floor) { p.y=floor;p.vy=0;p.grounded=true; }
  world.update(game,input,dt);
  if(![p.x,p.y,p.z,p.vx,p.vy,p.vz].every(Number.isFinite) || p.y < -30) game.recover('Back to the entrance. Your progress is safe.');
}
