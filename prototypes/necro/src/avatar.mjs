export function createAvatar(THREE) {
  let gait=0;
  const root = new THREE.Group(), body = new THREE.Group(), legs = [], wings = new THREE.Group();
  root.add(body); body.add(wings);
  const bone = new THREE.MeshStandardMaterial({ color: 0xf5dfac, roughness: .9, flatShading: true });
  const joint = new THREE.MeshStandardMaterial({ color: 0x867e73, roughness: .9 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9abbbc, metalness: .6, roughness: .4 });
  const coat = new THREE.MeshStandardMaterial({ color: 0x638578, roughness: .9, side: THREE.DoubleSide });
  function bar(parent,a,b,r=.07,mat=bone) {
    const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b), d = bv.clone().sub(av);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),mat);
    mesh.position.copy(av.add(bv).multiplyScalar(.5)); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); parent.add(mesh); return mesh;
  }
  bar(body,[0,.82,0],[0,1.65,0],.09);
  for (let i=0;i<4;i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.31-i*.025,.042,5,10,Math.PI*1.8),bone);
    ring.rotation.x=Math.PI/2; ring.rotation.z=-Math.PI*.4; ring.position.y=1.12+i*.14; ring.scale.y=.75; body.add(ring);
  }
  const pelvis = new THREE.Mesh(new THREE.TorusGeometry(.22,.095,6,9),bone); pelvis.rotation.x=Math.PI/2;pelvis.position.y=.85;body.add(pelvis);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(.62,.1,.13),bone);collar.position.y=1.65;body.add(collar);
  // Hilt embedded in pelvis, blade extending forwards. No skull or invented arms.
  bar(body,[-.15,.91,-.18],[.15,.91,-.18],.035,steel);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(.065,.5,4),steel); blade.rotation.x=-Math.PI/2;blade.position.set(0,.91,-.43);body.add(blade);
  for (const side of [-1,1]) {
    const leg = new THREE.Group(); leg.position.set(side*.18,.82,0); body.add(leg);
    bar(leg,[0,0,0],[side*.025,-.37,.02],.065);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(.085,6,4),joint);knee.position.set(side*.025,-.37,.02);leg.add(knee);
    bar(leg,[side*.025,-.37,.02],[0,-.7,0],.06);
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.32),bone);foot.position.set(0,-.74,-.08);leg.add(foot);legs.push(leg);
    const wing = new THREE.Group();wing.position.set(side*.26,1.45,.1);wings.add(wing);
    bar(wing,[0,0,0],[side*.65,.3,.05],.045);bar(wing,[side*.65,.3,.05],[side*1.4,0,.2],.035);
    for(let k=0;k<3;k++) bar(wing,[side*.65,.3,.05],[side*(.65+k*.35),-.45,.35],.025);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,side*.65,.3,.05,side*1.4,0,.2,0,0,0,side*1.4,0,.2,side*.65,-.45,.35],3));geo.computeVertexNormals();wing.add(new THREE.Mesh(geo,coat));
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.65,20),new THREE.MeshBasicMaterial({color:0x051018,transparent:true,opacity:.35,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;root.add(shadow);
  return {root,update(state,dt){
    const p=state.player,speed=Math.hypot(p.vx,p.vz),t=state.time;
    if(!state.paused&&!state.dialogue&&!state.menu)gait+=speed*dt*1.8;
    root.position.set(p.x,p.y,p.z);body.rotation.y=p.yaw+Math.PI;
    body.position.y=p.form==='torso'?-.64:0;
    body.rotation.x=p.form==='torso'?Math.sin(gait)*.12:0;
    legs.forEach((leg,i)=>{leg.visible=p.form!=='torso';leg.rotation.x=p.grounded?Math.sin(gait+i*Math.PI)*Math.min(.7,speed*.12):.25;});
    wings.visible=!!p.gliding;
    wings.rotation.z=Math.sin(t*5)*.06;
    shadow.visible=p.grounded&&!state.ride;shadow.position.y=.025;
    root.visible=true;
  }};
}
