// Camera clearance uses authored collision bounds and ramp planes without a browser.
import { WORLD, surfaceBase } from './world.mjs';
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
// Authored bounds are fixed after world construction. Flags only change availability.
// Reuse their convex planes rather than allocating every surface on every camera frame.
const solidPlanes=new WeakMap(),surfacePlanes=new WeakMap();
function convexEntry(start,delta,planes) {
  let entry=0,exit=1;
  for(const [n,c] of planes){
    const value=dot(n,start)-c,change=dot(n,delta);
    if(Math.abs(change)<1e-9){if(value>0)return null;continue;}
    const t=-value/change;
    if(change>0)exit=Math.min(exit,t);else entry=Math.max(entry,t);
    if(entry>exit)return null;
  }
  return exit>=0&&entry<=1?Math.max(0,entry):null;
}
function planesForBox(b,pad=.22){return [
  [{x:1,y:0,z:0},b.x1+pad],[{x:-1,y:0,z:0},-b.x0+pad],
  [{x:0,y:1,z:0},b.y1+pad],[{x:0,y:-1,z:0},-b.y0+pad],
  [{x:0,y:0,z:1},b.z1+pad],[{x:0,y:0,z:-1},-b.z0+pad],
];}
function cachedBox(b){
  let planes=solidPlanes.get(b);
  if(!planes){planes=planesForBox(b);solidPlanes.set(b,planes);}
  return planes;
}
function cachedSurface(s){
  let planes=surfacePlanes.get(s);if(planes)return planes;
  if(!s.ramp)planes=planesForBox({...s,y0:surfaceBase(s),y1:s.y},.17);
  else{
    const {axis,from,to}=s.ramp,min=axis==='x'?s.x0:s.z0,max=axis==='x'?s.x1:s.z1,slope=(to-from)/(max-min);
    planes=planesForBox({...s,y0:surfaceBase(s),y1:Math.max(from,to)},.17);
    planes[2]=[{x:axis==='x'?-slope:0,y:1,z:axis==='z'?-slope:0},from-slope*min+.17];
  }
  surfacePlanes.set(s,planes);return planes;
}
export function clipBoom(start,end,scene,flags,extra=[]) {
  const delta={x:end.x-start.x,y:end.y-start.y,z:end.z-start.z};
  const length=Math.hypot(delta.x,delta.y,delta.z);if(!length)return {...end};
  let first=1;
  for(const b of [...WORLD.solids,...extra]){
    if(b.scene!==scene||(b.unless&&flags[b.unless])||(b.need&&!flags[b.need]))continue;
    const t=convexEntry(start,delta,cachedBox(b));if(t!==null&&t>0.001)first=Math.min(first,t);
  }
  for(const s of WORLD.surfaces){
    if(s.scene!==scene||(s.need&&!flags[s.need]))continue;
    const t=convexEntry(start,delta,cachedSurface(s));if(t!==null&&t>0.001)first=Math.min(first,t);
  }
  const factor=first<1?Math.max(.035,first-.25/length):1;
  return {x:start.x+delta.x*factor,y:start.y+delta.y*factor,z:start.z+delta.z*factor};
}
