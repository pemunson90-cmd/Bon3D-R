import {Builder,type Level} from './level';
import type {Game} from './game';
import type {GripTarget} from './grip';
import {v3,type V3} from './math';
import {buildSeg,STATIONS} from './rail';
import {CLUTCH} from './industrial';

export const SI_RIDE='si_ride_unloaded',SI_JIG='si_seat_jig_seated',SI_CATCH='si_drive_catch',SI_WORKS='si_dispatch_running';
export const SI_SPEED='si_baggage_run',SI_HIGH='si_high_walk';
export const SI_CITY=v3(178,0,-60.5),SI_ENTRY=v3(2515,0,228),SI_FACTORY=v3(2712,0,360);
export const SI_RING=v3(2523,0,230),SI_HUMAN=v3(2580,0,329),SI_FOREWOMAN=v3(2745,0,358),SI_DRIVE=v3(2736,0,350);
export const SI_JIG_TARGET:GripTarget={id:'si_seat_jig',label:'Take seat jig handholds',start:v3(2724,0,365),axis:v3(1,0,0),length:6,flag:SI_JIG,reward:'Seat jig locked in. The drive catch is inside the low return belt.'};
export type SiConsider=(pos:V3,range:number,label:string,kind:string,fn:()=>void)=>void;
export function siZone(p:V3):string|null {return p.x>=2500&&p.x<=2880&&p.z>=200&&p.z<=520?(p.x<2670?'si_scareground':'si_factory'):null;}
function near(g:Game,p:V3,r=3){return Math.hypot(g.player.pos.x-p.x,g.player.pos.z-p.z)<r&&Math.abs(g.player.pos.y-g.player.r-p.y)<1.1;}
function sync(g:Game){for(const w of g.level.rootWalks)if(w.flag.startsWith('si_'))w.col.on=g.flags.has(w.flag);}
function earn(g:Game,f:string,text:string){if(g.flags.has(f))return;g.flags.add(f);sync(g);g.save();g.sfx('unlock');g.toast(text);}
export function siRestore(g:Game){sync(g);}
export function siObjective(g:Game):string|null {
  const zone=siZone(g.player.pos);if(!zone)return null;
  if(zone==='si_factory'){
    if(g.flags.has(SI_WORKS))return 'The loading bridge and park service corridor stay open. Wing can use the extraction draft to inspect the high walk and return above the first attraction entrance.';
    if(!g.flags.has(SI_JIG)&&!g.player.caps.has('ac_grip'))return 'The seat jig needs your original arms from Mourning Wood. Both public exits are still open.';
    if(!g.flags.has(SI_JIG))return 'The seat jig is blocking dispatch. Stand on the striped east side, take both handholds and haul it along the runners. The original fitting line still supplies the clutch.';
    return 'The jig is seated. Fold into the west end of the low RETURNS belt, steer against it with the fitted clutch, then use the drive catch inside.';
  }
  if(!g.flags.has(SI_RIDE))return 'Board the attraction at the striped platform. Choose the covered fright route or the exposed drop at the real track fork. Both unload beside the human fright worker.';
  if(!g.flags.has(SI_WORKS))return 'The worker needs a seat dispatch repaired. The public factory door beside the unloading shelter leads to the new production floor; the ordinary footpath still returns to the city.';
  return 'The forward-facing seats are arriving. The factory service corridor and high return stay open; the baggage run below the public path is optional.';
}
export function siArrive(g:Game,id:string,from:string){
  if(id==='si_unload'&&from==='si_entry')earn(g,SI_RIDE,'Ride unloaded. The human fright worker is beside the shelter; the public return path is always open.');
}
export function siStation(g:Game,id:string):boolean {if(!id.startsWith('si_'))return false;g.board(id);return true;}
export function siInteract(g:Game,c:SiConsider){
  if(near(g,SI_RING,3.5))c(SI_RING,2.7,'Talk to the Ringmaster','talk',()=>g.say([
    {who:'Ringmaster',text:g.flags.has(SI_WORKS)?'Forward-facing waiting seats! Now they can see the human coming. Attendance is going to be dreadful. Perfect.':'The ghosts complain that our rides are too safe. I employed a living human to frighten them. They keep asking whether he needs a chair.'},
    {who:'Ringmaster',text:'Board by the striped platform. At the fork, the low line goes through the fright house. The high line shows you the drop. Both stop beside the worker. The ground path always comes back here.'},
    {who:'Ringmaster',text:'Yes, I am a ring. No, I do not collect them. We have had that conversation.'},
  ]));
  if(near(g,SI_HUMAN,3.5))c(SI_HUMAN,2.7,'Talk to the human fright worker','talk',()=>g.say([
    {who:'Human fright worker',text:g.flags.has(SI_WORKS)?'They saw me! Three screams, and only one was mine. The waiting seats face me now. I can stop running round the shelter.':g.flags.has(SI_RIDE)?'Welcome to my audience. The waiting seats face the wall. Dispatch installed them backwards; I have been terrifying the backs of their heads all evening.':'I was hired to be a living nightmare. The waiting audience faces a wall. Take a ride and come round the shelter; you can see their view for yourself.'},
    {who:'Human fright worker',text:'The factory door behind the shelter goes to production. Their seat jig is stuck. A pair of arms can pull it straight, then a clutch holds against the low return belt while you reach its drive catch.'},
    {who:'Human fright worker',text:'Below the footpath is the baggage run. Fold, wind up, and follow its bend into the broad catch yard. The return ramp is on the left. I tested it with my lunch.'},
  ]));
  if(near(g,SI_FOREWOMAN,3.5))c(SI_FOREWOMAN,2.7,'Talk to the press forewoman','talk',()=>g.say([
    {who:'Press forewoman',text:g.flags.has(SI_WORKS)?'Forward seats on the forward belt. We can deliver a fright without turning the customer round by hand. The bridge is yours; the new stock has room to pass underneath.':'That jig is facing the wrong way. I told them to build a reversible seat. They reversed the instructions.'},
    {who:'Press forewoman',text:'Stand east of the striped handles and haul the jig to its stop. Then fold through RETURNS, resist the belt with the clutch, and use the inside drive catch. The fitting floor you came through still handles clutch work.'},
    {who:'Press forewoman',text:'Once dispatch runs, its fan lifts Wing to the inspection walk. That walk returns above the park entrance. Keep your hands out of the press; I count mine at the end of every shift.'},
    {who:'Press forewoman',text:'My crew built that shortcut back to the ride. Dispatch powers it.'},
  ]));
  if(near(g,SI_DRIVE,2.6))c(SI_DRIVE,1.8,g.flags.has(SI_WORKS)?'Inspect working seat dispatch':'Release inside drive catch','use',()=>{
    if(g.flags.has(SI_WORKS)){g.toast('The drive stays running. The loading bridge and both-way service corridor are open.');return;}
    if(!g.flags.has(SI_JIG)){g.toast('Seat the jig at the striped handholds first.');return;}
    if(!g.flags.has(CLUTCH)||g.player.form!=='torso'){g.toast('The fitted clutch must hold a folded body against this drive.');return;}
    g.flags.add(SI_CATCH);earn(g,SI_WORKS,'Dispatch running. Seats turn forward, the loading bridge drops and the park service corridor stays open.');
  });
}
export function siStep(g:Game,_dt:number){
  if(!siZone(g.player.pos))return;
  sync(g);
  if(g.flags.has(SI_WORKS)&&g.player.grounded&&near(g,v3(2762,10,376),4))earn(g,SI_HIGH,'Inspection walk reached. Its overhead passage returns above the first park entrance.');
}
export function appendScaregroundIndustrial(level:Level){
  const b=new Builder();
  b.id=(p:string)=>`si_${p}_${b.n++}`;
  const label=(x:number,y:number,z:number,text:string,yaw=0)=>b.prop('shopsign',x,y+1.9,z,yaw,.8,{text});
  const cp=(id:string,name:string,pos:V3,yaw=0,needFlag?:string)=>level.checkpoints.push({id:'si_cp_'+id,name,pos,yaw,needFlag});
  const bridge=(id:string,flag:string,a:V3,z:V3,w:number)=>{const c=b.ramp(a.x,a.y,a.z,z.x,z.y,z.z,w,'plank',.6);c.id=id;c.hidden=true;c.on=false;level.rootWalks.push({flag,col:c});};
  // Public courts and recoverable ride ground. The track never replaces foot access.
  b.floor(2505,218,2540,252,0,2,'cobble');
  b.floor(2520,250,2604,344,-3,2,'yard');
  b.floor(2564,322,2598,343,0,2,'plank');
  b.ramp(2522,0,245,2522,-2.97,263,6,'cobble');
  b.ramp(2564,-3,319,2564,.03,329,6,'cobble');
  b.ramp(2512,0,243,2512,5,273,6,'plank');
  b.floor(2509,270,2515,302,5,.8,'plank');
  b.ramp(2512,5,300,2544,.03,331,6,'plank');
  b.floor(2540,328,2570,335,.03,1,'cobble');
  // Receiving platform and existing shared cart graph.
  b.floor(2526,236,2535,249,.03,1,'plank');
  const segs=[
    buildSeg('si_approach','si_entry_node','si_fork','Attraction approach',[[2531,.6,241],[2531,1,251],[2536,2,260],[2544,4,270]],7),
    // Both final legs face the unloading spur so the shared route selector rejects a return onto the other branch.
    buildSeg('si_fright','si_fork','si_merge','Covered fright house',[[2544,4,270],[2536,3,282],[2539,1,298],[2555,1,304],[2570,.6,310],[2574,.6,318]],8),
    buildSeg('si_drop','si_fork','si_merge','Exposed drop',[[2544,4,270],[2559,8,278],[2581,14,292],[2590,11,306],[2584,3,308],[2578,.6,310],[2574,.6,318]],12),
    buildSeg('si_unload_spur','si_merge','si_unload_node','Unloading shelter',[[2574,.6,318],[2574,.6,325],[2574,.6,335]],5),
  ];
  for(const s of segs)level.rail.segs[s.id]=s;
  Object.assign(level.rail.nodes,{
    si_entry_node:{id:'si_entry_node',station:'si_entry',pos:v3(2531,.6,241),segs:['si_approach']},
    si_fork:{id:'si_fork',pos:v3(2544,4,270),segs:['si_approach','si_fright','si_drop']},
    si_merge:{id:'si_merge',pos:v3(2574,.6,318),segs:['si_fright','si_drop','si_unload_spur']},
    si_unload_node:{id:'si_unload_node',station:'si_unload',pos:v3(2574,.6,335),segs:['si_unload_spur']},
  });
  Object.assign(STATIONS,{
    si_entry:{id:'si_entry',name:'Scareground / Fright Boarding',node:'si_entry_node',platform:v3(2528,0,241),checkpoint:'si_cp_board',arrivalYaw:Math.PI/2},
    si_unload:{id:'si_unload',name:'Scareground / Unloading Shelter',node:'si_unload_node',platform:v3(2570,0,335),checkpoint:'si_cp_unload',arrivalYaw:-Math.PI/2},
  });
  // A high skeletal shell exposes the ride while leaving head/camera room inside.
  for(const z of [282,291,300]){b.box(2533,4,z,.35,7,1,'plaster2');b.box(2547,4,z,.35,7,1,'plaster2');b.box(2540,11,z,7.4,.4,1,'plank');}
  label(2545,5.5,265,'COVERED FRIGHT / EXPOSED DROP');
  for(const [x,y,z]of [[2559,8,278],[2581,14,292],[2590,11,306]])b.cyl(x,y,z,.4,y+3,'iron');
  label(2528,0,237,'BOARD / CHOOSE AT FORK');label(2568,0,339,'PUBLIC FOOTPATH / CITY',Math.PI/2);
  label(2513,0,226,'SCAREGROUND');label(179.2,0,-62,'SCAREGROUND / PUBLIC ENTRANCE');
  // A readable optional rolling chute with broad catch yard and ordinary ramp back.
  b.ramp(2517,0,249,2517,-2.97,273,4,'copper');
  b.floor(2514,271,2530,278,-2.97,.5,'copper');
  b.ramp(2528,-3,275,2542,-2.97,287,4,'copper');
  b.box(2517,1.85,257,2.5,.65,3,'plank');
  level.activities.push({id:'si_baggage',name:'Baggage run',zone:'si_scareground',flag:SI_SPEED,localFavor:false,description:'Fold before the low chute, Rev downhill and follow the bend into the broad catch yard. Return by the west ramp.',reward:'Baggage delivered in one piece. The worker has stopped using lunch as a test parcel.',stages:[{pos:v3(2517,0,249),radius:1.6,form:'torso'},{pos:v3(2517,-3,273),radius:2.3,form:'torso'},{pos:v3(2528,-3,275),radius:2.3,form:'torso'},{pos:v3(2543,-3,288),radius:3,form:'torso'}]});
  for(const z of [331,334])b.box(2587,.5,z,1.1,.5,.65,'metal').hidden=true;
  // New production floor uses the existing conveyor/clutch contract as authored data.
  b.floor(2704,340,2768,348,0,2,'yard');
  b.floor(2704,352,2768,388,0,2,'yard');
  b.floor(2704,348,2718,352,0,2,'yard');
  b.floor(2738,348,2768,352,0,2,'yard');
  b.box(2736,3.5,340,32,.35,.4,'iron');b.box(2768,3,364,.4,3,24,'plaster2');
  // The shared conveyor registry owns the belt and its floor.
  b.box(2728,1.95,350,10,.65,2.15,'iron');
  for(const z of [347.7,352.3])b.box(2728,.65,z,10,.65,.2,'copper');
  b.box(2738.5,.7,350,.25,.7,2.3,'iron');
  const jig=b.box(2724,.6,365,.50,.6,1.4,'metal');jig.hidden=true;
  level.gripTargets.push({...SI_JIG_TARGET,solid:jig});
  // Square-on to the deck's south face: a diagonal approach left most of its width ending in a 0.2-1.1 m wall.
  bridge('si_loading_bridge',SI_WORKS,v3(2762,0,359.2),v3(2762,5.03,373.3),5);
  b.floor(2756,373,2767,383,5,1,'plank');
  b.floor(2758,373,2766,381,10,.6,'plank');
  // Step clear of the fan column before landing on either elevated deck.
  b.floor(2511,222,2519,230,6,.6,'plank');
  b.ramp(2515,6,228,2508,.03,243,4,'plank');
  level.updrafts.push({id:'si_extraction',pos:v3(2750,0,381),r:4,height:15,needFlag:SI_WORKS});
  label(2714,0,355,'PRODUCTION / RETURNS');label(2736,0,346,'INSIDE DRIVE CATCH');label(2728,0,369,'HAUL EAST TO STOP');label(2750,0,377,'EXTRACTION / WING');
  for(const p of [SI_RING,SI_HUMAN,SI_FOREWOMAN]){const c=b.cyl(p.x,p.y+3,p.z,.55,3,'stone');c.hidden=true;}
  cp('entry','Scareground / Public Gate',SI_ENTRY);cp('board','Scareground / Fright Boarding',v3(2528,0,241));cp('unload','Scareground / Unloading',v3(2570,0,335));
  cp('factory','Industrial Reanimation / Seat Dispatch',SI_FACTORY);cp('service','Industrial / Loading Bridge',v3(2761,5,379),0,SI_WORKS);cp('high','Industrial / Inspection Walk',v3(2762,10,376),0,SI_HIGH);cp('park_high','Scareground / Overhead Return',v3(2515,6,226),0,SI_HIGH);
  level.doors.push(
    {id:'si_in',label:'Visit Scareground',at:SI_CITY,to:SI_ENTRY,yaw:0,checkpoint:'si_cp_entry',needFlag:'rail_unlocked'},
    {id:'si_out',label:'Return to Financial Crypt',at:v3(2511,0,225),to:v3(177.5,0,-58.5),yaw:Math.PI/2,checkpoint:'cp_crypt'},
    {id:'si_old_factory_in',label:'Enter the new production floor',at:v3(638,0,4.5),to:SI_FACTORY,yaw:Math.PI/2,checkpoint:'si_cp_factory',needFlag:'rail_unlocked'},
    {id:'si_old_factory_out',label:'Return to the fitting floor',at:v3(2708,0,356),to:v3(638,0,4.5),yaw:0,checkpoint:'cp_industrial'},
    {id:'si_public_factory',label:'Visit seat dispatch',at:v3(2593,0,338),to:SI_FACTORY,yaw:Math.PI/2,checkpoint:'si_cp_factory'},
    {id:'si_public_park',label:'Return to public unloading',at:v3(2712,0,364),to:v3(2590,0,338),yaw:-Math.PI/2,checkpoint:'si_cp_unload'},
    {id:'si_service_park',label:'Use the restored dispatch corridor',at:v3(2587,0,324),to:v3(2761,5,379),yaw:-Math.PI/2,checkpoint:'si_cp_service',needFlag:SI_WORKS},
    {id:'si_service_factory',label:'Use the restored park corridor',at:v3(2763,5,380),to:v3(2586,0,324),yaw:Math.PI,checkpoint:'si_cp_unload',needFlag:SI_WORKS},
    {id:'si_high_park',label:'Take the overhead passage to the park entrance',at:v3(2763,10,377),to:v3(2515,6,226),yaw:0,checkpoint:'si_cp_park_high',needFlag:SI_HIGH},
    {id:'si_high_factory',label:'Return along the overhead passage',at:v3(2516,6,226),to:v3(2762,10,376),yaw:0,checkpoint:'si_cp_high',needFlag:SI_HIGH},
  );
  for(const [id,pos]of [['chute',v3(2528,-2.3,275)],['house',v3(2542,-2.3,291)],['high',v3(2762,10.8,375)]]as const)level.collectibles.push({id:'si_frag_'+id,type:'fragment',pos,zone:id==='high'?'si_factory':'si_scareground',optional:true});
  level.collectibles.push({id:'si_funny_inspection',type:'funny',pos:v3(2764,10.8,378),zone:'si_factory',optional:true});
  level.colliders.push(...b.cols);level.props.push(...b.props);
}
