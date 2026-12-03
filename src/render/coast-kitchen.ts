import * as THREE from 'three/webgpu';
import { at, box, cyl, sph, torus, merge, plane } from './geo';
import { CK, CK_RESIDENTS } from '../sim/coast-kitchen';
import type { Game } from '../sim/game';

const textures = new Map<string, THREE.Texture>();
// Small painted surfaces are generated here, never fetched from an asset service.
export function coastTexture(key: string): THREE.Texture | undefined {
  if (!key.startsWith('ck_')) return undefined;
  if (textures.has(key)) return textures.get(key);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  let seed = 381;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  ctx.fillStyle = key === 'ck_tile' ? '#d2d5c0' : '#d6c59d'; ctx.fillRect(0, 0, 128, 128);
  if (key === 'ck_tile') {
    for (let x = 0; x < 128; x += 32) for (let y = 0; y < 128; y += 32) {
      ctx.fillStyle = (x + y) % 64 ? '#789d96' : '#dddcca'; ctx.fillRect(x + 2, y + 2, 28, 28);
      ctx.fillStyle = '#ffffff35'; ctx.fillRect(x + 3, y + 3, 26, 2);
      ctx.fillStyle = '#273d3525'; ctx.fillRect(x + 3, y + 27, 26, 2);
    }
  } else {
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = random() > .5 ? '#6e664420' : '#fff6cd38';
      ctx.fillRect(random() * 128, random() * 128, 1 + random() * 3, 1);
    }
    for (let y = 8; y < 128; y += 21) {
      ctx.strokeStyle = '#f7e8ba45'; ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(35, y - 5, 78, y + 5, 128, y - 1); ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  textures.set(key, texture); return texture;
}

export class CoastKitchenView {
  readonly group = new THREE.Group();
  private readonly mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly residents: THREE.Group[] = [];
  private readonly sea: THREE.Mesh;
  private readonly waves: THREE.Mesh[] = [];
  private readonly burnerMats: THREE.MeshBasicMaterial[] = [];
  private readonly tray = new THREE.Group();
  private readonly liftWheels: THREE.Group[] = [];
  private readonly cloths: THREE.Mesh[] = [];
  private readonly breakfast = new THREE.Group();
  constructor() {
    const add = (parts: THREE.BufferGeometry[], x: number, y: number, z: number, yaw = 0, s = 1) => {
      const obj = new THREE.Mesh(merge(parts), this.mat);
      obj.position.set(x, y, z); obj.rotation.y = yaw; obj.scale.setScalar(s); this.group.add(obj); return obj;
    };
    // The bay has an authored wet shelf with a walk-out slope; deep water is scenic.
    this.sea = new THREE.Mesh(plane(132, 35, 0x4d9fa6), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .82, side: THREE.DoubleSide }));
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.set(1158, -1.5, 230); this.group.add(this.sea);
    for (let i = 0; i < 8; i++) {
      const wave = new THREE.Mesh(plane(102 - i * 4, .23, 0xd3e7d7), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, side: THREE.DoubleSide }));
      wave.rotation.x = -Math.PI / 2; wave.position.set(1155 + i, -1.44, 218 + i * 3.1); this.group.add(wave); this.waves.push(wave);
    }
    // Faceted headlands and coral pieces make an enclosed bay rather than an isolated grass disk.
    for (const [x, z, s] of [[1103, 236, 5], [1180, 235, 7], [1212, 241, 11]]) {
      add([at(sph(1, 0x7f8d8a, 0x4d686b, 7, 5), 0, 0, 0, 0, .3, 0, 1, .75, 1), at(sph(.8, 0xb5c0a5, 0x708279, 6, 4), .4, .5, -.3)], x, -2, z, .2, s);
    }
    for (const [x, z, yaw] of [[1111, 276, .5], [1121, 288, 1], [1168, 271, -.8], [1177, 314, 1.4]]) {
      const palm: THREE.BufferGeometry[] = [at(cyl(.15, .3, 4.7, 6, 0xa99575), 0, 2.3, 0, 0, 0, .13)];
      for (let i = 0; i < 5; i++) palm.push(at(box(.85, .14, 3.2, 0x719b76), Math.sin(i * 1.25) * 1.1, 4.35, Math.cos(i * 1.25) * 1.1, .26, i * 1.25, .1));
      add(palm, x, 0, z, yaw);
    }
    // Broad striped umbrellas and loungers provide a resort silhouette at ordinary camera height.
    for (const [i, x] of [1124, 1140, 1155].entries()) {
      const umbrella = [at(cyl(.055, .07, 3.1, 6, 0xe1d1ac), 0, 1.5, 0), at(cyl(0, 2.4, .8, 8, i % 2 ? 0x91a8bf : 0xd9a194), 0, 3.1, 0)];
      for (let j = 0; j < 4; j++) umbrella.push(at(box(.1, .04, 4.6, 0xf4dfbd), 0, 2.74, 0, 0, j * Math.PI / 4));
      add(umbrella, x, 0, 254);
      add([at(box(1.1, .15, 2.4, 0xe1ccaa), 1.8, .5, .2), at(box(1.1, .15, 1, 0xe1ccaa), 1.8, .95, -.8, -.65), at(box(.15, .5, .15, 0x796b58), 1.4, .2, .8), at(box(.15, .5, .15, 0x796b58), 2.2, .2, .8)], x, 0, 254);
    }
    // Larger-than-human kitchen props are deliberate landmarks, not collision substitutes.
    for (const [x, z, color] of [[1280, 304, 0x754b45], [1285, 304, 0x9d7454], [1290, 304, 0x557870]]) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x406a66 }); this.burnerMats.push(mat);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(1.05, .14, 5, 18), mat); glow.rotation.x = Math.PI / 2; glow.position.set(x, 7.55, z); this.group.add(glow);
      // Pots stand on the back half of the stove, clear of the playable inspection plates.
      add([at(cyl(1.6, 1.25, 2.7, 12, color), 0, 1.35, 0), at(torus(1.6, .14, 0xe0c5a4), 0, 2.7, 0, Math.PI / 2), at(box(.3, .25, 1.1, 0x3e4c4d), 1.85, 1.8, 0), at(box(.3, .25, 1.1, 0x3e4c4d), -1.85, 1.8, 0)], x, 7.5, z + 3.5);
    }
    for (const [i, x] of [1259, 1263, 1273].entries()) {
      add([at(cyl(1.3, 1.5, .28, 12, 0xcdd4bd), 0, .15, 0), at(torus(1.15, .09, 0x638b86), 0, .32, 0, Math.PI / 2)], x, 10, 280.5, 0, .75);
      if (i !== 1) add([at(sph(.7, i ? 0x8ca364 : 0xc87b51), 0, .8, 0, 0, 0, 0, 1, .6, 1)], x, 10, 280.5);
    }
    // Hanging cutlery is beyond the travel/camera lanes, with visible attachment hooks.
    for (const [i, x] of [1274, 1284, 1294].entries()) {
      const spoon = [at(cyl(.13, .13, 5.5, 7, 0x9fb3b0), 0, 3, 0), at(sph(1.1, 0xc4d2c3), 0, 0, 0, 0, 0, 0, 1, 1.5, .3), at(torus(.3, .08, 0x657a76), 0, 6, 0)];
      add(spoon, x, 17, 317.5, 0, 1 + i * .04);
    }
    // Guest lift's cables visibly connect its lower and upper stations.
    for (const [x, y, z] of [[1140, 0, 270], [1228, 6, 310]]) {
      add([at(box(.2, 4.6, .2, 0xe1cfab), -1.9, 2.3, 0), at(box(.2, 4.6, .2, 0xe1cfab), 1.9, 2.3, 0), at(box(4, .3, .3, 0x647e79), 0, 4.4, 0)], x, y, z);
      const wheel = new THREE.Group(); wheel.add(new THREE.Mesh(merge([at(torus(.62, .12, 0xc59460), 0, 0, 0), box(1.15, .12, .12, 0xc59460)]), this.mat));
      wheel.position.set(x, y + 4.25, z); this.group.add(wheel); this.liftWheels.push(wheel);
    }
    const cableA = new THREE.Vector3(1140, 4.3, 270), cableB = new THREE.Vector3(1228, 10.3, 310);
    const cable = new THREE.Mesh(cyl(.035, .035, cableA.distanceTo(cableB), 5, 0x687777), this.mat);
    cable.position.copy(cableA).lerp(cableB, .5); cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cableB.clone().sub(cableA).normalize()); this.group.add(cable);
    // Shore-to-kitchen direction is conveyed in geometry, not only in an objective label.
    for (const [x, y, z, yaw] of [[1161, .15, 293, .4], [1190, 3.9, 306, 1.57], [1220, 6.06, 308, 1.57], [1248, 6.06, 294, 1.57]]) {
      add([at(box(.25, .03, 1.7, 0xf5db9b), -.38, 0, 0, 0, -.6), at(box(.25, .03, 1.7, 0xf5db9b), .38, 0, 0, 0, .6)], x, y, z, yaw);
    }
    // The high hotel service tower has windows, laundry rails and visible structural feet.
    for (const y of [9, 13, 17]) {
      for (const z of [289, 294, 299]) add([box(.08, 2.1, 1.15, 0x456b78), at(box(.11, .1, 1.2, 0xe0c8a2), -.04, 0, 0), at(box(.12, 2.2, .1, 0xe0c8a2), -.06, 0, 0)], 1212.72, y, z);
    }
    for (const x of [1200, 1205, 1210]) add([at(box(.15, 8, .15, 0xc4ab83), 0, 0, 0, 0, 0, .3)], x, 17, 296);
    // Cold-store cases and frost stay outside the trolley lane and doorway landings.
    for (const x of [1335, 1344, 1354, 1374]) {
      const z = x === 1354 || x === 1374 ? 375 : 376;
      add([at(cyl(1.3, 1.2, 2.5, 10, 0xb6c4a4), 0, 1.25, 0), at(cyl(1.38, 1.38, .2, 10, 0x6d938b), 0, 2.55, 0), at(box(1.2, .65, .03, 0xe2d7ac), 0, 1.3, 1.21)], x, 3.4, z);
    }
    for (const z of [374, 381, 388, 395]) add([box(.03, 4, .45, 0xb9d0ca)], 1330.4, 4.5, z);
    // Wind cloth flanks the Wing landing. It is beyond the walkable hotel gutter.
    for (const x of [1219, 1225]) {
      add([at(cyl(.05, .06, 5, 5, 0xc2b293), 0, 2.5, 0)], x, 20, 286);
      const cloth = new THREE.Mesh(box(.7, 2.4, .06, 0xe2d6af), this.mat); cloth.position.set(x, 23.5, 286); this.group.add(cloth); this.cloths.push(cloth);
    }
    for (const resident of CK_RESIDENTS) {
      const model = new THREE.Group();
      const parts: THREE.BufferGeometry[] = [];
      if (resident.kind === 'crab') {
        parts.push(at(sph(.85, 0xcb7c68), 0, .65, 0, 0, 0, 0, 1, .55, 1));
        for (let i = 0; i < 3; i++) for (const side of [-1, 1]) parts.push(at(box(.9, .16, .16, 0xb6685e), side * .75, .35, -.5 + i * .45, 0, side * .6, side * .18));
        parts.push(at(box(1.2, 1.4, 1.2, 0xd1c3a0), 0, 1.65, -.2), at(cyl(0, 1, .6, 4, 0x687b78), 0, 2.6, -.2, 0, Math.PI / 4), at(box(.35, .5, .03, 0x455b65), -.3, 1.8, .41), at(box(.35, .5, .03, 0x455b65), .3, 1.8, .41));
        for (const side of [-1, 1]) parts.push(at(cyl(.08, .08, .5, 5, 0xc7856b), side * .4, 1.1, .6), at(sph(.18, 0xf0e2bd), side * .4, 1.4, .6), at(sph(.075, 0x253c46), side * .4, 1.4, .76));
      } else if (resident.kind === 'pickle') {
        parts.push(at(cyl(.47, .5, 1.7, 9, 0x7d9b52), 0, 1.2, 0), at(sph(.48, 0x93af62), 0, 2.05, 0));
        for (const side of [-1, 1]) parts.push(at(sph(.09, 0x283e36), side * .17, 1.98, .43), at(box(.28, .25, .5, 0x5e5b43), side * .25, .15, .14), at(cyl(.12, .12, .8, 6, 0xa9b885), side * .58, 1.15, 0, 0, 0, side * .4));
        for (let i = 0; i < 5; i++) parts.push(at(sph(.06, 0x567541), -.24 + i * .12, .9 + (i % 3) * .28, .45));
        parts.push(at(box(.75, .45, .1, 0xe8d8ae), 0, 1.25, .5));
      } else {
        const cook = resident.kind === 'cook';
        parts.push(at(cyl(cook ? .6 : .34, cook ? .85 : .5, 1.4, 8, cook ? 0x8fa8a0 : 0x6d8d9d), 0, 1, 0));
        parts.push(at(sph(.45, cook ? 0x9cbaa6 : 0xded4b7), 0, 2, 0), at(box(.8, 1.1, .12, 0xe5ddbe), 0, 1.1, .45));
        parts.push(at(cyl(cook ? .6 : .5, .45, cook ? .7 : .18, 8, cook ? 0xf0e7c9 : 0x425d6a), 0, 2.5, 0));
        for (const side of [-1, 1]) {
          parts.push(at(sph(.085, 0x253b44), side * .17, 2.1, .42));
          parts.push(at(cyl(.13, .13, .7, 6, 0xcec1a6), side * .58, 1.3, .1, 0, 0, side * .7));
          parts.push(at(box(.3, .3, .5, 0x415965), side * .3, .15, .12));
        }
        if (cook) for (let i = 0; i < 3; i++) parts.push(at(sph(.13, 0xa36445), -.23 + i * .21, .8 + i * .13, .53, 0, 0, 0, 1, 1, .2));
      }
      model.add(new THREE.Mesh(merge(parts), this.mat)); model.position.set(resident.x, resident.y, resident.z); model.rotation.y = resident.yaw; this.group.add(model); this.residents.push(model);
    }
    const dish = merge([at(cyl(.62, .7, .1, 14, 0xe3d5ae), 0, 0, 0), at(sph(.55, 0x91a9a4), 0, .14, 0, 0, 0, 0, 1, .62, 1), at(sph(.08, 0xe6cf9c), 0, .49, 0)]);
    this.tray.add(new THREE.Mesh(dish, this.mat)); this.group.add(this.tray);
    this.breakfast.add(new THREE.Mesh(dish.clone(), this.mat)); this.breakfast.position.set(1128, .7, 266); this.group.add(this.breakfast);
  }
  update(game: Game, time: number) {
    const nearby = game.zone === CK.zone || game.player.pos.x > 1050;
    this.group.visible = nearby;
    if (!nearby) return;
    this.waves.forEach((wave, i) => { wave.position.z = 218 + i * 3.1 + Math.sin(time * .6 + i * .7) * .65; });
    this.residents.forEach((model, i) => { model.rotation.z = Math.sin(time * 1.1 + i) * .025; });
    this.burnerMats.forEach((mat, i) => mat.color.setHex(game.hazardHot['ck_steam_' + i] ? 0xf2aa56 : 0x497e77));
    this.liftWheels.forEach(wheel => { wheel.rotation.z = game.flags.has(CK.meal) ? time * .4 : 0; });
    this.cloths.forEach((cloth, i) => { cloth.rotation.x = .2 + Math.sin(time * 3 + i) * .15; });
    this.tray.visible = game.activity?.id === 'ck_breakfast';
    this.tray.position.set(game.player.pos.x, game.player.pos.y + (game.player.form === 'upright' ? 1.25 : .65), game.player.pos.z);
    this.tray.rotation.y = game.player.yaw;
    this.breakfast.visible = game.activity?.id !== 'ck_breakfast' && !game.flags.has(CK.meal);
  }
}
