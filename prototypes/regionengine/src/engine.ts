import { CHUNK_SIZE, FIXED_DT, type ChunkAdapter, type ChunkData, type Controls, type DisposableChunk, type PlayerState, type Point, type RegionDef } from './contracts.ts';
import { REGIONS, regionById, heightAt, buildChunk, chunkCoords, chunkKey } from './regions.ts';
import { freshSave, type CandidateSave } from './save.ts';

export type Policy = 'streamed' | 'eager';
interface Resident { data: ChunkData; handle: DisposableChunk }
interface Request { region: RegionDef; cx: number; cz: number; key: string; priority: number; requestedTick: number }
export interface Transition { id: number; target: string; arrival: Point; age: number; label: string }
export const RESIDENT_LIMIT = 10;
export const BUILDS_PER_TICK = 2;
export const TIMEOUT_TICKS = 600;
export interface StreamingProfile { buildsPerTick: number; serviceInterval: number }
export interface TaskStatus { id: string; title: string; instruction: string; stage: number; total: number; target: (Point & { form?: 'torso' | 'upright' }) | null; complete: boolean; rewardFlag: string }
interface QueueSample { tick: number; queued: number; residents: number; built: number; waitTicks: number }
const noAdapter: ChunkAdapter = { create: () => ({ dispose() {}, setActive() {} }) };
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const idleControls = (): Controls => ({ x: 0, z: 0, jump: false, interact: false, form: false, sprint: false });

// Fixed-step simulation and bounded procedural work queue; no renderer, DOM or storage ownership.
export class RegionEngine {
  readonly resident = new Map<string, Resident>();
  readonly collected = new Set<string>();
  readonly visited = new Set<string>();
  readonly flags = new Set<string>();
  readonly player: PlayerState;
  region: RegionDef;
  transition: Transition | null = null;
  ticks = 0;
  disposed = false;
  paused = false;
  error = '';
  prompt = '';
  private serial = 0;
  private queue: Request[] = [];
  private events: string[] = [];
  private legacy: unknown;
  private demandStamp = '';
  private profile: StreamingProfile = { buildsPerTick: BUILDS_PER_TICK, serviceInterval: 1 };
  private failDestination = false;
  private retryAt = 0;
  private history: QueueSample[] = [];
  private historyCursor = 0;
  private journal: { tick: number; text: string }[] = [];
  readonly stats = { builds: 0, disposals: 0, peakResidents: 0, peakBytes: 0, bytes: 0, maxBuildsPerTick: 0, transitions: 0, cancellations: 0, droppedEvents: 0, blockedMoves: 0,
    peakQueue: 0, droppedJobs: 0, maxWaitTicks: 0, totalWaitTicks: 0, failedBuilds: 0, timeouts: 0, reconciliations: 0, taskStages: 0 };

  constructor(readonly adapter: ChunkAdapter = noAdapter, readonly policy: Policy = 'streamed', save: CandidateSave = freshSave()) {
    this.region = regionById(save.regionId);
    const bound = this.region.radius * CHUNK_SIZE + CHUNK_SIZE / 2 - 1;
    const x = clamp(save.position.x, -bound, bound), z = clamp(save.position.z, -bound, bound);
    this.player = { x, z, y: heightAt(this.region, x, z), vy: 0, yaw: 0, form: save.form, grounded: true };
    save.collectedIds.forEach(id => this.collected.add(id));
    save.visitedRegions.forEach(id => this.visited.add(id));
    save.flags.forEach(id => this.flags.add(id));
    this.visited.add(this.region.id); this.ticks = save.elapsedTicks; this.legacy = save.legacy;
    try {
      if (policy === 'eager') {
        for (const r of REGIONS) for (let cz = -r.radius; cz <= r.radius; cz++) for (let cx = -r.radius; cx <= r.radius; cx++) this.load(this.request(r, cx, cz));
      } else { const c = chunkCoords(x, z); this.load(this.request(this.region, c.cx, c.cz)); }
      this.reconcile();
    } catch (e) { this.dispose(); throw e; }
  }
  private request(region: RegionDef, cx: number, cz: number, priority = 2): Request { return { region, cx, cz, key: chunkKey(region.id, cx, cz), priority, requestedTick: this.ticks }; }
  private load(req: Request) {
    if (this.resident.has(req.key)) return;
    if (this.failDestination && this.transition && req.region.id === this.transition.target && req.priority === 0) {
      this.failDestination = false; throw new Error('Injected destination construction failure');
    }
    const data = buildChunk(req.region, req.cx, req.cz);
    const handle = this.adapter.create(data, req.region);
    try { handle.setActive(req.region.id === this.region.id); }
    catch (error) { handle.dispose(); throw error; }
    this.resident.set(req.key, { data, handle });
    this.stats.builds++; this.stats.bytes += data.bytes;
    this.stats.peakResidents = Math.max(this.stats.peakResidents, this.resident.size);
    this.stats.peakBytes = Math.max(this.stats.peakBytes, this.stats.bytes);
    const waited = this.ticks - req.requestedTick;
    this.stats.totalWaitTicks += waited; this.stats.maxWaitTicks = Math.max(this.stats.maxWaitTicks, waited);
  }
  private unload(key: string) {
    const r = this.resident.get(key); if (!r) return;
    r.handle.dispose(); this.stats.bytes -= r.data.bytes; this.stats.disposals++; this.resident.delete(key);
  }
  private desired(): Request[] {
    const out: Request[] = [];
    if (this.transition) {
      const c = chunkCoords(this.transition.arrival.x, this.transition.arrival.z);
      out.push(this.request(regionById(this.transition.target), c.cx, c.cz, 0));
    }
    const c = chunkCoords(this.player.x, this.player.z);
    const nearby: Request[] = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const cx = c.cx + dx, cz = c.cz + dz;
      if (Math.abs(cx) <= this.region.radius && Math.abs(cz) <= this.region.radius) nearby.push(this.request(this.region, cx, cz, dx === 0 && dz === 0 ? 1 : 2));
    }
    nearby.sort((a, b) => Math.hypot(a.cx - c.cx, a.cz - c.cz) - Math.hypot(b.cx - c.cx, b.cz - c.cz) || a.key.localeCompare(b.key));
    return [...out, ...nearby];
  }
  private reconcile(force = false) {
    const center = chunkCoords(this.player.x, this.player.z);
    const stamp = `${this.region.id}/${center.cx}/${center.cz}/${this.transition?.id ?? 0}`;
    if (!force && stamp === this.demandStamp) return;
    this.demandStamp = stamp; this.stats.reconciliations++;
    const desired = this.desired();
    if (this.policy === 'streamed') {
      const keys = new Set(desired.map(r => r.key));
      for (const key of this.resident.keys()) if (!keys.has(key)) this.unload(key);
    }
    const previous = new Map(this.queue.map(r => [r.key, r]));
    const unique = new Map<string, Request>();
    for (const request of desired) {
      if (this.resident.has(request.key) || unique.has(request.key)) continue;
      const old = previous.get(request.key); if (old) request.requestedTick = old.requestedTick;
      unique.set(request.key, request);
    }
    for (const key of previous.keys()) if (!unique.has(key) && !this.resident.has(key)) this.stats.droppedJobs++;
    this.queue = [...unique.values()]; this.stats.peakQueue = Math.max(this.stats.peakQueue, this.queue.length);
  }
  private event(s: string) {
    if (this.events.length === 64) { this.events.shift(); this.stats.droppedEvents++; } this.events.push(s);
    if (this.journal.length === 64) this.journal.shift(); this.journal.push({ tick: this.ticks, text: s });
  }
  configureStreaming(profile: StreamingProfile) {
    if (!Number.isInteger(profile.buildsPerTick) || profile.buildsPerTick < 0 || profile.buildsPerTick > BUILDS_PER_TICK
      || !Number.isInteger(profile.serviceInterval) || profile.serviceInterval < 1 || profile.serviceInterval > 60) throw new Error('Invalid bounded streaming profile');
    this.profile = { ...profile }; this.event(`Queue service: ${profile.buildsPerTick} builds every ${profile.serviceInterval} ticks`);
  }
  failNextDestination() { this.failDestination = true; this.event('One destination build failure armed; already resident destinations need no build.'); }
  debugSnapshot() {
    const history = this.history.length < 180 ? [...this.history] : [...this.history.slice(this.historyCursor), ...this.history.slice(0, this.historyCursor)];
    return { tick: this.ticks, region: this.region.id, profile: { ...this.profile },
      queue: this.queue.map(r => ({ key: r.key, region: r.region.id, cx: r.cx, cz: r.cz, priority: r.priority, ageTicks: this.ticks - r.requestedTick })),
      residents: [...this.resident.values()].map(r => ({ key: r.data.key, region: r.data.region, cx: r.data.cx, cz: r.data.cz })),
      transition: this.transition ? { ...this.transition, arrival: { ...this.transition.arrival } } : null,
      history, journal: [...this.journal], stats: { ...this.stats } };
  }
  private sample(built: number) {
    const waitTicks = this.queue.reduce((max, r) => Math.max(max, this.ticks - r.requestedTick), 0);
    this.stats.maxWaitTicks = Math.max(this.stats.maxWaitTicks, waitTicks);
    this.history[this.historyCursor] = { tick: this.ticks, queued: this.queue.length, residents: this.resident.size, built, waitTicks };
    this.historyCursor = (this.historyCursor + 1) % 180;
  }
  taskStatus(): TaskStatus | null {
    const task = this.region.task; if (!task) return null;
    const complete = this.flags.has(task.rewardFlag);
    let stage = 0;
    while (stage < task.stages.length && this.flags.has(`task:${task.id}:stage:${stage + 1}`)) stage++;
    return { id: task.id, title: task.title, instruction: task.instruction, stage, total: task.stages.length,
      target: complete || stage >= task.stages.length ? null : task.stages[stage], complete, rewardFlag: task.rewardFlag };
  }
  private updateTask() {
    const task = this.taskStatus(), p = this.player;
    if (!task || task.complete) return;
    const target = task.target;
    if (target && p.grounded && Math.hypot(p.x - target.x, p.z - target.z) < 1.8 && (!target.form || p.form === target.form)) {
      this.flags.add(`task:${task.id}:stage:${task.stage + 1}`); this.stats.taskStages++;
      this.event(`${task.title}: ${task.stage + 1}/${task.total}`);
    }
    if (!this.taskStatus()?.target) { this.flags.add(task.rewardFlag); this.event('Route unlocked: ' + task.title); }
  }
  drainEvents(): string[] { return this.events.splice(0); }
  get queued() { return this.queue.length; }
  get activeChunks() { return [...this.resident.values()].filter(r => r.data.region === this.region.id).length; }
  hasGround(x: number, z: number) { const c = chunkCoords(x, z); return this.resident.has(chunkKey(this.region.id, c.cx, c.cz)); }
  nearestPortal() { return this.region.portals.find(p => Math.hypot(p.x - this.player.x, p.z - this.player.z) < 3.5 && Math.abs(this.player.y - heightAt(this.region, p.x, p.z)) < 2.8); }
  requestTransition(target: string, arrival: Point, label = target): boolean {
    if (this.disposed) return false;
    let r: RegionDef; try { r = regionById(target); } catch { this.event('Unknown region refused.'); return false; }
    if (!Number.isFinite(arrival.x) || !Number.isFinite(arrival.z)) return false;
    const bound = r.radius * CHUNK_SIZE + 11;
    if (Math.abs(arrival.x) > bound || Math.abs(arrival.z) > bound) return false;
    if (this.transition) this.stats.cancellations++;
    this.transition = { id: ++this.serial, target, arrival: { ...arrival }, age: 0, label };
    this.error = ''; this.retryAt = 0; this.reconcile(); this.event('Preparing ' + r.name); return true;
  }
  cancelTransition() {
    if (!this.transition) return;
    this.transition = null; this.stats.cancellations++; this.reconcile(); this.event('Travel cancelled; source region retained.');
  }
  private commitTransition() {
    const t = this.transition!;
    this.region = regionById(t.target);
    Object.assign(this.player, t.arrival, { y: heightAt(this.region, t.arrival.x, t.arrival.z), vy: 0, grounded: true });
    this.transition = null; this.visited.add(this.region.id); this.stats.transitions++;
    for (const r of this.resident.values()) r.handle.setActive(r.data.region === this.region.id);
    this.reconcile(); this.event('Arrived: ' + this.region.name);
  }
  step(input: Controls = idleControls()) {
    if (this.disposed || this.paused) return;
    this.ticks++; this.reconcile();
    let built = 0;
    while (this.queue.length && built < this.profile.buildsPerTick && this.ticks % this.profile.serviceInterval === 0 && this.ticks >= this.retryAt) {
      if (this.policy === 'streamed' && this.resident.size >= RESIDENT_LIMIT) break;
      try { this.load(this.queue.shift()!); built++; }
      catch (e) { this.error = String(e); this.stats.failedBuilds++; this.retryAt = this.ticks + 30;
        this.event('Chunk construction failed; retained current region.'); this.cancelTransition(); this.reconcile(true); break; }
    }
    this.stats.maxBuildsPerTick = Math.max(this.stats.maxBuildsPerTick, built);
    if (this.transition) {
      this.transition.age++;
      const c = chunkCoords(this.transition.arrival.x, this.transition.arrival.z);
      if (this.transition.age >= 6 && this.resident.has(chunkKey(this.transition.target, c.cx, c.cz))) this.commitTransition();
      else if (this.transition.age >= TIMEOUT_TICKS) { this.stats.timeouts++; this.error = 'Destination preparation timed out; source retained.'; this.cancelTransition(); }
      this.sample(built);
      return;
    }
    const p = this.player;
    if (input.form) { p.form = p.form === 'torso' ? 'upright' : 'torso'; this.event('Form: ' + p.form); }
    const x = Number.isFinite(input.x) ? input.x : 0, z = Number.isFinite(input.z) ? input.z : 0;
    const length = Math.max(1, Math.hypot(x, z));
    const speed = (p.form === 'torso' ? 9 : 7) * (input.sprint ? 1.5 : 1);
    const bound = this.region.radius * CHUNK_SIZE + 10;
    const nx = clamp(p.x + x / length * speed * FIXED_DT, -bound, bound), nz = clamp(p.z + z / length * speed * FIXED_DT, -bound, bound);
    if (this.hasGround(nx, nz)) { p.x = nx; p.z = nz; } else this.stats.blockedMoves++;
    if (Math.hypot(x, z) > .01) p.yaw = Math.atan2(x, z);
    if (input.jump && p.grounded) { p.vy = p.form === 'upright' ? 8 : 6; p.grounded = false; }
    p.vy -= 22 * FIXED_DT; p.y += p.vy * FIXED_DT;
    const floor = heightAt(this.region, p.x, p.z);
    if (p.y <= floor || (p.grounded && p.y < floor + .6)) { p.y = floor; p.vy = 0; p.grounded = true; }
    else p.grounded = false;
    this.updateTask();
    for (const pickup of this.region.pickups) {
      if (!this.collected.has(pickup.id) && Math.hypot(p.x - pickup.x, p.z - pickup.z) < 1.5 && Math.abs(p.y - heightAt(this.region, pickup.x, pickup.z)) < 2.5) {
        this.collected.add(pickup.id); this.event('Survey seal: ' + pickup.label);
      }
    }
    const portal = this.nearestPortal();
    const locked = portal?.requires && !this.flags.has(portal.requires);
    const needed = locked ? REGIONS.find(r => r.task?.rewardFlag === portal.requires)?.task?.title ?? portal.requires : '';
    this.prompt = portal ? portal.label + (locked ? ` (Complete ${needed})` : '') : '';
    if (input.interact && portal) {
      if (locked) this.event('Complete ' + needed + ' to unlock this route.');
      else this.requestTransition(portal.target, portal.arrival, portal.label);
    }
    this.sample(built);
  }
  snapshot(): CandidateSave {
    // A pending travel always saves the safe source location, never an uncommitted destination.
    return { schemaVersion: 3, regionId: this.region.id, position: { x: this.player.x, z: this.player.z }, form: this.player.form,
      collectedIds: [...this.collected].sort(), visitedRegions: [...this.visited].sort(), flags: [...this.flags].sort(), elapsedTicks: this.ticks,
      ...(this.legacy === undefined ? {} : { legacy: this.legacy }) };
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; this.transition = null; this.queue.length = 0; this.events.length = 0; this.history.length = 0; this.journal.length = 0;
    for (const key of this.resident.keys()) this.unload(key);
  }
}
