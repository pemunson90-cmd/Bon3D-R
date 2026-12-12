import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';
import { STATIONS } from './rail';

const PREFIX='civic_central_concourse_';
export const CENTRAL_CLERK={id:PREFIX+'clerk',kind:'ghost',name:'Central clerk',pos:v3(145.86,0,-65.28),yaw:0} as const;
export const CENTRAL_HALL={
  counter:v3(145.89,0,-63.51),
  notice:v3(147.91,0,-63.52),
  waiting:v3(146.9,0,-61.67),
  view:v3(152.5,1.34,-65.38),
  board:v3(148.06,2.23,-65.72),
  platform:STATIONS.central.platform,
  bench:[v3(145.92,.48,-61.13),v3(148.53,.48,-61.13)],
} as const;

const installed=new WeakSet<Level>();
const pinned=new WeakSet<Game>();
type Consider=(p:V3,range:number,label:string,kind:string,act:()=>void)=>void;
type ClearLine=(a:V3,b:V3)=>boolean;

export function centralConcourseState(game:Game) {
  if(!installed.has(game.level)) return null;
  const open=game.flags.has('rail_unlocked'), crypt=open&&game.flags.has('civic_permit');
  const cart=!open?'held':game.cart.riding?'moving':game.cart.at==='central'?'here':'away';
  return {open,crypt,cart,posted:pinned.has(game)} as const;
}

export function resetCentralConcourse(game:Game) { pinned.delete(game); }

export function centralConcourseInteract(game:Game,consider:Consider,clear:ClearLine) {
  const state=centralConcourseState(game);
  if(!state||!game.player.grounded) return;
  const player=game.player;
  const offer=(p:V3,label:string,kind:string,act:()=>void,range=1.66)=>{
    if(Math.abs(player.pos.y-player.r-p.y)<.67&&Math.hypot(player.pos.x-p.x,player.pos.z-p.z)<range
      &&clear(player.pos,v3(p.x,p.y+.7,p.z))) consider(p,range,label,kind,act);
  };
  const departure=()=>!state.open
    ? 'Rail service is held. The city doors and porter walk stay open.'
    : state.crypt ? 'Dead End and Financial Crypt are both cleared from the original platform.'
      : 'The Dead End car can run. Financial Crypt still needs the two orders at Mabel’s window.';
  const cart=()=>state.cart==='here'?'The car is beside the platform now.'
    :state.cart==='moving'?'The car is travelling on the line.'
      :state.cart==='away'?'The car is elsewhere. This is a service board, so it gives no arrival minute.'
        :'No departures are called.';
  offer(CENTRAL_HALL.counter,'Ask the Central clerk','talk',()=>game.say([
    {who:CENTRAL_CLERK.name,text:departure()},
    {who:CENTRAL_CLERK.name,text:'The straight doors lead to boarding. The outside porter grade reaches the platform from the east. Put up the service slip if the bench asks which car can run.'},
  ]));
  offer(CENTRAL_HALL.notice,state.posted?'Read the service slip':'Post the current service slip','read',()=>{
    if(!state.posted){
      pinned.add(game);
      game.sfx('lever',CENTRAL_HALL.board.x,CENTRAL_HALL.board.y,CENTRAL_HALL.board.z);
    }
    game.say([{who:'Central service slip',text:departure()},{who:'Central service slip',text:cart()}]);
  });
  offer(CENTRAL_HALL.waiting,'Speak to the waiting passengers','talk',()=>game.say([
    {who:'Passenger with a blanket',text:!state.posted
      ? 'He keeps standing up when someone says Crypt. Would you put up the service slip? The blank holder tells us nothing.'
      :state.crypt?'That answers him. Both ways are good. I can finish folding this before I go out.'
        :state.open?'Dead End only. At least he has stopped putting his coat on every time the doors open.'
          :'Held. I can make a proper cushion of this instead of balancing it on my knees.'},
    {who:'Passenger with a hand case',text:state.posted?cart():'I’m keeping my place here until somebody calls the route.'},
  ]));
  offer(CENTRAL_HALL.view,'Read the city-roof key','read',()=>game.say([
    {who:'Central viewing bay',text:'The copper hoods to the north mark Receiving. The larger roof beyond the canal belongs to Financial Crypt. The office and its orders are across the street, toward the main doors.'},
    {who:'Central viewing bay',text:'Look south for the car through the platform opening. To board, go down the short gallery grade and take the marked aisle.'},
  ]));
}

export function appendCentralConcourse(level:Level,b:Builder) {
  if(installed.has(level)) return;
  const floor=(id:string,x0:number,z0:number,x1:number,z1:number,y:number,thick:number,mat:string)=>{
    b.floor(x0,z0,x1,z1,y,thick,mat).id=PREFIX+id;
  };
  const box=(id:string,x:number,y:number,z:number,hx:number,hy:number,hz:number,mat:string)=>
    b.box(x,y,z,hx,hy,hz,mat,0,PREFIX+id);
  const ramp=(id:string,a:V3,end:V3,width:number,mat:string,thick:number)=>{
    b.ramp(a.x,a.y,a.z,end.x,end.y,end.z,width,mat,thick).id=PREFIX+id;
  };
  const sign=(x:number,y:number,z:number,yaw:number,text:string,s=.67)=>{
    b.prop('shopsign',x,y,z,yaw,s,{text});
  };

  // The hall occupies the road side of Central. The existing platform ramp begins at z -60.8.
  floor('waiting_tile',139.52,-66.55,154.29,-60.79,.016,.13,'cobble');
  floor('passenger_aisle',139.66,-66.67,143.56,-60.779,.038,.07,'stone');
  floor('office_side_threshold',146.97,-66.73,149.71,-64.32,.032,.065,'stone');
  floor('roof_bay',150.63,-66.44,154.25,-64.08,1.34,.34,'plank');
  ramp('view_grade',v3(152.44,.018,-61.08),v3(152.44,1.34,-64.13),3.14,'plank',.29);
  for (const x of [150.94,153.94])
    ramp('view_grade_rail_'+x,v3(x,1.31,-62.06),v3(x,2.22,-64.15),.13,'iron',.83);
  box('east_bay_rail',154.09,1.76,-65.25,.103,.42,1.20,'iron');
  box('roof_key_plinth',152.59,1.48,-66.145,.38,.14,.176,'wood');
  box('north_bay_rail',152.43,1.78,-66.48,1.77,.44,.103,'iron');
  box('west_bay_rail',150.74,1.78,-65.30,.11,.44,1.14,'iron');

  // Rail-side furniture stops north of z -60.7. This open porter grade joins the existing platform's east edge.
  ramp('porter_grade',v3(149.92,.016,-57.84),v3(146.03,.48,-57.84),2.46,'plank',.37);
  floor('porter_platform_join',145.44,-59.055,146.09,-56.61,.48,.42,'plank');
  floor('porter_nib',149.88,-59.032,152.56,-56.80,.019,.058,'cobble');

  // Three public openings, with iron lintels and a clerestory perpendicular to the old canopy.
  box('west_wall',139.54,2.72,-63.68,.14,2.72,2.88,'brick');
  box('north_middle',145.22,2.6,-66.52,1.66,2.6,.18,'brick');
  box('north_east_sill',152.4,.72,-66.52,1.86,.72,.17,'brick');
  box('north_east_head',152.4,4.16,-66.52,1.86,.63,.17,'brick');
  box('north_east_jamb',150.15,2.60,-66.52,.38,2.60,.17,'brick');
  box('north_door_head',141.59,4.25,-66.52,2.09,.94,.21,'stone');
  box('north_waiting_door_head',148.32,4.25,-66.52,1.44,.94,.21,'stone');
  box('south_lintel',141.59,4.18,-60.84,2.05,.79,.19,'stone');
  box('south_waiting_sill',149.03,.57,-60.84,5.24,.57,.15,'brick');
  box('south_waiting_cap',149.03,4.14,-60.84,5.24,.73,.15,'brick');
  box('east_sill',154.27,.75,-65.58,.15,.75,.94,'brick');
  box('east_door_head',154.27,4.25,-63.62,.19,.81,2.9,'stone');
  for(const z of [-66.46,-60.89]) box('east_corner_'+z,154.19,2.64,z,.23,2.64,.22,'stone');
  for(const x of [143.87,149.87,154.12]) box('south_window_pier_'+x,x,2.62,-60.84,.17,2.62,.21,'stone');
  for(const x of [150.88,152.51,153.98]) box('north_bay_mullion_'+x,x,2.57,-66.5,.064,1.13,.10,'iron');
  for(const x of [145.65,147.3,148.42,151.09,152.65]) box('south_grille_'+x,x,1.91,-60.84,.063,.81,.07,'iron');
  floor('roof_platform_lip',139.29,-66.84,154.52,-60.70,5.35,.38,'iron');
  floor('roof_monitor',144.5,-65.67,152.55,-62.58,6.32,.27,'copper');
  box('roof_monitor_south',148.52,5.69,-62.75,4.03,.44,.15,'plaster2');
  for(const x of [144.58,147.27,149.91,152.49])
    box('roof_riser_'+x,x,5.71,-64.08,.13,.45,1.45,'iron');

  box('clerk_counter',145.93,.56,-64.37,1.05,.56,.46,'plank');
  box('service_clip_counter',148.05,.54,-64.51,.67,.54,.42,'plank');
  for(const [i,bay] of CENTRAL_HALL.bench.entries()) {
    box('waiting_bench_'+i,bay.x,.24,bay.z,1.08,.24,.27,'plank');
  }
  b.cyl(CENTRAL_CLERK.pos.x,1.75,CENTRAL_CLERK.pos.z,.42,1.75,'stone',PREFIX+'clerk_body').hidden=true;
  level.npcs.push(CENTRAL_CLERK);
  sign(141.6,3.73,-66.7,Math.PI,'LAST STOP CENTRAL',.96);
  sign(141.6,3.47,-61.07,Math.PI,'BOARDING / STRAIGHT ON');
  sign(154.68,2.28,-62.02,Math.PI/2,'PORTER / PLATFORM');
  sign(152.54,2.47,-66.31,0,'RECEIVING ROOFS');
  sign(148.06,3.17,-65.88,0,'PUBLIC TIMETABLE');
  installed.add(level);
}
