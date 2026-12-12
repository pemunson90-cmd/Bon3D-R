import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { DRAIN_COMB_CLEARED, DRAIN_COMB_GRATE, drainCombSite } from '../sim/forest-drain-comb';
import { lerp, type V3 } from '../sim/math';
import { at, box, merge } from './geo';

function strip(points: readonly V3[]) {
  const positions: number[] = [];
  for (const [i, p] of points.entries()) {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const dx = next.x - prev.x, dz = next.z - prev.z;
    const length = Math.hypot(dx, dz);
    const width = i === points.length - 1 ? .73 : .42;
    const ox = dz * width / length, oz = -dx * width / length;
    positions.push(p.x - ox, p.y + .139, p.z - oz, p.x + ox, p.y + .139, p.z + oz);
  }
  const indices: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = 2 * i;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return geometry;
}

export class DrainCombView {
  readonly group = new THREE.Group();
  private readonly pond = new THREE.Mesh(new THREE.CircleGeometry(1, 14),
    new THREE.MeshBasicMaterial({ color: 0x675641, side: THREE.DoubleSide, transparent: true, opacity: .9, depthWrite: false }));
  private readonly gauge = new THREE.Mesh(merge([
    at(box(.21, .058, .04, 0x82bdac), 0, 0, 0),
    at(box(.045, .15, .052, 0xc9ab65), -.065, .035, 0),
  ]), new THREE.MeshBasicMaterial({ vertexColors: true }));
  private readonly rake = new THREE.Mesh(merge([
    at(box(1.34, .15, .16, 0x715d42), 0, .53, 0),
    ...[-.5, -.25, 0, .25, .5].map(x => at(box(.09, .55, .11, 0x474f4b), x, .24, 0, -.12)),
  ]), new THREE.MeshBasicMaterial({ vertexColors: true }));
  private readonly flow = new THREE.Group();
  private readonly streaks: THREE.Mesh[];
  private readonly site: ReturnType<typeof drainCombSite>;
  private readonly distances: number[] = [0];

  constructor(level: Level) {
    this.group.visible = false;
    this.site = drainCombSite(level);
    const site = this.site;
    const material = new THREE.MeshBasicMaterial({ color: 0xa4ccbb, transparent: true, opacity: .58, depthWrite: false, side: THREE.DoubleSide });
    const geometry = new THREE.PlaneGeometry(.06, .66);
    this.streaks = Array.from({ length: 7 }, () => new THREE.Mesh(geometry, material));
    if (!site) return;

    const bed = new THREE.Mesh(strip(site.runnel), new THREE.MeshBasicMaterial({
      color: 0x568c87, transparent: true, opacity: .79, side: THREE.DoubleSide, depthWrite: false,
    }));
    for (const [i, p] of site.runnel.entries()) {
      if (!i) continue;
      const previous = site.runnel[i - 1];
      this.distances.push(this.distances[i - 1] + Math.hypot(p.x - previous.x, p.z - previous.z));
    }
    this.flow.add(bed, ...this.streaks);
    this.pond.position.set(site.backwater.x, site.backwater.y + .22, site.backwater.z);
    this.pond.rotation.x = -Math.PI / 2;
    this.pond.scale.set(1.2, .64, 1);
    this.group.add(this.pond, this.gauge, this.rake, this.flow);
  }

  update(game: Game, visible: boolean) {
    const site = this.site;
    this.group.visible = visible && !!site;
    if (!this.group.visible || !site) return;

    const clear = game.flags.has(DRAIN_COMB_CLEARED);
    const rise = game.gateAmt[DRAIN_COMB_GRATE] ?? 0;
    this.rake.position.set(site.backwater.x, site.backwater.y + .04 + rise * 1.05, site.backwater.z);
    this.flow.visible = clear;
    this.pond.visible = !clear;
    this.gauge.position.set(site.gaugeFloat.x, site.gaugeFloat.y + (clear ? 0 : .31), site.gaugeFloat.z);
    if (!clear) return;
    const length = this.distances[this.distances.length - 1];
    for (const [index, mesh] of this.streaks.entries()) {
      const d = (game.time * 2.5 + length * index / this.streaks.length) % length;
      const i = this.distances.findIndex(point => point > d);
      if (i < 1) continue;
      const a = site.runnel[i - 1], b = site.runnel[i];
      const t = (d - this.distances[i - 1]) / (this.distances[i] - this.distances[i - 1]);
      const dx = b.x - a.x, dz = b.z - a.z, distance = Math.hypot(dx, dz);
      const bank = (index % 3 - 1) * .18;
      mesh.position.set(lerp(a.x, b.x, t) + bank * dz / distance, lerp(a.y, b.y, t) + .16,
        lerp(a.z, b.z, t) - bank * dx / distance);
      mesh.rotation.set(-Math.PI / 2 - Math.atan2(b.y - a.y, distance), Math.atan2(dx, dz), 0, 'YXZ');
    }
  }
}
