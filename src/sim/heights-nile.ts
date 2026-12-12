import { Builder, type Level } from './level';
import type { Game } from './game';
import { makeTerrain } from './colliders';
import { createTerrain, terrainFace, terrainHeight } from './terrain';
import { v3, type V3 } from './math';
import { appendHeightsDescentCave, heightsDescentCaveHeight } from './heights-descent-cave';
import { appendDryCaveGallery, dryCaveGalleryHeight } from './heights-dry-cave-gallery';
import { appendTowSiding, appendTowSidingTerrain, replacesTowSidingRim, towSidingHeight, towSidingMaterial, towSidingInteract } from './heights-tow-siding';
import { appendLoftRunoutLandmarks, makeLoftRunoutSurface } from './heights-nile-loft-runout';
import { appendHnLinen, hnLinenHeart, hnLinenInteract, hnLinenObjective, HN_LINEN_DONE } from './heights-nile-linen';

export const HN_SHIFT = 'hn_tomb_shifted';
export const HN_DESCENT = 'hn_tray_returned';
export const HN_DONE = 'hn_pair_done';
export const HN_CITY = v3(190, 0, -61);
export const HN_BASE = v3(1628, 0, 260);
export const HN_SUMMIT = v3(1676, 23, 240);
export const HN_DRAIN = v3(1829, 4, 377);
export const HN_KEEPER = v3(1624, 0, 264);
export const HN_WRAPPER = v3(1810, 0, 399);
export const HN_ASCENT = [
  HN_BASE, v3(1634,0,274), v3(1640,3,294), v3(1660,7,310),
  v3(1684,11,306), v3(1702,15,284), v3(1697,19,258), HN_SUMMIT,
];
export const HN_CHUTE = [
  HN_SUMMIT, v3(1690,20,241), v3(1708,14,249), v3(1722,8,265),
  v3(1714,3,287), v3(1716,0,306), v3(1730,0,320),
];
const HN_RETURN_GRADE = [
  HN_BASE, v3(1643,0,262), v3(1652,.5,278), v3(1664,1.25,289),
  v3(1682,1.25,292), v3(1697,.6,303), v3(1704,.35,317),
  v3(1712,0,321), v3(1722,0,321),
];
export const HN_BRIDGE = { from:v3(1813,4,380), to:v3(1791,4,380), width:3.2 };
export const HN_PERCH = v3(1651,14,252);
// The drain flag is an intermediate route state, not a second credit for the same task.
export const HN_COMPLETION_IDS = [HN_DESCENT, HN_DONE, 'hn_funny_dry_ledge', HN_LINEN_DONE];

export function hnZone(p: V3): string | null {
  if (p.x >= 1844 && p.x <= 1894 && p.z >= 360 && p.z <= 414) return 'hn_linen';
  if (p.x >= 1772 && p.x <= 1855 && p.z >= 353 && p.z <= 417) return 'hn_nile';
  if (p.x >= 1604 && p.x <= 1752 && p.z >= 214 && p.z <= 337) return 'hn_heights';
  return null;
}

export function hnObjective(zone: string, flags: ReadonlySet<string>): string | null {
  if (zone === 'hn_linen') return hnLinenObjective(flags);
  if (zone === 'hn_nile') return flags.has(HN_SHIFT)
    ? (flags.has(HN_LINEN_DONE) ? 'The coffin bridge and guest-room drying loft both lead back to the mountain. The lower inlet remains open.' : 'The coffin shelves bridge the chamber. A dry roll with a pink tie waits on the high shelf; carry it to the guest rooms on the far dry ledge, or follow the bridge west to daylight.')
    : 'Follow the meltwater into the lower burial store. Fold under the coffin rack or take the high Wing route. Pull the drain heart from its dry ledge.';
  if (zone !== 'hn_heights') return null;
  if (flags.has(HN_DONE)) return 'The upper tomb exit joins the first ridge. Try the tray descent or glide from the dry cave to the little shelf below the summit.';
  if (flags.has(HN_SHIFT)) return 'Tell the thaw porter at the lower shelter that the burial store is draining. From the lower inlet, follow the packed return grade west.';
  return 'Walk the broad snow ridge up, then fold for the separate chute down. Follow the blue runoff to De Nile; the thaw porter needs its drain cleared.';
}

export type HnConsider = (pos:V3, range:number, label:string, kind:string, fn:()=>void) => void;
export function hnInteract(game: Game, consider: HnConsider) {
  towSidingInteract(game, consider, game.flags.has(HN_DESCENT));
  hnLinenInteract(game,consider);
  const p = game.player;
  const nearLevel = (at:V3) => Math.abs(p.pos.y-p.r-at.y) < 1.25;
  if (nearLevel(HN_KEEPER)) consider(HN_KEEPER,2.6,'Talk to thaw porter','talk',() => {
    if (game.flags.has(HN_SHIFT) && !game.flags.has(HN_DONE)) {
      game.flags.add(HN_DONE); game.save(); game.sfx('funny'); game.player.health=game.player.maxHealth;
      game.toast('Cold storage reopened. The upper tomb return and the shelter route remain open.');
    }
    game.say([{who:'Thaw porter',text:game.flags.has(HN_DONE)
      ? 'Dry feet downstairs. Cold feet upstairs. We can finally charge for the correct sort of discomfort. Your return chute is yours to keep.'
      : 'The mummies ordered snowmelt for their linen. Then somebody put their drain behind the coffins. Walk up the ridge, roll down the tray chute and follow the runoff. I would go, but I am wider than the customer entrance.'},
      {who:'Thaw porter',text:'The shelf under the summit has a door on its far side. You can see it from here. If you find the other side, the mountain owes you a shorter climb.'}]);
  });
  if (nearLevel(HN_WRAPPER)) consider(HN_WRAPPER,2.6,'Talk to wrapping attendant','talk',() => game.say([
    {who:'Wrapping attendant',text:game.flags.has(HN_SHIFT)
      ? 'The lower drawers drain again. Take the coffin bridge west for daylight. A dry wrapping roll with a pink tie waits on the high shelf; our guest needs it through the door on the far ledge.'
      : 'Our customers asked for a moving experience. The coffin rack is on floats. Pull the drain heart from that dry ledge and it will settle across the chamber.'},
    {who:'Wrapping attendant',text:'Low inlet behind you, high outlet above it. Both stay open. If you fold down to use the linen slot, please unfold before applying for a room.'},
  ]));
  if (nearLevel(HN_DRAIN)) consider(HN_DRAIN,2.7,game.flags.has(HN_SHIFT)?'Inspect settled coffin rack':'Inspect drain heart','read',() => game.say([
    {who:'Dry ledge',text:game.flags.has(HN_SHIFT)
      ? 'The drain stays open. Cross the upper coffin shelf west to the mountain, or keep exploring below.'
      : 'The pink handle is attached to the drain cage. Use Heart On beside it. The floating coffin rack will settle into the marked upper supports.'},
  ]));
}

export function hnHeart(game: Game): boolean {
  if(hnLinenHeart(game)) return true;
  const p = game.player;
  if (Math.hypot(p.pos.x-HN_DRAIN.x,p.pos.z-HN_DRAIN.z)>3.3 || Math.abs(p.pos.y-p.r-HN_DRAIN.y)>1.25) return false;
  if (game.flags.has(HN_SHIFT)) { game.toast('The drain is already open. The upper coffin shelf leads west to daylight.'); return true; }
  game.flags.add(HN_SHIFT);
  for (const walk of game.level.rootWalks) if (walk.flag===HN_SHIFT) walk.col.on=true;
  game.sfx('unlock',HN_DRAIN.x,HN_DRAIN.y,HN_DRAIN.z);
  game.fx('heartpop',HN_DRAIN.x,HN_DRAIN.y+1,HN_DRAIN.z);
  game.emit({t:'rumble',a:.35});
  game.toast('Drain cage released. The coffin rack has settled into a walkable upper bridge. Follow it west to daylight.');
  game.save(); return true;
}

function nearestPath(x:number,z:number,points:V3[]) {
  let best={distance:Infinity,y:0};
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
    if(d<best.distance) best={distance:d,y:a.y+(b.y-a.y)*t};
  }
  return best;
}

function sculptHeights(level:Level) {
  const ground=createTerrain(-8), rows:V3[][]=[];
  const loftRunout=makeLoftRunoutSurface(HN_CHUTE);
  for(let z=228;z<=332;z+=2) {
    const row:V3[]=[];
    for(let x=1616;x<=1740;x+=2) {
      const a=nearestPath(x,z,HN_ASCENT),d=nearestPath(x,z,HN_CHUTE);
      const r=nearestPath(x,z,[HN_SUMMIT,v3(1662,19,243)]);
      const main=a.distance<d.distance?a:d;
      const path=r.distance<main.distance?r:main;
      const bank=Math.max(0,path.distance-3.3);
      let y=path.y+Math.min(8,bank*.62)+Math.max(0,bank-10)*.17;
      if(path.distance<3.3) y+=.035*Math.sin(x*.37+z*.19)*Math.min(1,path.distance/1.7);
      const grade=nearestPath(x,z,HN_RETURN_GRADE);
      const shoulder=Math.max(0,grade.distance-3.2);
      const blend=Math.max(0,1-shoulder/7);
      // Keep the existing ridge and chute profiles through both shared approaches.
      const clearance=Math.max(0,Math.min(1,(path.distance-3.3)/3));
      const bankedGrade=grade.y+shoulder*.32;
      y+=(bankedGrade-y)*blend*clearance;
      const basin=Math.hypot((x-HN_BASE.x)/11,(z-HN_BASE.z)/11);
      if(basin<1) y=Math.min(y,Math.max(0,(basin-.72)*2));
      // Clear the whole shelf, including the arrival camera side, below its solid deck.
      if(x>=1658&&x<=1668&&z>=238&&z<=248) y=Math.min(y,18.7);
      const perch=Math.hypot((x-1651)/6,(z-252)/6);
      if(perch<1.5) y=Math.min(y,6+Math.max(0,perch-1)*18);
      const slope = towSidingHeight(x,z,loftRunout.height(x,z,y));
      const base = dryCaveGalleryHeight(x, z, slope);
      row.push(v3(x, heightsDescentCaveHeight(x, z, base, HN_ASCENT, HN_CHUTE), z));
    }
    rows.push(row);
  }
  for(let z=1;z<rows.length;z++) for(let x=1;x<rows[z].length;x++) {
    const a=rows[z-1][x-1],b=rows[z][x-1],c=rows[z][x],d=rows[z-1][x];
    const cx=(a.x+c.x)/2,cz=(a.z+c.z)/2;
    const down=nearestPath(cx,cz,HN_CHUTE),up=nearestPath(cx,cz,HN_ASCENT);
    const grade=nearestPath(cx,cz,HN_RETURN_GRADE);
    const mountainDistance=Math.min(up.distance,down.distance);
    let mat='hn_snow';
    if(down.distance<2.7&&down.distance<up.distance) mat='hn_packed';
    else if(grade.distance<3.2&&mountainDistance>2.7) mat='hn_worked';
    else if(Math.min(mountainDistance,grade.distance)>7) mat='rock';
    mat=towSidingMaterial(cx,cz)??loftRunout.material(cx,cz)??mat;
    terrainFace(ground,a,b,c,mat);terrainFace(ground,a,c,d,mat);
  }
  const last=rows.length-1;
  const rim=[...rows[0],...rows.slice(1).map(r=>r[r.length-1]),...rows[last].slice(0,-1).reverse(),...rows.slice(1,-1).reverse().map(r=>r[0])];
  for(let i=0;i<rim.length;i++) {
    const a=rim[i],b=rim[(i+1)%rim.length],la=v3(a.x,-8,a.z),lb=v3(b.x,-8,b.z);
    if (!replacesTowSidingRim(a,b)) {
      terrainFace(ground,a,b,lb,'rock');
      terrainFace(ground,a,lb,la,'rock');
    }
    terrainFace(ground,v3(1678,-8,280),la,lb,'rock');
  }
  appendTowSidingTerrain(ground, rows[last]);
  level.colliders.push(makeTerrain('hn_mountain',ground));
  return ground;
}

export function appendHeightsNile(level:Level) {
  const b=new Builder(),ground=sculptHeights(level);
  const sign=(id:string,pos:V3,title:string,text:string[]) => {
    level.signs.push({id:'hn_'+id,pos,yaw:0,title,text});
    b.prop('sign',pos.x,pos.y,pos.z,0,1,{text:title});
  };
  const frag=(id:string,pos:V3,zone='hn_heights') => level.collectibles.push({id:'hn_frag_'+id,type:'fragment',pos,zone,optional:true});
  const pathPost=(p:V3,label:string,yaw=0) => b.prop('shopsign',p.x,p.y+1.8,p.z,yaw,.7,{text:label});
  // A small, public pavement seam, south of the existing timber boarding marks.
  b.prop('hn_sled',192.5,0,-62,Math.PI/2,.7);
  pathPost(v3(192.6,0,-63.2),'HEIGHTS / THAW RUN',0);
  level.doors.push(
    {id:'hn_in',label:'Take the thaw sled to Bone Chilling Heights',at:HN_CITY,to:HN_BASE,yaw:0,checkpoint:'hn_cp_shelter',needCapability:'heart',hint:'The thaw run needs Heart On from Lilith. The existing Wing opens the high return.'},
    {id:'hn_city_return',label:'Return to Financial Crypt',at:v3(1625,0,257),to:v3(191,0,-62),yaw:-Math.PI/2,checkpoint:'cp_crypt'},
    {id:'hn_tomb_in',label:'Follow the runoff into De Nile',at:v3(1730,0,320),to:v3(1786,0,399),yaw:Math.PI,checkpoint:'hn_cp_inlet'},
    {id:'hn_tomb_out',label:'Leave by the meltwater inlet',at:v3(1786,0,403),to:v3(1729,0,318),yaw:Math.PI,checkpoint:'hn_cp_channel'},
    {id:'hn_upper_out',label:'Take the dry upper exit to the mountain',at:v3(1787,4,374),to:v3(1662,19,244),yaw:Math.PI,checkpoint:'hn_cp_cave',needFlag:HN_SHIFT,hint:'The drain settles the coffin rack into this upper route.'},
    {id:'hn_upper_in',label:'Return through the dry tomb exit',at:v3(1662,19,243),to:v3(1787,4,377),yaw:0,checkpoint:'hn_cp_upper',needFlag:HN_SHIFT,hint:'Find the dry upper exit from inside De Nile. It opens after the drain cage is released.'},
    {id:'hn_tray_tow',label:'Ride the empty tray tow to the summit',at:v3(1724,0,318),to:HN_SUMMIT,yaw:Math.PI/2,checkpoint:'hn_cp_summit',needFlag:HN_DESCENT,hint:'Return one tray down the chute to reopen the empty-tray tow.',marker:'lift'},
    {id:'hn_shelter_tow',label:'Take the reopened shelter tow to the ridge',at:v3(1630,0,256),to:v3(1662,19,244),yaw:Math.PI,checkpoint:'hn_cp_cave',needFlag:HN_DONE,hint:'Report the working drain to the thaw porter.',marker:'lift'},
  );
  b.prop('hn_sled',1623,0,257,0,1);
  b.prop('hn_shelter',1624,0,268,Math.PI/2,1);
  b.cyl(HN_KEEPER.x,2.2,HN_KEEPER.z,.72,2.2,'hn_snow').hidden=true;
  b.prop('hn_yeti',HN_KEEPER.x,0,HN_KEEPER.z,Math.PI/2,1);
  sign('arrival',v3(1630,0,264),'RIDGE UP / CHUTE DOWN',[
    'The broad snowy path climbs clockwise. The polished tray chute descends to blue runoff. The packed grade east of the shelter walks straight to the inlet.',
    'Use your current FORM control to fold and roll. Brake with REV. The mountain adds no new button or ice power.',
  ]);
  for(let i=1;i<HN_ASCENT.length-1;i++) {
    const p=HN_ASCENT[i],previous=HN_ASCENT[i-1]; pathPost(v3(p.x-2,p.y,p.z+1),'RIDGE / UP',Math.atan2(previous.x-p.x,previous.z-p.z));
    if(i%2) frag('ridge_'+i,v3(p.x,p.y+.65,p.z));
  }
  sign('summit',v3(1673,23,239),'THAW TRAY DISPATCH',[
    'The dark blue chute goes down to De Nile. The broad white path is the walk back. Fold to carry a tray down the chute; keep braking available for the bends.',
    'Below this ledge is a dry cave mouth. Its other end is the upper store in De Nile. Find that exit and the first climb becomes a choice.',
  ]);
  b.prop('hn_sled',1675,23,237,Math.PI/2,.9);
  pathPost(v3(1680,22.2,240),'CHUTE / DE NILE',Math.PI/2);
  // A low snow bridge makes the descending configuration physical, not just a HUD label.
  b.ramp(1696,19.55,243.667,1704,16.883,247.222,6.8,'hn_snow',.32);
  b.prop('hn_chute_lip',1707,14.3,248,.7,1);
  for(const [i,p] of HN_CHUTE.entries()) if(i>1&&i<HN_CHUTE.length-1) {
    const y=terrainHeight(ground,p.x,p.z)!;
    b.prop('hn_runoff',p.x,y+.045,p.z,i*.3,1);
    frag('chute_'+i,v3(p.x,y+.65,p.z));
  }
  b.floor(1719,315,1735,325,0,.5,'hn_sandstone');
  b.prop('hn_tomb_mouth',1731,0,322,Math.PI,1);
  pathPost(v3(1727,0,316),'DE NILE / MELTWATER INLET');
  pathPost(v3(1720,0,323),'THAW SHELTER / RETURN GRADE',Math.PI/2);
  for(const [x,z,yaw] of [[1656,277,.6],[1672,287,1.5],[1699,299,.7],[1708,315,.6]]) {
    b.prop('hn_snow_bank_marker',x,terrainHeight(ground,x,z)!,z,yaw,1);
  }
  sign('channel',v3(1724,0,322),'FOLLOW THE WATER',[
    'The inlet has a wide landing on both sides. No swimming bone is needed: the runoff is ankle deep.',
    'Follow the packed grade west to the thaw shelter. De Nile also has an upper exit that opens when the drain clears.',
  ]);
  appendLoftRunoutLandmarks(level,b,ground);
  appendHeightsDescentCave(level, b, ground);
  appendTowSiding(level,b,ground);
  // The return shelf was visible on the first climb. Its path meets the summit without repeating the ridge.
  b.floor(1658,239,1667,247,19,1,'rock');
  b.ramp(1665,19,243,1675,23.02,240,3.4,'hn_snow');
  b.prop('hn_cave_mouth',1660,19,242,Math.PI/2,.9);
  appendDryCaveGallery(level,b,ground);
  b.floor(1648,249,1654,255,14,1.2,'rock');
  level.collectibles.push({id:'hn_funny_dry_ledge',type:'funny',pos:v3(HN_PERCH.x,14.65,HN_PERCH.z),zone:'hn_heights',optional:true});
  pathPost(v3(1665,19,245),'LOW SHELF / WING',0);
  level.updrafts.push({id:'hn_perch_draft',pos:v3(1653,14,253),r:2.8,height:8,needFlag:HN_SHIFT});
  b.prop('hn_vent',1653,14,253,0,1);
  for(const [x,z,s] of [[1618,250,1.1],[1638,278,.8],[1648,302,1],[1687,313,.8],[1728,273,1.2],[1682,231,1.1]]) {
    const y=terrainHeight(ground,x,z)!;
    b.prop('hn_snow_crag',x,y,z,x*.1,s);
  }
  level.activities.push({id:'hn_tray_descent',name:'Empty tray descent',zone:'hn_heights',flag:HN_DESCENT,
    needCapability:'stand',localFavor:false,seconds:50,reportTime:true,
    description:'Fold and follow the tray chute to the runoff. Brake before its two tight bends. No need to beat a ghost or repeat a completed delivery.',
    reward:'Empty-tray tow reopened beside the De Nile inlet. It returns directly to the summit.',
    stages:[{pos:HN_SUMMIT,radius:1.5},...HN_CHUTE.slice(1).map(pos=>({pos,radius:2.5,form:'torso' as const,grounded:true}))],
  });
  // De Nile: the lower route and high first-visit route share one recognisable chamber.
  b.floor(1779,362,1840,408,0,3,'hn_sandstone');
  for(const [x,z,hx,hz] of [[1779,385,.6,23],[1840,385,.6,23],[1809.5,362,30.5,.6],[1809.5,408,30.5,.6]]) b.box(x,5,z,hx,5,hz,'hn_sandstone');
  // Split wall with a low linen slot. Upright players have a Wing route over the chamber instead.
  b.box(1796,4.5,370,.7,4.5,8,'hn_sandstone');
  b.box(1796,1.9,380,.7,1.9,2,'hn_sandstone');
  b.box(1796,4.5,387,.7,4.5,5,'hn_sandstone');
  b.box(1796,4.5,403,.7,4.5,5,'hn_sandstone');
  b.box(1796,5.1,395,.7,3.9,3,'hn_sandstone');
  b.ramp(1786,0,395,1786,4.04,382,4,'hn_sandstone');
  b.floor(1782,371,1792,382,4,1,'hn_sandstone');
  b.floor(1801,370,1815,382,4,1,'hn_sandstone');
  b.ramp(1829,0,400,1829,4.04,382,5,'hn_sandstone');
  b.floor(1822,370,1836,383,4,1,'hn_sandstone');
  b.floor(1813,370,1823,374,4,.7,'hn_sandstone');
  // The bridge is solid only after the same durable flag that reveals its art.
  const bridge=b.ramp(HN_BRIDGE.from.x,4.03,HN_BRIDGE.from.z,HN_BRIDGE.to.x,4.03,HN_BRIDGE.to.z,HN_BRIDGE.width,'hn_sandstone',.8);
  bridge.id='hn_coffin_bridge';bridge.hidden=true;bridge.on=false;
  level.rootWalks.push({flag:HN_SHIFT,col:bridge});
  // A fixed low way back remains available even before shifting the store.
  b.prop('hn_coffin',1795.7,1.2,395,Math.PI/2,1.3);
  b.prop('hn_drain',HN_DRAIN.x,4,HN_DRAIN.z,0,1);
  const drainCage=b.box(1829,5.1,377,1.1,1.1,1.1,'gate');
  drainCage.hidden=true;drainCage.tag='gate';
  level.gates.push({id:'hn_drain_cage',cols:[drainCage],rule:{flag:HN_SHIFT},pos:v3(1829,4,377),yaw:0,w:2.2,h:2.2,style:'cage'});
  b.prop('hn_mummy',HN_WRAPPER.x,0,HN_WRAPPER.z,Math.PI,1);
  b.cyl(HN_WRAPPER.x,1.9,HN_WRAPPER.z,.47,1.9,'hn_sandstone').hidden=true;
  b.prop('hn_tomb_mouth',1786,0,405,Math.PI,1);
  b.prop('hn_cave_mouth',1787,4,372,0,1);
  pathPost(v3(1785,0,401),'INLET / MOUNTAIN',Math.PI);
  pathPost(v3(1789,4,378),'UPPER EXIT / RIDGE',Math.PI);
  pathPost(v3(1794,0,398),'LINEN SLOT / FOLD',-Math.PI/2);
  pathPost(v3(1825,4,374),'DRAIN / HEART ON');
  sign('tomb_entry',v3(1782,0,400),'DE NILE / COLD STORE',[
    'The broad ramp on the left reaches the high route. Jump and glide east across the chamber, or fold through the low linen slot at floor level.',
    'Follow the striped drainpipe to the far dry ledge. The inlet stays open while the coffin shelves move.',
  ]);
  sign('tomb_mid',v3(1814,0,398),'COFFIN RACK ON FLOATS',[
    'The upper shelves cannot settle while the lower channel is full. The drain heart is on the far dry ledge. Pull it with Heart On.',
    'The white supports across the chamber show where the shelves will land. You will cross above the route you came in on.',
  ]);
  for(let i=0;i<5;i++) {
    b.prop('hn_coffin',1804+i*5,0,366,0,1);
    b.prop('hn_folded_linen',1804+i*4,4,371,0,.7);
  }
  // Side drying cubby rewards a physical form choice rather than another key.
  b.box(1834,1.9,402,3,.7,3,'hn_sandstone');
  frag('dry_cubby',v3(1834,.65,403),'hn_nile');
  frag('high_shelf',v3(1808,4.65,377),'hn_nile');
  frag('linen_slot',v3(1798,.65,395),'hn_nile');
  frag('drain',v3(1833,4.65,376),'hn_nile');
  level.checkpoints.push(
    {id:'hn_cp_shelter',name:'Bone Chilling Heights / Thaw Shelter',pos:HN_BASE,yaw:0},
    {id:'hn_cp_summit',name:'Bone Chilling Heights / Tray Dispatch',pos:v3(1676,23,240),yaw:Math.PI/2},
    {id:'hn_cp_channel',name:'Heights / De Nile Inlet',pos:v3(1728,0,319),yaw:Math.PI},
    {id:'hn_cp_inlet',name:'De Nile / Meltwater Inlet',pos:v3(1786,0,399),yaw:Math.PI},
    {id:'hn_cp_drain',name:'De Nile / Dry Ledge',pos:v3(1827,4,379),yaw:-Math.PI/2},
    {id:'hn_cp_upper',name:'De Nile / Upper Outlet',pos:v3(1787,4,377),yaw:0,needFlag:HN_SHIFT},
    {id:'hn_cp_cave',name:'Bone Chilling Heights / Dry Cave',pos:v3(1662,19,244),yaw:Math.PI,needFlag:HN_SHIFT},
  );
  // Match opaque entrance and shelter masses so the camera cannot pass through their art.
  for(const p of b.props) {
    const solid=(x:number,y:number,z:number,hx:number,hy:number,hz:number) => {
      const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
      const col=b.box(p.x+(x*cs+z*sn)*p.s,p.y+y*p.s,p.z+(z*cs-x*sn)*p.s,hx*p.s,hy*p.s,hz*p.s,'rock',p.yaw);
      col.hidden=true;
    };
    if(p.type==='hn_tomb_mouth') {
      solid(-2.25,2,0,.55,2,1.4);solid(2.25,2,0,.55,2,1.4);solid(0,4.25,0,2.8,.5,1.4);
    }
    if(p.type==='hn_shelter') {
      for(const x of [-2.1,2.1])for(const z of [-1.7,1.7])solid(x,1.6,z,.2,1.6,.2);
      solid(0,3.25,0,2.35,.15,2.1);solid(0,1.25,-1.8,2.05,1.25,.1);
    }
    if(p.type==='hn_cave_mouth') {
      solid(-2,1.6,0,.7,1.6,.9);solid(2,1.6,0,.7,1.6,.9);solid(0,3.2,0,2.5,.65,.9);
    }
  }
  for(const c of b.cols) if(!c.id.startsWith('hn_')) c.id='hn_'+c.id;
  level.colliders.push(...b.cols);level.props.push(...b.props);
  appendHnLinen(level);
}

