import * as THREE from 'three/webgpu';
import type { GameState, Prop, World } from './types';

export class View {
  scene=new THREE.Scene(); camera=new THREE.PerspectiveCamera(48,1,.1,180);
  root=new THREE.Group(); hero=new THREE.Group(); body=new THREE.Group(); legs=new THREE.Group();
  shadow:THREE.Mesh; ring:THREE.Mesh; meshes=new Map<string,THREE.Mesh>(); labels=new Map<string,HTMLElement>();
  renderer!:THREE.WebGPURenderer; yaw=0; zoom=22; backend=''; world:World|null=null;
  follow=new THREE.Vector3(); private initialized=false; private roll=0;
  private scratch=new THREE.Vector3(); private geometries=new Map<Prop['shape'],THREE.BufferGeometry>();
  constructor(public canvas:HTMLCanvasElement){
    this.scene.add(this.root,this.hero);
    this.scene.add(new THREE.HemisphereLight(0xfff4df,0x52637b,2.4));
    const sun=new THREE.DirectionalLight(0xffefce,3);sun.position.set(-12,30,18);this.scene.add(sun);
    const rim=new THREE.DirectionalLight(0x9dc9ff,1.2);rim.position.set(20,12,-20);this.scene.add(rim);
    const ivory=new THREE.MeshStandardMaterial({color:0xffecc4,roughness:.9,flatShading:true});
    const dark=new THREE.MeshStandardMaterial({color:0x263b47,roughness:.8});
    const bone=(sx:number,sy:number,sz:number,x:number,y:number,z:number,parent:THREE.Group,material=ivory)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);parent.add(m);return m;};
    this.hero.add(this.body,this.legs);
    bone(.14,.84,.17,0,.93,0,this.body);
    for(let i=0;i<4;i++){bone(.68-i*.065,.09,.14,0,.76+i*.14,.15,this.body);bone(.1,.11,.38,-.31+i*.03,.76+i*.14,.04,this.body);bone(.1,.11,.38,.31-i*.03,.76+i*.14,.04,this.body);}
    bone(.59,.19,.34,0,.49,0,this.body);bone(.25,.12,.12,0,1.4,0,this.body,dark);
    bone(.12,.42,.13,-.2,.25,0,this.legs);bone(.12,.42,.13,.2,.25,0,this.legs);
    bone(.22,.11,.33,-.2,.055,.09,this.legs);bone(.22,.11,.33,.2,.055,.09,this.legs);
    const sword=bone(.1,.54,.07,0,.43,.31,this.body,new THREE.MeshStandardMaterial({color:0xc8d8dc,metalness:.4,roughness:.4}));sword.rotation.x=.9;
    bone(.29,.07,.1,0,.55,.18,this.body,dark);
    this.shadow=new THREE.Mesh(new THREE.CircleGeometry(.65,20),new THREE.MeshBasicMaterial({color:0x111526,transparent:true,opacity:.25,depthWrite:false}));this.shadow.rotation.x=-Math.PI/2;this.scene.add(this.shadow);
    this.ring=new THREE.Mesh(new THREE.TorusGeometry(.9,.035,5,28),new THREE.MeshBasicMaterial({color:0xffd577,transparent:true,opacity:.8}));this.ring.rotation.x=-Math.PI/2;this.scene.add(this.ring);
    window.addEventListener('resize',()=>this.resize());
    let drag=false,last=0;
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{if(e.button===2||e.pointerType==='touch'){drag=true;last=e.clientX;canvas.setPointerCapture(e.pointerId);}});
    canvas.addEventListener('pointermove',e=>{if(drag){this.yaw-=(e.clientX-last)*.006;last=e.clientX;}});
    const stop=()=>{drag=false;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=THREE.MathUtils.clamp(this.zoom+e.deltaY*.01,14,32);},{passive:false});
  }
  async init(){
    const forced=new URLSearchParams(location.search).has('gl');
    this.renderer=new THREE.WebGPURenderer({canvas:this.canvas,antialias:true,forceWebGL:forced});
    try{await this.renderer.init();}catch(error){
      if(forced)throw error;
      this.renderer.dispose();this.renderer=new THREE.WebGPURenderer({canvas:this.canvas,antialias:true,forceWebGL:true});await this.renderer.init();
    }
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
    this.backend=(this.renderer.backend as unknown as {isWebGPUBackend?:boolean}).isWebGPUBackend?'WebGPU':'WebGL2 fallback';
    this.initialized=true;this.resize();
  }
  resize(){if(!this.initialized)return;this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));this.renderer.setSize(innerWidth,innerHeight,false);this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();}
  build(world:World,game:GameState){
    const disposed=new Set<THREE.BufferGeometry>();
    this.root.traverse(obj=>{if(obj instanceof THREE.Mesh){if(!disposed.has(obj.geometry)){obj.geometry.dispose();disposed.add(obj.geometry);}const materials=Array.isArray(obj.material)?obj.material:[obj.material];materials.forEach(m=>m.dispose());}});
    this.geometries.clear();
    this.root.clear();this.meshes.clear();document.querySelector('#labels')!.replaceChildren();this.labels.clear();this.world=world;
    this.scene.background=new THREE.Color(world.palette.sky);this.scene.fog=new THREE.Fog(world.palette.fog,38,95);
    const b=world.bounds,n=90,vertices:number[]=[],colors:number[]=[],indices:number[]=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=b.minX+(b.maxX-b.minX)*i/n,z=b.minZ+(b.maxZ-b.minZ)*j/n;
      vertices.push(x,world.ground(x,z),z);
      const c=new THREE.Color(world.groundColor?.(x,z)??world.palette.ground);c.multiplyScalar(.96+.04*Math.sin(x*1.3+z*.7));colors.push(c.r,c.g,c.b);
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;indices.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}
    const terrain=new THREE.BufferGeometry();terrain.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.setIndex(indices);terrain.computeVertexNormals();
    this.root.add(new THREE.Mesh(terrain,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide})));
    // Terrain skirt gives a finite diorama a deliberate edge, rather than a paper plane.
    const edge:number[]=[],ei:number[]=[];
    const points:[number,number][]=[];
    for(let i=0;i<=n;i++)points.push([b.minX+(b.maxX-b.minX)*i/n,b.minZ]);
    for(let i=1;i<=n;i++)points.push([b.maxX,b.minZ+(b.maxZ-b.minZ)*i/n]);
    for(let i=1;i<=n;i++)points.push([b.maxX-(b.maxX-b.minX)*i/n,b.maxZ]);
    for(let i=1;i<=n;i++)points.push([b.minX,b.maxZ-(b.maxZ-b.minZ)*i/n]);
    points.forEach(([x,z],i)=>{edge.push(x,world.ground(x,z)-.02,z,x,-12,z);if(i<points.length-1){const k=i*2;ei.push(k,k+1,k+2,k+1,k+3,k+2);}});
    const skirt=new THREE.BufferGeometry();skirt.setAttribute('position',new THREE.Float32BufferAttribute(edge,3));skirt.setIndex(ei);skirt.computeVertexNormals();this.root.add(new THREE.Mesh(skirt,new THREE.MeshStandardMaterial({color:new THREE.Color(world.palette.ground).multiplyScalar(.55),roughness:1,side:THREE.DoubleSide})));
    for(const p of world.props){const m=this.prop(p);this.meshes.set(p.id,m);this.root.add(m);}
    for(const marker of world.markers){const label=document.createElement('div');label.className='marker';label.textContent=marker.text;if(marker.color)label.style.borderColor=marker.color;document.querySelector('#labels')!.append(label);this.labels.set(marker.id,label);}
    this.follow.set(game.player.x,game.player.y,game.player.z);this.yaw=world.id===5?Math.PI:0;this.zoom=22;this.roll=0;
  }
  prop(p:Prop){
    let geometry=this.geometries.get(p.shape);
    if(!geometry){
      switch(p.shape){case 'sphere':geometry=new THREE.SphereGeometry(.5,10,7);break;case 'cone':geometry=new THREE.ConeGeometry(.5,1,8);break;case 'cylinder':geometry=new THREE.CylinderGeometry(.5,.5,1,10);break;case 'torus':geometry=new THREE.TorusGeometry(.5,.1,6,24);break;default:geometry=new THREE.BoxGeometry(1,1,1);}
      this.geometries.set(p.shape,geometry);
    }
    const material=new THREE.MeshStandardMaterial({color:p.color,roughness:.8,flatShading:true,transparent:(p.opacity??1)<1,opacity:p.opacity??1,depthWrite:(p.opacity??1)>=1,emissive:p.glow?p.color:0x000000,emissiveIntensity:p.glow?.6:0});
    return new THREE.Mesh(geometry,material);
  }
  draw(game:GameState,dt:number){
    const w=this.world;if(!w)return;
    for(const p of w.props){const m=this.meshes.get(p.id)!;m.position.set(p.x,p.y,p.z);m.scale.set(p.sx,p.sy,p.sz);m.rotation.set(p.rx??0,p.rotation??0,p.rz??0);m.visible=p.visible!==false;const mat=m.material as THREE.MeshStandardMaterial;mat.color.set(p.color);mat.opacity=p.opacity??1;mat.emissive.set(p.glow?p.color:0x000000);mat.emissiveIntensity=p.glow?.6:0;}
    const p=game.player,speed=Math.hypot(p.vx,p.vz);this.roll+=speed*dt*2;
    this.hero.position.set(p.x,p.y,p.z);this.hero.rotation.y=p.yaw;
    this.body.rotation.set(0,0,0);this.body.position.set(0,0,0);this.legs.visible=p.form==='upright';
    if(p.form==='torso'){this.body.rotation.x=this.roll;this.body.position.y=.65;this.body.children.forEach(c=>{c.position.y-=.9;});}
    else{this.body.position.y=p.grounded?Math.sin(this.roll*1.4)*Math.min(.035,speed*.006):0;this.legs.children.forEach((c,i)=>{c.rotation.x=Math.sin(this.roll*1.2+(i%2)*Math.PI)*Math.min(.35,speed*.07);});}
    this.shadow.position.set(p.x,w.ground(p.x,p.z)+.035,p.z);this.shadow.scale.setScalar(1+Math.max(0,p.y-w.ground(p.x,p.z))*.08);
    this.ring.position.set(p.x,p.y+.1,p.z);this.ring.visible=game.skillTime>0;this.ring.scale.setScalar(1+Math.sin(game.elapsed*14)*.12);
    this.follow.lerp(this.scratch.set(p.x,p.y+.6,p.z),1-Math.exp(-7*dt));
    this.camera.position.set(this.follow.x+Math.sin(this.yaw)*this.zoom,this.follow.y+this.zoom*.82,this.follow.z+Math.cos(this.yaw)*this.zoom);
    this.camera.lookAt(this.follow.x,this.follow.y,this.follow.z);
    this.camera.updateMatrixWorld();
    for(const marker of w.markers){const label=this.labels.get(marker.id)!;const v=this.scratch.set(marker.x,marker.y,marker.z).project(this.camera);const far=Math.hypot(marker.x-p.x,marker.z-p.z)>27;label.hidden=marker.visible===false||far||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;label.style.left=`${(v.x*.5+.5)*innerWidth}px`;label.style.top=`${(-v.y*.5+.5)*innerHeight}px`;label.textContent=marker.text;if(marker.color)label.style.borderColor=marker.color;}
    this.renderer.render(this.scene,this.camera);
    // Restore authored offsets after the temporary torso rotation pivot.
    if(p.form==='torso')this.body.children.forEach(c=>{c.position.y+=.9;});
  }
}
