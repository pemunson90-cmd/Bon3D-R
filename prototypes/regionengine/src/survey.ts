import { CHUNK_SIZE, type Controls, type Point, type Portal } from './contracts.ts';
import { RegionEngine, idleControls } from './engine.ts';
import { REGIONS, regionById } from './regions.ts';

/** The browser tour and long-run evidence share ordinary simulation inputs. No teleport API is used. */
export class SurveyDriver {
  done = false;
  status = 'Preparing survey';
  error = '';
  private iterator: Generator<Controls> | null = null;
  private bound: RegionEngine | null = null;
  private cycles: number;
  private excursions: boolean;
  constructor(options: { cycles?: number; excursions?: boolean } = {}) {
    this.cycles = Math.max(1, Math.min(30, Math.floor(options.cycles ?? 1)));
    this.excursions = options.excursions ?? false;
  }
  next(engine: RegionEngine): Controls {
    if (this.bound !== engine) {
      this.bound = engine; this.iterator = this.run(engine); this.done = false; this.error = '';
    }
    if (this.done) return idleControls();
    try {
      const step = this.iterator!.next();
      if (step.done) { this.done = true; this.status = 'Survey complete. All stops revisited with ordinary controls.'; return idleControls(); }
      return step.value;
    } catch (error) {
      this.done = true; this.error = String(error); this.status = 'Survey stopped: ' + this.error;
      return idleControls();
    }
  }
  private *idle(ticks: number): Generator<Controls> { for (let i = 0; i < ticks; i++) yield idleControls(); }
  private *walk(engine: RegionEngine, point: Point, jump = false): Generator<Controls> {
    let count = 0;
    while (Math.hypot(point.x - engine.player.x, point.z - engine.player.z) > .2) {
      if (++count > 6000) throw Error(`Movement timed out in ${engine.region.id}`);
      const dx = point.x - engine.player.x, dz = point.z - engine.player.z;
      const length = Math.max(1, Math.hypot(dx, dz));
      yield { ...idleControls(), x: dx / length, z: dz / length, sprint: true, jump: jump && count === 1 };
    }
    let landing = 0;
    while (!engine.player.grounded) {
      if (++landing > 180) throw Error('Landing did not complete');
      yield idleControls();
    }
    yield* this.idle(12);
  }
  private path(from: string, target: string): Portal[] {
    const queue: { id: string; path: Portal[] }[] = [{ id: from, path: [] }];
    const seen = new Set([from]);
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head];
      if (current.id === target) return current.path;
      for (const portal of regionById(current.id).portals) {
        // The shared tour proves that the complete world remains reachable without optional shortcuts.
        if (portal.requires || seen.has(portal.target)) continue;
        seen.add(portal.target); queue.push({ id: portal.target, path: [...current.path, portal] });
      }
    }
    throw Error(`No ungated route from ${from} to ${target}`);
  }
  private *travel(engine: RegionEngine, target: string): Generator<Controls> {
    for (const portal of this.path(engine.region.id, target)) {
      this.status = portal.label;
      yield* this.walk(engine, portal);
      if (engine.nearestPortal()?.id !== portal.id) throw Error(`Portal ${portal.id} is not reachable at its entrance`);
      yield { ...idleControls(), interact: true };
      let waited = 0;
      while (engine.transition) {
        if (++waited > 1200) throw Error(`Travel timed out: ${portal.label}`);
        yield idleControls();
      }
      if (engine.region.id !== portal.target) throw Error(`Travel did not commit: ${portal.label}`);
      yield* this.idle(12);
    }
  }
  private *run(engine: RegionEngine): Generator<Controls> {
    yield* this.idle(12);
    for (let cycle = 0; cycle < this.cycles; cycle++) {
      for (const region of REGIONS) {
        yield* this.travel(engine, region.id);
        this.status = `Survey ${cycle + 1}/${this.cycles}: ${region.name}`;
        for (const pickup of region.pickups) {
          yield* this.walk(engine, pickup, true);
          if (!engine.collected.has(pickup.id)) throw Error(`Survey seal ${pickup.id} was not collected`);
        }
        if (region.task && !engine.flags.has(region.task.rewardFlag)) {
          let task = engine.taskStatus();
          while (task && !task.complete && task.target) {
            const previousStage = task.stage;
            this.status = `${region.task.title}: stage ${task.stage + 1}/${task.total}`;
            if (task.target.form && engine.player.form !== task.target.form) yield { ...idleControls(), form: true };
            yield* this.walk(engine, task.target);
            yield* this.idle(18);
            task = engine.taskStatus();
            if (task && !task.complete && task.stage === previousStage) throw Error(`Activity stage did not complete: ${region.task.id}/${previousStage}`);
          }
          if (!engine.flags.has(region.task.rewardFlag)) throw Error(`Activity reward missing: ${region.task.id}`);
        }
        if (this.excursions) {
          this.status = `Boundary survey: ${region.name}`;
          const reach = region.radius * CHUNK_SIZE + 4;
          yield* this.walk(engine, { x: reach, z: reach * .8 });
          yield* this.walk(engine, { x: -reach, z: -reach * .8 });
          yield* this.walk(engine, region.spawn);
        }
      }
      yield* this.travel(engine, REGIONS[0].id);
    }
  }
}
