import { Player, type SimInput } from './motor/player';
import { makeBox, type Collider } from './motor/colliders';
import { assistedThrustYaw, clearThrustPath } from './motor/combat';
import { v3, type V3 } from './motor/math';
import type { EncounterDef, EncounterState, Hazard, LabModel, Objective, Target, GauntletRoute, RetryPoint, EnvironmentalTell } from './contracts';
import { branchAt, makeGauntlet, RETRY_POINTS } from './gauntlet';

const near = (a: V3, b: V3, r: number) => Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < 2;
const fresh = (needed: number): EncounterState => ({ phase: 'ready', phaseTime: 0, duration: 1, hits: 0, needed, complete: false });
const ENCOUNTERS: EncounterDef[] = [
  { id: 'clapper', title: 'Clapper Yard', subtitle: 'Bait. Sidestep. Poke.', color: 0xffbd69,
    center: v3(0, 0, 0), spawn: v3(0, 0.55, 8),
    instructions: 'Approach the bell. Amber locks onto your position. Leave its square, then Poke the open core. Two clean openings.' },
  { id: 'squeeze', title: 'Squeeze Play', subtitle: 'Collapse. Read the bars. Latch both relays.', color: 0x60d8d0,
    center: v3(32, 0, 0), spawn: v3(32, 0.55, 8),
    instructions: 'Use FORM to collapse. Wait for each amber/red bar to clear, roll through the low throat, then Poke its relay. Each relay stays latched.' },
  { id: 'double', title: 'Double Take', subtitle: 'Climb. Ride two beats. Poke the recovery.', color: 0xc9a0ff,
    center: v3(64, 0, 0), spawn: v3(64, 0.55, 8),
    instructions: 'Stand up. Jump between the raised pads; jump again in air and hold to glide. Clear both wave walls, then Poke the high core while it opens.' },
];

/** Candidate lab. Existing movement and Poke motor, independent encounter state and saves. */
export class EncounterLab implements LabModel {
  player = new Player();
  colliders: Collider[] = [];
  encounters = ENCOUNTERS;
  states = [fresh(2), fresh(2), fresh(1)];
  targets: Target[] = [
    { id: 'clapper-core', encounter: 0, pos: v3(0, 0.8, -4), radius: 0.65, label: 'Clapper core', available: false, complete: false },
    { id: 'relay-a', encounter: 1, pos: v3(32, 0.65, -1.4), radius: 0.45, label: 'Relay A', available: false, complete: false },
    { id: 'relay-b', encounter: 1, pos: v3(32, 0.65, -7.2), radius: 0.45, label: 'Relay B', available: false, complete: false },
    { id: 'double-core', encounter: 2, pos: v3(64, 3.8, -6), radius: 0.65, label: 'High core', available: false, complete: false },
  ];
  hazards: Hazard[] = [];
  active = -1;
  elapsed = 0;
  recoveries = 0;
  finished = false;
  message = 'A borrowed body. Three bad ideas. Approach the first marker and ACT to begin.';
  messageTime = 7;
  events: string[] = [];
  routes: GauntletRoute[] = [];
  retryPoint: RetryPoint = { ...RETRY_POINTS['arrival-0'], pos: { ...RETRY_POINTS['arrival-0'].pos } };
  tells: EnvironmentalTell[] = [];
  private grace = 0;
  private slamAt = v3();
  private openingHit = false;
  private relayLatches = [false, false];
  private branch: 'maintenance' | 'scaffold' | null = null;
  private pressureTime = 0;
  private pressureReady = 1.5;

  constructor() {
    this.makeGeometry();
    const gauntlet = makeGauntlet();
    this.routes = gauntlet.routes; this.tells = gauntlet.tells;
    this.colliders.push(...gauntlet.cols); this.targets.push(...gauntlet.targets);
    this.player.caps = new Set(['roll', 'bounce', 'charge', 'thrust', 'stand', 'airjump', 'glide']);
    this.player.teleport(0, 0.55, 8, Math.PI);
    this.refreshTargets();
  }

  private makeGeometry() {
    const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
      this.colliders.push(makeBox(id, x, y, z, hx, hy, hz, mat));
    box('clapper-floor', 0, -0.8, 0, 11, 0.8, 11, 'clapper');
    box('squeeze-floor', 32, -0.8, 0, 11, 0.8, 11, 'squeeze');
    box('bridge-01', 16, -0.6, 8, 5, 0.6, 2, 'bridge');
    box('bridge-12', 48, -0.6, 8, 5, 0.6, 2, 'bridge');
    box('double-arrival', 64, -0.8, 8.5, 11, 0.8, 2.5, 'double');
    box('double-pad-1', 60, 0.1, 3, 2, 0.9, 2, 'double');
    box('double-pad-2', 66, 0.6, -1, 2, 1.4, 2, 'double');
    box('double-core-pad', 64, 1.1, -6, 2.5, 1.9, 2.5, 'double');
    for (const [i, z] of [2, -4].entries()) {
      box(`throat-${i}-left`, 25.775, 2.5, z, 4.775, 2.5, 0.75, 'wall');
      box(`throat-${i}-right`, 38.225, 2.5, z, 4.775, 2.5, 0.75, 'wall');
      box(`throat-${i}-roof`, 32, 1.6, z, 1.45, 0.42, 0.75, 'roof');
    }
  }

  private say(text: string, event = 'notice') { this.message = text; this.messageTime = 5; this.events.push(event); }
  private hasRoute(id: string) { return !!this.routes.find(r => r.id === id)?.complete; }
  private setRetry(id: string) {
    const point = RETRY_POINTS[id];
    if (!point) return;
    this.retryPoint = { ...point, pos: { ...point.pos } };
  }
  private encounterRetry(index: number) {
    this.setRetry(index === 2 && this.hasRoute('scaffold') ? 'high-perch'
      : index === 1 && this.relayLatches[0] && !this.states[1].complete ? 'relay-a' : `arrival-${index}`);
  }
  private setPhase(phase: string, duration: number) {
    const s = this.states[this.active];
    s.phase = phase; s.phaseTime = 0; s.duration = duration;
    if (phase === 'warning') {
      this.slamAt = v3(Math.max(-9, Math.min(9, this.player.pos.x)), 0, Math.max(-9, Math.min(5, this.player.pos.z)));
      this.events.push('warning');
    }
    if (phase === 'recovery') { this.openingHit = false; this.events.push('open'); }
    if (phase === 'slam' || phase === 'waves') this.events.push('wave');
  }

  /** Choosing a practice restarts only that encounter. Retry preserves partial and prior successes. */
  start(index = 0) {
    if (!Number.isInteger(index) || index < 0 || index >= 3) return;
    this.active = index;
    this.finished = false;
    this.states[index] = fresh(index === 2 ? 1 : 2);
    if (index === 1) this.relayLatches = [false, false];
    this.encounterRetry(index); this.branch = null;
    this.recover(false);
    this.say(this.encounters[index].instructions, 'start');
  }

  resetRun() {
    this.states = [fresh(2), fresh(2), fresh(1)];
    this.relayLatches = [false, false];
    for (const route of this.routes) route.complete = false;
    this.setRetry('arrival-0'); this.branch = null; this.pressureTime = 0; this.pressureReady = 1.5;
    this.active = -1; this.elapsed = 0; this.recoveries = 0; this.finished = false;
    this.player.resetTransient(); this.player.setForm('torso', this.colliders, true);
    this.player.teleport(0, 0.55, 8, Math.PI);
    this.grace = 1.5; this.hazards = []; this.refreshTargets();
    this.refreshTells();
    this.say('Fresh run. ACT at the amber marker to begin.', 'start');
  }

  leave() {
    this.active = -1; this.hazards = []; this.player.resetTransient();
    this.setRetry('arrival-0'); this.branch = null; this.pressureReady = 1.5; this.pressureTime = 0;
    this.player.teleport(0, this.player.r + 0.05, 8, Math.PI);
    this.grace = 1.5; this.refreshTargets();
    this.say('Back at the safe arrival. Completed goals are kept. Follow the next marker, then ACT at its arrival.');
  }

  retry() { this.recover(true); }

  private recover(count: boolean) {
    if (count) this.recoveries++;
    this.player.resetTransient();
    const spawn = this.retryPoint.pos;
    this.player.teleport(spawn.x, spawn.y - 0.5 + this.player.r, spawn.z, Math.PI);
    this.player.invuln = 1.5; this.grace = 1.5; this.hazards = [];
    this.pressureTime = 0; this.pressureReady = 1.5;
    if (this.active >= 0 && !this.states[this.active].complete) this.setPhase('ready', 1.5);
    this.refreshTargets();
    if (count) this.say(`Safe recovery: ${this.retryPoint.label}. Goals kept; fresh warnings.`, 'rescue');
  }

  step(dt: number, input: SimInput) {
    if (!(dt > 0 && dt <= 0.05)) return;
    this.elapsed += dt; this.messageTime = Math.max(0, this.messageTime - dt); this.grace = Math.max(0, this.grace - dt);
    if (input.form) {
      const next = this.player.form === 'torso' ? 'upright' : 'torso';
      if (!this.player.setForm(next, this.colliders)) this.say('Low ceiling. Roll out before standing.');
      else this.events.push('form');
    }
    if (input.interact) this.interact();
    this.updateEncounter(dt);
    this.updateGauntlet(dt);
    this.refreshTargets();
    const origin = () => v3(this.player.pos.x, this.player.pos.y + (this.player.form === 'upright' ? 0.5 : 0.1), this.player.pos.z);
    this.player.step(dt, input, this.colliders, id => this.events.push(id), yaw =>
      assistedThrustYaw(origin(), yaw, this.targets.filter(t => t.available).map(t => ({ pos: t.pos })), this.colliders));
    if (this.player.pos.y < -4 || Math.abs(this.player.pos.x) > 95 || Math.abs(this.player.pos.z) > 40) {
      this.recover(true); return;
    }
    this.checkHazards();
    this.checkPoke(origin());
    this.finished = this.states.every(s => s.complete);
    // Audio consumes events each render frame; a dormant caller cannot grow this indefinitely.
    if (this.events.length > 80) this.events.splice(0, this.events.length - 80);
  }

  private interact() {
    if (near(this.player.pos, RETRY_POINTS.service.pos, 2.5)) {
      this.setRetry('service'); this.say('Service junction saved. Direct bridge ahead; optional scaffold to the south.', 'checkpoint'); return;
    }
    if (near(this.player.pos, RETRY_POINTS['high-perch'].pos, 2.5)) {
      if (!this.hasRoute('scaffold')) { this.say('High retry is locked. Follow the raised scaffold south and Poke its counterweight.'); return; }
      this.setRetry('high-perch'); this.active = 2; this.recover(false);
      this.say(this.states[2].complete ? 'High retry saved. Double Take is clear; all exits remain open.'
        : 'High retry saved. Double Take ready: jump toward the raised court pads.', 'checkpoint'); return;
    }
    for (let i = 0; i < 3; i++) {
      if (!near(this.player.pos, this.encounters[i].spawn, 3)) continue;
      if (this.active === i && !this.states[i].complete) return;
      if (this.states[i].complete) { this.say('This encounter is clear. Follow the next marker, or select its practice to replay.'); return; }
      this.active = i; this.encounterRetry(i); this.branch = null; this.recover(false); this.say(this.encounters[i].instructions, 'start'); return;
    }
  }

  private updateEncounter(dt: number) {
    this.hazards = [];
    if (this.active < 0) return;
    const s = this.states[this.active];
    if (s.complete) return;
    // Arrival strips are safe to read, change form, or leave. Clocks stop there.
    const inCourt = Math.abs(this.player.pos.x - this.encounters[this.active].center.x) < 11 && this.player.pos.z < 6;
    if (!inCourt) return;
    if (!this.retryPoint.id.startsWith('arrival-') && this.retryPoint.id !== 'relay-a' && this.retryPoint.id !== 'high-perch') this.encounterRetry(this.active);
    s.phaseTime += dt;
    if (this.active === 0) {
      if (s.phaseTime >= s.duration) {
        if (s.phase === 'ready' || s.phase === 'rest') this.setPhase('warning', 1.8);
        else if (s.phase === 'warning') this.setPhase('slam', 0.45);
        else if (s.phase === 'slam') this.setPhase('recovery', 4.2);
        else this.setPhase('rest', 0.8);
      }
      if (s.phase === 'warning' || s.phase === 'slam') {
        // Both the rendered warning and collision footprint end exactly at the safe apron.
        const minZ = this.slamAt.z - 2, maxZ = Math.min(6, this.slamAt.z + 2);
        this.hazards.push({
          id: 'clapper-slam', encounter: 0, kind: 'box', pos: v3(this.slamAt.x, 0, (minZ + maxZ) / 2),
          halfX: 2, halfZ: (maxZ - minZ) / 2, radius: 0, thickness: 0, height: 1,
          state: s.phase === 'warning' ? 'warning' : 'active', progress: s.phaseTime / s.duration,
        });
      }
    } else if (this.active === 1) {
      const cycle = this.hasRoute('maintenance') ? 9.2 : 7.2;
      if (s.phase === 'ready') {
        if (s.phaseTime < s.duration) return;
        this.setPhase('bars', cycle);
      }
      s.duration = cycle;
      if (s.phaseTime >= s.duration) { s.phaseTime -= s.duration; this.events.push('warning'); }
      for (let i = 0; i < 2; i++) {
        if (this.relayLatches[i]) continue;
        const t = (s.phaseTime + (i === 1 ? cycle / 2 : 0)) % cycle;
        if (t >= 3) continue;
        this.hazards.push({ id: `bar-${i}`, encounter: 1, kind: 'box', pos: v3(32, 0, i ? -4 : 2),
          halfX: 1.45, halfZ: 0.65, radius: 0, thickness: 0, height: 1.15,
          state: t < 1.8 ? 'warning' : 'active', progress: t < 1.8 ? t / 1.8 : (t - 1.8) / 1.2 });
      }
    } else {
      if (s.phaseTime >= s.duration) {
        if (s.phase === 'ready' || s.phase === 'rest') this.setPhase('warning', 2.2);
        else if (s.phase === 'warning') this.setPhase('waves', 3.5);
        else if (s.phase === 'waves') this.setPhase('recovery', 5.5);
        else this.setPhase('rest', 0.9);
      }
      if (s.phase === 'warning') this.hazards.push({ id: 'double-warning', encounter: 2, kind: 'ring', pos: v3(64, 0, -6),
        halfX: 0, halfZ: 0, radius: 2.8, thickness: 0.55, height: 3.6, state: 'warning', progress: s.phaseTime / s.duration });
      if (s.phase === 'waves') for (let i = 0; i < 2; i++) {
        const age = s.phaseTime - i * 0.75;
        const radius = 0.8 + age * 5.8;
        if (age < 0 || radius > 13) continue;
        this.hazards.push({ id: `double-wave-${i}`, encounter: 2, kind: 'ring', pos: v3(64, 0, -6),
          halfX: 0, halfZ: 0, radius, thickness: 0.55, height: 3.6, state: 'active', progress: age / 2.2 });
      }
    }
  }

  private updateGauntlet(dt: number) {
    const zone = branchAt(this.player.pos);
    if (zone && zone !== this.branch) {
      if (zone === 'maintenance') {
        this.setRetry(this.player.pos.x > 23 ? 'maintenance-exit' : 'maintenance-entry');
        this.pressureTime = 0; this.pressureReady = 1.5;
      } else this.setRetry(this.hasRoute('scaffold') ? 'high-perch' : 'scaffold-entry');
      this.say(`${this.retryPoint.label} saved. This optional route has a local retry.`, 'checkpoint');
    }
    this.branch = zone;
    if (zone !== 'maintenance' || this.hasRoute('maintenance')) return;
    if (this.pressureReady > 0) { this.pressureReady = Math.max(0, this.pressureReady - dt); return; }
    this.pressureTime += dt;
    if (this.pressureTime >= 7.2) { this.pressureTime -= 7.2; this.events.push('warning'); }
    const t = this.pressureTime;
    if (t < 3) this.hazards.push({ id: 'maintenance-pressure', encounter: -1, kind: 'box', pos: v3(17, 0, 17),
      halfX: 0.7, halfZ: 2, radius: 0, thickness: 0, height: 1.15,
      state: t < 1.8 ? 'warning' : 'active', progress: t < 1.8 ? t / 1.8 : (t - 1.8) / 1.2 });
  }

  private refreshTells() {
    const high = this.tells.find(t => t.id === 'high-retry');
    if (high) {
      high.title = this.hasRoute('scaffold') ? 'ACT: High retry + Double Take' : 'High retry: counterweight required';
      high.detail = this.hasRoute('scaffold') ? 'This elevated retry is yours. ACT starts or resumes Double Take with a safe approach above the first pad.'
        : 'The high platform is safe. Release the counterweight latch to activate this retry and start Double Take here.';
      high.color = this.hasRoute('scaffold') ? 0x79f4ca : 0x948aa8;
    }
    const vent = this.tells.find(t => t.id === 'vent-reward');
    if (vent) vent.title = this.hasRoute('maintenance') ? 'Vented: Squeeze clear time +2 seconds' : 'Poke the pressure vent';
  }

  private refreshTargets() {
    for (const t of this.targets) {
      if (t.routeId) {
        t.complete = this.hasRoute(t.routeId); t.available = !t.complete; continue;
      }
      const s = this.states[t.encounter];
      t.complete = t.encounter === 1 ? this.relayLatches[t.id === 'relay-a' ? 0 : 1] : s.complete;
      t.available = this.active === t.encounter && !t.complete && (t.encounter === 1
        ? (t.id === 'relay-a' || this.relayLatches[0])
        : s.phase === 'recovery' && !this.openingHit);
    }
  }

  private checkHazards() {
    const p = this.player;
    if (this.grace > 0 || p.invuln > 0) return;
    for (const h of this.hazards) {
      if (h.encounter >= 0 && p.pos.z >= 6) continue;
      if (h.state !== 'active' || p.pos.y - p.r >= h.pos.y + h.height || p.pos.y + p.r < h.pos.y) continue;
      const dx = p.pos.x - h.pos.x, dz = p.pos.z - h.pos.z;
      const touching = h.kind === 'ring'
        ? Math.abs(Math.hypot(dx, dz) - h.radius) < h.thickness / 2 + p.r
        : Math.abs(dx) < h.halfX + p.r && Math.abs(dz) < h.halfZ + p.r;
      if (touching) { this.recover(true); return; }
    }
  }

  private checkPoke(origin: V3) {
    const p = this.player;
    if (p.thrustT <= 0) return;
    const tip = v3(p.pos.x + Math.sin(p.yaw) * 1.15, origin.y, p.pos.z + Math.cos(p.yaw) * 1.15);
    for (const t of this.targets) {
      if ((!t.routeId && t.encounter !== this.active) || t.complete || p.thrustHit.has(t.id)) continue;
      if (Math.hypot(tip.x - t.pos.x, (tip.y - t.pos.y) * 0.6, tip.z - t.pos.z) >= 1 + t.radius) continue;
      if (!clearThrustPath(this.colliders, origin, t.pos)) continue;
      p.thrustHit.add(t.id);
      if (!t.available) { this.say('Closed core. Wait for the mint opening, then Poke.', 'blocked'); continue; }
      if (t.routeId) {
        const route = this.routes.find(r => r.id === t.routeId)!;
        route.complete = true;
        if (route.id === 'scaffold') this.setRetry('high-perch');
        else this.hazards = this.hazards.filter(h => h.id !== 'maintenance-pressure');
        p.invuln = Math.max(p.invuln, 0.85);
        this.refreshTargets(); this.refreshTells();
        this.say(`${route.title} complete. ${route.reward}. Follow the return markers.`, 'reward');
        continue;
      }
      const s = this.states[this.active];
      s.hits++; this.openingHit = true;
      if (this.active === 1) {
        this.relayLatches[t.id === 'relay-a' ? 0 : 1] = true;
        if (t.id === 'relay-a') this.setRetry('relay-a');
      }
      p.invuln = Math.max(p.invuln, 0.85);
      if (s.hits >= s.needed) {
        s.complete = true; s.phase = 'clear'; s.phaseTime = 0; s.duration = 1; this.hazards = [];
        this.say(`${this.encounters[this.active].title} clear. ${this.states.every(q => q.complete) ? 'All three clear. Run complete!' : 'Follow the next objective marker.'}`, 'complete');
      } else this.say(this.active === 1 ? 'Relay A latched. Safe pocket saved. Take the second throat.' : 'Clean Poke. One more opening. Bait the next slam.', 'hit');
      this.refreshTargets();
    }
  }

  objective(): Objective {
    const zone = branchAt(this.player.pos);
    if (zone) {
      const route = this.routes.find(r => r.id === zone)!;
      if (zone === 'scaffold' && route.complete && this.active === 2 && !this.states[2].complete && near(this.player.pos, RETRY_POINTS['high-perch'].pos, 3))
        return { pos: v3(60, 1.1, 3), title: 'High approach: jump and glide to the court', detail: 'Double Take is ready. Jump north toward the first raised pad; jump again and hold to glide. Your high retry stays saved.' };
      if (!route.complete) {
        const target = this.targets.find(t => t.id === route.targetId)!;
        return { pos: target.pos, title: `Optional: ${route.title}`, detail: `${route.detail} Reward: ${route.reward}. Local retry: ${this.retryPoint.label}.` };
      }
      return { pos: zone === 'maintenance' ? v3(28, 0.55, 8) : RETRY_POINTS['high-perch'].pos,
        title: `${route.title}: reward earned`, detail: zone === 'maintenance'
          ? 'Return east to Squeeze, or take the west landing back. The direct bridge remains open.'
          : 'Follow the raised return pads north. ACT at the high retry starts or resumes Double Take.' };
    }
    if (near(this.player.pos, RETRY_POINTS.service.pos, 2.5) && this.retryPoint.id !== 'service')
      return { pos: RETRY_POINTS.service.pos, title: 'ACT: save service junction retry', detail: 'A safe midpoint. Continue straight to Double Take or turn south for the optional counterweight climb.' };
    if (near(this.player.pos, RETRY_POINTS['high-perch'].pos, 2.5) && this.hasRoute('scaffold') && this.active !== 2)
      return { pos: RETRY_POINTS['high-perch'].pos, title: 'ACT: high retry + Double Take', detail: 'Your counterweight reward grants a safe elevated start and retry. Jump toward the court pads after ACT.' };
    const remaining = this.states.findIndex(s => !s.complete);
    if (remaining < 0) return { pos: this.encounters[2].spawn, title: 'Run complete: 3 / 3', detail: 'All direct exits stay open. Optional maintenance and scaffold loops remain available for their route rewards.' };
    if (this.active < 0 || this.states[this.active].complete) {
      const e = this.encounters[remaining];
      return { pos: e.spawn, title: `${remaining + 1}. ${e.title}`, detail: 'Follow the direct bridge markers and ACT at arrival. South branches are optional and show their rewards at the junctions.' };
    }
    const i = this.active, s = this.states[i];
    if (this.player.pos.z >= 6) return { pos: i === 2 ? v3(60, 1.1, 3) : v3(this.encounters[i].center.x, 0.2, 4.8), title: 'Enter the court when ready', detail: this.encounters[i].instructions };
    if (i === 0) return { pos: this.targets[0].pos, title: s.phase === 'recovery' && !this.openingHit ? 'POKE the open core' : 'Bait the square, then move away', detail: `${s.hits} / 2 clean openings. Amber = warning. Red = impact. Mint = recovery.` };
    if (i === 1) {
      const target = this.targets[this.relayLatches[0] ? 2 : 1];
      return { pos: target.pos, title: `POKE ${target.label}`, detail: `FORM to roll under the roof. Wait for bars to vanish. ${this.hasRoute('maintenance') ? 'Vent reward: clear windows are 2 seconds longer.' : 'Optional maintenance vent adds 2 seconds of clear time.'}` };
    }
    return { pos: this.targets[3].pos, title: s.phase === 'recovery' ? 'High core open: POKE' : 'Climb the pads; clear two wave walls', detail: 'Stand, jump, jump again, then hold to glide. Mint core stays open 5.5 seconds. Falling keeps prior clears.' };
  }

  exportProgress(): unknown {
    return { schema: 'bon3dr-encounter-lab-2', hits: this.states.map(s => s.hits), relays: [...this.relayLatches],
      active: this.active, elapsed: this.elapsed, recoveries: this.recoveries,
      routeFlags: { maintenance: this.hasRoute('maintenance'), scaffold: this.hasRoute('scaffold') }, retryId: this.retryPoint.id };
  }

  restoreProgress(data: unknown): boolean {
    if (!data || typeof data !== 'object') return false;
    const d = data as Record<string, unknown>;
    const legacy = d.schema === 'bon3dr-encounter-lab-1';
    if ((!legacy && d.schema !== 'bon3dr-encounter-lab-2') || !Array.isArray(d.hits) || d.hits.length !== 3 ||
      !Array.isArray(d.relays) || d.relays.length !== 2 || !d.relays.every(x => typeof x === 'boolean') ||
      !d.hits.every((x, i) => Number.isInteger(x) && x >= 0 && x <= (i === 2 ? 1 : 2)) ||
      !Number.isInteger(d.active) || Number(d.active) < -1 || Number(d.active) > 2 ||
      typeof d.elapsed !== 'number' || !Number.isFinite(d.elapsed) || d.elapsed < 0 ||
      typeof d.recoveries !== 'number' || !Number.isInteger(d.recoveries) || d.recoveries < 0 ||
      Number(d.relays[0]) + Number(d.relays[1]) !== d.hits[1] || (d.relays[1] && !d.relays[0])) return false;
    let flags = { maintenance: false, scaffold: false };
    let retryId = Number(d.active) === 1 && d.relays[0] && d.hits[1] < 2 ? 'relay-a' : `arrival-${Math.max(0, Number(d.active))}`;
    if (!legacy) {
      if (!d.routeFlags || typeof d.routeFlags !== 'object' || Array.isArray(d.routeFlags)) return false;
      const f = d.routeFlags as Record<string, unknown>;
      if (Object.keys(f).length !== 2 || typeof f.maintenance !== 'boolean' || typeof f.scaffold !== 'boolean' ||
        typeof d.retryId !== 'string' || !Object.hasOwn(RETRY_POINTS, d.retryId) ||
        (d.retryId === 'high-perch' && !f.scaffold) || (d.retryId === 'relay-a' && !d.relays[0])) return false;
      flags = { maintenance: f.maintenance, scaffold: f.scaffold }; retryId = d.retryId;
    }
    const savedHits = d.hits as number[], savedRelays = d.relays as boolean[];
    this.states = [fresh(2), fresh(2), fresh(1)];
    this.states.forEach((s, i) => { s.hits = savedHits[i]; s.complete = s.hits === s.needed; s.phase = s.complete ? 'clear' : 'ready'; });
    this.relayLatches = [savedRelays[0], savedRelays[1]];
    this.active = Number(d.active); this.elapsed = d.elapsed; this.recoveries = d.recoveries;
    for (const route of this.routes) route.complete = route.id === 'maintenance' ? flags.maintenance : flags.scaffold;
    this.setRetry(retryId); this.branch = branchAt(this.retryPoint.pos); this.refreshTells();
    this.finished = this.states.every(s => s.complete);
    this.recover(false); this.say(legacy ? 'Earlier lab save migrated. Original goals kept; both optional routes are available.'
      : `Local gauntlet restored at ${this.retryPoint.label}. Route rewards kept; fresh warnings.`);
    return true;
  }
}
