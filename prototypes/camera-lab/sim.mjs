import {world, spawn} from './world.mjs';
export const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
export const angle = x => Math.atan2(Math.sin(x),Math.cos(x));
export function createPlayer(pad=spawn) {
  return {x:pad.x,y:pad.y,z:pad.z,yaw:pad.yaw||0,vx:0,vy:0,vz:0,grounded:true,coyote:.1,buffer:0,time:0,falls:0,gate:0,finished:false,checkpoint:{...pad}};
}
export function respawn(p) {
  const {falls,gate,time,checkpoint,finished,finishTime}=p;
  Object.assign(p,createPlayer(checkpoint),{falls,gate,time,finished,finishTime,checkpoint});
}
const R=.29, H=1.7;
const intersects = (p,b) => p.x+R>b.min.x && p.x-R<b.max.x && p.z+R>b.min.z && p.z-R<b.max.z && p.y+H>b.min.y+.001 && p.y<b.max.y-.001;
export function stepPlayer(p,input,dt,boxes=world.boxes) {
  p.time+=dt;
  let mx=input.x||0,mz=input.z||0;
  const mag=Math.hypot(mx,mz); if(mag>1){mx/=mag;mz/=mag;}
  const speed=input.precision?2.1:4.5, k=1-Math.exp(-(p.grounded?19:7)*dt);
  p.vx+=(mx*speed-p.vx)*k; p.vz+=(mz*speed-p.vz)*k;
  if(Math.hypot(mx,mz)>.1)p.yaw+=angle(Math.atan2(mx,mz)-p.yaw)*Math.min(1,dt*16);
  p.coyote=p.grounded?.1:Math.max(0,p.coyote-dt);
  p.buffer=input.jump?.13:Math.max(0,p.buffer-dt);
  if(p.buffer>0 && p.coyote>0){p.vy=8;p.grounded=false;p.coyote=0;p.buffer=0;}
  // Axis-separated swept movement. Fixed 120 Hz keeps the body below the thinnest wall width per step.
  for(const axis of ['x','z']) {
    const velocity=axis==='x'?'vx':'vz';
    p[axis]+=p[velocity]*dt;
    for(const b of boxes) if(intersects(p,b)) {
      if(p[velocity]>0)p[axis]=b.min[axis]-R;
      else if(p[velocity]<0)p[axis]=b.max[axis]+R;
      p[velocity]=0;
    }
  }
  const oldY=p.y;
  p.vy-=22*dt; p.y+=p.vy*dt; p.grounded=false;
  for(const b of boxes) {
    if(p.x+R<=b.min.x || p.x-R>=b.max.x || p.z+R<=b.min.z || p.z-R>=b.max.z)continue;
    if(p.vy<=0 && oldY>=b.max.y-.006 && p.y<=b.max.y){p.y=b.max.y;p.vy=0;p.grounded=true;}
    else if(p.vy>0 && oldY+H<=b.min.y+.006 && p.y+H>=b.min.y){p.y=b.min.y-H;p.vy=0;}
  }
  let event=null;
  const g=world.gates[p.gate];
  if(g && p.grounded && Math.hypot(p.x-g.x,p.z-g.z)<g.r && Math.abs(p.y-g.y)<.25){
    p.gate++; event='gate';
    if(p.gate===3 || p.gate===7)p.checkpoint={x:g.x,y:g.y,z:g.z,yaw:p.yaw};
    if(p.gate===world.gates.length){p.finished=true;p.finishTime=p.time;event='finish';}
  }
  if(p.y<-7){p.falls++;respawn(p);event='fall';}
  return event;
}
export function moveIntent(x,z,yaw) {
  return {x:-x*Math.cos(yaw)+z*Math.sin(yaw),z:x*Math.sin(yaw)+z*Math.cos(yaw)};
}
