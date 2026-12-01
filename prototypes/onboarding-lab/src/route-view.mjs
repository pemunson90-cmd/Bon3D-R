import * as THREE from 'three/webgpu';
import { TRAILS, WAYPOSTS, ROUTE_COLORS, REV_MARKERS } from './routes.mjs';

export function createRouteView({ world, box, label, mat, initialLab }) {
  const floorAt=(x,z)=>Math.max(0,...initialLab.cols.filter(c=>['ground','shelf','platform'].includes(c.mat)&&Math.abs(x-c.c.x)<c.h.x&&Math.abs(z-c.c.z)<c.h.z).map(c=>c.c.y+c.h.y));
  const transforms=new Map();
  for(const trail of TRAILS) {
    if(!transforms.has(trail.id))transforms.set(trail.id,[]);
    for(let i=0;i<trail.points.length-1;i++) {
      const [ax,az]=trail.points[i],[bx,bz]=trail.points[i+1],length=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az);
      const count=Math.max(1,Math.ceil(length/3));
      for(let j=0;j<count;j++) {
        const x=ax+(bx-ax)*j/count,z=az+(bz-az)*j/count;
        const matrix=new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2)).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI/2));
        matrix.setPosition(x,floorAt(x,z)+.035,z);transforms.get(trail.id).push(matrix);
      }
    }
  }
  // Three batches of floor glyphs, not one draw call per breadcrumb.
  for(const [id,matrices] of transforms) {
    const geometry=id==='outer'?new THREE.RingGeometry(.2,.29,12):id==='return'?new THREE.PlaneGeometry(.5,.5):new THREE.CircleGeometry(.32,3);
    const batch=new THREE.InstancedMesh(geometry,mat(ROUTE_COLORS[id],true),matrices.length);
    matrices.forEach((m,i)=>batch.setMatrixAt(i,m));world.add(batch);
  }
  const signs=WAYPOSTS.map(([text,x,y,z,color])=>label(text,x,y,z,ROUTE_COLORS[color],1));
  label('O OUTER LOOP\nTRIANGLE INNER WALK',0,3.2,10,ROUTE_COLORS.inner,1.25);
  label('HOLD BRAKE\nSHIFT / RT / REV',14,1.8,8,ROUTE_COLORS.outer,.8);
  label('O / BOUNCE UP\nOR ROUND THE OVERLOOK',82,2.5,63,ROUTE_COLORS.outer,.9);
  label('FRANKEN LINE\nBOTH PATHS MEET HERE',61,7,4,ROUTE_COLORS.inner,1.6);
  const revBoard=label('REV CIRCUIT\nNO TIME RECORDED',5,4.7,24,ROUTE_COLORS.advanced,1);
  const bodyBoard=label('BODY RELAY\nNO TIME RECORDED',85,5.5,48,ROUTE_COLORS.advanced,1);
  const homeBoard=label('FIRST-VISIT LOOP\nRIDE, RETURN, BRAKE HERE',14,4.4,3,ROUTE_COLORS.return,1.1);
  const returnBoard=label('SQUARES / RETURN\nDIRECT CUT OR RIB ARCH',59,3,24,ROUTE_COLORS.return,1.1);
  const diamonds=REV_MARKERS.map(([x,z],i)=>{
    const m=new THREE.Mesh(new THREE.RingGeometry(1.1,1.3,4),mat(ROUTE_COLORS.advanced,true));m.rotation.x=-Math.PI/2;m.position.set(x,.045,z);world.add(m);
    label('R'+(i+1),x,1.8,z,ROUTE_COLORS.advanced,.3);return m;
  });
  const revBay=new THREE.Mesh(new THREE.RingGeometry(1.75,2,24),mat(ROUTE_COLORS.advanced,true));revBay.rotation.x=-Math.PI/2;revBay.position.set(32,.04,66);world.add(revBay);
  for(const [x,z,color] of [[5,24,ROUTE_COLORS.advanced],[54,54,ROUTE_COLORS.advanced],[44,24,ROUTE_COLORS.return]]){
    const pad=new THREE.Mesh(new THREE.RingGeometry(1.7,1.8,24),mat(color,true));pad.rotation.x=-Math.PI/2;pad.position.set(x,.05,z);world.add(pad);
  }
  // Rib-shaped clearance marks at both entrances are independent of camera orientation.
  for(const x of [46.5,51.5,69,75]) {
    const z=x<60?6:48;
    box(x,.62,z-1.95,.12,1.24,.12,'#ddc49e');box(x,.62,z+1.95,.12,1.24,.12,'#ddc49e');box(x,1.27,z,.12,.1,4,'#ddc49e');
  }
  for(const x of [58.55,63.45,82.55,87.45])box(x,1.315,48,.1,.03,5.8,'#edc68c');
  const set=(s,text)=>{if(s.userData.text!==text)s.userData.setText(text);};
  return { update(lab) {
    set(revBoard,'REV CIRCUIT\n'+(lab.revRun?'ACTIVE '+lab.revRun.marker+'/5':lab.revBest===null?'INTERACT TO START':'BEST '+lab.revBest.toFixed(1)+' s'));
    set(bodyBoard,'BODY RELAY\n'+(lab.bodyRun?['HIGH STEP','LOW CUT','HIGH TARGET'][lab.bodyRun.stage]:lab.bodyBest===null?'TRY FROM THE START POST':'BEST '+lab.bodyBest.toFixed(1)+' s'));
    const missing=['1-4 THEN BRAKE','POKE','HIGH STEP + SWAP','LOW CUT','TRANSIT'][lab.done.findIndex(done=>!done)];
    set(homeBoard,'FIRST-VISIT LOOP\n'+(lab.loopClosed?'CLOSED / '+lab.loopFinishedAt.toFixed(1)+' s':lab.returned&&!lab.complete?'STILL TO TRY: '+missing:lab.returned?'BACK HOME / HOLD BRAKE':'RIDE, RETURN, BRAKE HERE'));
    set(returnBoard,lab.returned&&!lab.shortcut?'LOW CUT STILL TO TRY\nSQUARES TO THE RIB ARCH':'SQUARES / RETURN HOME\nDIRECT CUT OR RIB ARCH');
    diamonds.forEach((m,i)=>m.material=mat(lab.revRun&&i<lab.revRun.marker?'#91bfa6':ROUTE_COLORS.advanced,true));
    const index=WAYPOSTS.findIndex(p=>p[0].startsWith('RETURN CUT / SQUARE'));
    set(signs[index],lab.returnOpen?'RETURN CUT / OPEN\nFOLLOW SQUARES HOME':lab.returned?'RETURN CUT / INTERACT\nOPEN THE WAY HOME':'RETURN CUT / LOCKED\nRIDE AND RETURN FIRST');
  }};
}
