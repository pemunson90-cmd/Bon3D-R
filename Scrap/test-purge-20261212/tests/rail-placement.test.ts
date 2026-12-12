// Pure state and procedural mesh evidence. No browser, canvas, renderer or GPU is created.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Game } from '../src/sim/game';
import { emptyInput, Form } from '../src/sim/player';
import { railPos, STATIONS } from '../src/sim/rail';
import { surfaceBelow } from '../src/sim/colliders';
import { PlayerView } from '../src/render/characters';
import { CART_BODY_BOXES, cartPoint, cartPose, cartRiderLocal, RAIL_HEIGHT } from '../src/sim/cart';
import { Bot } from './bot';

const DT = 1 / 60;
function ready(form: Form = 'torso') {
  const g = new Game();
  g.newGame(); g.mode = 'play'; g.cutscene = null;
  g.defeated.add('francis'); g.repairDerived(); g.recomputeCaps();
  g.player.setForm(form, g.cols, true);
  g.quickTravel('stationA');
  return g;
}
function finishAt(g: Game, station: string) {
  const c = g.cart;
  c.seg = station === 'stationB' ? 'seg_b' : 'seg_a';
  c.dir = station === 'stationB' ? 1 : -1;
  c.s = c.dir > 0 ? g.level.rail.segs[c.seg].length - 0.001 : 0.001;
  c.speed = 6;
  railPos(g.level.rail.segs[c.seg], c.s, c.pos, c.tan);
  g.step(DT, emptyInput());
}
function visibleBounds(root: THREE.Object3D) {
  const bounds = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverseVisible(obj => {
    if (!(obj instanceof THREE.Mesh)) return;
    const attr = obj.geometry.getAttribute('position');
    for (let i = 0; i < attr.count; i++) {
      bounds.expandByPoint(new THREE.Vector3().fromBufferAttribute(attr, i).applyMatrix4(obj.matrixWorld));
    }
  });
  return bounds;
}

describe('rail placement', () => {
  it.each(['torso', 'upright'] as Form[])('places %s on the cart on the boarding frame', form => {
    const g = ready(form);
    g.board('stationA');
    expect(Math.hypot(g.player.pos.x - g.cart.pos.x, g.player.pos.z - g.cart.pos.z)).toBeLessThan(0.3);
    expect(g.player.pos.y - g.cart.pos.y).toBeGreaterThan(0.9);
    expect(g.player.prev).toEqual(g.player.pos);
    expect(g.cart.prev).toEqual(g.cart.pos);
  });

  it('drops buffered on-foot motion when boarding', () => {
    const g = ready();
    g.player.jumpBuf = 0.1; g.player.coyote = 0.1; g.player.airTime = 0.2;
    g.player.thrustT = 0.12; g.player.landSquash = 0.8;
    g.board('stationA');
    expect([g.player.jumpBuf, g.player.coyote, g.player.airTime, g.player.thrustT, g.player.landSquash]).toEqual([0, 0, 0, 0, 0]);
  });

  it.each(['stationA', 'stationB'])('clears cart interpolation when parking at %s mid-hop', station => {
    const g = ready();
    g.board(station === 'stationB' ? 'stationA' : 'stationB');
    g.cart.hopY = 0.9; g.cart.hopV = -2;
    finishAt(g, station);
    expect(g.cart.riding).toBe(false);
    expect(g.cart.prev).toEqual(g.cart.pos);
    expect(g.cart.prevHop).toBe(0);
  });

  it.each(['torso', 'upright'] as Form[])('returns %s to supported station height on arrival and quick travel', form => {
    const g = ready(form);
    for (const station of ['stationB', 'stationA']) {
      g.board(station === 'stationB' ? 'stationA' : 'stationB');
      finishAt(g, station);
      const p = g.player, st = STATIONS[station];
      const floor = surfaceBelow(g.cols, st.platform.x, st.platform.y, st.platform.z, 2)!;
      expect(p.pos.y - p.r - floor).toBeCloseTo(0, 3);
      expect(p.grounded).toBe(true);
      expect(p.prev).toEqual(p.pos);
      const height = p.pos.y;
      g.step(DT, emptyInput());
      expect(p.pos.y).toBeCloseTo(height, 3);
      g.quickTravel(station);
      expect(p.pos.y - p.r - floor).toBeCloseTo(0, 3);
    }
  });

  it.each(['torso', 'upright'] as Form[])('keeps both parked tubs solid for %s approaching from the platform', form => {
    const g = ready(form);
    for (const station of ['stationA', 'stationB']) {
      g.quickTravel(station);
      for (let i = 0; i < 60; i++) g.step(DT, { ...emptyInput(), mx: station === 'stationA' ? 1 : 0, mz: station === 'stationB' ? -1 : 0 });
      // A low torso at Belfry meets the wheels; the other approaches meet the wider tub wall.
      if (station === 'stationB') expect(g.player.pos.z).toBeGreaterThan(form === 'torso' ? -49.25 : -48.85);
      else expect(g.player.pos.x).toBeLessThan(60);
      expect(g.prompt?.kind).toBe('board');
    }
  });

  it.each(['torso', 'upright'] as Form[])('keeps the actual %s rider mesh above the cart floor after motion', form => {
    const g = ready(form);
    for (const bone of ['lumbar', 'sword', 'wing']) g.bones.add(bone);
    const material = new THREE.MeshBasicMaterial();
    const view = new PlayerView({ vc: material, vc2: material, glow: material });
    g.player.vel.x = 6; g.player.rollPhase = 1.3; g.player.gliding = true; g.player.airJumps = 1;
    view.update(g, 0.2, 1, 0.2);
    g.board('stationA');
    const bounds = new THREE.Box3();
    for (let frame = 0; frame < 90; frame++) {
      view.update(g, DT, 0.5, 0.2 + frame * DT);
      view.root.position.copy(cartRiderLocal(form === 'upright'));
      view.root.rotation.set(0, 0, 0);
      bounds.union(visibleBounds(view.root));
    }
    console.log('rider bounds', form, bounds.min.toArray(), bounds.max.toArray());
    expect(bounds.min.y).toBeGreaterThanOrEqual(0.48);
    expect(Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x))).toBeLessThan(0.69);
    expect(Math.max(Math.abs(bounds.min.z), Math.abs(bounds.max.z))).toBeLessThan(0.99);
  });

  it.each(['left', 'right'] as const)('keeps the body on the same pitched and hopping cart on the %s route in both directions', side => {
    const g = ready('upright'), bot = new Bot(g);
    let maxAnchorError = 0, maxPitch = 0, maxHop = 0;
    const step = g.step.bind(g);
    g.step = (dt, input) => {
      step(dt, input);
      if (!g.cart.riding) return;
      const c = g.cart;
      // Independent Three transform, matching the drawn root, at a complete simulation step.
      const drawn = new THREE.Vector3().copy(cartRiderLocal(true)).applyEuler(new THREE.Euler(c.pitch, c.yaw, 0, 'YXZ'))
        .add(new THREE.Vector3(c.pos.x, c.pos.y + RAIL_HEIGHT / 2 + c.hopY, c.pos.z));
      maxAnchorError = Math.max(maxAnchorError, drawn.distanceTo(new THREE.Vector3().copy(g.player.pos)));
      maxPitch = Math.max(maxPitch, Math.abs(c.pitch)); maxHop = Math.max(maxHop, c.hopY);
      for (const alpha of [0, 0.5, 1]) {
        const pose = cartPose(c, alpha);
        const rider = cartPoint(pose, cartRiderLocal(true), { x: 0, y: 0, z: 0 });
        const rendered = new THREE.Vector3().copy(cartRiderLocal(true))
          .applyEuler(new THREE.Euler(pose.pitch, pose.yaw, 0, 'YXZ')).add(new THREE.Vector3(pose.x, pose.y, pose.z));
        expect(rendered.distanceTo(new THREE.Vector3().copy(rider))).toBeLessThan(1e-12);
      }
    };
    g.board('stationA'); bot.ride(side);
    expect(g.cart.at).toBe('stationB');
    g.board('stationB'); bot.ride(side);
    expect(g.cart.at).toBe('stationA');
    expect(g.player.form).toBe('upright');
    expect(maxAnchorError).toBeLessThan(1e-12);
    expect(maxPitch).toBeGreaterThan(0.1);
    if (g.flags.has('rode:seg_scenic')) expect(maxHop).toBeGreaterThan(1);
    console.log('ride anchors', side, { maxAnchorError, maxPitch, maxHop });
  });

  it('parks the visible cart and its solids together after a mid-ride checkpoint recovery', () => {
    const g = ready();
    g.board('stationA');
    for (let i = 0; i < 150; i++) g.step(DT, emptyInput());
    g.respawn();
    expect(g.cart.riding).toBe(false);
    expect(g.cart.pos).toEqual(g.level.rail.nodes.stA.pos);
    expect(g.cart.prev).toEqual(g.cart.pos);
    expect(g.cart.hopY).toBe(0);
    expect(g.mode).toBe('play');
    g.step(DT, emptyInput());
    expect(g.cols.filter(c => c.id.startsWith('cart_tub_')).every(c => c.on && Math.abs(c.c.x - g.cart.pos.x) < 2)).toBe(true);
    g.newGame();
    expect(g.cols.filter(c => c.id.startsWith('cart_tub_')).every(c => !c.on)).toBe(true);
  });

  it.each(['torso', 'upright'] as Form[])('does not leave the stopped %s mesh inside the parked tub', form => {
    const g = ready(form);
    g.quickTravel('stationB');
    for (let i = 0; i < 90; i++) g.step(DT, { ...emptyInput(), mz: -1 });
    for (let i = 0; i < 30; i++) g.step(DT, emptyInput());
    const mat = new THREE.MeshBasicMaterial(), view = new PlayerView({ vc: mat, vc2: mat, glow: mat });
    for (let i = 0; i < 90; i++) view.update(g, DT, 1, i * DT);
    view.root.updateMatrixWorld(true);
    const pose = cartPose(g.cart), inverse = new THREE.Matrix4().compose(new THREE.Vector3(pose.x, pose.y, pose.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.pitch, pose.yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)).invert();
    const solids = CART_BODY_BOXES.map(b => new THREE.Box3(new THREE.Vector3(b.x - b.w / 2, b.y - b.h / 2, b.z - b.d / 2),
      new THREE.Vector3(b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2)));
    let intersections = 0;
    view.root.traverseVisible(obj => {
      if (!(obj instanceof THREE.Mesh)) return;
      const attr = obj.geometry.getAttribute('position'), index = obj.geometry.index;
      const transform = inverse.clone().multiply(obj.matrixWorld);
      for (let i = 0; i < (index?.count ?? attr.count); i += 3) {
        const points = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(attr, index ? index.getX(i + j) : i + j).applyMatrix4(transform));
        const triangle = new THREE.Triangle(points[0], points[1], points[2]);
        intersections += solids.filter(s => s.intersectsTriangle(triangle)).length;
      }
    });
    console.log('parked tub intersections', form, { intersections, player: g.player.pos });
    expect(intersections).toBe(0);
  });
});
