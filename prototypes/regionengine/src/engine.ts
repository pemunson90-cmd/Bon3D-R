import { CHUNK_SIZE, FIXED_DT, type ChunkAdapter, type ChunkData, type Controls, type DisposableChunk, type PlayerState, type Point, type RegionDef } from './contracts.ts';
import { REGIONS, regionById, heightAt, buildChunk, chunkCoords, chunkKey } from './regions.ts';
import { freshSave, type CandidateSave } from './save.ts';

export type Policy = 'streamed' | 'eager';
interface Resident { data: ChunkData; handle: DisposableChunk }
interface Request { region: RegionDef; cx: number; cz: number; key: string }
export interface Transition { id: number; target: string; arrival: Point; age: number; label: string }
export const RESIDENT_LIMIT = 10;
export const BUILDS_PER_TICK = 2;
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
  readonly stats = { builds: 0, disposals: 0, peakResidents: 0, peakBytes: 0, bytes: 0, maxBuildsPerTick: 0, transitions: 0, cancellations: 0, droppedEvents: 0, blockedMoves: 0 };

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
  private request(region: RegionDef, cx: number, cz: number): Request { return { region, cx, cz, key: chunkKey(region.id, cx, cz) }; }
  private load(req: Request) {
    if (this.resident.has(req.key)) return;
    const data = buildChunk(req.region, req.cx, req.cz);
    const handle = this.adapter.create(data, req.region);
    try { handle.setActive(req.region.id === this.region.id); }
    catch (error) { handle.dispose(); throw error; }
    this.resident.set(req.key, { data, handle });
    this.stats.builds++; this.stats.bytes += data.bytes;
    this.stats.peakResidents = Math.max(this.stats.peakResidents, this.resident.size);
    this.stats.peakBytes = Math.max(this.stats.peakBytes, this.stats.bytes);
  }
  private unload(key: string) {
    const r = this.resident.get(key); if (!r) return;
    r.handle.dispose(); this.stats.bytes -= r.data.bytes; this.stats.disposals++; this.resident.delete(key);
  }
  private desired(): Request[] {
    const out: Request[] = [];
    if (this.transition) {
      const c = chunkCoords(this.transition.arrival.x, this.transition.arrival.z);
      out.push(this.request(regionById(this.transition.target), c.cx, c.cz));
    }
    const c = chunkCoords(this.player.x, this.player.z);
    const nearby: Request[] = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const cx = c.cx + dx, cz = c.cz + dz;
      if (Math.abs(cx) <= this.region.radius && Math.abs(cz) <= this.region.radius) nearby.push(this.request(this.region, cx, cz));
    }
    nearby.sort((a, b) => Math.hypot(a.cx - c.cx, a.cz - c.cz) - Math.hypot(b.cx - c.cx, b.cz - c.cz) || a.key.localeCompare(b.key));
    return [...out, ...nearby];
  }
  private reconcile() {
    const desired = this.desired();
    if (this.policy === 'streamed') {
      const keys = new Set(desired.map(r => r.key));
      for (const key of this.resident.keys()) if (!keys.has(key)) this.unload(key);
    }
    this.queue = desired.filter(r => !this.resident.has(r.key));
  }
  private event(s: string) { if (this.events.length === 64) { this.events.shift(); this.stats.droppedEvents++; } this.events.push(s); }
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
    this.error = ''; this.reconcile(); this.event('Preparing ' + r.name); return true;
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
    while (this.queue.length && built < BUILDS_PER_TICK) {
      if (this.policy === 'streamed' && this.resident.size >= RESIDENT_LIMIT) break;
      try { this.load(this.queue.shift()!); built++; }
      catch (e) { this.error = String(e); this.event('Chunk construction failed; retained current region.'); this.cancelTransition(); break; }
    }
    this.stats.maxBuildsPerTick = Math.max(this.stats.maxBuildsPerTick, built);
    if (this.transition) {
      this.transition.age++;
      const c = chunkCoords(this.transition.arrival.x, this.transition.arrival.z);
      if (this.transition.age >= 6 && this.resident.has(chunkKey(this.transition.target, c.cx, c.cz))) this.commitTransition();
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
    for (const pickup of this.region.pickups) {
      if (!this.collected.has(pickup.id) && Math.hypot(p.x - pickup.x, p.z - pickup.z) < 1.5 && Math.abs(p.y - heightAt(this.region, pickup.x, pickup.z)) < 2.5) {
        this.collected.add(pickup.id); this.event('Survey seal: ' + pickup.label);
      }
    }
    const portal = this.nearestPortal(); this.prompt = portal ? portal.label : '';
    if (input.interact && portal) {
      if (portal.requires && !this.flags.has(portal.requires)) this.event('Needs ' + portal.requires);
      else this.requestTransition(portal.target, portal.arrival, portal.label);
    }
  }
  snapshot(): CandidateSave {
    // A pending travel always saves the safe source location, never an uncommitted destination.
    return { schemaVersion: 3, regionId: this.region.id, position: { x: this.player.x, z: this.player.z }, form: this.player.form,
      collectedIds: [...this.collected].sort(), visitedRegions: [...this.visited].sort(), flags: [...this.flags].sort(), elapsedTicks: this.ticks,
      ...(this.legacy === undefined ? {} : { legacy: this.legacy }) };
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; this.transition = null; this.queue.length = 0; this.events.length = 0;
    for (const key of this.resident.keys()) this.unload(key);
  }
}
