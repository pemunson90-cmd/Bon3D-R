import type { Game } from './game';
import type { Builder, Level } from './level';
import { lerp, smooth, v3, type V3 } from './math';
import { terrainFace, terrainHeight, type Terrain } from './terrain';

export const TOW_SIDING_STAGED = 'hn_lower_tow_tray_racked';
const PREFIX='hn_tow_siding_';
const WEST=1716, EAST=1740, JOIN=332, BACK=340;
const WHEEL_HEIGHT=1.16;
type Consider=(p:V3,range:number,label:string,kind:string,act:()=>void)=>void;
type CablePoint={pos:V3; distance:number};

const ROLL=[
  v3(1731.3,0,325),v3(1733.15,-.47,328),v3(1733.1,-1.19,331),
  v3(1731.2,-1.85,333.4),v3(1728.5,-1.91,334.2),
];
const FOOT=[
  v3(1721.07,0,324.6),v3(1721.18,-.31,327.25),v3(1722.35,-.91,330.2),
  v3(1723.65,-1.53,332.35),v3(1727.55,-1.9,334.22),
];
const SHELF=[
  v3(1722.45,-.93,330.72),v3(1720.4,-.41,331.38),v3(1718.85,-.34,332.33),
  v3(1718.85,-.34,334.12),
];
const TRAY_PLAN=[
  [1728.5,334.15],[1726.12,332.82],[1724.85,331.15],[1724.13,329.5],[1723.61,327.64],
] as const;
const SLED_LIFT=.066;

interface Site {
  ground:Terrain;
  shelf:V3;
  crank:V3;
  load:V3;
  cable:CablePoint[];
  length:number;
}
const sites=new WeakMap<Level,Site>();
const winding=new WeakMap<Game,number>();

function project(x:number,z:number,line:readonly V3[]) {
  let distance=Infinity,y=0,side=0;
  for(let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z;
    const len2=dx*dx+dz*dz;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/len2));
    const ox=x-a.x-dx*t,oz=z-a.z-dz*t;
    const d=Math.hypot(ox,oz);
    if(d<distance){distance=d;y=lerp(a.y,b.y,t);side=(dx*oz-dz*ox)/Math.sqrt(len2);}
  }
  return {distance,y,side};
}

function shape(x:number,z:number) {
  const bank=project(x,z,ROLL),foot=project(x,z,FOOT),shelf=project(x,z,SHELF);
  const basin=Math.hypot((x-1728.2)/1.31,z-333.92);
  const lanes=[
    {score:bank.distance/2.87,y:bank.y+Math.max(0,-bank.side-.49)*.22*smooth((z-326)/4),mat:'hn_packed'},
    {score:basin/3.12,y:-1.91+Math.max(0,basin-1.5)*.10,mat:'hn_packed'},
    {score:foot.distance/2.15,y:foot.y,mat:'hn_worked'},
    {score:shelf.distance/1.76,y:shelf.y,mat:'hn_worked'},
  ];
  let best=lanes[0];
  for(const lane of lanes) if(lane.score<best.score) best=lane;
  let sum=0,count=0;
  for(const lane of lanes) {
    const influence=1-smooth((lane.score-best.score)/.55);
    sum+=lane.y*influence;count+=influence;
  }
  const shoulder=Math.max(0,best.score-.82);
  return {y:sum/count+shoulder*shoulder*.78,mat:best.score<1.23?best.mat:'hn_snow'};
}

export function towSidingHeight(x:number,z:number,original:number) {
  if(x<WEST||x>EAST||z<324) return original;
  const strength=smooth((z-324)/2.1) * smooth((x-WEST)/1.85) * smooth((EAST-x)/1.85);
  return lerp(original,shape(x,z).y,strength);
}

export function towSidingMaterial(x:number,z:number): string|undefined {
  if(x<WEST||x>EAST||z<325||z>BACK) return;
  return shape(x,z).mat;
}

export function replacesTowSidingRim(a:V3,b:V3): boolean {
  return a.z===JOIN&&b.z===JOIN&&Math.min(a.x,b.x)>=WEST&&Math.max(a.x,b.x)<=EAST;
}

/** Continue the original mountain grid through the collection bowl, using its actual last row. */
export function appendTowSidingTerrain(ground:Terrain,southEdge:readonly V3[]) {
  const seam=southEdge.filter(p=>p.x>=WEST&&p.x<=EAST&&p.z===JOIN);
  if(seam.length!==13) throw new Error('Tow siding requires the 2 m Heights south-edge row');
  const rows=[seam];
  for(let z=JOIN+2;z<=BACK;z+=2) {
    rows.push(seam.map(p=>{
      const t=(z-JOIN)/(BACK-JOIN);
      const edge=p.x===WEST||p.x===EAST;
      return v3(p.x,edge?lerp(p.y,shape(p.x,z).y,t):shape(p.x,z).y,z);
    }));
  }
  const low=(p:V3)=>v3(p.x,ground.bottom,p.z);
  for(let i=1;i<rows.length;i++) for(let j=1;j<seam.length;j++) {
    const a=rows[i-1][j-1],b=rows[i][j-1],c=rows[i][j],d=rows[i-1][j];
    const mat=shape((a.x+c.x)/2,(a.z+c.z)/2).mat;
    terrainFace(ground,a,b,c,mat);terrainFace(ground,a,c,d,mat);
    terrainFace(ground,low(a),low(c),low(b),'rock');terrainFace(ground,low(a),low(d),low(c),'rock');
  }
  const far=rows[rows.length-1];
  const rim=[...rows.slice(0,-1).map(row=>row[row.length-1]),...far.slice().reverse(),
    ...rows.slice(0,-1).reverse().map(row=>row[0])];
  for(let i=1;i<rim.length;i++) {
    const a=rim[i-1],b=rim[i];
    terrainFace(ground,a,b,low(b),'rock');terrainFace(ground,a,low(b),low(a),'rock');
  }
}

export function towSidingZone(p:V3): 'hn_heights'|null {
  return p.x>=WEST&&p.x<=EAST&&p.z>=324&&p.z<=BACK&&p.y>=-8 ? 'hn_heights' : null;
}

function sample(ground:Terrain,x:number,z:number) {
  const y=terrainHeight(ground,x,z);
  if(y===null) throw new Error('Tow siding placement needs installed terrain at '+x+', '+z);
  return v3(x,y,z);
}

function path(site:Site,distance:number): V3 {
  const d=Math.max(0,Math.min(distance,site.length));
  const i=Math.max(1,site.cable.findIndex(p=>p.distance>=d));
  const a=site.cable[i-1],b=site.cable[i],t=(d-a.distance)/(b.distance-a.distance);
  return sample(site.ground,lerp(a.pos.x,b.pos.x,t),lerp(a.pos.z,b.pos.z,t));
}

export function towSidingEquipment(game:Game) {
  const site=sites.get(game.level);
  if(!site) return null;
  const racked=game.flags.has(TOW_SIDING_STAGED), progress=winding.get(game);
  const distance=progress??(racked?site.length:0);
  return {site,racked,winding:progress!==undefined,distance,angle:distance*2.2};
}

/** Supplies the parked pose only. The existing tray view still owns the active descent. */
export function towSidingTrayPose(game:Game) {
  const equipment=towSidingEquipment(game);
  if(!equipment) return null;
  const {site}=equipment;
  const distance=equipment.distance;
  const pos=path(site,distance),a=path(site,distance-.61),b=path(site,distance+.61);
  const dx=b.x-a.x,dz=b.z-a.z;
  return {pos:v3(pos.x,pos.y+SLED_LIFT,pos.z),yaw:Math.atan2(dx,dz),pitch:-Math.atan2(b.y-a.y,Math.hypot(dx,dz))};
}

export function resetTowSiding(game:Game) { winding.delete(game); }

export function stepTowSiding(game:Game,dt:number) {
  const site=sites.get(game.level),distance=winding.get(game);
  if(!site||distance===undefined) return;
  const next=distance+2.35*dt;
  if(next<site.length){winding.set(game,next);return;}
  winding.delete(game);
  game.flags.add(TOW_SIDING_STAGED);
  game.sfx('unlock',site.load.x,site.load.y,site.load.z);
  if(game.save()) game.toast('Tray seated in the loading rack. The original tow is just up the path.');
}

export function towSidingInteract(game:Game,consider:Consider,descentEarned:boolean) {
  const view=towSidingEquipment(game);
  if(!view||!game.player.grounded) return;
  const {site,racked}=view;
  if(Math.abs(game.player.pos.y-game.player.r-site.crank.y)>.75) return;
  consider(site.crank,1.82,racked?'Inspect the loaded rack':!descentEarned?'Read the collection winch':view.winding?'Inspect the winding winch':'Wind tray into loading rack',
    racked||!descentEarned?'read':'lever',()=>{
      if(racked){game.toast('The tray is at the rack. Follow the foot grade back to the empty-tray tow.');return;}
      if(!descentEarned){game.toast('The bowl is empty. The summit dispatch can send a tray down the original chute.');return;}
      if(view.winding){game.toast('The tray is on its way to the rack.');return;}
      winding.set(game,0);
      game.sfx('lever',site.crank.x,site.crank.y,site.crank.z);
      game.toast('The winch is pulling the tray along the siding.');
    });
}


export function appendTowSiding(level:Level,b:Builder,ground:Terrain) {
  if(sites.has(level)) return;
  const at=(x:number,z:number)=>sample(ground,x,z);
  const box=(id:string,p:V3,hx:number,hy:number,hz:number,mat:string,yaw=0)=>
    b.box(p.x,p.y,p.z,hx,hy,hz,mat,yaw,PREFIX+id);
  const beam=(id:string,a:V3,z:V3,width:number,mat:string,depth:number)=>{
    b.ramp(a.x,a.y,a.z,z.x,z.y,z.z,width,mat,depth).id=PREFIX+id;
  };
  const sign=(p:V3,title:string,yaw:number)=>b.prop('shopsign',p.x,p.y+1.53,p.z,yaw,.63,{text:title});
  const lift=(p:V3,dy:number)=>v3(p.x,p.y+dy,p.z);
  const shelfTop=Math.max(...[1717.96,1719.4,1720.54].flatMap(x=>[332.1,334.35].map(z=>at(x,z).y)))+.09;
  const shelf=v3(1719.15,shelfTop,333.22);
  const crank=v3(1719.98,shelfTop,332.91);
  b.floor(1717.88,332.02,1720.64,334.46,shelfTop,.34,'plank').id=PREFIX+'inspection_shelf';
  beam('shelf_walk',lift(at(1722.27,331.43),.027),v3(1720.49,shelfTop,332.52),1.92,'plank',.27);
  for(const [i,[x,z]] of [[1718.01,332.25],[1718.01,334.26],[1720.46,334.26]].entries()) {
    const base=at(x,z);
    const height=Math.max(.31,shelfTop-base.y);
    box('inspection_post_'+i,v3(x,shelfTop-height/2,z),.17,height/2,.18,'stone');
  }
  beam('outer_shelf_rail',v3(1717.97,shelfTop+.89,332.15),v3(1717.97,shelfTop+.89,334.35),.19,'wood',.78);
  beam('south_shelf_rail',v3(1717.97,shelfTop+.89,334.35),v3(1720.57,shelfTop+.89,334.35),.19,'wood',.78);

  let distance=0;
  const cable=TRAY_PLAN.map(([x,z],i)=>{
    if(i>0) distance+=Math.hypot(x-TRAY_PLAN[i-1][0],z-TRAY_PLAN[i-1][1]);
    return {pos:at(x,z),distance};
  });
  const load=cable[cable.length-1].pos;
  for(const [i,{pos:a}] of cable.slice(0,-1).entries()) {
    const z=cable[i+1].pos;
    for(const side of [-.49,.49]) {
      const dx=z.x-a.x,dz=z.z-a.z,len=Math.hypot(dx,dz);
      const left=at(a.x+dz*side/len,a.z-dx*side/len),right=at(z.x+dz*side/len,z.z-dx*side/len);
      beam('skid_runner_'+i+'_'+side,lift(left,.073),lift(right,.073),.08,'iron',.085);
    }
  }
  const first=cable[0].pos;
  const bumpers=[at(first.x-1.26,first.z+.94),at(first.x+1.21,first.z+1.22)];
  for(const [i,p] of bumpers.entries()) box('catch_post_'+i,lift(p,.45),.17,.48,.18,'wood');
  beam('catch_bumper',lift(bumpers[0],.58),lift(bumpers[1],.58),.18,'wood',.42);

  for(const [i,x] of [1723.0,1733.85].entries()) {
    const a=at(x,337.45), z=at(lerp(x,1728.5,.72),337.67);
    beam('lower_stop_'+i,lift(a,.85),lift(z,.85),.16,'wood',.86);
    box('lower_stop_post_'+i,lift(a,.51),.17,.53,.17,'wood');
  }
  box('winch_foot',v3(shelf.x,shelf.y+.28,shelf.z),.43,.29,.31,'iron');
  const rackHead=at(load.x+.52,load.z-.72);
  box('rack_head',lift(rackHead,.36),.24,.39,.17,'wood');

  sign(v3(1733.42,.07,324.45),'COLLECTION SIDING',Math.PI);
  sign(lift(at(1735.0,330.45),.03),'SLOW / CATCH BOWL',2.41);
  sign(v3(1721.25,shelfTop,332.92),'INSPECTION WINCH',Math.PI/2);
  sign(lift(at(1721.96,328.22),.01),'WALK BACK / TOW',0);

  sites.set(level,{ground,shelf,crank,load,cable,length:distance});
}

export const TOW_SIDING_WHEEL_HEIGHT=WHEEL_HEIGHT;
