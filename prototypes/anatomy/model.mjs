// Independent experimental motor. No imports from the main game's tuning or saves.
import {KITS} from './kits.mjs';
export const BUILD = 'Anatomy Lab | Roll comparisons | 2026-12-02';
export const FIXED_DT = 1 / 120;
export const active = (lab, item) => !item.requires || lab.latched.has(item.requires);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const height = p => p.form === 'upright' ? 1.65 : .7;
const radius = .34;
const topAt = (b, x) => b.y + (b.slopeX || 0) * (x - b.x);
const overlap = (a, b, r = radius) => Math.abs(a.x - b.x) < b.w / 2 + r && Math.abs(a.z - b.z) < b.d / 2 + r;
const solids = lab => {
  // Course geometry changes only when a socket latches. Reuse it across motor/LOS/object steps.
  if(!lab.solidCache || lab.solidVersion!==lab.latched.size){
    lab.solidCache=[...lab.course.platforms.filter(b=>active(lab,b)),...(lab.course.gates||[]).filter(b=>!lab.latched.has(b.requires))];
    lab.solidVersion=lab.latched.size;
  }
  return lab.solidCache;
};
export const blankInput = () => ({mx:0,mz:0,jump:false,jumpHeld:false,grab:false,grabHeld:false,heart:false,heartHeld:false,form:false,charge:false,climb:0});

export function createLab(course, kit, kits=KITS) {
  const p = {...course.spawn,vx:0,vy:0,vz:0,yaw:Math.PI/2,form:kit.legs?'upright':'torso',grounded:false,gliding:false,wingTime:4,charge:0,grab:null,carrying:null,jumpChain:0,roll:0,landSquash:0,airJump:0,boost:0,coyote:0,jumpBuffer:0,lastJump:-10,lastLand:-10,grabCooldown:0};
  return {
    course,kit,kits,startKit:kit,p,time:0,finished:false,finishTime:0,falls:0,
    events:new Map(),collected:new Set(),latched:new Set(),
    objects:(course.objects||[]).map(o=>({...o,vx:0,vy:0,vz:0})),
    trail:[],message:course.hint,messageTime:7,target:null,
    heartPulse:0,heartTarget:null,wasGliding:false,wasWind:false,wasHeart:false,
    metrics:{maxSpeed:0,maxHeight:p.y,grabs:0,forms:0,kitSwitches:0},
    sequence:[],ghost:[],pulse:0,finishSaved:false,
    checkpoint:null,checkpointId:'',checkpointsVisited:new Set(),
    splits:[],stageIndex:0,solidCache:null,solidVersion:-1,
  };
}
export function restartLab(lab) { Object.assign(lab, createLab(lab.course, lab.startKit,lab.kits)); }
export function say(lab, message, duration=3) { lab.message=message;lab.messageTime=duration; }
function emit(lab,event,message) {
  lab.events.set(event,(lab.events.get(event)||0)+1);
  lab.sequence.push({time:+lab.time.toFixed(3),event});
  if(lab.sequence.length>500) lab.sequence.shift();
  if(message) say(lab,message);
}
export function stageStatus(lab){
  const stages=lab.course.stages||[];
  const done=s=>s.rings.every(id=>lab.collected.has(id))&&(s.events||[]).every(e=>lab.events.has(e));
  const index=stages.findIndex(s=>!done(s));
  return {index:index<0?stages.length:index,stage:index<0?null:stages[index],complete:stages.filter(done).length,total:stages.length};
}
export function stationAt(lab){
  const p=lab.p;if(!p.grounded||lab.finished)return null;
  return (lab.course.stations||[]).find(s=>active(lab,s)&&Math.hypot(p.x-s.x,p.z-s.z)<s.r&&Math.abs(p.y-s.y)<.6)||null;
}
export function switchKit(lab,kitId){
  const station=stationAt(lab),p=lab.p;
  if(!station){say(lab,'Change kits at a marked station while standing on its pad.');return false;}
  if(p.grab||p.carrying){say(lab,'Release your grip or set down the carried object before changing kits.');return false;}
  const kit=lab.kits.find(k=>k.id===kitId);
  if(!kit||!station.kits.includes(kit.id)){say(lab,'That kit is not available at this station.');return false;}
  if(kit.id===lab.kit.id)return false;
  const form=kit.legs?'upright':'torso';
  if(bodyBlocked(lab,p.x,p.y,p.z,form)){say(lab,'Not enough room for that kit. Move into the open part of the station.');return false;}
  lab.kit=kit;p.form=form;p.vx=p.vy=p.vz=0;p.charge=0;p.boost=0;p.gliding=false;p.wingTime=4;p.airJump=0;p.jumpBuffer=0;p.jumpChain=0;
  lab.wasGliding=false;lab.wasWind=false;lab.wasHeart=false;lab.heartPulse=0;lab.heartTarget=null;lab.target=null;lab.metrics.kitSwitches++;
  emit(lab,'kit-switch');emit(lab,'kit:'+kit.id,`${station.label}: ${kit.name} fitted. Solved mechanisms and route progress stay in place.`);
  return true;
}
export function bodyBlocked(lab,x,y,z,form) {
  const h= form==='upright'?1.65:.7;
  return solids(lab).some(b=>overlap({x,z},b) && y<topAt(b,x)-.04 && y+h>b.y-b.h+.04);
}
export function sightClear(lab,a,b) {
  const cols=solids(lab);
  const length=dist(a,b), n=Math.ceil(length/.2);
  for(let j=1;j<n;j++) {
    const t=j/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
    if(cols.some(s=>Math.abs(x-s.x)<s.w/2-.04 && Math.abs(z-s.z)<s.d/2-.04 && y>s.y-s.h+.04 && y<topAt(s,x)-.04)) return false;
  }
  return true;
}
export function pickTarget(lab, mode='grab') {
  const p=lab.p, origin={x:p.x,y:p.y+height(p)*.75,z:p.z};
  const candidates=[];
  if(mode==='grab' && lab.kit.arms) for(const a of lab.course.anchors||[]) {
    const flat=Math.hypot(a.x-p.x,a.z-p.z),facing=flat<.7?1:((a.x-p.x)*Math.sin(p.yaw)+(a.z-p.z)*Math.cos(p.yaw))/flat;
    if(active(lab,a) && facing>-.25 && dist(origin,a)<(a.range||9) && sightClear(lab,origin,a)) candidates.push({...a,kind:a.kind,distance:dist(origin,a)});
  }
  if((mode==='heart' && lab.kit.heart)||(mode==='grab' && lab.kit.arms)) for(const o of lab.objects) {
    if([...lab.latched].some(id=>lab.course.sockets.find(s=>s.id===id)?.objectId===o.id) || p.carrying===o.id) continue;
    const at={x:o.x,y:o.y+.35,z:o.z},d=dist(origin,at);
    if(d<(mode==='heart'?9:2.4) && sightClear(lab,origin,at)) candidates.push({...at,id:o.id,kind:'object',distance:d-(mode==='grab'?1:0)});
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  return candidates[0]||null;
}
function safeRespawn(lab) {
  // Attempts retain solved mechanisms and collected rings; Retry resets the whole attempt.
  const old=lab.p;
  if(old.carrying){const o=lab.objects.find(o=>o.id===old.carrying),orig=lab.course.objects.find(o=>o.id===old.carrying);if(o&&orig)Object.assign(o,orig,{vx:0,vy:0,vz:0});}
  lab.p=createLab(lab.course,lab.kit,lab.kits).p;
  if(lab.checkpoint)Object.assign(lab.p,{x:lab.checkpoint.x,y:lab.checkpoint.y,z:lab.checkpoint.z});
  if(bodyBlocked(lab,lab.p.x,lab.p.y,lab.p.z,lab.p.form))lab.p.form='torso';
  lab.wasGliding=false;lab.wasWind=false;lab.wasHeart=false;lab.target=null;lab.heartPulse=0;lab.trail=[];
  lab.falls++;
  emit(lab,'recover',`Back at ${lab.checkpoint?.label||'the starting pad'}. Solved steps kept; Retry starts a clean attempt.`);
}
function moveBody(lab,p,dt,cols) {
  const old={x:p.x,y:p.y,z:p.z};
  const h=height(p), wasGround=p.grounded;
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.grounded=false;
  // Resolve horizontal faces before vertical motion. Foot-based height preserves form clearance.
  for(const b of cols) {
    if(!overlap(p,b))continue;
    const top=topAt(b,clamp(p.x,b.x-b.w/2,b.x+b.w/2));
    const bottom=b.y-b.h;
    if(p.y>=top-.02 || p.y+h<=bottom+.01)continue;
    if(old.y>=top-.18 && p.vy<=0)continue;
    if(wasGround && top-old.y<.28 && top-old.y>-.4)continue;
    if(old.y+h<=bottom+.03)continue;
    const px=b.w/2+radius-Math.abs(p.x-b.x),pz=b.d/2+radius-Math.abs(p.z-b.z);
    if(px<pz){p.x=b.x+Math.sign(p.x-b.x||old.x-b.x||1)*(b.w/2+radius);p.vx=0;}
    else {p.z=b.z+Math.sign(p.z-b.z||old.z-b.z||1)*(b.d/2+radius);p.vz=0;}
  }
  let floor=-Infinity, floorBox=null;
  for(const b of cols) {
    if(!overlap(p,b,radius*.75))continue;
    const top=topAt(b,clamp(p.x,b.x-b.w/2,b.x+b.w/2));
    const snap=wasGround?.28:.06;
    if(old.y>=top-snap && p.y<=top+snap && p.vy<=0 && top>floor){floor=top;floorBox=b;}
    const bottom=b.y-b.h;
    if(old.y+h<=bottom+.03 && p.y+h>=bottom && p.vy>0){p.y=bottom-h-.01;p.vy=0;}
  }
  if(floorBox){p.y=floor;p.vy=0;p.grounded=true;p.groundSlope=floorBox.slopeX||0;
    if(!wasGround){p.lastLand=lab.time;p.landSquash=1;emit(lab,'land');}
  }
}
function stepObjects(lab,inp,dt,cols) {
  const p=lab.p;
  const heart=(inp.heartHeld||inp.heart)&&lab.kit.heart ? pickTarget(lab,'heart'):null;
  if(heart){
    lab.heartPulse=1;lab.heartTarget=heart.id;
    if(!lab.wasHeart){emit(lab,'heart','Heart On: draw the marked object toward your position.');}
  }
  lab.wasHeart=!!heart;
  for(const o of lab.objects){
    const socket=lab.course.sockets?.find(s=>s.objectId===o.id&&lab.latched.has(s.id));
    if(socket){o.x=socket.x;o.y=socket.y;o.z=socket.z;o.vx=o.vy=o.vz=0;continue;}
    if(p.carrying===o.id){o.x=p.x+Math.sin(p.yaw)*.95;o.y=p.y+height(p)*.6;o.z=p.z+Math.cos(p.yaw)*.95;o.vx=o.vy=o.vz=0;continue;}
    if(heart?.id===o.id){
      const dx=p.x-o.x,dz=p.z-o.z,dy=p.y+.2-o.y,len=Math.hypot(dx,dy,dz)||1;
      const speed=clamp((len-.8)*3,0,7);
      o.vx=approach(o.vx,dx/len*speed,dt*24);o.vz=approach(o.vz,dz/len*speed,dt*24);
      o.vy=approach(o.vy,dy/len*speed,dt*35);
    }else{o.vy-=22*dt;o.vx*=Math.exp(-dt*2);o.vz*=Math.exp(-dt*2);}
    const old={x:o.x,y:o.y,z:o.z};o.x+=o.vx*dt;o.z+=o.vz*dt;o.y+=o.vy*dt;
    for(const b of cols){
      if(!overlap(o,b,.34))continue;
      const top=topAt(b,o.x),bottom=b.y-b.h;
      if(old.y>=top-.08 && o.y<=top && o.vy<=0){o.y=top;o.vy=0;continue;}
      if(o.y>=top-.02||o.y+.65<=bottom+.02)continue;
      const px=b.w/2+.34-Math.abs(o.x-b.x),pz=b.d/2+.34-Math.abs(o.z-b.z);
      if(px<pz){o.x=b.x+Math.sign(old.x-b.x||1)*(b.w/2+.34);o.vx=0;}else{o.z=b.z+Math.sign(old.z-b.z||1)*(b.d/2+.34);o.vz=0;}
    }
    if(o.y<-12){const src=lab.course.objects.find(s=>s.id===o.id);Object.assign(o,src,{vx:0,vy:0,vz:0});say(lab,'Loose object returned to its cradle.');}
    for(const s of lab.course.sockets||[]){
      if(s.objectId!==o.id||lab.latched.has(s.id))continue;
      if(Math.hypot(o.x-s.x,o.z-s.z)<s.r && Math.abs(o.y-s.y)<1.0){
        lab.latched.add(s.id);emit(lab,'socket',s.label+' latched. The marked route is now open.');
      }
    }
  }
}
export function stepLab(lab, input, dt=FIXED_DT) {
  if(lab.finished)return;
  dt=clamp(dt,0,1/60);
  const inp={...blankInput(),...input},p=lab.p;
  lab.time+=dt;lab.messageTime=Math.max(0,lab.messageTime-dt);lab.heartPulse=Math.max(0,lab.heartPulse-dt*2.5);
  p.landSquash=Math.max(0,p.landSquash-dt*5);p.grabCooldown=Math.max(0,p.grabCooldown-dt);p.boost=Math.max(0,p.boost-dt);
  const m=Math.hypot(inp.mx,inp.mz);if(m>1){inp.mx/=m;inp.mz/=m;}
  const moving=m>.05;
  if(moving)p.yaw=Math.atan2(inp.mx,inp.mz);
  if(inp.kit)switchKit(lab,inp.kit);
  const station=stationAt(lab);
  if(inp.grab&&station&&!p.grab&&!p.carrying){
    const next=station.kits[(station.kits.indexOf(lab.kit.id)+1)%station.kits.length];
    switchKit(lab,next);inp.grab=false;
  }
  if(inp.form){
    if(!lab.kit.legs)say(lab,'This kit has no legs. Switch kits on the comparison course.');
    else{const next=p.form==='torso'?'upright':'torso';
      if(next==='upright'&&bodyBlocked(lab,p.x,p.y,p.z,next))say(lab,'Not enough room to stand. Roll out from under the roof first.');
      else {p.tucked=false;p.form=next;p.gliding=false;p.charge=0;lab.metrics.forms++;emit(lab,'form',next==='torso'?'Fall to pieces: compact roll. Legs stay yours.':'Reassembled: jumps, climbing posture and Wing glide.');}
    }
  }
  if(inp.grab && lab.kit.arms){
    if(p.carrying){const o=lab.objects.find(o=>o.id===p.carrying);o.vx=Math.sin(p.yaw)*9+p.vx*.4;o.vz=Math.cos(p.yaw)*9+p.vz*.4;o.vy=5.5;p.carrying=null;emit(lab,'throw','Released with a forward lob.');}
    else if(p.grab){p.grab=null;p.grabCooldown=.2;emit(lab,'release','Released. Momentum carries through.');}
    else{const t=pickTarget(lab);
      if(t?.kind==='object'){p.carrying=t.id;emit(lab,'carry','Carrying. Face the socket, then GRAB again to throw.');}
      else if(t){p.grab={id:t.id,length:Math.max(1,dist({x:p.x,y:p.y+1,z:p.z},t)),start:{x:p.x,y:p.y,z:p.z},startLength:0};p.grab.startLength=p.grab.length;lab.metrics.grabs++;emit(lab,'grab',t.kind==='climb'?'Grip secured. Forward reels up, back lowers. Jump mantles.':'Grip secured. Move to pump; Jump releases upward.');}
      else say(lab,'No reachable grip or crate. A bright outline marks the current target.');
    }
  }else if(inp.grab && !lab.kit.arms)say(lab,'This kit has no arms. Its other abilities are still available.');
  if(inp.heart&&!lab.kit.heart)say(lab,'This kit has no Heart On.');
  if(p.grounded){p.coyote=.1;p.airJump=0;p.wingTime=4;}else p.coyote=Math.max(0,p.coyote-dt);
  p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);if(inp.jump)p.jumpBuffer=.12;
  if(p.jumpBuffer>0){
    if(p.grab){
      const a=lab.course.anchors.find(a=>a.id===p.grab.id);
      if(a.kind==='climb'&&p.grab.length<2.4){
        // Mantle follows a collision-tested arc over a ledge, never an arbitrary teleport.
        p.vy=10.5;p.vx=Math.sin(p.yaw)*4;p.vz=Math.cos(p.yaw)*4;emit(lab,'climb');
      }else{p.vy=Math.max(p.vy,7.8);if(a.kind==='swing')emit(lab,'swing');}
      p.grab=null;p.grabCooldown=.3;p.grounded=false;p.coyote=0;p.jumpBuffer=0;emit(lab,'release');
    }else if(p.coyote>0){
      const chained=p.form==='upright'&&lab.time-p.lastLand<.65&&lab.time-p.lastJump<2.2;
      p.jumpChain=chained?Math.min(3,p.jumpChain+1):1;
      p.vy=p.form==='upright'?([0,9,10.8,12.2][p.jumpChain]):6;
      if(p.jumpChain>=2)emit(lab,'chain',`Leg chain ${p.jumpChain}: landing rhythm adds lift.`);
      if(p.form==='upright'&&inp.charge&&moving){p.vx=inp.mx*11;p.vz=inp.mz*11;p.vy=7.5;p.boost=.6;emit(lab,'longjump','Braced long jump.');}
      p.lastJump=lab.time;p.grounded=false;p.coyote=0;p.jumpBuffer=0;p.charge=0;emit(lab,'jump');
    }else if(inp.jump && lab.kit.wing && p.airJump<1){p.vy=8;p.airJump++;p.jumpBuffer=0;emit(lab,'airjump','Bone Wing: one extra jump. Hold to glide after the apex.');}
  }
  let targetSpeed=p.form==='torso'?8:6;
  let accel=p.grounded?(p.form==='torso'?18:35):11;
  const speed=Math.hypot(p.vx,p.vz);
  const carryRoll = lab.course.rollMode === 'carry' && p.form === 'torso';
  if(carryRoll && p.grounded && inp.charge){
    // A moving tuck banks energy from the grade. Steering redirects the roll at a bounded rate.
    const turn = Math.atan2(inp.mx * p.vz - inp.mz * p.vx, inp.mx * p.vx + inp.mz * p.vz);
    const yaw = speed > .05 ? Math.atan2(p.vx,p.vz) + (moving ? clamp(turn,-2.8*dt,2.8*dt) : 0) : p.yaw;
    const drive = moving && speed < 8 ? 7 : 0;
    const next = clamp(speed + (drive - .65)*dt, 0, 18);
    p.vx = Math.sin(yaw)*next - 22*(p.groundSlope||0)*dt;
    p.vz = Math.cos(yaw)*next;
    if(!p.tucked)emit(lab,'tuck','Tucked. Steer down the grade, then release to coast.');
    p.tucked=true;
  }else if(inp.charge && p.grounded){
    p.vx=approach(p.vx,0,dt*26);p.vz=approach(p.vz,0,dt*26);
    if(p.form==='torso'&&speed<1.4)p.charge=Math.min(1,p.charge+dt/.7);
  }else{
    if(p.charge>.18){const s=9+6*p.charge;p.vx=Math.sin(p.yaw)*s;p.vz=Math.cos(p.yaw)*s;p.boost=1.4;emit(lab,'rev','Rev released. Keep steering; roll into the ramp.');}
    p.charge=0;
    if(carryRoll && p.tucked){p.tucked=false;emit(lab,'coast','Released. Existing speed carries onto the flat.');}
    if(carryRoll && speed>targetSpeed)targetSpeed=Math.max(targetSpeed,speed-1.4*dt);
    if(p.boost>0)targetSpeed=Math.max(targetSpeed,speed);
    if(p.grab)accel=10;
    if(moving){p.vx=approach(p.vx,inp.mx*targetSpeed,dt*accel);p.vz=approach(p.vz,inp.mz*targetSpeed,dt*accel);}
    else if(p.grounded&&!p.grab){const drag=carryRoll?1.4:p.form==='torso'?7:30;p.vx=approach(p.vx,0,dt*drag);p.vz=approach(p.vz,0,dt*drag);}
    if(p.grounded && p.form==='torso')p.vx-=22*(p.groundSlope||0)*dt;
  }
  p.gliding=!!(lab.kit.wing&&p.form==='upright'&&!p.grounded&&!p.grab&&inp.jumpHeld&&(p.vy<=.5||lab.wasGliding)&&p.wingTime>0);
  if(p.gliding){p.vy=Math.max(-1.4,p.vy-22*dt);p.wingTime=Math.max(0,p.wingTime-dt);if(!lab.wasGliding)emit(lab,'glide','Wing spread. Steer through the visible wind.');}
  else p.vy-=22*dt;
  lab.wasGliding=p.gliding;
  p.inWind=false;
  if(p.gliding)for(const w of lab.course.winds||[]){
    if(active(lab,w)&&Math.abs(p.x-w.x)<w.w/2&&Math.abs(p.y+1-w.y)<w.h/2&&Math.abs(p.z-w.z)<w.d/2){
      p.vx+=(w.vx||0)*dt;p.vy=Math.min(7,p.vy+(w.vy||0)*dt);p.vz+=(w.vz||0)*dt;p.wingTime=Math.min(4,p.wingTime+dt*1.5);p.inWind=true;
    }
  }
  if(p.inWind&&!lab.wasWind)emit(lab,'wind','Updraft caught. Wing time replenishes while you ride it.');lab.wasWind=p.inWind;
  const cols=solids(lab);
  moveBody(lab,p,dt,cols);
  if(p.grab){
    const a=lab.course.anchors.find(a=>a.id===p.grab.id);
    if(a.kind==='climb'){
      const reel=(input.climb ?? inp.mx)*3*dt;p.grab.length=clamp(p.grab.length-reel,.85,a.range||9);
      if(Math.abs(p.grab.length-p.grab.startLength)>.2&&!p.grab.recorded){emit(lab,'climb','Climbing: grip length controls height. Jump near the lip to mantle.');p.grab.recorded=true;}
    }
    const hand={x:p.x,y:p.y+1,z:p.z},dx=hand.x-a.x,dy=hand.y-a.y,dz=hand.z-a.z,len=Math.hypot(dx,dy,dz)||1;
    if(len>p.grab.length){
      const stretch=len-p.grab.length,nx=dx/len,ny=dy/len,nz=dz/len;
      const nxp=p.x-nx*stretch,nyp=p.y-ny*stretch,nzp=p.z-nz*stretch;
      if(!bodyBlocked(lab,nxp,nyp,nzp,p.form)){p.x=nxp;p.y=nyp;p.z=nzp;p.grounded=false;}
      const radial=p.vx*nx+p.vy*ny+p.vz*nz;
      if(radial>0){p.vx-=radial*nx;p.vy-=radial*ny;p.vz-=radial*nz;}
    }
    if(a.kind==='swing'&&dist(p,p.grab.start)>.7&&!p.grab.recorded){emit(lab,'swing','Swing arc built. Release toward the landing pad.');p.grab.recorded=true;}
  }
  p.roll+=Math.hypot(p.vx,p.vz)*dt*2;
  stepObjects(lab,inp,dt,cols);
  lab.target=pickTarget(lab,lab.kit.arms?'grab':'heart');
  if(lab.kit.heart&&(inp.heartHeld||inp.heart))lab.target=pickTarget(lab,'heart');
  for(const ring of lab.course.rings||[]){
    if(lab.collected.has(ring.id)||ring.form&&ring.form!==p.form||ring.kit&&ring.kit!==lab.kit.id)continue;
    if(dist({x:p.x,y:p.y+.7,z:p.z},ring)<ring.r){lab.collected.add(ring.id);emit(lab,'ring',`${ring.label} collected.`);}
  }
  for(const cp of lab.course.checkpoints||[]){
    if(lab.checkpointsVisited.has(cp.id)||!active(lab,cp)||(cp.requiresRings||[]).some(id=>!lab.collected.has(id)))continue;
    if(p.grounded&&Math.hypot(p.x-cp.x,p.z-cp.z)<cp.r&&Math.abs(p.y-cp.y)<.6){
      lab.checkpoint=cp;lab.checkpointId=cp.id;lab.checkpointsVisited.add(cp.id);
      emit(lab,'checkpoint',`${cp.label} saved for this attempt. Falls recover here.`);
    }
  }
  const stages=stageStatus(lab);
  if(stages.index>lab.stageIndex){
    for(let i=lab.stageIndex;i<stages.index;i++)lab.splits.push({id:lab.course.stages[i].id,label:lab.course.stages[i].label,time:+lab.time.toFixed(3)});
    lab.stageIndex=stages.index;emit(lab,'stage',stages.stage?`Next: ${stages.stage.label}`:'All stages complete. Land at the finish.');
  }
  lab.metrics.maxSpeed=Math.max(lab.metrics.maxSpeed,Math.hypot(p.vx,p.vz));lab.metrics.maxHeight=Math.max(lab.metrics.maxHeight,p.y);
  lab.pulse+=dt;
  if(lab.pulse>.12){lab.pulse=0;lab.ghost.push({t:+lab.time.toFixed(2),x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),form:p.form,kit:lab.kit.id});if(lab.ghost.length>6000)lab.ghost.shift();}
  lab.trail.push({x:p.x,y:p.y+.25,z:p.z});if(lab.trail.length>48)lab.trail.shift();
  const goal=lab.course.goal;
  const inGoal=Math.hypot(p.x-goal.x,p.z-goal.z)<goal.r&&Math.abs(p.y-goal.y)<1.2&&p.grounded;
  if(inGoal){
    const missing=(lab.course.requirements||[]).filter(e=>!lab.events.has(e));
    if(lab.collected.size===(lab.course.rings||[]).length&&!missing.length&&stages.complete===stages.total){lab.finished=true;lab.finishTime=lab.time;emit(lab,'finish','Experiment complete. Compare your path, body changes and recoveries.');}
    else if(lab.messageTime<1)say(lab,missing.length?'Try the featured actions first: '+missing.join(', '):'Collect the remaining route rings, then return to the finish.');
  }
  const b=lab.course.bounds;
  if(p.y<-12 || p.y>90 || p.x<b.minX-15||p.x>b.maxX+15||p.z<b.minZ-15||p.z>b.maxZ+15)safeRespawn(lab);
}
