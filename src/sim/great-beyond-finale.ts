import { arenaAt, BIG_FINISH } from './dead-end-region-origin';
import {Builder,type Level} from './level';
import type {Game} from './game';
import type {GbConsider} from './great-beyond';
import type {GripTarget} from './grip';
import type {DoorDef} from './expansion-types';
import {BONES} from '../data/defs';
import {v3,type V3} from './math';
import { appendMoonCasino, MOON_CASINO_ARRIVAL, MOON_CASINO_TRANSFER } from './moon-casino';
import {POKE_CONTACT} from './strike-motor';
import {noteCombatContact} from './combat-feedback';
import {clearThrustPath,type AimTarget} from './combat';

export const GB_READY='gb_final_ready',GB_STARTED='gb_encounter_started';
export const GB_ANCHOR='gb_anchor_broken',GB_MANTLE='gb_mantle_drawn',GB_TETHER='gb_tether_released';
export const GB_DEFEATED='gb_antagonist_defeated',GB_CLAIM='gb_skull_claimed',GB_RECONCILED='gb_reconciled',GB_CREDITS='gb_credits_seen';
export const GB_APPROACH=v3(2193,0,411),GB_START=v3(2215,0,414),GB_BOSS=v3(2230,0,397);
export const GB_ANCHOR_POS=v3(2230,0,414),GB_HEART_POS=v3(2246,8,391),GB_WEAK=v3(2230,5,401),GB_SKULL=v3(2230,4,401);
export const GB_FRIENDS=v3(2238,4,409),GB_HOME=arenaAt(0,0,12),GB_HOME_MARK=arenaAt(3,0,13);
export const GB_MANTLE_GRIP:GripTarget={id:'gb_mantle_handle',label:'Take the guard hauling handles',start:v3(2212,6,383),axis:v3(0,0,1),length:3,flag:GB_MANTLE,reward:'Guard drawn aside. The eastern Wing draft now reaches the pink tether.'};
export const GB_FINALE_STRIKE_RADIUS = 2.35;
const GB_GUARD_ENTRY = v3(2213,0,402);
const GB_GUARD_LANDING = v3(2213,6.03,388);
const GB_DRAFT = v3(2244,0,399);
const GB_DRAFT_APRON = v3(2244,.06,403.2);
export const GB_CLASP_APPROACH = v3(2230,4,403.15);
export interface GbRouteStep {
  label: string;
  target: V3;
  objective: string;
  strikes: readonly V3[];
}
export const GB_FINALE_ROUTE: readonly GbRouteStep[] = [
  {
    label:'Anchor / Rev', target:GB_ANCHOR_POS,
    objective:'Take the center run, fold and Rev into the striped spool. Use either side apron when the red ring covers your line.',
    strikes:[v3(2230,.06,420),v3(2235,.06,415),v3(2224,.55,413.8)],
  },
  {
    label:'Guard / Grip', target:v3(GB_MANTLE_GRIP.start.x, GB_MANTLE_GRIP.start.y + 1.15, GB_MANTLE_GRIP.start.z),
    objective:'Follow the west plates up the released bridge. Take the guard handles from the bridge side and pull back toward the landing. You can release and step onto the side of the landing.',
    strikes:[v3(2213,.06,405),v3(2216.15,6,384.6),v3(2210.4,6,386.2)],
  },
  {
    label:'Tether / Heart On', target:GB_HEART_POS,
    objective:'Return down the bridge and take the east plates to the bellows. Jump and hold Wing in the draft, then land on the upper gallery and call the tether with Heart On.',
    strikes:[GB_DRAFT_APRON,v3(2240,.06,402),v3(2249,8,390)],
  },
  {
    label:'Clasp / Poke', target:GB_WEAK,
    objective:'Take the short ramp down to the front ledge. Approach the clasp from its marked floor plate, face it and use Poke.',
    strikes:[v3(2234,4,397.1),v3(2227,4,404),v3(2236,4,403.4)],
  },
];
export interface GbFight {
  active:boolean;
  clock:number;
  warning:number;
  impact:number;
  target:V3;
  phase:number;
  strikeIndex:number;
}
export function gbFinaleNext(game:Game): GbRouteStep | null {
  return gbFight(game).active && !game.flags.has(GB_DEFEATED) ? GB_FINALE_ROUTE[phase(game)] : null;
}
const HOME_RETURN:DoorDef={id:'gb_end_return',label:'Return to the Great Beyond',at:GB_HOME_MARK,to:GB_FRIENDS,yaw:Math.PI,checkpoint:'gb_cp_resolution',needFlag:GB_RECONCILED};
const states=new WeakMap<Game,GbFight>();
export function gbFight(game:Game):GbFight {
  let state=states.get(game);if(!state){state={active:false,clock:0,warning:0,impact:0,target:v3(),phase:0,strikeIndex:0};states.set(game,state);}return state;
}
function allCore(game:Game){return Object.values(BONES).filter(b=>b.core&&b.id!=='skull').every(b=>game.bones.has(b.id));}
export function gbReady(game:Game){return allCore(game)&&['sword','wing','kissmark'].every(id=>game.bones.has(id))&&['francis','bat','lilith'].every(id=>game.defeated.has(id))&&game.flags.has('gb_upper_reached');}
function near(game:Game,p:V3,r:number){return Math.hypot(game.player.pos.x-p.x,game.player.pos.z-p.z)<r&&Math.abs(game.player.pos.y-game.player.r-p.y)<1.25;}
function phase(game:Game){return game.flags.has(GB_TETHER)?3:game.flags.has(GB_MANTLE)?2:game.flags.has(GB_ANCHOR)?1:0;}
function resetThreat(state:GbFight, next:number){
  state.phase=next;state.clock=0;state.warning=0;state.impact=0;state.strikeIndex=0;
}
export function gbFinaleClaspTarget(game:Game): AimTarget | null {
  const p=game.player;
  if (!gbFight(game).active || !game.flags.has(GB_TETHER) || game.flags.has(GB_DEFEATED)
    || Math.hypot(p.pos.x-GB_WEAK.x,p.pos.z-GB_WEAK.z)>3.5
    || Math.abs(p.pos.y-p.r-GB_CLASP_APPROACH.y)>1.25) return null;
  return {pos:GB_WEAK};
}

/** This same predicate can reserve Poke when a contextual alternate is about to start. */
export function gbFinalePokeReceiver(game:Game, origin:V3, yaw:number): boolean {
  const target=gbFinaleClaspTarget(game);
  if (!target) return false;
  const dx=target.pos.x-origin.x, dy=target.pos.y-origin.y, dz=target.pos.z-origin.z;
  const sx=Math.sin(yaw), sz=Math.cos(yaw);
  return dx*sx+dz*sz>0
    && Math.hypot(dx-sx*POKE_CONTACT.forward,dy,dz-sz*POKE_CONTACT.forward)<POKE_CONTACT.radius+.35
    && clearThrustPath(game.cols,origin,target.pos);
}
function sync(game:Game){
  // This own late door has no opening-act prompt. Its own view appears with the same outcome.
  const home=game.level.doors.findIndex(d=>d.id===HOME_RETURN.id);
  if(game.flags.has(GB_RECONCILED)){if(home<0)game.level.doors.push({...HOME_RETURN});}
  else if(home>=0)game.level.doors.splice(home,1);
  for(const w of game.level.rootWalks)if(w.flag.startsWith('gb_'))w.col.on=game.flags.has(w.flag);
  for(const c of game.level.colliders){
    if(c.id==='gb_anchor_solid')c.on=!game.flags.has(GB_ANCHOR);
    if(c.id==='gb_boss_body')c.on=!game.flags.has(GB_DEFEATED);
    if(c.id==='gb_guard_solid')c.on=!game.flags.has(GB_MANTLE);
    if(c.id==='gb_home_chair_solid')c.on=game.flags.has(GB_RECONCILED);
    if(c.id.startsWith('gb_friend_end_'))c.on=game.flags.has(GB_DEFEATED);
    if(c.id.startsWith('gb_friend_home_'))c.on=game.flags.has(GB_RECONCILED);
  }
}
function earn(game:Game,flag:string,message:string,at:V3){
  if(game.flags.has(flag))return;
  game.flags.add(flag);sync(game);game.save();game.toast(message);
  game.sfx('unlock',at.x,at.y,at.z);game.fx('bonehit',at.x,at.y+1,at.z);
  if(flag===GB_ANCHOR||flag===GB_DEFEATED)noteCombatContact(game,'hit',flag===GB_ANCHOR?'ram':'poke',.4);
  else game.emit({t:'rumble',a:.4});
  resetThreat(gbFight(game),phase(game));
}
export function gbFinaleRestore(game:Game,reset=false){
  if(reset)states.delete(game);
  if(gbReady(game))game.flags.add(GB_READY);else game.flags.delete(GB_READY);
  // Defeat proves the physical phases. Claim is a separate atomic reward transaction.
  if(game.flags.has(GB_DEFEATED)){game.flags.add(GB_ANCHOR);game.flags.add(GB_MANTLE);game.flags.add(GB_TETHER);}
  if(game.flags.has(GB_DEFEATED)&&game.flags.has(GB_CLAIM)&&allCore(game))game.bones.add('skull');
  sync(game);
}
export function gbFinaleObjective(game:Game):string|null {
  const local=game.player.pos.x>=2170&&game.player.pos.x<=2380&&game.player.pos.z>=340&&game.player.pos.z<=460;
  if(!local){if(game.flags.has(GB_RECONCILED)&&Math.hypot(game.player.pos.x-GB_HOME.x,game.player.pos.z-GB_HOME.z)<20)return 'Back at The Big Finish, complete and free to leave. The chair beside the arrival returns to the observatory; gather with your friends to replay the credits.';return null;}
  if(game.flags.has(GB_RECONCILED))return 'The skull is yours and the argument is over. Gather with your friends for credits or take the chair home. Every previous regional route remains available.';
  if(game.flags.has(GB_CLAIM))return 'Your skull is back. Speak with your gathered friends on the broad east terrace; the conversation can be resumed after a reload.';
  if(game.flags.has(GB_DEFEATED))return 'The figure is caught in the guard. Your skull lies on the front ledge. Recover it yourself; your other original bones must be present.';
  if(!gbFight(game).active)return 'The figure holding your skull waits beyond the approach. Confront them at the near bollard. The chair behind you goes back to the lunar casino.';
  return GB_FINALE_ROUTE[phase(game)].objective;
}
function credits(game:Game){
  game.say([{who:'Bon3D/R',text:'An independent Bon3D/R production.'},{who:'The cast',text:'Francis. Nose Fur Alpha 2. Lilith. The people who kept their doors open while you found your way back.'},{who:'The end of this argument',text:'Your skull is back where it belongs. The world remains open, including every unfinished local task and route.'},{who:'Thank you for playing',text:'Continue returns to free exploration. These credits can be replayed with your friends.'}],()=>{game.flags.add(GB_CREDITS);game.save();game.toast('Credits closed. Free exploration continues.');});
}
function endingMenu(game:Game){game.choice={title:'Back together',options:['Replay the credits','Keep exploring'],i:0,cool:.25,onPick:i=>{if(i===0)credits(game);}};game.mode='choice';}
function reconcile(game:Game){
  if(!game.flags.has(GB_DEFEATED)||!game.flags.has(GB_CLAIM)||!game.bones.has('skull'))return;
  if(game.flags.has(GB_RECONCILED)){endingMenu(game);return;}
  game.say([{who:'You',text:'Right. First: give me a moment. I have had several excellent insults stuck in my ribs.'},{who:'Francis',text:'You can tell me on the ride home. Slowly. I have been saving my questions.'},{who:'Nose Fur Alpha 2',text:'Start with why you kept jumping off things without looking. Actually, keep doing that. It was funny.'},{who:'Lilith',text:'You came back before you could explain yourself. That counts. We can argue about the rest tomorrow.'},{who:'You',text:'Tomorrow sounds good. Tonight I want a chair, a drink, and to stop introducing myself pelvis first.'}],()=>{game.flags.add(GB_RECONCILED);sync(game);game.save();credits(game);});
}
export function gbFinaleInteract(game:Game,consider:GbConsider){
  if(near(game,v3(2120,20,295),3))consider(v3(2120,20,295),1.8,'Read the appointment notice','read',()=>game.say([{who:'Appointment deck',text:gbReady(game)?'All your original body except the skull is here. Francis, Nose Fur Alpha 2 and Lilith know the way. The far chair is ready. Change at the lunar casino for the appointment deck.':'The far chair requires your original body through arms, your sword, Wing and Heart, your three recovered friends, and this observatory upper return. There is no fragment price. Complete missing routes and return.'}]));
  if(near(game,GB_START,3.2)&&!game.flags.has(GB_DEFEATED))consider(GB_START,2.6,gbFight(game).active?'Read the anchor markings':'Confront the figure holding your skull','talk',()=>{
    if(gbFight(game).active){game.say([{who:'Anchor markings',text:gbFinaleObjective(game)!}]);return;}
    if(!gbReady(game)){game.toast('Finish the observatory route and recover your other body parts and friends first.');return;}
    game.flags.add(GB_STARTED);game.save();game.say([{who:'The figure',text:'I took you apart. You were supposed to stay that way.'},{who:'The figure',text:'Still no answer? Good. I remember enough of those.'},{who:'Anchor markings',text:'The striped spool holds the west bridge. A rolling body can hit it through the low opening. The red ring marks the next blow. The blows rotate between deck plates, and the rails leave space to go around.'}],()=>{const s=gbFight(game);s.active=true;resetThreat(s,phase(game));});
  });
  if(game.flags.has(GB_DEFEATED)&&!game.flags.has(GB_CLAIM)&&near(game,GB_SKULL,3))consider(GB_SKULL,2.2,'Recover your skull','bone',()=>{
    if(!allCore(game)){game.toast('Your skull is the last original bone. Recover the rest of your body before taking it.');return;}
    game.flags.add(GB_CLAIM);game.checkpointId='gb_cp_resolution';
    if(!game.acquireBone('skull',()=>reconcile(game)))game.save();
    if(game.card)game.card.title='Your skull, at last';
  });
  if(game.flags.has(GB_CLAIM)&&near(game,GB_FRIENDS,3.5))consider(GB_FRIENDS,2.8,game.flags.has(GB_RECONCILED)?'Gather with friends / credits':'Speak with your gathered friends','talk',()=>reconcile(game));
  if(game.flags.has(GB_RECONCILED)&&near(game,arenaAt(-2,0,13),3.4))consider(arenaAt(-2,0,13),2.5,'Gather with friends / credits','talk',()=>endingMenu(game));
}
export function gbFinaleHeart(game:Game):boolean {
  if(!near(game,GB_HEART_POS,3))return false;
  if(!gbFight(game).active||!game.flags.has(GB_MANTLE)){game.toast('Draw the guard back from the west handholds first.');return true;}
  earn(game,GB_TETHER,'Tether released. The short ramp and front ledge are solid. Poke the exposed clasp.',GB_HEART_POS);return true;
}
export function gbFinaleStep(game:Game,dt:number){
  const s=gbFight(game),p=game.player;
  if(gbReady(game)&&!game.flags.has(GB_READY)){game.flags.add(GB_READY);game.save();}
  if(game.mode!=='play'||game.deadT>0)return;
  if(game.flags.has(GB_DEFEATED)){s.active=false;return;}
  const inside=p.pos.x>=2205&&p.pos.x<=2256&&p.pos.z>=377&&p.pos.z<=427;
  if(!inside){s.active=false;resetThreat(s,phase(game));return;}
  if(!s.active)return;
  if(!game.flags.has(GB_ANCHOR)&&p.isRamming()&&near(game,GB_ANCHOR_POS,1.65)
    &&clearThrustPath(game.cols,p.pos,v3(GB_ANCHOR_POS.x,p.pos.y,GB_ANCHOR_POS.z),'gb_anchor_solid')){
    earn(game,GB_ANCHOR,'Anchor broken. The west bridge drops to the high guard handholds.',GB_ANCHOR_POS);
  }
  const now=phase(game);
  if(now!==s.phase){resetThreat(s,now);sync(game);}
  const contact=p.strikeContact();
  if(contact?.kind==='poke'&&!p.thrustHit.has('gb_final_clasp')){
    if(gbFinalePokeReceiver(game,contact.origin,contact.yaw)){
      p.thrustHit.add('gb_final_clasp');
      game.checkpointId='gb_cp_resolution';p.health=p.maxHealth;s.active=false;
      earn(game,GB_DEFEATED,'The guard catches the figure. Your skull drops onto the front ledge.',GB_SKULL);
      return;
    }
  }
  s.impact=Math.max(0,s.impact-dt);
  if(s.warning>0){
    s.warning-=dt;
    if(s.warning<=0){
      s.impact=.3;
      const {x,y,z}=s.target;
      game.sfx('slam',x,y,z);game.fx('dust',x,y,z);game.emit({t:'rumble',a:.3});
      if(Math.hypot(p.pos.x-x,p.pos.z-z)<GB_FINALE_STRIKE_RADIUS&&Math.abs(p.pos.y-p.r-y)<2)game.hurtPlayer(GB_BOSS.x,GB_BOSS.z,6);
    }
  } else {
    s.clock+=dt;
    if(s.clock>2.7){
      const {strikes}=GB_FINALE_ROUTE[s.phase];
      s.target=strikes[s.strikeIndex];
      s.strikeIndex=(s.strikeIndex+1)%strikes.length;
      s.clock=0;s.warning=1.35;
      game.sfx('charge',s.target.x,s.target.y,s.target.z);
    }
  }
}
export function appendGbFinale(level:Level){
  const b=new Builder();
  const bridge=(id:string,flag:string,a:V3,z:V3,w:number)=>{const c=b.ramp(a.x,a.y,a.z,z.x,z.y,z.z,w,'metal',.6);c.id=id;c.hidden=true;c.on=false;level.rootWalks.push({flag,col:c});};
  const floor=(id:string,flag:string,x0:number,z0:number,x1:number,z1:number,y:number,thick=.8,mat='stone')=>{const c=b.floor(x0,z0,x1,z1,y,thick,mat);c.id=id;c.hidden=true;c.on=false;level.rootWalks.push({flag,col:c});};
  b.cyl(2193,0,411,9,4,'stone');b.ramp(2199,0,411,2211,0,413,6,'stone');b.cyl(2230,0,402,24,5,'stone');
  b.prop('gb_island_base',2230,-5,402,0,22);b.prop('gb_island_base',2193,-4,411,0,8);
  const anchor=b.cyl(2230,1.1,414,.7,1.1,'metal','gb_anchor_solid');anchor.hidden=true;
  b.box(2230,2.2,414,2.4,1,1.2,'stone');
  for(const x of [2227.6,2232.4])b.box(x,1.1,414,.35,1.1,1.3,'stone');
  b.cyl(2230,6.8,397,1.5,6.8,'stone','gb_boss_body').hidden=true;
  b.box(2230,3,400,3,2,.2,'metal',0,'gb_guard_solid').hidden=true;
  const homeChair=b.box(GB_HOME_MARK.x+1.2,.7,GB_HOME_MARK.z,.7,.7,.6,'metal',0,'gb_home_chair_solid');homeChair.hidden=true;homeChair.on=false;
  bridge('gb_west_bridge',GB_ANCHOR,GB_GUARD_ENTRY,GB_GUARD_LANDING,4.5);
  b.floor(2206,378,2220,388,6,1,'stone');
  const mantle=b.box(2212,6.38,383,.62,.38,.22,'metal');mantle.hidden=true;mantle.noCam=true;
  level.gripTargets.push({...GB_MANTLE_GRIP,solid:mantle});
  level.updrafts.push({id:'gb_final_draft',pos:GB_DRAFT,r:3.6,height:13,needFlag:GB_MANTLE});
  b.prop('gb_bellows',GB_DRAFT.x,GB_DRAFT.y,GB_DRAFT.z,0,2);b.cyl(2247,8,390,6,1,'stone');
  // Shallow deck plating leads from the arrival to the two ways around the ram lane.
  const plate=(x0:number,z0:number,x1:number,z1:number,y=.06,thick=.15)=>b.floor(x0,z0,x1,z1,y,thick,'metal');
  plate(2228.4,416.1,2231.6,423);
  b.ramp(2224.8,0,422,2224.8,.55,419,3.2,'stone');
  plate(2223.2,413,2226.4,419,.55,.63);
  b.ramp(2224.8,.55,413,2224.8,0,410,3.2,'stone');
  plate(2234.5,408,2237.5,420);
  plate(2211.5,402.4,2214.5,409);
  plate(2213.7,407.6,2225,410.6);
  plate(2236.2,404.5,2244.8,407.1);
  plate(2242.2,399.9,2245.8,404.5);
  // Landing wings leave through-space on both sides of the guard runners.
  plate(2207,382,2210.8,387.5,6.06);
  plate(2214.6,382,2219,387.5,6.06);
  plate(2245,390.2,2249.7,393.25,8.06);
  bridge('gb_front_ramp',GB_TETHER,v3(2243,8,389),v3(2234,4.03,395),3.8);
  floor('gb_front_ledge',GB_TETHER,2224,395,2237,406,4);
  floor('gb_clasp_plate',GB_TETHER,GB_CLASP_APPROACH.x-1.35,GB_CLASP_APPROACH.z-1.3,
    GB_CLASP_APPROACH.x+1.35,GB_CLASP_APPROACH.z+1.3,GB_CLASP_APPROACH.y+.06,.15,'metal');
  floor('gb_resolution_terrace',GB_TETHER,2230,400,2246,416,4);
  for(const [i,x]of [2234,2238,2242].entries()){const c=b.cyl(x,6,413,.6,2,'stone','gb_friend_end_'+i);c.hidden=true;c.on=false;}
  for(const [i,z]of [10,13,16].entries()){const c=b.cyl(BIG_FINISH.x-4,2,BIG_FINISH.z+z,.55,2,'stone','gb_friend_home_'+i);c.hidden=true;c.on=false;}
  const label=(p:V3,text:string,yaw=0)=>b.prop('shopsign',p.x,p.y+1.7,p.z,yaw,.75,{text});
  label(v3(2123,20,296),'MOON CASINO / TRANSFER',Math.PI);label(v3(2191,0,409),'CASINO / RETURN');
  label(v3(2227.7,0,418),'ANCHOR / FOLD AND REV',Math.PI);
  label(v3(2216.2,0,404.8),'WEST BRIDGE / GUARD',Math.PI);
  label(v3(2216,6,385),'GUARD / PULL');
  label(v3(2240.8,0,402.4),'BELLOWS / WING',Math.PI);
  label(v3(2249,8,392),'TETHER / HEART ON',Math.PI);
  appendMoonCasino(level, {pos:v3(2118,20,298),yaw:Math.PI,checkpoint:'gb_cp_upper'});
  const moon = MOON_CASINO_ARRIVAL, desk = MOON_CASINO_TRANSFER;
  level.doors.push(
    {id:'gb_final_in',label:'Take the far chair to the lunar casino',at:v3(2122,20,296),to:moon.pos,yaw:moon.yaw,checkpoint:moon.checkpoint,needFlag:GB_READY,hint:'Bring the rest of your original body, sword, Wing, Heart and recovered friends; earn the observatory upper landing first.'},
    {id:'moon_appointment_in',label:'Take the house chair to the appointment deck',at:desk.at,to:GB_APPROACH,yaw:Math.PI/2,checkpoint:'gb_cp_approach',needFlag:GB_READY},
    {id:'gb_final_out',label:'Return to the casino house desk',at:v3(2189,0,411),to:desk.arrival,yaw:Math.PI,checkpoint:desk.checkpoint},
    {id:'gb_end_home',label:'Return together to The Big Finish',at:v3(2243,4,409),to:GB_HOME,yaw:Math.PI,checkpoint:'cp_spawn',needFlag:GB_RECONCILED,hint:'Recover your skull and speak with your gathered friends first.'},
  );
  level.checkpoints.push({id:'gb_cp_approach',name:'Great Beyond / Appointment Approach',pos:GB_APPROACH,yaw:Math.PI/2,needFlag:GB_READY},{id:'gb_cp_resolution',name:'Great Beyond / Friends Terrace',pos:GB_FRIENDS,yaw:Math.PI,needFlag:GB_DEFEATED});
  for(const c of b.cols)if(!c.id.startsWith('gb_'))c.id='gb_final_'+c.id;
  level.colliders.push(...b.cols);level.props.push(...b.props);
}
