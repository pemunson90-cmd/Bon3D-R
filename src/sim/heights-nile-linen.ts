import { Builder, type Level } from './level';
import type { Game } from './game';
import type { HnConsider } from './heights-nile';
import { v3 } from './math';

export const HN_LINEN_TAKEN='hn_linen_taken';
export const HN_LINEN_DONE='hn_linen_delivered';
export const HN_LINEN_RACK=v3(1808,4,374);
export const HN_LINEN_GUEST=v3(1881,6,372);
export const HN_LINEN_ENTRY=v3(1852,0,402);
export const HN_LINEN_VENT=v3(1853,0,390);
export const HN_LINEN_LOFT=v3(1853,7,395);
export const HN_LINEN_STEPS=[v3(1870,0,397),v3(1881,2,397),v3(1881,4,386),v3(1875,4,386),v3(1875,6,374),v3(1879,6,374)];

export function hnLinenObjective(flags:ReadonlySet<string>) {
  if(flags.has(HN_LINEN_DONE)) return 'The guest has dry wrapping. The drying draft at the inlet now lifts your Wing to the loft and the mid-chute return.';
  return flags.has(HN_LINEN_TAKEN)
    ? 'Carry the roll through the low sheet slot, then follow the broad drying racks upstairs. The shivering guest is waiting on the high landing.'
    : 'The guest needs a dry roll from the cold store. Its pink tie answers Heart On after the drain opens. Return through the wide inlet at floor level.';
}

export function hnLinenInteract(game:Game,consider:HnConsider) {
  const p=game.player,feet=p.pos.y-p.r;
  if(Math.abs(feet-HN_LINEN_RACK.y)<1.25) consider(HN_LINEN_RACK,2.4,'Inspect the dry wrapping roll','read',()=>game.say([
    {who:'Dry wrapping',text:game.flags.has(HN_LINEN_DONE)?'One roll delivered. The remaining linen belongs to the cold store.':game.flags.has(HN_LINEN_TAKEN)?'The dry roll is tucked against your ribs. The guest rooms are through the door on the far dry ledge.':'The guest upstairs is using a damp towel. Once the drain is open, use Heart On to tuck this roll against your ribs. The guest-room door is on the far dry ledge.'},
  ]));
  if(Math.abs(feet-HN_LINEN_GUEST.y)<1.25) consider(HN_LINEN_GUEST,2.6,game.flags.has(HN_LINEN_TAKEN)&&!game.flags.has(HN_LINEN_DONE)?'Deliver dry wrapping':'Talk to shivering guest','talk',()=>{
    if(game.flags.has(HN_LINEN_TAKEN)&&!game.flags.has(HN_LINEN_DONE)) {
      game.flags.add(HN_LINEN_DONE);game.save();game.sfx('unlock',HN_LINEN_GUEST.x,6,HN_LINEN_GUEST.z);
      game.fx('heartpop',HN_LINEN_GUEST.x,7,HN_LINEN_GUEST.z);
      game.toast('Dry wrapping delivered. The guest opens the drying draft to the loft.');
    }
    game.say([{who:'Shivering guest',text:game.flags.has(HN_LINEN_DONE)
      ? 'Excellent. Now I can stop calling this a wet burial. I have opened the drying flue by the inlet. Spread your Wing above it; the loft comes out halfway down the snow chute.'
      : 'I booked a dry room. They offered me a damp eternity at a reduced rate. There is a dry roll beside the cold-store shelves. Its pink tie will come when your heart calls.'},
      {who:'Shivering guest',text:'The sheet slot is shorter than you are. Your ribs will fit. The broad racks beyond it climb to my room, and you can walk back down if the draft is not running yet.'}]);
  });
}

export function hnLinenHeart(game:Game):boolean {
  const p=game.player;
  if(Math.hypot(p.pos.x-HN_LINEN_RACK.x,p.pos.z-HN_LINEN_RACK.z)>2.9||Math.abs(p.pos.y-p.r-4)>1.25) return false;
  if(game.flags.has(HN_LINEN_DONE)) {game.toast('The guest already has dry wrapping. The loft draft stays open.');return true;}
  if(game.flags.has(HN_LINEN_TAKEN)) {game.toast('The dry roll is still tucked against your ribs. Take it to the guest.');return true;}
  if(!game.flags.has('hn_tomb_shifted')) {game.toast('Drain the store first. The wrapping roll is still damp.');return true;}
  game.flags.add(HN_LINEN_TAKEN);game.save();game.sfx('heart',HN_LINEN_RACK.x,4,HN_LINEN_RACK.z);
  game.fx('heartpop',HN_LINEN_RACK.x,5,HN_LINEN_RACK.z);
  game.toast('Dry roll tucked against your ribs. Carry it through the guest-room door on the far ledge.');return true;
}

export function appendHnLinen(level:Level) {
  const b=new Builder();
  b.floor(1847,365,1889,408,0,2,'hn_sandstone');
  for(const [x,z,hx,hz] of [[1847,386.5,.5,21.5],[1889,386.5,.5,21.5],[1868,365,21,.5],[1868,408,21,.5]]) b.box(x,5.5,z,hx,5.5,hz,'hn_sandstone');
  // The lower sheet rack is a physical torso passage, with an open room on each side.
  b.box(1861,3.6,378,.55,3.6,13,'hn_sandstone');
  b.box(1861,3.6,403,.55,3.6,5,'hn_sandstone');
  b.box(1861,4.2,394.5,.55,3,3.5,'hn_sandstone');
  b.prop('hn_linen_slot',1861,0,394.5,0,1);
  // Broad washing racks wind up through the occupied drying room.
  b.ramp(1870,0,397,1879,2.03,397,4,'hn_sandstone');
  b.floor(1879,395,1884,400,2,.6,'hn_sandstone');
  b.ramp(1881,2,397,1881,4.03,388.5,4,'hn_sandstone');
  b.floor(1873,383.5,1884,388.5,4,.65,'hn_sandstone');
  b.ramp(1875,4,386,1875,6.03,377,3.6,'hn_sandstone');
  b.floor(1873,368,1887,377,6,.7,'hn_sandstone');
  b.prop('hn_linen_guest',HN_LINEN_GUEST.x,6,HN_LINEN_GUEST.z,Math.PI,1);
  b.cyl(HN_LINEN_GUEST.x,7.95,HN_LINEN_GUEST.z,.5,1.95,'hn_sandstone').hidden=true;
  b.prop('hn_linen_bed',1884.2,6,371,0,1);
  b.box(1884.2,6.6,371,1.05,.6,1.8,'hn_sandstone').hidden=true;
  // The loft is visible from the inlet, above a real flag-gated upward air column.
  b.floor(1849,393,1857,399,7,.65,'hn_sandstone');
  b.prop('hn_vent',HN_LINEN_VENT.x,0,HN_LINEN_VENT.z,0,1.6);
  level.updrafts.push({id:'hn_linen_draft',pos:HN_LINEN_VENT,r:3.2,height:10,needFlag:HN_LINEN_DONE});
  b.prop('hn_cave_mouth',1853,7,397,0,1);
  b.box(1851,8.6,397,.7,1.6,.9,'rock').hidden=true;
  b.box(1855,8.6,397,.7,1.6,.9,'rock').hidden=true;
  b.box(1853,10.2,397,2.5,.65,.9,'rock').hidden=true;
  for(const x of [1850,1856]) b.box(x,3.5,398,.16,3.5,.16,'wood');
  b.prop('hn_linen_rack',HN_LINEN_RACK.x,4,HN_LINEN_RACK.z,0,1);
  for(const [x,z] of [[1868,370],[1886,383],[1868,402],[1850,373]]) b.prop('hn_linen_hanger',x,0,z,0,1);
  for(const [x,y,z,label,yaw] of [
    [1834,5.8,378,'GUEST ROOMS / DRY LINEN',0], [1855,1.8,400,'FOLD / FOLLOW THE RACKS',Math.PI],
    [1865,1.8,396,'GUEST / UPSTAIRS',-Math.PI/2], [1850,1.8,386,'DRYING FLUE / WING',0],
    [1854,8.8,395,'LOFT / SNOW CHUTE',Math.PI],
  ] as [number,number,number,string,number][]) b.prop('shopsign',x,y,z,yaw,.64,{text:label});
  level.doors.push(
    {id:'hn_linen_in',label:'Enter the occupied drying rooms',at:v3(1835,4,381),to:HN_LINEN_ENTRY,yaw:Math.PI,checkpoint:'hn_cp_linen_entry'},
    {id:'hn_linen_out',label:'Return to the cold-store dry ledge',at:v3(1852,0,404),to:v3(1833,4,381),yaw:-Math.PI/2,checkpoint:'hn_cp_drain'},
    {id:'hn_linen_loft_out',label:'Take the loft opening to the snow chute',at:HN_LINEN_LOFT,to:v3(1714,3,287),yaw:0,checkpoint:'hn_cp_linen_chute',needFlag:HN_LINEN_DONE,hint:'The guest opens this loft return after receiving dry wrapping.'},
    {id:'hn_linen_loft_in',label:'Return to the drying loft',at:v3(1714,3,287),to:v3(1853,7,394),yaw:0,checkpoint:'hn_cp_linen_loft',needFlag:HN_LINEN_DONE,hint:'The drying-room guest knows where this flue opens.'},
  );
  level.checkpoints.push(
    {id:'hn_cp_linen_entry',name:'De Nile / Drying-room Inlet',pos:HN_LINEN_ENTRY,yaw:Math.PI},
    {id:'hn_cp_linen_guest',name:'De Nile / Guest Landing',pos:v3(1879.5,6,374),yaw:Math.PI},
    {id:'hn_cp_linen_loft',name:'De Nile / Drying Loft',pos:v3(1853,7,394),yaw:0,needFlag:HN_LINEN_DONE},
    {id:'hn_cp_linen_chute',name:'Heights / Drying Flue Return',pos:v3(1714,3,287),yaw:0,needFlag:HN_LINEN_DONE},
  );
  level.collectibles.push({id:'hn_frag_linen_loft',type:'fragment',zone:'hn_linen',pos:v3(1855,7.65,394),optional:true},
    {id:'hn_frag_guest_balcony',type:'fragment',zone:'hn_linen',pos:v3(1886,6.65,375),optional:true});
  for(const c of b.cols)c.id='hn_linen_'+c.id;
  level.colliders.push(...b.cols);level.props.push(...b.props);
}


