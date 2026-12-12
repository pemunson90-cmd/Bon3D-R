import * as THREE from 'three/webgpu';
import { MOON_DIR } from './bake';

// A small projected cut-paper shadow for Bon alone. Reduce every rigid part
// once to its outermost support points. No shadow atlas or second scene pass.
const supports = new WeakMap<THREE.BufferGeometry, THREE.Vector3[]>();
function outline(g: THREE.BufferGeometry) {
  const cached = supports.get(g);
  if (cached) return cached;
  const pos = g.getAttribute('position'), points: THREE.Vector3[] = [];
  const dirs: THREE.Vector3[] = [], best: number[] = [];
  for (let x=-1;x<=1;x++) for (let y=-1;y<=1;y++) for (let z=-1;z<=1;z++) {
    if (!x && !y && !z) continue;
    dirs.push(new THREE.Vector3(x,y,z)); points.push(new THREE.Vector3()); best.push(-Infinity);
  }
  const p = new THREE.Vector3();
  for (let i=0; i<pos.count; i++) {
    p.fromBufferAttribute(pos,i);
    for (let j=0; j<dirs.length; j++) {
      const d=p.dot(dirs[j]);
      if (d>best[j]) { best[j]=d; points[j].copy(p); }
    }
  }
  supports.set(g,points); return points;
}
type P = THREE.Vector3;
const order = (a:P,b:P) => a.x-b.x || a.y-b.y;
const cross = (a:P,b:P,c:P) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const up = new THREE.Vector3(0,1,0);

export class BonShadow {
  private ctx: CanvasRenderingContext2D;
  private stamp: THREE.CanvasTexture;
  private local = new THREE.Matrix4();
  private part = new THREE.Matrix4();
  private sun = new THREE.Vector3();
  private cloud = Array.from({length:26},()=>new THREE.Vector3());
  private hull:P[] = [];
  private elapsed=1;
  private pose = new THREE.Vector3(0,0,0);
  private root: THREE.Object3D | null = null;
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor() {
    const c=document.createElement('canvas'); c.width=c.height=128;
    this.ctx=c.getContext('2d')!;
    this.stamp=new THREE.CanvasTexture(c);
    this.stamp.generateMipmaps=false; this.stamp.minFilter=THREE.LinearFilter;
    const material=new THREE.MeshBasicMaterial({map:this.stamp,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,color:0x0c0c23});
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(4,4).rotateX(-Math.PI/2),material);
    this.mesh.renderOrder=1; this.mesh.visible=false;
  }
  private paint = (obj: THREE.Object3D) => {
    if (!(obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) return;
    const part=obj as THREE.Mesh;
    if (Array.isArray(part.material) || part.material.opacity<.35 || !part.geometry.attributes.position) return;
    this.part.multiplyMatrices(this.local,obj.matrixWorld);
    const src=outline(part.geometry), cloud=this.cloud, sun=this.sun;
    for (let i=0;i<src.length;i++) {
      const p=cloud[i].copy(src[i]).applyMatrix4(this.part);
      p.x=64+32*(p.x-sun.x*p.y);
      p.y=64+32*(p.z-sun.z*p.y);
    }
    cloud.sort(order);
    const h=this.hull; h.length=0;
    for (const p of cloud) {
      while(h.length>1 && cross(h[h.length-2],h[h.length-1],p)<=0) h.pop();
      h.push(p);
    }
    const len=h.length;
    for(let i=cloud.length-2;i>=0;i--) {
      const p=cloud[i];
      while(h.length>len && cross(h[h.length-2],h[h.length-1],p)<=0) h.pop();
      h.push(p);
    }
    const c=this.ctx;
    c.beginPath(); c.moveTo(h[0].x,h[0].y);
    for (let i=1;i<h.length;i++) c.lineTo(h[i].x,h[i].y);
    c.closePath(); c.fill(); c.stroke();
  };
  update(root:THREE.Object3D, ground:number|null, height:number, normal:P, moon:THREE.Color, dt:number, enabled:boolean) {
    const m=this.mesh, prev=m.visible;
    m.visible=enabled && ground!==null && root.visible && height<1.16 && normal.y>.68 && moon.b>.055;
    if (!m.visible || ground===null) return;
    m.position.set(root.position.x,ground,root.position.z).addScaledVector(normal,.017);
    m.quaternion.setFromUnitVectors(up,normal);
    m.material.opacity=Math.min(.36,moon.b*.56)*Math.max(0,1-Math.max(0,height)/1.16);
    this.elapsed+=dt;
    if (prev && this.elapsed<1/30 && this.root===root && this.pose.distanceToSquared(root.position)<.04) return;
    this.root=root; this.pose.copy(root.position); this.elapsed=0;
    m.updateMatrixWorld(); root.updateWorldMatrix(true,true);
    this.local.copy(m.matrixWorld).invert();
    this.sun.fromArray(MOON_DIR).transformDirection(this.local);
    this.sun.multiplyScalar(.68/Math.max(.48,this.sun.y));
    const c=this.ctx; c.clearRect(0,0,128,128);
    c.fillStyle=c.strokeStyle='#fff'; c.lineWidth=1.3; c.lineJoin='round';
    root.traverseVisible(this.paint);
    const mask=c.createRadialGradient(64,64,35,64,64,63);
    mask.addColorStop(0,'#fff'); mask.addColorStop(1,'#fff0');
    c.globalCompositeOperation='destination-in'; c.fillStyle=mask; c.fillRect(0,0,128,128);
    c.globalCompositeOperation='source-over'; this.stamp.needsUpdate=true;
  }
}
