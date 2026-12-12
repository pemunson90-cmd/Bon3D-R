import {Builder,type Level} from './level';
import type {Game} from './game';
import type {GripTarget} from './grip';
import {v3,type V3} from './math';
import { makeTerrain } from './colliders';
import { createTerrain, terrainFace } from './terrain';
import {appendGbFinale,gbFinaleObjective,gbFinaleInteract,gbFinaleHeart,gbFinaleStep,gbFinaleRestore} from './great-beyond-finale';

export const GB_CITY=v3(154,0,-60.5),GB_ENTRY=v3(2015,0,230);
export const GB_HAUL='gb_counterweight_seated',GB_ALIGNED='gb_observatory_aligned',GB_UPPER='gb_upper_reached';
export const GB_CANTEEN='gb_canteen_vented';
export const GB_LENS=v3(2086,11,278),GB_FLOAT=v3(2111,11,292),GB_UPPER_PAD=v3(2118,20,298);
export const GB_PORTER=v3(2011,0,234),GB_OBSERVER=v3(2091,11,283),GB_COOK=v3(2031,-3,272);
export const GB_WEIGHT:GripTarget={id:'gb_counterweight',label:'Take the telescope counterweight handholds',start:v3(2061,5,252),axis:v3(0,0,1),length:4,flag:GB_HAUL,reward:'Counterweight seated. The viewing bridge has swung down to your landing.'};
export const GB_ROUTE=[GB_ENTRY,v3(2021,0,235),v3(2033,2,244),v3(2036,2,246),v3(2046,2,246)];
export const GB_COMPLETION_IDS=[GB_UPPER,GB_CANTEEN,'gb_funny_oven'];
export type GbConsider=(pos:V3,range:number,label:string,kind:string,fn:()=>void)=>void;

// The porter uses this trough to roll sprung-pad ballast back from the catch bowl.
// Sections run from the bowl to the launch apron. The shallow bed has walkable shoulders.
const ballastSections = [
  { x: 2042, y: -2.96, z: 268, bank: .03 },
  { x: 2042, y: -2.72, z: 264, bank: .25 },
  { x: 2043, y: -1.3, z: 260, bank: .48 },
  { x: 2045, y: .24, z: 256, bank: .48 },
  { x: 2047, y: 1.8, z: 252.5, bank: .24 },
  { x: 2048, y: 1.98, z: 250, bank: .04 },
];

const ballastRows = ballastSections.map(({ x, y, z, bank }) => [
  v3(x - 4.6, -3.08, z),
  v3(x - 2.65, y + bank, z),
  v3(x - 1.35, y, z),
  v3(x + 1.35, y, z),
  v3(x + 2.65, y + bank, z),
  v3(x + 4.6, -3.08, z),
]);

// Riveted wear strips sit on the same inner edges used to build the trough.
export const GB_BALLAST_MARKS = ballastRows.slice(1, -1).flatMap(row => row.slice(2, 4));

function ballastReturn() {
  const land = createTerrain(-3.5);
  const base = (p: V3) => v3(p.x, land.bottom, p.z);
  const quad = (a: V3, b: V3, c: V3, d: V3, mat: string) => {
    terrainFace(land, a, b, c, mat);
    terrainFace(land, a, c, d, mat);
  };
  const last = ballastRows.length - 1;
  for (let i = 0; i < last; i++) {
    const a = ballastRows[i], b = ballastRows[i + 1];
    const right = a.length - 1;
    for (let j = 0; j < right; j++) {
      quad(a[j], a[j + 1], b[j + 1], b[j], j === 2 ? 'metal' : 'stone');
    }
    quad(a[0], b[0], base(b[0]), base(a[0]), 'rock');
    quad(a[right], base(a[right]), base(b[right]), b[right], 'rock');
  }
  const first = ballastRows[0], end = ballastRows[last];
  for (let j = 0; j < first.length - 1; j++) {
    quad(first[j], base(first[j]), base(first[j + 1]), first[j + 1], 'rock');
    quad(end[j], end[j + 1], base(end[j + 1]), base(end[j]), 'rock');
  }
  return makeTerrain('gb_ballast_return', land);
}

export function gbZone(p:V3):string|null {
  if(p.x>=2000&&p.x<=2380&&p.z>=200&&p.z<=520) return p.x>=2170?'gb_final':'gb_observatory';
  return null;
}
export function gbObjective(game:Game):string|null {
  const finale=gbFinaleObjective(game);if(finale)return finale;
  if(!gbZone(game.player.pos))return null;
  if(game.flags.has(GB_UPPER))return 'The upper landing returns above the receiving terrace. The far chair serves the lunar casino. Cross its public hall for the appointment deck; the porter keeps the city chair below.';
  if(game.flags.has(GB_ALIGNED))return 'The eyecup is seated. Walk to the open air bellows, jump, hold Wing and drift onto the striped upper receiving pad. The homeward chair is there.';
  if(game.flags.has(GB_HAUL))return 'Cross the lowered viewing bridge. The pink eyecup on the telescope answers Heart On from the upper instrument deck.';
  return 'Follow the low inspection tube to the launch pad. Land on the wide counterweight deck, stand at its marked handholds and pull along the runners.';
}
function atFeet(game:Game,p:V3,range:number) {return Math.hypot(game.player.pos.x-p.x,game.player.pos.z-p.z)<range&&Math.abs(game.player.pos.y-game.player.r-p.y)<1.25;}
function outcome(game:Game,flag:string,text:string,at:V3) {
  if(game.flags.has(flag))return;
  game.flags.add(flag);for(const w of game.level.rootWalks)if(w.flag===flag)w.col.on=true;
  game.save();game.toast(text);game.sfx('unlock',at.x,at.y,at.z);game.fx('heartpop',at.x,at.y+1,at.z);
}
export function gbInteract(game:Game,consider:GbConsider) {
  gbFinaleInteract(game,consider);
  if(atFeet(game,GB_PORTER,3.4))consider(GB_PORTER,2.7,'Talk to night porter','talk',()=>game.say([
    {who:'Night porter',text:game.flags.has(GB_UPPER)?'There you are. Above the chair you arrived in. I keep telling people the return is overhead; they insist I mean heaven.':"We sight the islands before the night deliveries leave. The telescope is pointing at its own counterweight. Very accurate. Completely useless."},
    {who:'Night porter',text:'The inspector tube fits a ribcage. Beyond it, the sprung pad throws you toward the broad landing. Stand at the striped handles and pull the weight away from the bridge.'},
    {who:'Night porter',text:'Miss the landing and you fall into our receiving bowl. Follow the ballast trough back to the pad, or walk up the wide stone ramp. The city chair behind you always goes home.'},
  ]));
  if(atFeet(game,GB_OBSERVER,3.4))consider(GB_OBSERVER,2.7,'Talk to junior astronomer','talk',()=>game.say([
    {who:'Junior astronomer',text:game.flags.has(GB_ALIGNED)?'There. A whole island, right way up. I was beginning to think the universe was made of my own eyelid.':"Somebody pulled the eyecup out and left it hanging from the lens. That pink fitting is ours. Call it back with your heart; I have tried shouting."},
    {who:'Junior astronomer',text:game.flags.has(GB_UPPER)?'You have reached the upper pad. The large figure on the appointment deck has been asking for someone with no head. I told him we do not advertise by body part.':'Once the cup seats, the viewing bellows open. Spread your Wing above them and drift onto the striped pad. It is a real landing, not a star.'},
    {who:'Junior astronomer',text:'The cook below is heating soup in a cold oven. The old chimney has a solid stopper. His shortcut is under the same inspection tube you rolled through.'},
  ]));
  if(atFeet(game,GB_COOK,3.4))consider(GB_COOK,2.7,game.flags.has(GB_CANTEEN)?'Rest at the hot canteen':'Talk to canteen cook','talk',()=>{
    if(game.flags.has(GB_CANTEEN)){game.player.health=game.player.maxHealth;game.sfx('heal');}
    game.say([{who:'Canteen cook',text:game.flags.has(GB_CANTEEN)?'Steam at last. Soup hot, fingers accounted for. Sit as long as you like. The chimney will lift your Wing back to receiving.':'The oven is cold because a stone stopper fell into the chimney. I tried poking it with a spoon. You look more like a battering ram.'},
      {who:'Canteen cook',text:'The low service run bends east behind me. Fold before its lintel, then Rev through the stopper. The end has enough room to brake. The draft and a small thing the previous cook lost are on the far side.'}]);
  });
  if(atFeet(game,GB_LENS,3.8))consider(GB_LENS,2.5,game.flags.has(GB_ALIGNED)?'Inspect the working telescope':'Inspect the loose eyecup','read',()=>game.say([{who:'Telescope fitting',text:game.flags.has(GB_ALIGNED)?'The glass now sights the upper receiving pad. The bellows beside its approach are open.':'Its pink retaining cord answers Heart On. Seat the counterweight before pulling the glass back into the telescope.'}]));
}
export function gbHeart(game:Game):boolean {
  if(gbFinaleHeart(game))return true;
  if(!atFeet(game,GB_LENS,3.2))return false;
  if(!game.flags.has(GB_HAUL)){game.toast('The counterweight must seat before the lens can turn.');return true;}
  outcome(game,GB_ALIGNED,'Eyecup seated. The telescope turns toward the upper pad and opens its viewing bellows.',GB_LENS);return true;
}
export function gbRestore(game:Game,_reset=false):void {
  gbFinaleRestore(game,_reset);
  // Durable outcomes use the existing schema-1 flags. No transient motor state here.
  if(game.flags.has('broken:gb_oven_plug'))game.flags.add(GB_CANTEEN);
}
export function gbStep(game:Game,_dt:number):void {
  gbFinaleStep(game,_dt);
  if(!gbZone(game.player.pos))return;
  if(game.flags.has(GB_ALIGNED)&&game.player.grounded&&atFeet(game,GB_UPPER_PAD,5.5))outcome(game,GB_UPPER,'Upper receiving pad reached. Its chair now returns above your first arrival; both directions stay open.',GB_UPPER_PAD);
  if(game.flags.has('broken:gb_oven_plug'))outcome(game,GB_CANTEEN,'The chimney breathes again. The cook has hot soup; its Wing draft returns to receiving.',v3(2040,-3,273));
}

export function appendGreatBeyond(level:Level) {
  const b=new Builder();
  const sign=(id:string,p:V3,title:string,text:string[])=>{level.signs.push({id:'gb_'+id,pos:p,yaw:0,title,text});b.prop('sign',p.x,p.y,p.z,0,.9,{text:title});};
  const label=(p:V3,text:string,yaw=0)=>b.prop('shopsign',p.x,p.y+1.8,p.z,yaw,.72,{text});
  const cp=(id:string,name:string,p:V3,yaw=0,needFlag?:string)=>level.checkpoints.push({id:'gb_cp_'+id,name:'Great Beyond / '+name,pos:p,yaw,needFlag});
  const frag=(id:string,p:V3)=>level.collectibles.push({id:'gb_frag_'+id,type:'fragment',zone:'gb_observatory',pos:p,optional:true});
  b.prop('gb_chair',155.7,0,-60.7,Math.PI/2,.65);label(v3(155.6,0,-62.2),'GREAT BEYOND / NIGHT SIGHTING');
  level.doors.push(
    {id:'gb_in',label:'Take the night chair to the Great Beyond',at:GB_CITY,to:GB_ENTRY,yaw:0,checkpoint:'gb_cp_receiving',needCapability:'ac_grip',hint:'The observatory counterweight needs your original arms from Mourning Wood. Bring Wing and Heart as well.'},
    {id:'gb_city_out',label:'Return to Necropolis Central',at:v3(2011,0,227),to:v3(154,0,-58.5),yaw:Math.PI/2,checkpoint:'cp_central'},
    {id:'gb_upper_home',label:'Ride the sighting chair over the receiving terrace',at:v3(2119,20,299),to:v3(2007,8,243),yaw:Math.PI/2,checkpoint:'gb_cp_home_high',needFlag:GB_UPPER,hint:'Land on the upper receiving pad to reopen this chair.'},
    {id:'gb_home_upper',label:'Return to the upper receiving pad',at:v3(2005,8,242),to:v3(2118,20,298),yaw:Math.PI,checkpoint:'gb_cp_upper',needFlag:GB_UPPER,hint:'The chair is parked at the far upper landing. Reach it from the observatory.'},
  );
  // Overlapping round masonry islands give failed launches a real walkable recovery bowl.
  b.cyl(2015,0,231,13,4,'stone');b.cyl(2041,-3,258,27,5,'rock');b.cyl(2076,-3,278,24,5,'rock');
  b.ramp(2021,0,235,2033,2.03,244,6,'stone');b.cyl(2035,2,246,4.5,2,'stone');
  b.floor(2035,244,2048,248,2,.7,'stone');b.cyl(2047,2,247,4.5,1,'stone');
  b.box(2041,4.5,246,4.2,1.3,2.1,'stone');
  for(const z of [243.8,248.2])b.box(2041,3.8,z,4.2,1.8,.35,'stone');
  b.prop('gb_tube',2041,2,246,Math.PI/2,1);
  b.ramp(2023,-3,258,2018,.03,242,6,'stone');
  b.ramp(2056,-3,268,2049,2.03,250,6,'stone');
  b.cols.push(ballastReturn());
  level.pads.push({id:'gb_first_launch',pos:v3(2049,2,247),r:1.2,power:14});
  b.floor(2053,244,2068,261,5,1.3,'stone');
  const weight=b.box(2061,5.38,252,.62,.38,.22,'metal');weight.hidden=true;weight.noCam=true;
  level.gripTargets.push({...GB_WEIGHT,solid:weight});
  const bridge=b.ramp(2064,5,258,2083,11.03,276,5,'metal',.5);bridge.hidden=true;bridge.on=false;
  level.rootWalks.push({flag:GB_HAUL,col:bridge});
  b.floor(2080,276,2097,290,11,1.5,'stone');
  b.cyl(2091,11,284,7,1.5,'stone');
  b.cyl(2088,9.5,280,3.5,12.5,'rock');
  b.ramp(2094,11,284,2109,11,288,5,'metal');b.cyl(2111,11,292,6,1,'stone');
  level.updrafts.push({id:'gb_viewing_bellows',pos:GB_FLOAT,r:3.1,height:14,needFlag:GB_ALIGNED});
  b.cyl(2118,20,298,6,1.4,'stone');
  b.floor(2002,239,2011,247,8,1,'stone');
  b.ramp(2007,8,245,2005,4.03,254,4,'stone');b.floor(2002,254,2008,258,4,.7,'stone');
  b.ramp(2005,4,255,2016,.03,251,4,'stone');b.floor(2014,247,2020,253,0,.7,'stone');
  for(const [x,y,z,s] of [[2015,-4,231,10],[2041,-8,258,21],[2076,-8,278,18],[2118,18.6,298,5]])b.prop('gb_island_base',x,y,z,0,s);
  for(const p of [GB_PORTER,GB_OBSERVER,GB_COOK]) {const c=b.cyl(p.x,p.y+2,p.z,.55,2,'stone');c.hidden=true;}
  b.prop('gb_chair',2011,0,226,0,1);b.prop('gb_chair',2004,8,242,0,1);b.prop('gb_chair',2120,20,300,Math.PI,1);
  b.prop('gb_instrument',2086,11,280,0,1);
  // Match the large instrument support. The moving tube is above ordinary head clearance.
  b.cyl(2086,13,280,1.45,2,'metal').hidden=true;
  b.prop('gb_bellows',2111,11,292,0,1.8);
  b.prop('gb_canteen',2029,-3,273,Math.PI/2,1);
  b.box(2029,-1.8,273,1.2,1.2,.7,'stone').hidden=true;
  // The optional chimney is a body-sized service loop, not another credential.
  b.floor(2033,270,2049,276,-3,.8,'stone');
  b.box(2038,-.7,273,5,1.1,2.8,'stone');
  for(const z of [270,276])b.box(2038,-1.3,z,5,1.7,.35,'stone');
  const plug=b.box(2040,-2.3,273,.62,.7,1.45,'rubble');plug.tag='crate';plug.hidden=true;
  level.crates.push({id:'gb_oven_plug',col:plug,home:{...plug.c},kind:'rubble'});
  b.cyl(2049,-3,273,4.5,1,'stone');
  level.updrafts.push({id:'gb_chimney_return',pos:v3(2048,-3,273),r:2.7,height:14,needFlag:GB_CANTEEN});
  b.prop('gb_bellows',2048,-3,273,0,1.5);
  b.floor(2045,266,2052,270,6,.6,'stone');
  level.doors.push({id:'gb_canteen_home',label:'Take the chimney landing to receiving',at:v3(2048,6,268),to:v3(2017,0,231),yaw:0,checkpoint:'gb_cp_receiving',needFlag:GB_CANTEEN,hint:'Clear the oven stopper to start the return draft.',marker:'draft'});
  level.collectibles.push({id:'gb_funny_oven',type:'funny',zone:'gb_observatory',pos:v3(2048,-2.35,274),optional:true});
  sign('arrival',v3(2019,0,231),'NIGHT SIGHTING / OBSERVATORY',[
    'The staff sight the floating islands before night deliveries. The telescope bridge hangs above its counterweight landing.',
    'The upper chair above this terrace is the return. The ordinary city chair is beside the porter. Failed launches land in the receiving bowl, with broad ramps back up.',
  ]);
  sign('ballast_return',v3(2038,-3,267),'SPRUNG PAD / BALLAST RETURN',[
    'The porter rolls the sprung pad ballast back uphill through this trough.',
    'Fold and Rev up the metal bed. Slow at the lip to line up with the pad. On foot, take the stone shoulder or the wide ramp to the east.',
  ]);
  sign('launch',v3(2047,2,244),'SPRUNG PAD / WIDE LANDING',[
    'The pad throws you up. Steer east toward the broad counterweight deck. Standing Wing can slow the fall; the lower bowl catches a miss.',
    'Stand on the striped side of the handholds. Interact to take them, then walk along the runners until the weight seats.',
  ]);
  label(v3(2035,2,249),'INSPECTION / FOLD',-Math.PI/2);label(v3(2058,5,249),'PULL / ALONG RUNNERS');
  label(v3(2097,11,286),'UPPER PAD / WING',-Math.PI/2);label(v3(2117,20,302),'RECEIVING / BELOW',Math.PI);
  label(v3(2028,-3,269),'CANTEEN / SERVICE RUN');label(v3(2046,-3,275),'CHIMNEY / WING',Math.PI);
  cp('receiving','Receiving Terrace',GB_ENTRY,0);cp('weight','Counterweight Deck',v3(2056,5,250),0);
  cp('instrument','Instrument Deck',v3(2082,11,280),Math.PI/2,GB_HAUL);
  cp('upper','Upper Receiving Pad',GB_UPPER_PAD,Math.PI,GB_UPPER);cp('home_high','Over Receiving',v3(2007,8,243),Math.PI/2,GB_UPPER);
  cp('canteen','Night Canteen',v3(2031,-3,269),0);
  frag('tube',v3(2043,2.65,246));frag('weight',v3(2066,5.65,247));frag('sighting',v3(2089,11.65,287));frag('return_vista',v3(2008,8.65,241));
  for(const c of b.cols)if(!c.id.startsWith('gb_'))c.id='gb_'+c.id;
  level.colliders.push(...b.cols);level.props.push(...b.props);
  appendGbFinale(level);
}
