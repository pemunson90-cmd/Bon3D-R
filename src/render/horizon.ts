import * as THREE from 'three/webgpu';
import { rng } from '../sim/math';

// Silhouettes on two open drums. The far print stays on the compass and the
// closer print shifts with the eye. Neither layer can come between Bon and a ledge.
function print(layer: number) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 2048, h = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const random = rng(2871 + layer);
  const ink = layer ? '#191b36' : '#48375c';
  const edge = layer ? '#58517a' : '#956782';
  const poly = (fill: string, ...points: number[]) => {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath(); ctx.fill();
  };
  // Paint beyond both ends on the same periodic seed.
  for (let lane = 0; lane < 2; lane++) {
    const gap = lane ? 32 : 16;
    for (let i = 0; i < w / gap; i++) {
      const x = i * gap, a = x * Math.PI * 2 / w;
      const y = 133 + 25 * Math.cos(5*a) + 9 * Math.sin(13*a) + 10 * Math.sin(17*a) + 17*layer;
      const cap = y - 42*random() - (i%5 === 0 ? 28 : 0);
      const tower = random() > .66;
      for (const shift of [0, x < w/2 ? w : -w]) {
        if (shift && x > 90 && x < w-90) continue;
        ctx.save(); ctx.translate(x+shift,0);
        if (!lane) {
          poly(edge,-51,202, -11,cap+6, 2,cap, 45,192);
          poly(ink,-56,209,-6,cap+8,2,cap,19,cap+43,52,208);
          poly(ink,-38,203,32,203,11,248,-6,218,-17,236);
        } else if (tower && layer) {
          // Crooked stacks, pitched station roofs and long belfry louvers.
          const peak = i%3 ? 22 : 49;
          poly(ink,-13,y+26,-11,cap,9,cap,12,y+25);
          poly(edge,-16,cap+1,4,cap-peak,14,cap+1);
          poly(ink,-12,cap+1,4,cap-peak,14,cap+1);
          ctx.fillStyle=ink; ctx.fillRect(3,cap-peak-7,1.4,11);
          ctx.fillRect(-13,cap+5,25,2); ctx.fillRect(-13,cap+20,25,2);
          for (let j=0;j<3;j++) {
            ctx.fillStyle = (i+j)%4 ? '#383250' : '#ffbd70';
            ctx.fillRect(-8+6*j,cap+9,2,7);
          }
          if (i%2) {
            ctx.strokeStyle=ink; ctx.lineWidth=1.4;
            ctx.beginPath(); ctx.moveTo(9,cap+21); ctx.quadraticCurveTo(28,cap+52,52,y+8); ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
  }
  ctx.globalCompositeOperation='destination-in';
  const veil=ctx.createLinearGradient(0,0,0,h);
  veil.addColorStop(0,'#fff0'); veil.addColorStop(.17,'#ffff'); veil.addColorStop(.58,'#ffff'); veil.addColorStop(.86,'#fff0');
  ctx.fillStyle=veil; ctx.fillRect(0,0,w,h);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.wrapS=THREE.RepeatWrapping;
  const radius=layer?292:345;
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,radius*.78,80,1,true),
    new THREE.MeshBasicMaterial({map,side:THREE.BackSide,transparent:true,fog:false,depthWrite:false}));
  mesh.renderOrder=-9+layer; mesh.frustumCulled=false;
  return mesh;
}

export class Horizon {
  private ridge=print(0);
  private roofs=print(1);
  private amount=0;
  constructor(scene: THREE.Scene) { scene.add(this.ridge,this.roofs); }
  update(cam: THREE.Camera, zone: string, outdoors: boolean, dt: number, tint: THREE.Color) {
    const x=cam.position.x, z=cam.position.z;
    const urban = zone==='town'||zone==='commons'||zone==='arena'||zone==='yard'||zone==='civic'
      ||zone==='financial'||zone==='rail'||zone==='works'||zone==='si_factory'||zone==='industrial';
    const open = outdoors && zone!=='moon_casino' && zone!=='gb_observatory' && zone!=='gb_final';
    this.amount+=(Number(urban)-this.amount)*(1-Math.exp(-dt*1.85));
    this.ridge.visible=open;
    this.roofs.visible=open && this.amount>.01;
    this.ridge.position.copy(cam.position); this.roofs.position.copy(cam.position);
    this.roofs.position.y-=6;
    this.roofs.rotation.y=.34+.1*Math.sin(x*.018)+.09*Math.sin(z*.022);
    this.ridge.rotation.y=-.28;
    this.ridge.material.opacity=zone==='ck_pair'||zone==='hn_heights'?.24:.53;
    this.roofs.material.opacity=this.amount*.83;
    this.roofs.material.color.copy(tint);
    this.ridge.material.color.copy(tint);
  }
}
