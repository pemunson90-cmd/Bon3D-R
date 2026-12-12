import { deadEndBuildingProp } from './dead-end-region-buildings';
// Decorative props, all built from primitives in code and merged into the static batches.
import * as THREE from 'three/webgpu';
import { box, cyl, sph, cone, torus, plane, at, merge, shade } from './geo';
import { Batcher } from './batch';
import { textTexture } from './textures';
import { PropDef } from '../sim/level';
import { architectureBoxes, STATION_POSTS, STATION_SIGN_Y } from './architecture';
import { interiorFurnishing } from './interior-furnishings';
import { tributaryProp } from './tributary';
import { gardenProp } from './garden-props';
import { quayStairProp } from './quay-stair';
import { hnProp } from './heights-nile';
import { gbProp } from './great-beyond';

export const C = {
  bone: 0xe9e2c8, wood: 0x6b4a2a, dwood: 0x3d2a18, iron: 0x3a3d46, stone: 0x8a8c82, dstone: 0x55574f,
  orange: 0xe8862a, amber: 0xf2b24a, wine: 0x7a2d42, gold: 0xd9a441, green: 0x7dffb0, copper: 0xb26c3c,
  rock: 0x4b4a5a, moss: 0x4f7d3a, black: 0x16141c, red: 0xc23a3a, cloth: 0x6a2a4a, paper: 0xe6dcb8,
};

export interface Glow { x: number; y: number; z: number; color: number; size: number; flicker: number }
export interface Spinner { obj: THREE.Object3D; speed: number; axis: 'x' | 'y' | 'z' }
export interface Emitter { x: number; y: number; z: number; kind: string; rate: number; acc: number }
export interface PropCtx {
  b: Batcher;
  scene: THREE.Object3D;
  glows: Glow[];
  spinners: Spinner[];
  emitters: Emitter[];
  vcMat: THREE.Material;
  signs?: ReadingSigns;
}

/** Flat text board (unlit so it stays readable at night). `yaw` faces the text along (sin yaw, cos yaw). */
export function textBoard(ctx: PropCtx, text: string, x: number, y: number, z: number, yaw: number, w: number, h: number,
  opts: { bg?: string; fg?: string; border?: string; both?: boolean; tw?: number; th?: number } = {}) {
  const tex = textTexture(text, { w: opts.tw ?? 256, h: opts.th ?? Math.round(256 * h / w), bg: opts.bg, fg: opts.fg, border: opts.border });
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const g = new THREE.PlaneGeometry(w, h);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z); m.rotation.y = yaw;
  ctx.scene.add(m);
  if (opts.both !== false) {
    const m2 = new THREE.Mesh(g, mat);
    m2.position.set(x - Math.sin(yaw) * 0.09, y, z - Math.cos(yaw) * 0.09); m2.rotation.y = yaw + Math.PI;
    ctx.scene.add(m2);
    m.position.x += Math.sin(yaw) * 0.045; m.position.z += Math.cos(yaw) * 0.045;
  }
  return m;
}

function gearGeo(r: number, color: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [at(cyl(r, r, 0.35, 14, color), 0, 0, 0, Math.PI / 2)];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    parts.push(at(box(0.34 * r, 0.42 * r, 0.33, shade(color, 0.9)), Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0, 0, 0, a - Math.PI / 2));
  }
  parts.push(at(cyl(r * 0.28, r * 0.28, 0.5, 8, shade(color, 0.6)), 0, 0, 0, Math.PI / 2));
  return merge(parts);
}

export function buildProp(ctx: PropCtx, p: PropDef) {
  const { b } = ctx;
  const add = (parts: THREE.BufferGeometry[], mat = 'vc') => b.add(mat, merge(parts), p.x, p.y, p.z, p.yaw, p.s);
  const workshop = deadEndBuildingProp(p.type); if (workshop) { add(workshop); return; }
  const beyond = gbProp(p.type); if (beyond) { add(beyond); return; }
  const heightsNile = hnProp(p.type);
  if (heightsNile) { add(heightsNile); return; }
  const woods = tributaryProp(p.type);
  if (woods) { add(woods); return; }
  const furnishing = interiorFurnishing(p.type);
  if (furnishing) { add(furnishing); return; }
  const garden = gardenProp(p.type);
  if (garden) { add(garden); return; }
  const quay = quayStairProp(p.type);
  if (quay) { add(quay); return; }
  const architecture = () => architectureBoxes(p.type).map(part =>
    at(box(part.w, part.h, part.d, part.color, part.shade), part.x, part.y, part.z, part.pitch, part.yaw));
  const fwd = (d: number, side = 0) => [p.x + Math.sin(p.yaw) * d + Math.cos(p.yaw) * side, p.z + Math.cos(p.yaw) * d - Math.sin(p.yaw) * side];
  switch (p.type) {
    case 'civic_window': {
      add([at(box(1.06, 1.38, 0.08, C.iron), 0, 0, 0),
        at(box(0.82, 1.1, 0.04, 0xebcb8b), 0, 0, 0.06),
        at(box(0.07, 1.16, 0.06, C.dwood), 0, 0, 0.1),
        at(box(0.92, 0.07, 0.06, C.dwood), 0, 0.05, 0.1),
        at(box(1.22, 0.16, 0.28, 0xa89683), 0, -0.73, 0.04)]);
      break;
    }
    case 'civic_clock': {
      const face = (r: number, z: number, color: number) => at(cyl(r, r, 0.09, 24, color), 0, 1.9, z, Math.PI / 2);
      const ticks = Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6;
        return at(box(0.055, 0.18, 0.045, C.iron), 0.78 * Math.sin(a), 1.9 + 0.78 * Math.cos(a), 0.62, 0, 0, -a);
      });
      add([at(box(2.4, 3.3, 1, 0x6f626e), 0, 1.65, 0), at(cone(1.85, 1.2, 4, 0x5b857a), 0, 3.83, 0, 0, Math.PI / 4),
        face(1.04, 0.51, C.copper), face(0.91, 0.56, C.paper), ...ticks,
        at(box(0.07, 0.68, 0.06, C.iron), 0, 2.21, 0.67),
        at(box(0.45, 0.095, 0.06, C.iron), -0.18, 2.01, 0.68, 0, 0, -0.52)]);
      break;
    }
    case 'civic_water': {
      const ripples = Array.from({ length: 34 }, (_, i) =>
        at(box(0.45 + (i % 5) * 0.25, 0.016, 0.035, i % 3 ? 0x547e83 : 0x8f9a8c),
          Math.sin(i * 3.81) * 3.9, 0.025, -15.5 + i * 0.93, 0, Math.sin(i) * 0.15));
      add([box(9.96, 0.025, 32.96, 0x315662), ...ripples]);
      break;
    }
    case 'b1_bell': {
      // The hanger joins the survey beam above the legacy solid around the caliper body.
      add([at(cyl(0.10, 0.10, 0.88, 8, C.iron), 0, 1.4, 0),
        at(box(1.9, 0.24, 0.32, 0xc5aa78), 0, 0.9, 0),
        at(box(0.23, 2.0, 0.32, 0xc5aa78), -0.78, -0.05, 0),
        at(box(0.23, 1.8, 0.32, 0xc5aa78), 0.78, 0.08, 0),
        ...[-1, 1].map(side => at(box(0.47, 0.2, 0.32, 0xc5aa78), side * 0.56, -0.85, 0)),
        ...[-0.6, -0.3, 0, 0.3, 0.6].map(x => at(box(0.035, 0.16, 0.025, 0x302b28), x, 0.9, 0.18))]);
      break;
    }
    case 'sign': {
      if (ctx.signs) { ctx.signs.add(ctx,p); break; }
      add([at(cyl(0.07, 0.09, 1.5, 6, C.dwood), 0, 0.75, 0), at(box(1.6, 0.62, 0.08, C.wood), 0, 1.3, 0)]);
      textBoard(ctx, p.text ?? '', p.x, p.y + 1.3, p.z, p.yaw, 1.5, 0.52, { tw: 256, th: 88 });
      break;
    }
    case 'spiretop': {
      add([
        at(cone(2.3, 5, 6, 0x2f3344, 0x23263a), 0.4, 2.2, 0.2, 0.12, 0, -0.2),
        at(cone(1.2, 3.4, 5, 0x363a50, 0x23263a), -1.1, 1.4, -0.4, -0.2, 0, 0.35),
        at(cone(0.9, 2.6, 5, 0x363a50, 0x23263a), 0.9, 1.1, -1.0, 0.3, 0, -0.5),
      ]);
      const rings: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 6; i++) rings.push(at(cyl(2.26, 2.26, 0.12, 14, C.green, C.green), 0, -3.4 - i * 3.6, 0));
      b.add('glow', merge(rings), p.x, p.y, p.z, 0, 1);
      ctx.glows.push({ x: p.x, y: p.y + 3.4, z: p.z, color: 0x7dffb0, size: 9, flicker: 0.25 });
      break;
    }
    case 'scoreboard': {
      add([at(box(6.4, 2.3, 0.3, C.dwood), 0, 0, 0), at(box(6.8, 0.25, 0.4, C.iron), 0, 1.25, 0), at(cyl(0.08, 0.08, 1.0, 5, C.iron), -2.6, 1.7, 0), at(cyl(0.08, 0.08, 1.0, 5, C.iron), 2.6, 1.7, 0)]);
      textBoard(ctx, 'GOOD 0 : 1 EVIL', p.x, p.y + 0.25, p.z + 0.17, 0, 5.9, 1.3, { bg: '#16141c', fg: '#f2b24a', border: '#3a2a1c', both: false, tw: 512, th: 112 });
      textBoard(ctx, 'FINAL  ·  THANKS FOR PLAYING BONED II', p.x, p.y - 0.75, p.z + 0.17, 0, 5.9, 0.42, { bg: '#16141c', fg: '#c9c2a8', border: '#16141c', both: false, tw: 512, th: 40 });
      break;
    }
    case 'banner': {
      add([at(cyl(0.08, 0.1, 5.2, 6, C.dwood), -2.9, -2.4, 0), at(cyl(0.08, 0.1, 5.2, 6, C.dwood), 2.9, -2.4, 0)]);
      textBoard(ctx, p.text ?? '', p.x, p.y - 0.4, p.z, p.yaw, 5.6, 1.1, { bg: '#5a1f2e', fg: '#f1e2b8', border: '#d9a441', tw: 512, th: 100 });
      break;
    }
    case 'pedestal':
      add([at(cyl(0.55, 0.7, 0.25, 8, C.stone), 0, 0.12, 0), at(cyl(0.38, 0.45, 0.5, 8, C.stone), 0, 0.5, 0), at(cyl(0.6, 0.5, 0.14, 8, C.gold), 0, 0.8, 0)]);
      break;
    case 'crater': break;   // now a scorch baked into the floor's vertex colours (bake.ts)
    case 'chalk': {
      // chalk outline of where the rest of him used to be
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const c = cv.getContext('2d')!;
      c.strokeStyle = 'rgba(240,240,230,0.9)'; c.lineWidth = 5; c.setLineDash([12, 7]); c.lineCap = 'round';
      c.beginPath(); c.arc(128, 44, 22, 0, 6.3); c.stroke();
      c.beginPath(); c.moveTo(128, 70); c.lineTo(128, 150); c.moveTo(128, 90); c.lineTo(70, 130); c.moveTo(128, 90); c.lineTo(190, 126);
      c.moveTo(128, 150); c.lineTo(92, 226); c.moveTo(128, 150); c.lineTo(166, 226); c.stroke();
      c.setLineDash([]); c.fillStyle = 'rgba(240,240,230,0.95)'; c.font = 'bold 15px Georgia, serif';
      c.fillText('MISSING', 150, 40); c.fillText('MISSING', 28, 150); c.fillText('ALSO MISSING', 150, 190);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = p.yaw; m.position.set(p.x, p.y, p.z); m.renderOrder = 1;
      ctx.scene.add(m);
      break;
    }
    case 'throne': {
      const st = 0x4a4458, dk = 0x2f2a3c;
      const parts = [
        at(box(4.4, 0.5, 2.8, st, dk), 0, 0.25, 0), at(box(3.4, 0.5, 2.2, st, dk), 0, 0.75, 0),
        at(box(1.9, 0.5, 1.5, 0x5a2333), 0, 1.25, 0.1), at(box(2.3, 4.4, 0.5, st, dk), 0, 3.2, -0.75),
        at(box(0.45, 1.1, 1.5, st, dk), -1.15, 1.6, 0.1), at(box(0.45, 1.1, 1.5, st, dk), 1.15, 1.6, 0.1),
        at(cone(0.3, 1.5, 5, C.gold), -0.9, 6.1, -0.75), at(cone(0.3, 1.5, 5, C.gold), 0.9, 6.1, -0.75), at(cone(0.38, 2.1, 5, C.gold), 0, 6.4, -0.75),
        at(box(1.6, 0.9, 0.12, 0x5a2333), 0, 4.2, -0.48),
      ];
      add(parts);
      // a note left on the seat
      textBoard(ctx, 'BACK IN 5 SEQUELS', p.x, p.y + 1.9, p.z + 0.5, 0, 1.5, 0.42, { bg: '#e6dcb8', fg: '#2a1c18', border: '#8a7a50', both: false, tw: 256, th: 72 });
      break;
    }
    case 'debris': {
      const parts: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 4; i++) parts.push(at(box(0.3 + (i % 2) * 0.2, 0.18 + (i % 3) * 0.08, 0.34, C.stone, C.dstone), Math.cos(i * 2.1) * 0.5, 0.1, Math.sin(i * 2.1) * 0.5, 0.3 * i, i, 0.2 * i));
      add(parts);
      break;
    }
    case 'torch':
      add([at(cyl(0.08, 0.12, 2.4, 6, C.iron), 0, 1.2, 0), at(cyl(0.34, 0.16, 0.34, 7, C.iron), 0, 2.5, 0)]);
      b.add('glow', at(cone(0.22, 0.55, 5, 0xffd27a, 0xff7a2a), 0, 2.95, 0), p.x, p.y, p.z, 0, 1);
      ctx.emitters.push({ x: p.x, y: p.y + 2.8, z: p.z, kind: 'flame', rate: 16, acc: 0 });
      ctx.glows.push({ x: p.x, y: p.y + 3.0, z: p.z, color: 0xff9a3a, size: 3.2, flicker: 0.5 });
      break;
    case 'swordstone':
      textBoard(ctx, 'PULL ME', p.x - 0.1, p.y + 0.5, p.z + 0.78, 0, 0.9, 0.3, { bg: '#e6dcb8', fg: '#2a1c18', border: '#8a7a50', both: false, tw: 192, th: 64 });
      break;
    case 'roof': {
      const a = p.a ?? 4, bb = p.b ?? 3, hgt = 1.9;
      const g = new THREE.BufferGeometry();
      const P: number[] = [], N: number[] = [], U: number[] = [], Cc: number[] = [];
      const tri = (v: number[][], n: number[], shadeK: number) => { for (const q of v) { P.push(q[0], q[1], q[2]); N.push(n[0], n[1], n[2]); U.push((q[0] + q[2]) * 0.5, q[1] * 0.6 + q[2] * 0.3); Cc.push(shadeK, shadeK, shadeK); } };
      const A = [-a, 0, bb], B2 = [a, 0, bb], Cq = [a, 0, -bb], D = [-a, 0, -bb], R1 = [-a, hgt, 0], R2 = [a, hgt, 0];
      const nl = Math.hypot(hgt, bb);
      tri([A, B2, R2], [0, bb / nl, hgt / nl], 1); tri([A, R2, R1], [0, bb / nl, hgt / nl], 1);
      tri([Cq, D, R1], [0, bb / nl, -hgt / nl], 0.8); tri([Cq, R1, R2], [0, bb / nl, -hgt / nl], 0.8);
      tri([D, A, R1], [-1, 0, 0], 0.7); tri([B2, Cq, R2], [1, 0, 0], 0.7);
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
      b.add('roof', g, p.x, p.y, p.z, p.yaw, 1);
      add([at(box(0.6, 1.5, 0.6, 0x5a3a34), a * 0.5, 1.5, -bb * 0.3), at(box(0.75, 0.16, 0.75, C.dstone), a * 0.5, 2.3, -bb * 0.3)]);
      break;
    }
    case 'timber_load': {
      // The pale crosscuts identify the same freight at both ends of the run.
      const load: THREE.BufferGeometry[] = [];
      for (let row = 0; row < 3; row++) {
        for (let log = 0; log < 3 - row; log++) {
          const x = (log - 1 + row / 2) * 1.06, y = 0.56 + row * 0.91;
          const length = 2.32 + ((row + log) % 3) * 0.12;
          load.push(at(cyl(0.55, 0.55, length, 9, 0x73533b), x, y, 0, Math.PI / 2));
          for (const side of [-1, 1]) {
            const end = side * length / 2;
            load.push(at(cyl(0.48, 0.48, 0.025, 9, 0xe1b37c), x, y, end, Math.PI / 2),
              at(cyl(0.28, 0.28, 0.025, 9, 0xcda16f), x + 0.04, y, end + side * 0.023, Math.PI / 2));
          }
        }
      }
      for (const side of [-1, 1]) {
        load.push(at(box(0.17, 2.78, 0.2, C.wood), side * 1.48, 1.39, 1.24));
      }
      add([...load, at(box(4.5, 1.08, 0.12, C.dwood), 0, 2.68, 1.36)]);
      const [fx, fz] = fwd(1.43);
      textBoard(ctx, p.text ?? '', fx, p.y + 2.68, fz, p.yaw, 4.41, 1.0,
        {both: false, tw: 512, th: 96, bg: '#f0d7a2', fg: '#33271c', border: '#986638'});
      break;
    }
    case 'shopsign': {
      const [fx, fz] = fwd(0.25);
      add([at(box(3.4, 0.7, 0.12, C.dwood), 0, 0, 0.2), at(cyl(0.04, 0.04, 0.5, 4, C.iron), -1.4, 0.55, 0.2), at(cyl(0.04, 0.04, 0.5, 4, C.iron), 1.4, 0.55, 0.2)]);
      textBoard(ctx, p.text ?? '', fx + Math.sin(p.yaw) * 0.03, p.y, fz + Math.cos(p.yaw) * 0.03, p.yaw, 3.2, 0.56, { both: false, tw: 384, th: 68, bg: '#2a1c18', fg: '#f2b24a', border: '#8a6424' });
      break;
    }
    case 'wellroof':
      add([at(cyl(0.07, 0.07, 1.6, 5, C.dwood), -1.05, 0.8, 0), at(cyl(0.07, 0.07, 1.6, 5, C.dwood), 1.05, 0.8, 0),
        at(cone(1.6, 0.9, 4, 0x4a3550, 0x2f2238), 0, 2.0, 0, 0, Math.PI / 4), at(cyl(0.05, 0.05, 2.1, 5, C.iron), 0, 1.5, 0, 0, 0, Math.PI / 2),
        at(cyl(0.2, 0.16, 0.3, 7, C.wood), 0, 1.0, 0)]);
      break;
    case 'bench':
      add([at(box(1.9, 0.1, 0.55, C.wood), 0, 0.48, 0), at(box(1.9, 0.5, 0.08, C.wood), 0, 0.85, -0.26, -0.15),
        at(box(0.1, 0.48, 0.5, C.iron), -0.8, 0.24, 0), at(box(0.1, 0.48, 0.5, C.iron), 0.8, 0.24, 0)]);
      break;
    case 'lovebench':
      add([at(box(2.0, 0.12, 0.6, C.wine), 0, 0.5, 0), at(sph(0.5, 0x9a3a55, C.wine), -0.42, 1.15, -0.3, 0, 0, 0, 1, 1, 0.25), at(sph(0.5, 0x9a3a55, C.wine), 0.42, 1.15, -0.3, 0, 0, 0, 1, 1, 0.25),
        at(cone(0.86, 0.9, 4, 0x9a3a55, C.wine), 0, 0.72, -0.3, Math.PI, Math.PI / 4, 0, 1, 1, 0.25),
        at(box(0.1, 0.5, 0.5, C.gold), -0.85, 0.25, 0), at(box(0.1, 0.5, 0.5, C.gold), 0.85, 0.25, 0)]);
      break;
    case 'lamp':
      add([at(cyl(0.06, 0.1, 3.0, 6, C.iron), 0, 1.5, 0), at(box(0.5, 0.06, 0.5, C.iron), 0, 3.0, 0), at(cone(0.34, 0.3, 4, C.iron), 0, 3.62, 0, 0, Math.PI / 4)]);
      b.add('glow', at(box(0.36, 0.44, 0.36, 0xffe0a0, 0xf2a03a), 0, 3.26, 0), p.x, p.y, p.z, 0, 1);
      ctx.glows.push({ x: p.x, y: p.y + 3.26, z: p.z, color: 0xffa040, size: 3.6, flicker: 0.2 });
      break;
    case 'pumpkin': {
      add([at(sph(0.42, C.orange, 0xa8521a, 8, 6), 0, 0.34, 0, 0, 0, 0, 1, 0.8, 1), at(cyl(0.05, 0.07, 0.2, 5, 0x4f6a2a), 0, 0.72, 0)]);
      b.add('glow', merge([at(cone(0.08, 0.12, 3, 0xffe27a), -0.14, 0.42, 0.4, Math.PI / 2), at(cone(0.08, 0.12, 3, 0xffe27a), 0.14, 0.42, 0.4, Math.PI / 2),
        at(box(0.3, 0.06, 0.04, 0xffe27a), 0, 0.24, 0.41)]), p.x, p.y, p.z, p.yaw, p.s);
      ctx.glows.push({ x: p.x, y: p.y + 0.4 * p.s, z: p.z, color: 0xff9a2a, size: 1.6 * p.s, flicker: 0.4 });
      break;
    }
    case 'tree': {
      const bark = 0x2c2230, parts = [at(cyl(0.16, 0.34, 2.2, 6, bark), 0, 1.1, 0, 0, 0, 0.08), at(cyl(0.1, 0.16, 1.6, 5, bark), 0.2, 2.8, 0, 0, 0, -0.3)];
      const br = [[0.5, 2.3, 0.2, 0.9, 1.2], [-0.5, 2.5, 0, -1.0, 1.3], [0.1, 3.2, -0.4, 0.5, 1.0], [0.6, 3.5, 0.1, -0.6, 0.9], [-0.2, 3.0, 0.4, -0.3, 1.1]];
      for (const [x, y, z, rz, len] of br) parts.push(at(cyl(0.03, 0.08, len, 4, bark), x, y, z, z * 1.5, 0, rz));
      add(parts);
      break;
    }
    case 'tombstone':
      add([at(box(0.7, 0.9, 0.18, C.stone, C.dstone), 0, 0.45, 0, 0.06, 0, 0.05), at(cyl(0.35, 0.35, 0.18, 8, C.stone), 0, 0.9, 0, Math.PI / 2 + 0.06, 0, 0.05), at(box(0.9, 0.1, 0.4, C.dstone), 0, 0.05, 0)]);
      break;
    case 'stationroof': {
      const parts = architecture();
      for (const [x, z] of STATION_POSTS) parts.push(at(cyl(0.09, 0.09, 3.0, 6, C.iron), x, 1.5, z));
      parts.push(at(cyl(0.03, 0.03, 0.5, 4, C.iron), 0, 3.34, -1.3), at(cyl(0.03, 0.03, 0.5, 4, C.iron), 0, 3.34, 1.3));
      add(parts);
      textBoard(ctx, p.text ?? '', p.x, p.y + STATION_SIGN_Y * p.s, p.z, p.yaw + Math.PI / 2, 3.0, 0.46, { tw: 384, th: 60, bg: '#1f2a24', fg: '#f1e2b8', border: '#d9a441' });
      ctx.glows.push({ x: p.x, y: p.y + 2.8, z: p.z, color: 0xffb060, size: 3, flicker: 0.15 });
      break;
    }
    case 'coiltop':
      add([at(torus(0.95, 0.2, C.copper, Math.PI * 2, 5, 12), 0, 0.2, 0, Math.PI / 2), at(sph(0.42, 0xd9e8ff, 0x8fb0e0), 0, 0.75, 0)]);
      ctx.glows.push({ x: p.x, y: p.y + 0.8, z: p.z, color: 0x7fc0ff, size: 2.6, flicker: 0.8 });
      break;
    case 'shed':
      add([at(box(5, 2.6, 3, 0x5a4a3a, 0x3a2e24), 0, 1.3, 0), at(box(5.4, 0.2, 3.5, 0x4a3550), 0, 2.75, 0, 0.12), at(box(1.1, 1.9, 0.1, C.dwood), 0, 0.95, 1.52)]);
      textBoard(ctx, 'LOST & FOUND', p.x, p.y + 3.2, p.z - 1.7, p.yaw, 3.6, 0.6, { tw: 384, th: 64, both: false, bg: '#2a1c18', fg: '#f2b24a', border: '#8a6424' });
      break;
    case 'gear': {
      const m = new THREE.Mesh(gearGeo(1.0, C.copper), ctx.vcMat);
      m.position.set(p.x, p.y, p.z); m.rotation.y = p.yaw; m.scale.setScalar(p.s);
      ctx.scene.add(m); ctx.spinners.push({ obj: m, speed: (p.x % 2 ? 0.5 : -0.4), axis: 'z' });
      break;
    }
    case 'skullrock': {
      const rk = 0x8f8c7a, dk = 0x5d5a4c;
      const parts = [
        at(sph(4.2, rk, dk, 10, 7), 0, 7.6, 0, 0, 0, 0, 1.05, 0.95, 1.0),
        at(box(1.5, 6, 2.6, rk, dk), -3.6, 2.2, 0), at(box(1.5, 6, 2.6, rk, dk), 3.6, 2.2, 0),
        at(sph(1.15, 0x1a1820, 0x1a1820), -1.5, 7.9, 3.4), at(sph(1.15, 0x1a1820, 0x1a1820), 1.5, 7.9, 3.4),
        at(cone(0.5, 0.9, 3, 0x1a1820), 0, 6.5, 3.9, 0, 0, Math.PI),
      ];
      for (let i = -2; i <= 2; i++) parts.push(at(box(0.6, 0.95, 0.5, 0xd8d2b6, 0xa8a288), i * 0.75, 4.75, 2.9));
      add(parts);
      ctx.glows.push({ x: p.x + Math.sin(p.yaw) * 3.4 - Math.cos(p.yaw) * 1.5, y: p.y + 7.9, z: p.z + Math.cos(p.yaw) * 3.4 + Math.sin(p.yaw) * 1.5, color: 0xff5a3a, size: 2.4, flicker: 0.3 });
      ctx.glows.push({ x: p.x + Math.sin(p.yaw) * 3.4 + Math.cos(p.yaw) * 1.5, y: p.y + 7.9, z: p.z + Math.cos(p.yaw) * 3.4 - Math.sin(p.yaw) * 1.5, color: 0xff5a3a, size: 2.4, flicker: 0.3 });
      break;
    }
    case 'spyglass':
      add([at(cyl(0.07, 0.1, 1.1, 6, C.iron), 0, 0.55, 0), at(cyl(0.16, 0.2, 0.6, 7, C.copper), 0, 1.2, 0, Math.PI / 2.4), at(box(0.24, 0.3, 0.2, C.iron), 0, 1.0, 0)]);
      break;
    case 'chimney':
      add([at(cyl(0.7, 1.0, 9, 8, 0x6a4038, 0x3a2622), 0, 4.5, 0), at(cyl(0.85, 0.8, 0.5, 8, C.iron), 0, 9.1, 0)]);
      ctx.emitters.push({ x: p.x, y: p.y + 9.5 * p.s, z: p.z, kind: 'smoke', rate: 2.2, acc: 0 });
      break;
    case 'belfryarch': {
      const parts = architecture();
      // the big bell at the top
      parts.push(at(cyl(0.6, 1.5, 1.9, 10, C.copper, 0x7a4a26), 0, 10.6, 0), at(torus(1.5, 0.14, C.copper, Math.PI * 2, 4, 12), 0, 9.65, 0, Math.PI / 2), at(sph(0.3, C.iron), 0, 9.3, 0));
      add(parts);
      break;
    }
    case 'arch': {
      const g = 0x55374a, d = 0x2f1d29;
      add([...architecture(),
        at(box(0.42, 2.2, 0.42, g, d), -0.72, 4.2, 0, 0, 0, -0.82), at(box(0.42, 2.2, 0.42, g, d), 0.72, 4.2, 0, 0, 0, 0.82),
        at(cone(0.2, 0.7, 4, C.gold), 0, 5.2, 0)]);
      b.add('glow', at(sph(0.2, 0xffd27a, 0xf2a03a, 6, 4), 0, 3.5, 0), p.x, p.y, p.z, p.yaw, 1);
      ctx.glows.push({ x: p.x, y: p.y + 3.5, z: p.z, color: 0xffa85a, size: 3.0, flicker: 0.3 });
      break;
    }
    case 'dummy':
      add([at(cyl(0.07, 0.09, 1.3, 6, C.dwood), 0, 0.65, 0), at(cyl(0.36, 0.3, 0.9, 8, 0xc9b06a, 0x8a7440), 0, 1.5, 0), at(cyl(0.05, 0.05, 1.3, 5, C.dwood), 0, 1.7, 0, 0, 0, Math.PI / 2),
        at(cyl(0.26, 0.22, 0.4, 8, C.iron), 0, 2.2, 0), at(sph(0.14, C.red, 0x7a2020, 6, 4), 0, 1.55, 0.33, 0, 0, 0, 1, 1, 0.4)]);
      break;
    case 'track': {
      const len = p.a ?? 6, parts = [at(box(0.08, 0.1, len, C.iron), -0.4, 0.05, 0), at(box(0.08, 0.1, len, C.iron), 0.4, 0.05, 0)];
      for (let d = -len / 2 + 0.4; d < len / 2; d += 0.8) parts.push(at(box(1.1, 0.06, 0.18, C.dwood), 0, 0.02, d));
      add(parts);
      break;
    }
    case 'worldarch': {
      const g = 0x55374a, d = 0x2f1d29;
      add([at(box(1.2, 9, 1.2, g, d), -4.6, 4.5, 0), at(box(1.2, 9, 1.2, g, d), 4.6, 4.5, 0), at(box(11.6, 1.3, 1.4, g, d), 0, 9.4, 0),
        at(cone(0.7, 2.2, 4, C.gold), -4.6, 10.9, 0), at(cone(0.7, 2.2, 4, C.gold), 4.6, 10.9, 0)]);
      textBoard(ctx, 'TO BE CONTINUED?', p.x + 0.72, p.y + 9.4, p.z, p.yaw, 8.6, 1.0, { both: false, tw: 512, th: 60, bg: '#2f1d29', fg: '#f2b24a', border: '#d9a441' });
      break;
    }
    case 'marker': {
      add([at(cyl(0.09, 0.12, 2.8, 6, C.dwood), 0, 1.4, 0)]);
      const [x1, z1] = fwd(0.12);
      textBoard(ctx, 'THE REST OF THE WORLD  >>', x1, p.y + 2.3, z1, p.yaw, 2.6, 0.42, { tw: 384, th: 62 });
      textBoard(ctx, 'YOUR SKULL  >>  (probably)', x1, p.y + 1.8, z1, p.yaw, 2.6, 0.42, { tw: 384, th: 62 });
      textBoard(ctx, '<<  EVERYONE WHO LIKES YOU', x1, p.y + 1.3, z1, p.yaw, 2.6, 0.42, { tw: 384, th: 62 });
      break;
    }
    case 'trestle': {
      const hgt = p.a ?? 10, w = 0x4a3524;
      add([at(box(0.22, hgt, 0.22, w, 0x1e1620), -0.8, -hgt / 2 - 0.15, 0, 0, 0, 0.07), at(box(0.22, hgt, 0.22, w, 0x1e1620), 0.8, -hgt / 2 - 0.15, 0, 0, 0, -0.07),
        at(box(2.4, 0.16, 0.2, w), 0, -1.6, 0), at(box(2.9, 0.16, 0.2, w), 0, -5, 0), at(box(0.14, 3.9, 0.14, w), 0, -3.3, 0, 0, 0, 0.62)]);
      break;
    }
    case 'farrock': {
      const rk = 0x3c3a52, dk = 0x1c1a2c;
      add([at(cone(1.0, 1.5, 6, rk, dk), 0, -0.3, 0, Math.PI), at(cyl(1.0, 1.0, 0.25, 6, 0x4a5a48, rk), 0, 0.55, 0),
        at(cone(0.3, 1.1, 5, rk, dk), 0.35, 1.2, 0.1), at(cone(0.2, 0.7, 5, rk, dk), -0.4, 1.0, -0.2)]);
      break;
    }
  }
  void plane;
}

// Only free-standing reading signs can fade. A signboard between the eye and
// Bon must yield immediately, including the post and text on its reverse.
export class ReadingSigns {
  private boards: { group: THREE.Group; ink: THREE.Material; wood: THREE.Material; inverse: THREE.Matrix4 }[] = [];
  private ray = new THREE.Ray();
  private target = new THREE.Vector3();
  private hit = new THREE.Vector3();
  private plank = new THREE.Box3(new THREE.Vector3(-1,.81,-.26),new THREE.Vector3(1,1.79,.26));
  private post = new THREE.Box3(new THREE.Vector3(-.28,0,-.26),new THREE.Vector3(.28,1.17,.26));

  add(ctx: PropCtx, p: PropDef) {
    const group = new THREE.Group();
    group.position.set(p.x,p.y,p.z);
    group.rotation.y = p.yaw;
    const wood = new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
    const parts = [at(cyl(.07,.09,1.58,6,0x7b4f31,C.dwood),0,.79),
      at(box(1.62,.64,.08,0x956a42,C.dwood),0,1.3),
      at(cyl(.1,.105,.12,6,C.copper),0,.91)];
    for (const s of [-1,1]) {
      parts.push(at(box(.068,.66,.102,C.copper),s*.78,1.3));
      for (const y of [1.06,1.54]) parts.push(at(sph(.036,C.gold),s*.78,y,.056));
    }
    const frame = new THREE.Mesh(merge(parts),wood);
    group.add(frame);
    const label = textBoard({...ctx,scene:group},p.text ?? '',0,1.3,0,0,1.5,.52,{tw:384,th:132});
    label.material.transparent = true;
    label.material.depthWrite = false;
    for (const face of group.children) face.renderOrder = face===frame ? 0 : 1;
    ctx.scene.add(group);
    group.updateMatrix();
    this.boards.push({group,ink:label.material,wood,inverse:group.matrix.clone().invert()});
  }

  update(eye: THREE.Vector3, hero: THREE.Vector3, active: boolean, dt: number, far: number) {
    const {ray,hit,target} = this;
    for (const b of this.boards) {
      const dist = eye.distanceToSquared(b.group.position);
      b.group.visible = dist < (far+3)**2;
      if (!b.group.visible) continue;
      let blocks = false;
      if (active && dist < 18*18) {
        ray.origin.copy(eye).applyMatrix4(b.inverse);
        target.copy(hero).applyMatrix4(b.inverse);
        ray.direction.subVectors(target,ray.origin);
        const length = ray.direction.lengthSq();
        ray.direction.normalize();
        blocks = (!!ray.intersectBox(this.plank,hit) && hit.distanceToSquared(ray.origin)<length)
          || (!!ray.intersectBox(this.post,hit) && hit.distanceToSquared(ray.origin)<length);
      }
      b.wood.opacity = b.ink.opacity = blocks ? .16 : active ? Math.min(1,b.ink.opacity+dt*5) : 1;
    }
  }
}
