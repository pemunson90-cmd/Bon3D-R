import { WORLD, surfaceBase } from './world.mjs';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Original procedural scenery. No image, font, audio or geometry requests.
export function createWorldView(THREE) {
  const root = new THREE.Group();
  root.name = 'Necropolis atlas 2';
  const city = new THREE.Group(), office = new THREE.Group();
  city.name = 'city'; office.name = 'office'; root.add(city,office);
  const groups = {city,office};
  const solids = [], markers = new Map(), animated = [], gates = [], lamps = [];
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const cache = new Map();
  const mat = (color,extra={}) => {
    const key = `${color}:${JSON.stringify(extra)}`;
    if(cache.has(key)) return cache.get(key);
    const material = new THREE.MeshStandardMaterial({color,roughness:0.91,flatShading:true,...extra});
    cache.set(key,material); materials.add(material); return material;
  };
  const mesh = (geometry,material,parent=city) => {
    geometries.add(geometry); const item=new THREE.Mesh(geometry,material); parent.add(item); return item;
  };
  const box = (x,y,z,w,h,d,color,parent=city,extra={}) => {
    const item=mesh(new THREE.BoxGeometry(w,h,d),mat(color,extra),parent); item.position.set(x,y,z); return item;
  };
  const cylinder=(x,y,z,r1,r2,h,color,parent=city,sides=8,extra={})=>{
    const item=mesh(new THREE.CylinderGeometry(r1,r2,h,sides),mat(color,extra),parent);item.position.set(x,y,z);return item;
  };
  const sphere=(x,y,z,r,color,parent=city,extra={})=>{
    const item=mesh(new THREE.IcosahedronGeometry(r,1),mat(color,extra),parent);item.position.set(x,y,z);return item;
  };
  const beam=(a,b,width,color,parent=city,depth=width)=>{
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);
    const item=box(0,0,0,width,delta.length(),depth,color,parent);
    item.position.copy(from.add(to).multiplyScalar(.5));item.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return item;
  };
  function sign(text,x,y,z,width=5,height=1,parent=city,yaw=0,bg='#202b3a',fg='#e8d9b6') {
    const panel = new THREE.Group(); panel.position.set(x,y,z); panel.rotation.y=yaw; parent.add(panel);
    box(0,0,0,width+.14,height+.14,.14,0xb39772,panel);
    if(typeof document!=='undefined') {
      const canvas=document.createElement('canvas'); canvas.width=1024;canvas.height=Math.round(1024*height/width);
      const ctx=canvas.getContext('2d');
      if(ctx) {
        ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.strokeStyle='#9b8868';ctx.lineWidth=5;ctx.strokeRect(8,8,canvas.width-16,canvas.height-16);
        ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
        const size=Math.min(canvas.height*.6,900/Math.max(1,text.length)*1.65);
        ctx.font=`600 ${size}px Georgia, serif`;ctx.fillText(text,512,canvas.height/2,960);
        const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);
        const material=new THREE.MeshBasicMaterial({map:texture,transparent:false,side:THREE.DoubleSide});materials.add(material);
        const face=mesh(new THREE.PlaneGeometry(width,height),material,panel);face.position.z=.081;
      }
    } else {
      box(0,0,.08,width,height,.02,0x233144,panel);
    }
    return panel;
  }
  function floor(s) {
    const group=groups[s.scene];
    if(!s.ramp) {
      const thickness=s.y-surfaceBase(s);
      const item=box((s.x0+s.x1)/2,s.y-thickness/2,(s.z0+s.z1)/2,s.x1-s.x0,thickness,s.z1-s.z0,s.color,group);
      item.userData.surface=s.id; return item;
    }
    const {x0,x1,z0,z1}=s;const {axis,from,to}=s.ramp;
    const y=(x,z)=>from+(to-from)*(axis==='x'?(x-x0)/(x1-x0):(z-z0)/(z1-z0));
    const verts=[[x0,y(x0,z0),z0],[x1,y(x1,z0),z0],[x1,y(x1,z1),z1],[x0,y(x0,z1),z1]];
    const bottom=surfaceBase(s);
    verts.push([x0,bottom,z0],[x1,bottom,z0],[x1,bottom,z1],[x0,bottom,z1]);
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts.flat(),3));
    geometry.setIndex([0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);geometry.computeVertexNormals();
    const item=mesh(geometry,mat(s.color),group);item.userData.surface=s.id;
    const span=axis==='x'?x1-x0:z1-z0;
    for(let distance=.65;distance<span;distance+=1.3){
      const t=distance/span;
      const x=axis==='x'?x0+distance:(x0+x1)/2,z=axis==='z'?z0+distance:(z0+z1)/2;
      box(x,from+(to-from)*t+.013,z,axis==='x'?.08:x1-x0,.025,axis==='z'?.08:z1-z0,0xc1b497,group);
    }
    return item;
  }
  for(const s of WORLD.surfaces) floor(s);
  for(const s of WORLD.solids) {
    const group=groups[s.scene],cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2;
    if(s.gate) {
      const gate = new THREE.Group();gate.name=s.id;group.add(gate);
      const glass=box(cx,(s.y0+s.y1)/2,cz,s.x1-s.x0,s.y1-s.y0,s.z1-s.z0,0x8c907a,gate,{transparent:true,opacity:.10,depthWrite:false});
      const longX=s.x1-s.x0>s.z1-s.z0;
      const length=longX?s.x1-s.x0:s.z1-s.z0;
      for(let n=0;n<=length;n+=1.25){
        const x=longX?s.x0+n:cx,z=longX?cz:s.z0+n;
        cylinder(x,(s.y0+s.y1)/2,z,.07,.1,s.y1-s.y0,0xa58e5c,gate,5);
        sphere(x,s.y1+.1,z,.16,0xcdb476,gate);
      }
      for(let y=s.y0+.5;y<s.y1;y+=3)box(cx,y,cz,longX?length:.13,.12,longX?.13:length,0xa58e5c,gate);
      gates.push({group:gate,flag:s.unless});solids.push({mesh:glass,box:s,group:gate});
    } else {
      const material=mat(s.color).clone();materials.add(material);
      const item=mesh(new THREE.BoxGeometry(s.x1-s.x0,s.y1-s.y0,s.z1-s.z0),material,group);
      item.position.set(cx,(s.y0+s.y1)/2,cz);item.name=s.id;item.userData.solid=s;
      solids.push({mesh:item,box:s});
    }
  }

  function building(d) {
    const {x0,x1,z0,z1,height:h,color}=d,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,depth=z1-z0;
    const trim=0xc0a187,glass=0xf6bd76;
    box(cx,.4,cz,w+.16,.7,depth+.16,0x363f50);
    box(cx,h-.18,cz,w+.32,.26,depth+.32,trim);
    for(const y of [2.1,4.8,7.5,10.2,12.9].filter(y=>y<h-1)){
      for(let x=x0+1.15;x<x1-.6;x+=2.6){
        const lit=(Math.floor(x*13+y*5)%3)!==0;
        for(const z of [z0-.035,z1+.035]){
          box(x,y,z,1.04,1.6,.12,0x303247);
          box(x,y,z+(z>cz?.075:-.075),.71,1.21,.045,lit?glass:0x576075,city,lit?{emissive:glass,emissiveIntensity:.23}:{});
          box(x,y-.85,z,1.25,.15,.27,trim);
        }
      }
      for(let z=z0+1.3;z<z1-.6;z+=2.8){
        for(const x of [x0-.035,x1+.035]){
          box(x,y,z,.12,1.6,1.04,0x303247);
          box(x+(x>cx?.075:-.075),y,z,.045,1.2,.72,glass,city,{emissive:glass,emissiveIntensity:.17});
        }
      }
    }
    if(!d.flat&&!d.authoredRoof){
      const roof=mesh(new THREE.ConeGeometry(Math.max(w,depth)*.72,4,4),mat(d.roofColor||0x413e58));
      roof.position.set(cx,h+2,cz);roof.rotation.y=Math.PI/4;roof.scale.set(w/Math.max(w,depth),1,depth/Math.max(w,depth));
      solids.push({mesh:roof,box:{scene:'city',x0:x0-.5,x1:x1+.5,z0:z0-.5,z1:z1+.5,y0:h,y1:h+4}});
      cylinder(cx,h+4.5,cz,.08,.2,1.3,0xb79f78);
    }
    if(d.authoredRoof){
      const peak=h+w/4;
      beam([cx,peak+.06,z0],[cx,peak+.06,z1],.11,0xb79f78);
    }
    if(d.sign){
      if(d.signSide==='east')sign(d.sign,x1+.15,3.4,cz,Math.min(8,depth),1.05,city,Math.PI/2);
      else if(d.signSide==='north')sign(d.sign,cx,3.2,z0-.16,Math.min(11,w+.8),1.05,city,Math.PI);
      else sign(d.sign,cx,3.2,z1+.16,Math.min(11,w+.8),1.05);
    }
    if(d.id==='dead_letter_office'){
      box(-26,1.2,1.12,2.3,2.4,.18,0x252e3b);
      box(-26,2.4,1.25,2.65,.18,.55,0xc6a579);
      box(-26,1.2,1.24,1.55,2.1,.08,0x9d6f63);
      sphere(-25.4,1.1,1.34,.11,0xeac489);
      sign('OPEN / NIGHT POST',-26,4.55,1.28,5,.7);
    }
    if(d.id==='bank'){
      for(const x of [30,33,40,43])cylinder(x,4.5,-7.6,.45,.6,9,0xa5a1ac);
      sign('INTEREST IS ETERNAL',36.5,10.2,-7.7,10,.85);
    }
  }
  function lamp(x,y,z,parent=city){
    cylinder(x,y+.12,z,.4,.48,.25,0x3d4253,parent);
    cylinder(x,y+1.95,z,.085,.13,3.7,0x2c3545,parent);
    beam([x,y+3.75,z],[x+.7,y+4.05,z],.09,0x2c3545,parent);
    box(x+.7,y+3.7,z,.45,.65,.45,0xf2bd75,parent,{emissive:0xffbc67,emissiveIntensity:.75});
    cylinder(x+.7,y+4.12,z,0,.4,.34,0x30394a,parent,4);
    const glow=sphere(x+.7,y+3.7,z,.42,0xf8ca89,parent,{transparent:true,opacity:.09,depthWrite:false,emissive:0xf8ca89,emissiveIntensity:1});lamps.push(glow);
  }
  function bench(x,y,z,parent=city){
    for(const px of [x-.85,x+.85])for(const pz of [z-.2,z+.2])box(px,y+.35,pz,.1,.7,.1,0x292f40,parent);
    box(x,y+.74,z,2.1,.14,.7,0x9d7970,parent);box(x,y+1.23,z-.32,2.1,.62,.12,0x9d7970,parent);
  }
  function resident(id,x,y,z,parent=city){
    const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
    const ghost=id==='tenant',vampire=id==='banker';
    const nurse=id==='quay_nurse',ferryman=id==='quay_ferryman',keeper=id==='quay_keeper',mender=id==='quay_resident';
    const cloth=ghost?0xb8e2e2:vampire?0x513559:nurse?0xa7c5ae:ferryman?0x456c72:keeper?0x77718a:mender?0x9c825e:id==='dispatcher'?0x3a6d77:0x9d7866;
    const coat=cylinder(0,.88,0,.4,.58,1.25,cloth,g,6,ghost?{transparent:true,opacity:.74}:{});
    sphere(0,1.85,0,.36,ghost?0xc8eeee:0xe9d8b6,g);
    for(const x of [-.12,.12])sphere(x,1.9,.3,.065,0x24283a,g);
    if(!ghost){
      for(const px of [-.21,.21])box(px,.17,.06,.19,.34,.37,0x2b2e40,g);
      if(nurse){
        box(0,2.2,0,.6,.16,.42,0xe3ded0,g);
        box(0,2.21,.22,.2,.045,.025,0x6f8d7b,g);
        box(0,1.03,.45,.49,.7,.06,0xe3ded0,g);
      }else if(ferryman){
        cylinder(0,2.13,0,.51,.53,.09,0xb99c6c,g,8);
        cylinder(0,2.24,0,.31,.33,.2,0x9d805b,g,8);
      }else{
        cylinder(0,2.13,0,.43,.45,.12,keeper?0x77718a:0x31364a,g,8);
        cylinder(0,2.28,0,.28,.32,.3,keeper?0x77718a:0x31364a,g,8);
      }
    }
    beam([-.35,1.2,0],[-.57,.76,.13],.13,ghost?0xc8eeee:0xe9d8b6,g);
    beam([.35,1.2,0],[.57,1,.23],.13,ghost?0xc8eeee:0xe9d8b6,g);
    if(vampire){box(0,1.32,.37,.13,.4,.09,0xdeb783,g);cylinder(0,2.26,0,.2,.23,.15,0x2f233d,g,6);}
    if(mender){
      box(0,1.03,.45,.52,.65,.07,0x515d5e,g);
      box(.58,.82,.24,.23,.34,.23,0xf5c781,g,{emissive:0xf5c781,emissiveIntensity:.6});
      beam([.58,1.2,.24],[.58,.99,.24],.035,0xb49a68,g);
    }
    animated.push({kind:'resident',group:g,base:y,phase:x*.31+z*.23,ghost,coat});return g;
  }
  for(const d of WORLD.decor){
    if(d.type==='building')building(d);
    if(d.type==='lamp')lamp(d.x,d.y,d.z);
    if(d.type==='wall_lantern'){
      // Tunnel fixtures stay inside the 2.43 m standing clearance.
      box(9.25,d.y+1.4,d.z,.32,.38,.3,0xe5ba74,city,{emissive:0xe5ba74,emissiveIntensity:.65});
      box(9.1,d.y+1.4,d.z,.1,.58,.48,0x2d424b);
    }
    if(d.type==='bench')bench(d.x,d.y,d.z);
    if(d.type==='planter'){
      box(d.x,.38,d.z,1.7,.76,1.7,0x80767b);
      for(let n=0;n<4;n++)sphere(d.x+Math.sin(n*2)*.42,.85+n*.15,d.z+Math.cos(n*2)*.42,.6,0x536b6e);
    }
    if(d.type==='clock'){
      box(d.x,d.y+.8,d.z,4.5,1.6,4.5,0x5c5e75);
      for(let side=0;side<4;side++){
        const g=new THREE.Group();g.position.set(d.x,d.y+.8,d.z);g.rotation.y=side*Math.PI/2;city.add(g);
        const face=mesh(new THREE.CircleGeometry(.78,24),mat(0xe7d2a8,{emissive:0xb29969,emissiveIntensity:.13}),g);face.position.z=2.28;
        const hand=box(0,.2,2.3,.065,.5,.025,0x393247,g);hand.rotation.z=-.5;
        const hour=box(.17,.03,2.31,.43,.075,.025,0x393247,g);hour.rotation.z=.12;
      }
      cylinder(d.x,d.y+3.5,d.z,0,3.6,4,0x373a51,city,4).rotation.y=Math.PI/4;
      sphere(d.x,d.y+5.8,d.z,.4,0xc9b78e);
      sign('CIVIC AFTERLIFE',d.x,2.5,1.18,5,.75);
    }
    if(d.type==='canal'){
      const water=box(d.x,d.y,d.z,d.width,.1,d.length,0x356d73,city,{metalness:.25,roughness:.35,transparent:true,opacity:.86});
      animated.push({kind:'water',mesh:water});
      for(let n=0;n<Math.ceil(d.length/4.5);n++){
        const width=Math.min(2.4,d.width*.55),travel=Math.max(0,d.width/2-width/2-.15);
        const ripple=box(d.x+Math.sin(n*2.3)*travel*.6,d.y+.07,d.z-d.length/2+1+n*4.5,width,.018,.05,0x8db8b7,city,{transparent:true,opacity:.36});animated.push({kind:'ripple',mesh:ripple,base:ripple.position.x,phase:n,travel:Math.min(.6,travel*.3)});
      }
    }
    if(d.type==='lift'){
      const z=-9.6;
      for(const x of [d.x-1.15,d.x+1.15])beam([x,0,z],[x,8,z],.15,0xa58d6b);
      beam([d.x-1.3,7.8,z],[d.x+1.3,7.8,z],.18,0xa58d6b);
      cylinder(d.x,7.8,z,.35,.35,.22,0x32394a).rotation.x=Math.PI/2;
      const cage=new THREE.Group();city.add(cage);
      box(d.x,.09,z,2.5,.18,2.4,0xb49972,cage);
      for(const x of [d.x-1.16,d.x+1.16])beam([x,0,z-1],[x,2.4,z-1],.1,0x4d5764,cage);
      beam([d.x-1.16,1.4,z-1],[d.x+1.16,1.4,z-1],.08,0x4d5764,cage);
      animated.push({kind:'lift',group:cage});
      sign('MUNICIPAL LIFT',d.x,2.9,z+.18,3.5,.55);
    }
    if(d.type==='district_banner'){
      for(const x of [d.x-7,d.x+7])cylinder(x,4,d.z,.16,.24,8,0x46495b);
      sign(d.text,d.x,d.y,d.z,16,1.6,city,0,'#243c45','#e8cf9f');
      sign('THE CITY THAT NEVER WAKES',d.x,d.y-1.35,d.z,13,.75,city,0,'#2c3e46','#bfcfd0');
    }
    if(d.type==='quay_banner'){
      for(const x of [d.x-6,d.x+6])cylinder(x,d.y/2,d.z,.13,.19,d.y,0x64776c);
      sign(d.text,d.x,d.y,d.z,13,1.2,city,Math.PI,'#344e4a','#e7d2a3');
      sign(d.text,d.x,d.y,d.z+.1,13,1.2,city,0,'#344e4a','#e7d2a3');
    }
    if(d.type==='quay_landmark'){
      cylinder(d.x,d.y+.25,d.z,1.5,1.7,.5,0x879788);
      box(d.x,d.y+1.45,d.z,1.6,2.1,1.6,0xe5c68a,city,{emissive:0xe5c68a,emissiveIntensity:.35});
      for(const x of [d.x-.91,d.x+.91])for(const z of [d.z-.91,d.z+.91])cylinder(x,d.y+1.45,z,.085,.085,2.3,0x4e6860);
      cylinder(d.x,d.y+3.95,d.z,.08,.13,.5,0x9fac88);
      sign('THE NIGHT LIGHT',d.x,2.6,d.z+1.25,4.8,.65);
      sign('SOMEONE IS EXPECTING YOU',d.x,1.85,d.z+1.25,5.8,.48);
    }
    if(d.type==='quay_clinic'){
      for(const x of [d.x-3.6,d.x+3.6])cylinder(x,d.y+1.7,d.z+2,.065,.085,3.4,0x947e64);
      for(let x=d.x-3.7;x<d.x+4;x+=1)box(x,d.y+3.38,d.z+3,0.5,.35,.12,0x6b968b);
      sign('NIGHT CARE',d.x,d.y+2.7,d.z+2.08,5,.7,city,0,'#355b50','#ede2bf');
      for(const x of [d.x-1.4,d.x,d.x+1.4]){
        cylinder(x,d.y+1.35,d.z+.7,.16,.2,.48,0xe1cf9f,city,6);
      }
    }
    if(d.type==='quay_ferry'){
      // Moored and walkable; it is a parcel relay, not a transport menu.
      box(d.x,d.y-.1,d.z,3.8,.7,6,0x4b716d);
      for(const x of [d.x-1.75,d.x+1.75])box(x,d.y+.65,d.z,.16,.95,6.1,0x6e8478);
      box(d.x,d.y+.65,d.z+2.9,3.65,.95,.16,0x6e8478);
      for(const x of [d.x-1.2,d.x+1.2])box(x,d.y+.62,d.z+1.8,.8,.55,.8,0xaa906e);
      sign('PARCEL RELAY / BOAT RETIRED',d.x,d.y+1.9,d.z+2.8,5.8,.6,city,Math.PI);
      beam([2.7,-2.75,d.z-1],[d.x-1.5,d.y+.85,d.z-2.4],.035,0xc0ab7b);
    }
    if(d.type==='quay_valve'){
      cylinder(d.x+2.4,d.y+.65,d.z,.55,.55,1.3,0x587c77);
      const pipe= cylinder(d.x+1.15,d.y+1.1,d.z,.17,.17,2.4,0xa48f69);pipe.rotation.z=Math.PI/2;
      const wheel=new THREE.Group();wheel.position.set(d.x,d.y+1.1,d.z);city.add(wheel);
      wheel.name='quay_valve_wheel';
      const ring=mesh(new THREE.TorusGeometry(.53,.075,6,16),mat(0xc59c66),wheel);
      for(let n=0;n<3;n++){const spoke=box(0,0,0,1,.06,.06,0xc59c66,wheel);spoke.rotation.z=n*Math.PI/3;}
      const status=sphere(d.x+2.4,d.y+1.45,d.z,.17,0xd98a69,city,{emissive:0xd98a69,emissiveIntensity:.3});
      animated.push({kind:'quay_valve',group:wheel,status});
      sign('QUAY PRESSURE',d.x+2.4,d.y+2.05,d.z,3,.5);
    }
    if(d.type==='quay_flood'){
      const patch=box(d.x,d.y,d.z,2.7,.08,8,0x578888,city,{transparent:true,opacity:.64,metalness:.15,roughness:.34});
      patch.name='quay_flood';
      animated.push({kind:'quay_flood',mesh:patch,base:d.y});
    }
    if(d.type==='quay_tower'){
      for(const y of [d.y+.3,d.y+1.7,d.y+3.2]){
        box(d.x,y,d.z,4.15,.12,3.65,0x9ca98f);
      }
      sign('OUT / HOME',d.x,d.y+2.3,d.z+1.83,3.6,.6);
    }
    if(d.type==='quay_laundry_line'){
      beam(d.a,d.b,.035,0xc2b08c);
      for(let n=0;n<5;n++){
        const t=(n+1)/6,x=d.a[0]+(d.b[0]-d.a[0])*t,z=d.a[2]+(d.b[2]-d.a[2])*t;
        box(x,d.a[1]-.5,z,.9,1,.035,[0xb9beaa,0x8da8a2,0xbba792,0x829d8a,0xc3bdb0][n]);
      }
    }
  }

  // Rails are a literal closed path; the same vertices drive simulation travel.
  const railGauge=.62;
  for(let i=0;i<WORLD.rail.length;i++){
    const a=WORLD.rail[i],b=WORLD.rail[(i+1)%WORLD.rail.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    const px=-dz/len,pz=dx/len;
    for(const side of [-1,1])beam([a.x+px*railGauge,a.y+.16,a.z+pz*railGauge],[b.x+px*railGauge,b.y+.16,b.z+pz*railGauge],.11,0xb3a593,city,.11);
    for(let d=0;d<len;d+=2){const t=d/len,x=a.x+dx*t,z=a.z+dz*t;beam([x+px*.95,a.y+.06,z+pz*.95],[x-px*.95,a.y+.06,z-pz*.95],.15,0x716457,city,.24);}
  }
  for(const station of WORLD.stations){
    const z=station.z+(station.z>0?-2.6:2.6);
    for(const x of [station.x-4.5,station.x+4.5]){
      cylinder(x,station.y+1.65,z,.11,.16,3.3,0x8a8073);
      lamp(x,station.y,z+.5);
    }
    sign(station.name.toUpperCase(),station.x,station.y+3.3,z,10,.92,city,station.z>0?0:Math.PI,'#173d43','#bfe4d9');
    sign('FRANKEN LINE',station.x,station.y+2.3,z,5,.55,city,station.z>0?0:Math.PI,'#30474d','#d8c39a');
    const railPoint=WORLD.rail[station.railIndex];
    for(let n=0;n<10;n++)box(station.x-5+n,station.y+.025,railPoint.z+(station.z>railPoint.z ? .9 : -.9),.65,.035,.25,0xe2bc76);
    bench(station.x+3,station.y,station.z+(station.z>0?-1.8:1.1));
    if(station.id==='quays'){
      const paused=sign('SERVICE PAUSED',station.x,station.y+1.5,z,5.4,.55,city,0,'#493e34','#e0b884');
      const restored=sign('SERVICE RESTORED',station.x,station.y+1.5,z+.02,5.4,.55,city,0,'#244a40','#bfe5bc');
      paused.name='quay_station_closed';restored.name='quay_station_open';
      const status=sphere(station.x-4.5,station.y+2.4,z,.2,0xd7a46c,city,{emissive:0xd7a46c,emissiveIntensity:.5});
      animated.push({kind:'quay_station',group:paused,restored,status});
    }
  }
  const cart=new THREE.Group();cart.name='Franken Line carriage';city.add(cart);
  // Hollow carriage: rider feet rest on the deck at .55 above the rail path.
  box(0,.48,0,1.7,.14,2.4,0x537d75,cart);
  for(const x of [-.84,.84]){
    box(x,.83,0,.12,.56,2.4,0x537d75,cart);
    box(x,1.12,0,.18,.12,2.55,0xb7a883,cart);
  }
  for(const z of [-1.15,1.15]){
    box(0,.83,z,1.65,.56,.12,0x537d75,cart);
    box(0,1.12,z,1.85,.12,.18,0xb7a883,cart);
  }
  box(0,1.23,.8,1.5,.35,.32,0x6e4649,cart);
  for(const x of [-.7,.7])for(const z of [-.72,.72]){
    const wheel=cylinder(x,.44,z,.28,.28,.17,0x252d3b,cart,10);wheel.rotation.z=Math.PI/2;
  }
  for(const x of [-.76,.76])for(const z of [-.95,.95])beam([x,1,z],[x,2.65,z],.07,0xc1ac7e,cart);
  box(0,2.7,0,2.1,.17,2.85,0x3b5960,cart);
  sign('F',0,1.32,-1.23,.55,.48,cart,Math.PI,'#263c40','#d4bc7f');
  cart.visible=false;
  // Parked cars make the platform invitation concrete; active car is separate.
  for(const station of WORLD.stations){
    const p=WORLD.rail[station.railIndex];
    const parked=cart.clone(true);parked.visible=true;parked.position.set(p.x,p.y,p.z);parked.rotation.y=Math.PI/2;city.add(parked);
    animated.push({kind:'parked',group:parked,station:station.id});
  }

  // The office opens into a larger sorting hall, with a side ramp and small gallery.
  sign('DEAD LETTER OFFICE',0,5.1,-11.8,16,1.1,office);
  sign('UNDELIVERABLE DOES NOT MEAN UNWANTED',0,3.7,-11.75,16,.65,office);
  for(const x of [-9,9])for(let r=0;r<3;r++)for(let c=0;c<3;c++){
    box(x-.8+c*.8,.65+r*.95,-3.91,.63,.66,.08,0x242e3c,office);
    box(x-.8+c*.8,.42+r*.95,-3.8,.46,.11,.28,0xbca18d,office);
  }
  for(const x of [-4.5,4.5]){
    lamp(x,0,5.5,office);
    bench(x,0,7,office);
  }
  for(const x of [-5,-2,2,5]){
    box(x,1.32,-.1,.8,.12,.55,0xe0c99b,office);
    box(x+.05,1.41,-.1,.65,.08,.45,0xc4b398,office);
  }
  const clerk=resident('clerk',0,0,-1.7,office);
  sign('MABEL / NIGHT POST',0,2.4,-1.2,4.2,.6,office);
  sign('RETURN TO CITY',0,2.4,11.6,5,.7,office,Math.PI);
  const gallery=sign('SOMEONE IS STILL EXPECTING YOU',-9.7,5.1,-9.8,3.6,.8,office);
  box(-9.7,4.55,-9.84,2.7,.65,.12,0x365466,office);
  box(-9.7,4.55,-9.75,.3,.4,.05,0xf5ce8d,office,{emissive:0xf5ce8d,emissiveIntensity:.3});
  beam([-7.75,3.8,-10],[-7.75,3.8,-.2],.12,0xb39a77,office);

  for(const action of WORLD.interactions){
    const parent=groups[action.scene];
    if(action.kind==='npc')resident(action.id,action.x,action.y,action.z,parent);
    const marker=new THREE.Group();marker.position.set(action.x,action.y,action.z);parent.add(marker);marker.userData.action=action.id;markers.set(action.id,marker);
    const isParcel=action.kind==='parcel',isToken=action.kind==='souvenir';
    if(isParcel){
      const envelope=box(0,.62,0,.88,.58,.13,0xf0d4a0,marker);
      beam([-.44,.91,.09],[0,.62,.09],.025,0x8d5d68,marker);
      beam([.44,.91,.09],[0,.62,.09],.025,0x8d5d68,marker);
      box(0,.61,.1,.14,.14,.025,0xd97c87,marker);animated.push({kind:'pickup',group:marker,base:action.y,phase:action.x});
    }else if(isToken){
      const coin=cylinder(0,.85,0,.38,.38,.12,0xe6bd70,marker,12);coin.rotation.x=Math.PI/2;
      sign('N',0,.85,.08,.35,.35,marker);animated.push({kind:'pickup',group:marker,base:action.y,phase:action.x});
    }else if(action.kind==='lever'&&action.id!=='quay_valve'){
      box(0,.45,0,.8,.9,.7,0x455969,marker);const lever=beam([0,.85,0],[0,1.45,.38],.1,0xd6b16f,marker);sphere(0,1.45,.38,.16,0xf2c783,marker);
    }else if(action.kind==='sign'){
      cylinder(0,.65,0,.07,.09,1.3,0x7b6b61,marker);
      const label={city_map:'CITY DIRECTORY',financial_gate:'DELIVERY ACCESS',roof_sign:'ROOFS / WEST RAMP',canal_sign:'CANAL / LOW WAY',club_sign:'AFTER HOURS',quay_map:'QUAY DIRECTORY',quay_roof_sign:'CLINIC / ROOF RAMP',quay_canal_sign:'DRY CULVERT / CITY',quay_shortcut_sign:'PRESSURE LOCK',quay_station_sign:'QUAY / FRANKEN LINE'}[action.id]||'NIGHT POST';
      sign(label,0,1.35,0,action.scene==='office'?2:3,.65,marker);
    }
    if(action.kind!=='npc'&&action.kind!=='clerk'){
      const ring=mesh(new THREE.TorusGeometry((isParcel||isToken) ? .68 : .88,.035,5,20),mat(isParcel||isToken?0xf0cb84:0x7bc8c3,{emissive:isParcel||isToken?0xf0cb84:0x7bc8c3,emissiveIntensity:.3}),marker);ring.rotation.x=Math.PI/2;ring.position.y=.045;
    }
  }

  // A dark city continues past the local playable ward. Buildings are outside bounds.
  const skylineCenter=(WORLD.bounds.z0+WORLD.bounds.z1)/2;
  for(let i=0;i<31;i++){
    const angle=i/31*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle);
    const distance=Math.min((WORLD.bounds.x1+20)/Math.max(.001,Math.abs(dx)),((WORLD.bounds.z1-WORLD.bounds.z0)/2+20)/Math.max(.001,Math.abs(dz)))+(i%3)*5;
    const x=dx*distance,z=skylineCenter+dz*distance;
    const h=10+(i*7%19),w=7+(i%4);
    box(x,h/2-4,z,w,h,w*.78,0x30374b);
    cylinder(x,h-2,z,0,w*.85,6+(i%3)*2,0x293244,city,4).rotation.y=Math.PI/4;
    if(i%2===0)box(x,h*.64,z+w*.4,1,2,.08,0x8d827c,city,{emissive:0x8d827c,emissiveIntensity:.15});
  }
  // Small accent paving follows authored public routes, without expensive textures.
  const pavers=[];
  for(let z=3;z<23;z+=1.8)pavers.push([-35,z],[-34,z]);
  for(let x=-33;x<-2;x+=1.8)pavers.push([x,18],[x,19]);
  for(let z=-29;z<14;z+=2)pavers.push([-3,z]);
  const paverGeo=new THREE.BoxGeometry(.75,.025,1.15);geometries.add(paverGeo);
  const paving=new THREE.InstancedMesh(paverGeo,mat(0x7c8089),pavers.length);city.add(paving);
  const transform=new THREE.Object3D();pavers.forEach(([x,z],i)=>{transform.position.set(x,.014,z);transform.rotation.y=Math.sin(i*2.5)*.06;transform.updateMatrix();paving.setMatrixAt(i,transform.matrix);});

  // Merge stationary pieces by material, retaining independent animated and camera meshes.
  const protectedMeshes=new Set([...solids.map(s=>s.mesh),...lamps,...animated.filter(x=>x.mesh).map(x=>x.mesh),...animated.filter(x=>x.status).map(x=>x.status),...animated.filter(x=>x.coat).map(x=>x.coat)]);
  const dynamicRoots=new Set([...markers.values(),cart,...animated.filter(x=>x.group).map(x=>x.group),...animated.filter(x=>x.restored).map(x=>x.restored)]);
  function batchStatic(parent,blockedRoots){
    root.updateMatrixWorld(true);
    const buckets=new Map(),inverse=new THREE.Matrix4().copy(parent.matrixWorld).invert();
    parent.traverse(item=>{
      if(!item.isMesh||item.isInstancedMesh||protectedMeshes.has(item)||Array.isArray(item.material))return;
      for(let node=item;node&&node!==parent;node=node.parent)if(blockedRoots.has(node))return;
      const geometry=item.geometry;
      const key=`${item.material.uuid}:${Object.keys(geometry.attributes).sort().join(',')}:${!!geometry.index}`;
      if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(item);
    });
    for(const items of buckets.values()){
      if(items.length<2)continue;
      const copies=items.map(item=>item.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,item.matrixWorld)));
      const merged=mergeGeometries(copies,false);for(const copy of copies)copy.dispose();
      if(!merged)continue;
      const item=mesh(merged,items[0].material,parent);item.name=`Static batch (${items.length} pieces)`;
      for(const old of items)old.removeFromParent();
    }
  }
  for(const movingGroup of dynamicRoots)batchStatic(movingGroup,dynamicRoots);
  for(const gate of gates)batchStatic(gate.group,dynamicRoots);
  const sceneBlocked=new Set([...dynamicRoots,...gates.map(x=>x.group)]);
  batchStatic(city,sceneBlocked);batchStatic(office,sceneBlocked);
  let elapsed=0;
  const view={root,solids,markers,city,office,cart,
    update(state,dt){
      elapsed+=dt;city.visible=state.scene==='city';office.visible=state.scene==='office';
      for(const gate of gates)gate.group.visible=!state.flags[gate.flag];
      for(const [id,marker]of markers){
        marker.visible=!(id==='roof_mail'&&state.flags.roofMail)&&!(id==='canal_mail'&&state.flags.canalMail)&&!(id==='souvenir'&&state.flags.souvenir)&&!(id==='quay_token'&&state.flags.quayToken);
      }
      for(const item of animated){
        if(item.kind==='resident'){item.group.position.y=item.base+(item.ghost ? .17+Math.sin(elapsed*1.8+item.phase)*.13 : Math.sin(elapsed*1.5+item.phase)*.018);item.coat.rotation.z=Math.sin(elapsed+item.phase)*.018;}
        if(item.kind==='ripple')item.mesh.position.x=item.base+Math.sin(elapsed*.5+item.phase)*(item.travel??.6);
        if(item.kind==='pickup'){item.group.position.y=item.base+.08+Math.sin(elapsed*2+item.phase)*.09;item.group.rotation.y=elapsed*.5;}
        if(item.kind==='parked')item.group.visible=!(state.ride&&(state.ride.from===item.station||(state.ride.to===item.station&&state.ride.progress>.85)));
        if(item.kind==='lift')item.group.position.y=state.flags.lift?(state.player.y>3?6:0):0;
        if(item.kind==='quay_valve'){
          item.group.rotation.z+=( (state.flags.quayRestored?-Math.PI/2:0)-item.group.rotation.z)*Math.min(1,dt*4);
          item.status.material.color.setHex(state.flags.quayRestored?0x8fc8a2:0xd98a69);
        }
        if(item.kind==='quay_flood'){
          item.mesh.visible=!state.flags.quayRestored||item.mesh.position.y>item.base-.48;
          item.mesh.position.y+=((state.flags.quayRestored?item.base-.5:item.base)-item.mesh.position.y)*Math.min(1,dt*3);
        }
        if(item.kind==='quay_station'){
          item.group.visible=!state.flags.quayRestored;item.restored.visible=!!state.flags.quayRestored;
          item.status.material.color.setHex(state.flags.quayRestored?0x89cba2:0xd7a46c);
        }
      }
      cart.visible=!!state.ride;
      if(state.ride){cart.position.set(state.player.x,state.player.y-.55,state.player.z);cart.rotation.y=state.player.yaw;}
      for(let i=0;i<lamps.length;i++)lamps[i].material.opacity=.085+Math.sin(elapsed*1.8+i)*.015;
    },
    dispose(){for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();root.clear();},
  };
  return view;
}
