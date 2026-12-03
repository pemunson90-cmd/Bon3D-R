import type { Builder, Level } from './level';
import type { GripTarget } from './grip';
import { v3 } from './math';

export const AC_ARMS = v3(422,5.85,-282);
export const AC_PRACTICE = 'ac_drawbridge_open';
export const AC_RETURN = 'ac_return_open';
export const AC_TARGETS: GripTarget[] = [
  {id:'ac_graft_haul',label:'Take graft-bed haul handle',start:v3(418,5,-287),axis:v3(-1,0,0),length:4,
    flag:AC_PRACTICE,reward:'The graft-bed bridge is pinned. Cross the low channel, then try the haul handle you passed at the landing.'},
  {id:'ac_landing_haul',label:'Take landing haul handle',start:v3(348,4,-214),axis:v3(0,0,1),length:4,
    flag:AC_RETURN,reward:'The landing crossing is pinned open. The branch store and its low return to the graft bed are yours.'},
];

export function armsObjective(bones:ReadonlySet<string>,flags:ReadonlySet<string>) {
  if (!bones.has('arms')) return 'Follow the bent saplings to the graft bed. A pair of white hands is still holding up its frame.';
  if (!flags.has(AC_PRACTICE)) return 'Stand beside the striped graft-bed handle. Take hold, then walk along its wooden runners.';
  if (!flags.has(AC_RETURN)) return 'Your arms remember hauling. Return to the two handholds beside the first landing.';
  return 'The landing crossing and graft-bed bridge stay open. Fold through the branch store for the short way back.';
}

export function appendArmsGrove(level:Level,b:Builder) {
  const own=(c:ReturnType<Builder['floor']>,id:string)=>{c.id=id;return c;};
  const floor=(id:string,x0:number,z0:number,x1:number,z1:number,y:number,mat='grass')=>own(b.floor(x0,z0,x1,z1,y,3,mat),id);
  const ramp=(id:string,x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,w:number,mat='dirt')=>own(b.ramp(x0,y0,z0,x1,y1,z1,w,mat),id);
  // Broad landings and a lower channel make every missed crossing recoverable.
  floor('ac_entry',334,-225,359,-200,4);
  floor('ac_bend',337,-247,374,-225,4);
  floor('ac_high_bank',397,-264,416,-249,8);
  floor('ac_graft_bed',407,-295,435,-269,5);
  floor('ac_channel',357,-241,406,-207,-1,'rock');
  floor('ac_store',378,-231,399,-211,4,'dirt');
  ramp('ac_outward_slope',365,4,-239,392.3,8.08,-258,7);
  ramp('ac_graft_slope',408,8,-264,419,5,-276,6);
  ramp('ac_channel_exit',365,-1,-229,349,4,-229,5);
  // A broad, always-available loop stays useful before and after arms recovery.
  floor('ac_east_walk',419,-269,427,-230,5,'dirt');
  ramp('ac_store_rise',403,4,-222,423,5.08,-230.3,5);
  // Safe first-use bridge is a shorter line over the same walk-out channel.
  const practice=ramp('ac_practice_bridge',409,5,-287,398,5,-287,4,'wood');
  practice.on=false; practice.hidden=true; level.rootWalks.push({flag:AC_PRACTICE,col:practice});
  floor('ac_practice_far_bank',390,-294,400,-268,5);
  ramp('ac_far_bank_rejoin',395,5,-270,395,8.08,-260.7,5);
  floor('ac_return_lip',392,-261,397,-255,8);
  // Earlier visible crossing reaches a roofed store, then a low tunnel back to the graft loop.
  const crossing=ramp('ac_return_bridge',357,4,-216,379,4,-216,4,'wood');
  crossing.on=false; crossing.hidden=true; level.rootWalks.push({flag:AC_RETURN,col:crossing});
  floor('ac_store_link',399,-225,405,-219,4,'wood');
  own(b.box(397,5.55,-222,3.5,.35,3.1,'wood'),'ac_low_store_roof');
  for(const z of [-225.1,-218.9]) own(b.box(397,4.6,z,3.5,.6,.18,'wood'),'ac_store_wall_'+Math.abs(z));
  // One reward reached by an earned physical route, not a second ability gate.
  level.collectibles.push({id:'ac_funny_store',type:'funny',pos:v3(385,4.85,-218),zone:'ac_grove',optional:true});
  level.collectibles.push({id:'ac_bone_arms',type:'bone',ref:'arms',pos:AC_ARMS,zone:'ac_grove',optional:false});
  for (const target of AC_TARGETS) {
    const solid=b.box(target.start.x,target.start.y+.75,target.start.z,.825,.16,.19,'wood',Math.atan2(target.axis.x,target.axis.z),target.id+'_solid');
    solid.hidden=true;level.gripTargets.push({...target,solid});
  }
  level.checkpoints.push({id:'ac_cp_landing',name:'Mourning Wood / Graft Beds',pos:v3(342,4,-208),yaw:Math.PI});
  level.checkpoints.push({id:'ac_cp_graft',name:'Mourning Wood / Original Arms',pos:v3(426,5,-279),yaw:-Math.PI/2});
  level.doors.push(
    {id:'ac_wood_in',label:'Follow the timber drag to the graft beds',at:v3(336,3.2,-180),to:v3(342,4,-208),checkpoint:'ac_cp_landing',yaw:Math.PI},
    {id:'ac_wood_out',label:'Return to the crown tree and timber landing',at:v3(342,4,-204),to:v3(336,3.2,-180),checkpoint:'cp_tributary',yaw:Math.PI/2},
  );
  const sign=(id:string,x:number,y:number,z:number,title:string,text:string[])=>{
    level.signs.push({id,pos:v3(x,y,z),yaw:0,title,text});b.prop('sign',x,y,z,0,1,{text:title});
  };
  sign('ac_drag_sign',334.5,3.2,-180,'Graft beds',['The nursery keeps its larger saplings up the timber drag. A white pair of hands has been doing the night shift.']);
  sign('ac_landing_sign',345,4,-209,'Haul crossing',['The two handholds draw the crossing over this channel. It stays pinned after the full pull.','No hands? The dirt track goes round by the graft beds. Miss the crossing and follow the channel ramp back.']);
  sign('ac_graft_sign',425,5,-284,'Graft bed',['Those props keep holding hands. We tried telling them the shift was over.','The timber handle beside the bed runs toward the far bank. Take both handholds, then walk along its runners.']);
  sign('ac_store_sign',383,4,-222,'Branch store',['Fresh grafts above. The short way to the beds goes under the low storage rack. Please fold yourself before entering.']);
  sign('ac_backhand_sign',429,5,-279,'Packing offcuts',[
    'Poke once, then press {attack} again when BACKHAND is ready. A slightly early press queues the hand sweep. Wait longer for another ordinary Poke.',
    'These empty packing crates are for practice. Try the crate just beside your right arm. The sword still does the bramble cutting. The dirt track stays open either way.',
  ]);
  for (const [i, x, z] of [[0,431,-276],[1,433,-275]]) {
    const id='ac_sweep_crate_'+i,col=b.box(x,5.6,z,.45,.6,.45,'crate',0,id);
    col.hidden=true;col.tag='crate';level.crates.push({id,col,kind:'crate',home:v3(x,5.6,z)});
  }
  // Familiar forest trunks frame the route without placing trunks in the walkable centre.
  for(const [i,[x,y,z,s]] of [[335,4,-220,1.7],[355,4,-237,2],[369,4,-245,2],
    [392,8,-270,2.1],[413,8,-254,1.8],[431,5,-287,2.1],[410,5,-291,1.6],
    [385,4,-224,1.6],[402,5,-242,1.7]].entries()) {
    b.prop('tributary_tree',x,y,z,i*.7,s);
    const col=b.cyl(x,y+3*s,z,.56*s,3*s,'wood','ac_tree_'+i);col.hidden=true;
  }
  b.prop('shopsign',336,4.6,-182,0,.8,{text:'GRAFT BEDS'});
  b.prop('shopsign',342,5.6,-203,0,.8,{text:'CROWN TREE / TIMBER RUN'});
}
