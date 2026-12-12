import * as THREE from 'three/webgpu';
import { at, box, cyl, sph, cone, torus, merge } from './geo';
import type { Game } from '../sim/game';
import { surfaceBelow } from '../sim/colliders';
import { HN_DESCENT, HN_SHIFT, HN_BRIDGE } from '../sim/heights-nile';
import { playerCameraOpacity } from './characters';
import { buildLoftWear, loftLandmarkProp } from './heights-loft-landmarks';

import { DeNileLinenPressView } from './de-nile-linen-press';
import { towSidingTrayPose } from '../sim/heights-tow-siding';
import { HnLinenView, hnLinenProp } from './heights-nile-linen';

const snow=0xe4e9e2,shade=0x98b5bd,ink=0x334f62,linen=0xe8d4a1,sand=0xc59058;
const textures=new Map<string,THREE.Texture>();
export function hnTexture(key:string):THREE.Texture|undefined {
  if(!['hn_snow','hn_packed','hn_worked','hn_sandstone'].includes(key)) return;
  if(textures.has(key)) return textures.get(key);
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d')!;
  const image=ctx.createImageData(64,64);
  const base=key==='hn_snow'?[220,234,230]:key==='hn_packed'?[113,166,182]:key==='hn_worked'?[175,193,187]:[197,151,99];
  for(let y=0;y<64;y++) for(let x=0;x<64;x++) {
    const noise=((x*73+y*151+x*y*7)%41)/41-.5;
    const grain=key==='hn_sandstone'?Math.sin(y*.66+x*.018)*.06:key==='hn_packed'?Math.cos(x*.46+Math.sin(y*.13))*0.07:0;
    const mortar=key==='hn_sandstone'&&(y%21<2||(x+Math.floor(y/21)*19)%32<2)?-.18:0;
    const tone=1+noise*.10+grain+mortar;
    const i=(y*64+x)*4;
    for(let k=0;k<3;k++) image.data[i+k]=Math.min(255,base[k]*tone);
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  const texture=new THREE.CanvasTexture(c);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.colorSpace=THREE.SRGBColorSpace;textures.set(key,texture);return texture;
}

function trayParts() {
  return [
    ...[-1,1].flatMap(s=>[at(box(.12,.19,2.4,ink),s*.64,.2,0),at(box(.12,.65,.18,ink),s*.64,.4,1.22,-.5),at(cyl(.055,.055,1.7,5,0xa46d3d),s*.62,.62,0,Math.PI/2)]),
    at(box(1.45,.16,1.9,0xb37b42),0,.43,0),
    ...[-.6,0,.6].map(z=>at(box(1.5,.08,.06,0xe7c28b),0,.54,z)),
  ];
}

export function hnProp(type:string):THREE.BufferGeometry[]|undefined {
  const extra=loftLandmarkProp(type)??hnLinenProp(type);if(extra)return extra;
  switch(type) {
    case 'hn_snow_crag': return [
      at(cone(2.1,7,5,0x6b7381),0,3.4,0,0,.3,-.14,1,1,.8),
      at(cone(1.55,3.4,5,snow),-.2,5.1,0,0,.3,-.14,1,1,.8),
      at(cone(1.1,3.4,5,0x8a939f),1.2,1.6,.5,0,.8,.2),
      at(cone(.74,1.8,5,snow),1.35,2.5,.5,0,.8,.2),
    ];
    case 'hn_sled': return [...trayParts(), at(box(1.25,.64,.14,0x9a5d39),0,.84,-.8)];
    case 'hn_shelter': return [
      ...[-1,1].flatMap(s=>[at(cyl(.16,.22,3.2,7,0x895c41),s*2.1,1.6,-1.7),at(cyl(.16,.22,3.2,7,0x895c41),s*2.1,1.6,1.7)]),
      at(box(4.7,.3,4.2,0x897070),0,3.25,0),at(box(4.9,.22,4.5,snow),-.05,3.52,0),
      at(box(4.1,2.5,.2,0x516575),0,1.25,-1.8),
      at(box(2,.6,1,0x966439),-.4,.3,-1.1),
      at(torus(.5,.075,linen),1.3,1.7,-1.65),
    ];
    case 'hn_yeti': {
      const parts=[at(sph(1.0,snow,shade),0,1.36,0,0,0,0,.93,1.06,.7),at(sph(.67,snow,shade),0,2.4,-.02,0,0,0,.92,.84,.78),
        at(sph(.35,0x987e83),0,2.3,.48,0,0,0,1,.75,.5),
        at(box(1.1,.24,.84,0xe46e38),0,1.99,.05),at(box(.28,.88,.18,0xe46e38),-.27,1.46,.67,0,0,-.12)];
      for(const s of [-1,1]) parts.push(at(sph(.38,snow,shade),s*.98,1.4,.14,0,0,s*.28,.7,1.6,.83),
        at(sph(.38,ink),s*.48,.24,.23,0,0,0,1.3,.58,1.4),at(sph(.1,ink),s*.2,2.49,.47,0,0,0,.7,1,1),
        at(cone(.10,.37,5,linen),s*.27,2.2,.58,Math.PI,0,s*.2));
      for(let i=0;i<8;i++) parts.push(at(cone(.15,.46,4,snow),Math.sin(i*2.3)*.67,.7+(i%3)*.46,Math.cos(i*2.3)*.49,Math.PI,0,.2));
      return parts;
    }
    case 'hn_mummy': {
      const parts=[at(cyl(.39,.45,1.38,9,linen),0,.99,0),at(sph(.4,linen),0,1.92,0,0,.1,0,.9,1.1,.9),
        at(box(.6,.13,.16,ink),0,2,.34),at(box(.19,.16,.17,sand),.28,1.66,.27),
        at(box(.12,.86,.15,linen),.53,1.13,0,0,0,-.3),at(box(.12,.73,.15,linen),-.51,1.15,.1,0,0,.4)];
      for(let i=0;i<8;i++) parts.push(at(torus(.4,.035,i%2?0xc3aa7a:0xf1dfaf,Math.PI*1.8,4,9),0,.43+i*.17,0,Math.PI/2,0,i*.29));
      for(const s of [-1,1]) parts.push(at(box(.25,.45,.34,linen),s*.24,.25,.08),at(sph(.055,0xf4ca66),s*.13,2,.435));
      parts.push(at(box(.42,.02,.8,0xbba173),-.7,.05,.48,0,.5));
      return parts;
    }
    case 'hn_coffin': return [at(box(1.45,.68,2.85,sand),0,.34,0),at(box(1.5,.17,2.9,linen),0,.76,0),
      at(box(1.28,.04,2.6,0xc89a60),0,.865,0),at(sph(.28,0x7f6248),0,.89,-.78,0,0,0,.8,.18,1),
      at(box(.09,.05,1.3,0x7f6248),0,.91,.18),at(box(.55,.05,.08,0x7f6248),0,.91,-.1)];
    case 'hn_tomb_mouth': return [
      ...[-1,1].map(s=>at(box(1.1,4,2.8,sand),s*2.25,2,0)),
      at(box(5.6,1,2.8,linen),0,4.25,0),
      at(cone(4.4,2,4,sand),0,5.6,0,0,Math.PI/4,0,1,1,.65),
      ...[-1,1].map(s=>at(box(.16,2.7,.12,ink),s*1.68,1.7,-1.43)),
    ];
    case 'hn_cave_mouth': return [
      at(sph(1.5,0x67727f),-2,1.6,0,0,0,.2,1,1.3,.7),at(sph(1.5,0x8c98a0),2,1.6,0,0,0,-.3,1,1.3,.7),
      at(sph(1.8,snow),0,3.2,0,0,0,.04,1.6,.56,.9),
      at(box(.16,2.4,.16,linen),-1.2,1.2,.24),at(box(.16,2.4,.16,linen),1.2,1.2,.24),
    ];
    case 'hn_folded_linen': return [at(box(1.5,.19,1,linen),0,.1,0),at(box(1.4,.19,.95,0xf2e5c3),.09,.3,.02),at(box(1.2,.19,.9,linen),.04,.5,-.04)];
    case 'hn_drain': return [
      at(cyl(.62,.73,.18,10,ink),0,.1,0),at(cyl(.17,.17,1.1,8,0x899da5),0,.66,0),
      at(torus(.47,.09,0xe47c85),0,1.39,0),at(box(.18,.44,.17,0xf5b9a6),0,1.16,0),
      ...[-1,1].map(s=>at(sph(.2,0xf5b9a6),s*.14,1.61,0)),
    ];
    case 'hn_runoff': return [at(box(1.2,.035,3.3,0x5a9cae),0,0,0),at(box(.13,.02,2.9,0xc7e6e2),-.3,.03,0),at(box(.07,.02,1.6,0xc7e6e2),.23,.03,.4)];
    case 'hn_snow_bank_marker': return [
      ...[-.44,.44].map(x=>at(box(.12,1,.12,0x895c41),x,.36,0)),
      at(box(1.04,.26,.12,0xcc9871),0,.58,0),
      at(box(1.04,.05,.17,snow),0,.735,0),
    ];
    case 'hn_vent': return [at(cyl(.8,.95,.22,9,ink),0,.1,0),...[-.4,0,.4].map(x=>at(box(.07,.03,1.25,linen),x,.24,0))];
    case 'hn_chute_lip': return [at(box(5.6,.11,.25,ink),0,0,0),...[-1,1].map(s=>at(box(.2,1.1,.2,ink),s*2.8,.45,0))];
  }
}

export class HeightsNileView {
  readonly group=new THREE.Group();
  private readonly linen=new HnLinenView();
  private readonly linenPress = new DeNileLinenPressView();
  private loftWearLevel?: Game['level'];
  private loftWear?: THREE.Mesh;
  private readonly bridge:THREE.Mesh;
  private readonly water:THREE.Mesh;
  private readonly flow:THREE.Mesh[]=[];
  private readonly trayMaterial=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true});
  private readonly tray=new THREE.Mesh(merge(trayParts()),this.trayMaterial);
  private readonly trayNormal=new THREE.Vector3();
  private readonly trayTilt=new THREE.Quaternion();
  private readonly up=new THREE.Vector3(0,1,0);
  constructor() {
    this.tray.scale.set(.72,.38,.72);
    this.tray.visible=false;
    this.group.add(this.linen.group,this.linenPress.group,this.tray);
    const mat=new THREE.MeshBasicMaterial({vertexColors:true});
    const bridgeParts:THREE.BufferGeometry[]=[];
    const n=8,length=(HN_BRIDGE.from.x-HN_BRIDGE.to.x)/n;
    for(let i=0;i<n;i++) {
      const x=HN_BRIDGE.to.x+(i+.5)*length;
      bridgeParts.push(at(box(length+.025,.8,HN_BRIDGE.width,i%2?0xd8b57e:0xbe925c),x,3.63,380),
        at(box(length-.16,.025,HN_BRIDGE.width-.22,0xebd4a4),x,4.042,380),
        at(box(.12,.035,1.6,0x775f42),x,4.063,380));
    }
    this.bridge=new THREE.Mesh(merge(bridgeParts),mat);this.group.add(this.bridge);
    this.water=new THREE.Mesh(at(box(19,.055,10,0x568f9f),1817,.13,387),mat);this.group.add(this.water);
    for(let i=0;i<6;i++) {
      const mesh=new THREE.Mesh(box(.16,.04,.85,0xd0eee5),mat);mesh.position.set(1817+i*.18,.18,383+i*1.2);this.flow.push(mesh);this.group.add(mesh);
    }
    const supports=[];
    for(const x of [1791,1801,1813]) for(const side of [-1,1]) supports.push(at(box(.3,3.8,.32,linen),x,1.9,380+side*1.9));
    this.group.add(new THREE.Mesh(merge(supports),mat));
  }
  update(game:Game,time:number) {
    if (this.loftWearLevel !== game.level) {
      if (this.loftWear) {
        this.group.remove(this.loftWear);
        this.loftWear.geometry.dispose();
        (this.loftWear.material as THREE.Material).dispose();
      }
      this.loftWearLevel = game.level;
      this.loftWear = buildLoftWear(game.level);
      if (this.loftWear) this.group.add(this.loftWear);
    }
    const shifted=game.flags.has(HN_SHIFT);
    this.bridge.visible=shifted;
    this.water.visible=!shifted;
    for(const [i,mesh] of this.flow.entries()) {
      mesh.visible=!shifted;mesh.position.z=383+((time*.9+i*1.2)%8);
    }
    this.linen.update(game,time);
    this.linenPress.update(game);
  }
  followPlayer(root:THREE.Object3D,game:Game,distance:number) {
    this.linen.followPlayer(root,game,distance);
    const returning=game.activity?.id==='hn_tray_descent';
    const parked=!returning&&game.flags.has(HN_DESCENT);
    this.tray.visible=parked||(returning&&root.visible&&!game.cart.riding);
    if(!this.tray.visible) return;
    if(parked) {
      const siding = towSidingTrayPose(game);
      if (siding) {
        this.tray.position.set(siding.pos.x,siding.pos.y,siding.pos.z);
        this.tray.rotation.set(siding.pitch,siding.yaw,0,'YXZ');
      } else {
        this.tray.position.set(1726,.025,317.4);
        this.tray.rotation.set(0,Math.PI/2,0);
      }
      this.trayMaterial.opacity=1;
      return;
    }
    const player=game.player;
    const upright=player.form==='upright';
    const yaw=root.rotation.y;
    this.tray.position.copy(root.position);
    this.tray.rotation.set(0,yaw,0,'YXZ');
    this.trayMaterial.opacity=playerCameraOpacity(distance,upright);
    if(upright) {
      this.tray.position.x-=Math.sin(yaw)*.88;
      this.tray.position.z-=Math.cos(yaw)*.88;
      this.tray.position.y+=.32;
      this.tray.rotation.x=Math.PI/2;
      return;
    }
    const feet=root.position.y-player.r;
    this.tray.position.y=feet+.02;
    if(!player.grounded) return;
    const {x,z}=this.tray.position;
    const surface=surfaceBelow(game.cols,x,feet+.45,z,1.15,this.trayNormal);
    if(surface===null) return;
    this.tray.position.y=surface+.02;
    this.trayTilt.setFromUnitVectors(this.up,this.trayNormal);
    this.tray.quaternion.premultiply(this.trayTilt);
  }
}
