import {angle,clamp} from './sim.mjs';
import {segmentHit} from './camera.mjs';
export function createOrientation(yaw=0) {
  return {yaw,pitch:.32,lockId:null,lockStatus:'Free look',sinceLook:10,blockedTime:0,recentering:false};
}
export function stepOrientation(s,p,input,targets,boxes,o,dt) {
  const eye={x:p.x,y:p.y+1.15,z:p.z};
  const look=Math.abs(input.lookX||0)+Math.abs(input.lookY||0)>.0001;
  if(look){
    s.yaw=angle(s.yaw-(input.lookX||0)*o.sensitivity*(o.invertX?-1:1));
    s.pitch=clamp(s.pitch+(input.lookY||0)*o.sensitivity*(o.invertY?-1:1),-.18,1.05);
    s.sinceLook=0;
    if(s.recentering)s.lockStatus='Free look';
    s.recentering=false;
    if(s.lockId){s.lockId=null;s.lockStatus='Released by look';}
  } else s.sinceLook+=dt;
  if(input.toggleLock){
    if(s.lockId){s.lockId=null;s.lockStatus='Lock off';}
    else {
      const candidates=targets.filter(t=>Math.hypot(t.x-p.x,t.z-p.z)<20 && !segmentHit(eye,t,boxes,.08));
      candidates.sort((a,b)=>{
        const score=t=>Math.abs(angle(Math.atan2(t.x-p.x,t.z-p.z)-s.yaw))*5+Math.hypot(t.x-p.x,t.z-p.z)*.1;
        return score(a)-score(b);
      });
      const target=candidates.find(t=>Math.abs(angle(Math.atan2(t.x-p.x,t.z-p.z)-s.yaw))<Math.PI*.65);
      s.lockId=target?.id||null;s.lockStatus=target?'Landmark locked':'No visible landmark';s.blockedTime=0;
    }
  }
  if(input.recenter){s.lockId=null;s.lockStatus='Recentring';s.recentering=true;s.sinceLook=0;}
  let goal=null;
  if(s.lockId){
    const target=targets.find(t=>t.id===s.lockId);
    const visible=target && Math.hypot(target.x-p.x,target.z-p.z)<=22 && !segmentHit(eye,target,boxes,.08);
    s.blockedTime=visible?0:s.blockedTime+dt;
    if(!visible)s.lockStatus='Lock obscured'; else s.lockStatus='Landmark locked';
    if(s.blockedTime>.45 || !target){s.lockId=null;s.lockStatus='Lock released: obstructed';}
    else if(visible)goal=Math.atan2(target.x-p.x,target.z-p.z);
  } else if(s.recentering)goal=p.yaw;
  else if(o.autoFollow && s.sinceLook>1.5 && Math.hypot(p.vx,p.vz)>1.2) {
    const forward=Math.atan2(p.vx,p.vz);
    if(Math.abs(angle(forward-s.yaw))<2.4)goal=forward;
  }
  if(goal!==null && !look){
    const d=angle(goal-s.yaw), rate=o.turnRate;
    s.yaw=angle(s.yaw+clamp(d*(1-Math.exp(-4*dt)),-rate*dt,rate*dt));
    if(s.recentering){s.pitch+=(.32-s.pitch)*(1-Math.exp(-4*dt));if(Math.abs(d)<.015){s.recentering=false;s.lockStatus='Free look';}}
  }
  return s;
}
