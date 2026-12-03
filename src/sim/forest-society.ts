import type { Builder, Level, NpcDef } from './level';
import type { Game } from './game';
import type { Line } from '../data/defs';
import type { GripTarget } from './grip';
import { makeTerrain } from './colliders';
import { createTerrain, terrainFace } from './terrain';
import { hyp, v3, type V3 } from './math';
import { AC_PRACTICE, AC_RETURN } from './arms-grove';

export const AC_UPPER_WATER = 'ac_upper_water';
export const AC_NURSERY_DRAWN = 'ac_nursery_drawn';
export const AC_NURSERY_WATER = 'ac_nursery_water';
export const AC_CANOPY_RETURN = 'ac_canopy_return';
export const AC_PHIPPS_WALK = 'ac_phipps_walk';
export const AC_PHIPPS_AIR = 'ac_phipps_air';
export const AC_CANOPY_REWARD = 'ac_funny_phipps';
export const AC_INTAKE = v3(407,8,-253);
export const AC_BRACE = v3(342,12.5,-266);
export const AC_PORCH = v3(339.7,4,-232);
export const AC_CROP = v3(366,4,-244);
export const AC_NURSERY_GRIP:GripTarget = {
  id:'ac_nursery_plug',label:'Draw nursery outlet plug',start:v3(350,4,-240),axis:v3(-1,0,0),length:4,
  flag:AC_NURSERY_DRAWN,reward:'The outlet plug is clear. Water from the high-bank intake can reach Mrs. Phipps and Celia now.',
};
export const AC_CAST: NpcDef[] = [
  {id:'ac_phipps',kind:'ac_widow_tree',name:'Mrs. Phipps',pos:v3(343,4,-234),yaw:.3},
  {id:'ac_alf',kind:'ac_woodpecker',name:'Alf',pos:v3(409,8,-251.8),yaw:-2.35},
  {id:'ac_celia',kind:'ac_mushroom_grower',name:'Celia',pos:v3(362,4,-243),yaw:.8},
];
// Exact surface path also used to draw the flume, its outlet and the two recipients.
export const AC_FLUME = [v3(407,8.05,-253),v3(407,7.8,-249),v3(406,6.3,-240),
  v3(391,5.1,-234),v3(375,4.035,-234),v3(357,4.03,-234),v3(352,4.025,-236),
  v3(352,4.02,-240),v3(350,4.015,-240)];
export const AC_WATER_BRANCHES = [
  [v3(350,4.015,-240),v3(347,4.012,-238),v3(344,4.01,-234.5)],
  [v3(350,4.015,-240),v3(355,4.012,-244),v3(360,4.01,-245),v3(366,4.008,-244)],
];

/** Repairs only this district's derived state, including older component saves. */
export function forestSettle(g:Game) {
  if (g.flags.has(AC_UPPER_WATER) && g.flags.has(AC_NURSERY_DRAWN)) g.flags.add(AC_NURSERY_WATER);
  if (g.flags.has(AC_CANOPY_RETURN) && !g.flags.has(AC_PHIPPS_WALK) && !g.flags.has(AC_PHIPPS_AIR)) g.flags.add(AC_PHIPPS_WALK);
}
export function forestObjective(bones:ReadonlySet<string>,flags:ReadonlySet<string>,collected:ReadonlySet<string>):string|null {
  if (!bones.has('arms') || !flags.has(AC_PRACTICE) || !flags.has(AC_RETURN)) return null;
  if (!flags.has(AC_UPPER_WATER)) return 'Alf is stuck at the high-bank intake. Heart On can pull its iron peg away from him.';
  if (!flags.has(AC_NURSERY_DRAWN)) return 'The upper flume runs, but the nursery outlet is plugged. Draw its striped handle toward Mrs. Phipps.';
  if (!flags.has(AC_CANOPY_RETURN)) return 'Celia\'s watered crop lifts the Wing. Rise above the wet hollow, glide to the old fork and release its branch brace.';
  if (!collected.has(AC_CANOPY_REWARD)) return 'The old fork has one Funny Bone beside the cut trunk. Its branch route and Celia\'s draft both reach it.';
  return 'The nursery is watered. At Mrs. Phipps\'s porch, choose a walking branch or a raised branch with a tall free-flight draft. You can change it later.';
}
export function forestLines(id:string,g:Game):Line[]|null {
  const wet=g.flags.has(AC_NURSERY_WATER), source=g.flags.has(AC_UPPER_WATER), drawn=g.flags.has(AC_NURSERY_DRAWN);
  if (id==='ac_phipps') return [
    {who:'Mrs. Phipps',text:wet ? 'Oh. That reached the toes. I had forgotten the toes were still on.' : 'My husband left me the high fork. The cutters left me his stump. Between them, a great deal of property and no plumbing.'},
    {who:'Mrs. Phipps',text:!g.bones.has('arms') ? 'The white hands at the graft bed look like yours. When you get them back, the outlet has two striped handholds. My roots will not stretch that far.'
      : !wet ? drawn ? 'You moved the plug. Alf is still hammering at the high-bank intake. Pull its iron peg with that heart of yours before he uses his entire face.'
        : source ? 'I can hear water in the flume. The broad outlet is still plugged. Stand at its west handholds and draw it along the runners.'
        : 'Alf has his beak in the intake. Celia has her crop in the dust. I seem to have married into the middle of a very long pipe.'
      : !g.flags.has(AC_CANOPY_RETURN) ? 'Celia\'s crop is puffing again. Ride it up with your Wing to the old fork. Release the nursery brace there and this branch will reach the path.'
      : g.flags.has(AC_PHIPPS_AIR) ? 'An open patch below, a little company overhead. He would have called that antisocial. He used to invite woodpeckers for breakfast.'
      : 'A branch under everybody\'s feet. He always liked a full house. Celia says her patients need quiet, so the porch marker can raise it again.'},
  ];
  if (id==='ac_alf') return [
    {who:'Alf',text:source ? 'There. I have a beak again. I had begun to think of it as part of the mechanism.' : 'Do not laugh. The intake was sticking. I hit it. It stopped sticking and started holding.'},
    {who:'Alf',text:!source ? 'The iron peg is just in front of me. Pull it with Heart On. Please do not pull the bird.'
      : !drawn ? 'Water is going down the long wooden run. The big outlet plug below still needs two arms. I have wings. We have established what happens when I use my face.'
      : g.flags.has(AC_PHIPPS_AIR) ? 'She raised the branch. Good. I can go over the waiting room without being asked about my cough.'
      : 'The nursery has water and I have a face. Mrs. Phipps can decide what to do with her branch. I am finished making holes in it.'},
  ];
  if (id==='ac_celia') return [
    {who:'Celia',text:wet ? 'Listen to that crop breathe. Fresh spores, finally. The ones in the jar were mostly jar.' : 'Medicinal spores. Good for the chest. Less good when the growing bed is dry enough to strike a match on.'},
    {who:'Celia',text:!wet ? 'The high-bank intake feeds our wooden run. Mrs. Phipps\'s outlet plug divides the water between her roots and my bed. No seeds to collect. We are all quite planted already.'
      : !g.bones.has('wing') ? 'The bed is breathing, but you will need a Wing to ride the lift. It stays wet while you are away.'
      : 'Jump over the striped crop bed and hold {jump} with your Wing. Steer northwest across the rising pollen to the broad old fork. Miss it and the hollow has a walking ramp back.'},
    ...(wet && g.flags.has(AC_CANOPY_RETURN) ? [{who:'Celia',text:g.flags.has(AC_PHIPPS_AIR) ? 'She kept the ground quiet. I can hear my patients wheeze individually now.' : 'That walking branch brings the whole neighborhood past the clinic. Useful, but I could do with one afternoon without Alf.'}] : []),
  ];
  return null;
}
export function forestHeart(g:Game):boolean {
  const p=g.player;
  if (hyp(p.pos.x-AC_INTAKE.x,p.pos.z-AC_INTAKE.z)>3.2 || Math.abs(p.pos.y-p.r-AC_INTAKE.y)>.8) return false;
  if (g.flags.has(AC_UPPER_WATER)) { g.toast('The intake is open. Alf is safely out of it.'); return true; }
  g.flags.add(AC_UPPER_WATER);forestSettle(g);
  g.sfx('latch',AC_INTAKE.x,AC_INTAKE.y+1,AC_INTAKE.z);g.fx('heartpop',AC_INTAKE.x,AC_INTAKE.y+1,AC_INTAKE.z);
  g.toast(g.flags.has(AC_NURSERY_WATER) ? 'Alf pulls free. Water reaches the roots and the crop starts breathing.' : 'Alf pulls free. Water runs to the lower outlet, where the broad plug still waits.');
  return true;
}
type Consider=(pos:V3,range:number,label:string,kind:string,fn:()=>void)=>void;
export function forestInteract(g:Game,consider:Consider) {
  const p=g.player, near=(pos:V3,range:number,label:string,kind:string,fn:()=>void)=>{
    if (Math.abs(p.pos.y-p.r-pos.y)<.75) consider(pos,range,label,kind,fn);
  };
  near(AC_INTAKE,1.9,'Inspect jammed intake peg','read',()=>g.say([{who:'Intake peg',text:g.flags.has(AC_UPPER_WATER)
    ? 'The peg is out, the bird is out, and the water is moving down the wooden flume.' : 'Alf\'s beak has wedged behind the iron peg. Heart On can draw the peg out from this bank.'}]));
  if (!g.flags.has(AC_CANOPY_RETURN)) near(AC_BRACE,1.8,'Release the old fork\'s branch brace','lever',()=>{
    if (p.form!=='upright') {g.toast('Stand to reach the brace above the fork.');g.sfx('deny');return;}
    g.flags.add(AC_CANOPY_RETURN);g.flags.add(AC_PHIPPS_WALK);
    for (const w of g.level.rootWalks) if (w.flag===AC_PHIPPS_WALK) w.col.on=true;
    g.sfx('root_seat',AC_BRACE.x,AC_BRACE.y,AC_BRACE.z);g.save();
    g.toast('The branch settles onto the path below. Mrs. Phipps can raise or lower it from her porch.');
  });
  if (g.flags.has(AC_CANOPY_RETURN)) near(AC_PORCH,1.8,'Set Mrs. Phipps\'s nursery branch','choice',()=>{
    g.mode='choice';g.choice={title:'A path past the clinic, or quiet feet below?',i:0,cool:.3,
      options:['Lower branch: walk to the old fork','Raise branch: tall free-flight draft','Keep it as it is'],onPick:i=>{
        if (i>1) return;
        g.flags.delete(i===0 ? AC_PHIPPS_AIR : AC_PHIPPS_WALK);g.flags.add(i===0 ? AC_PHIPPS_WALK : AC_PHIPPS_AIR);
        for (const w of g.level.rootWalks) if (w.flag===AC_PHIPPS_WALK) w.col.on=i===0;
        g.sfx('root_seat',AC_PORCH.x,AC_PORCH.y,AC_PORCH.z);g.save();
        g.toast(i===0 ? 'The branch joins the path to the old fork. The clinic draft stays open too.' : 'The branch rises clear of the path. Hold Jump with the Wing in the tall draft beside Mrs. Phipps. The clinic draft still reaches the fork.');
      }};
  });
}

function catchHollow(level:Level) {
  const t=createTerrain(-5),rows:V3[][]=[];
  for(let j=0;j<=12;j++) {
    const z=-295+j*4, row:V3[]=[];
    for(let i=0;i<=14;i++) {
      const x=331+i*4,edge=Math.min(i,14-i,j,12-j);
      row.push(v3(x,edge===0 ? -2.4 : -1.05+.1*Math.sin(x*.3+z*.2),z));
    }
    rows.push(row);
  }
  for(let j=1;j<rows.length;j++) for(let i=1;i<rows[j].length;i++) {
    const a=rows[j-1][i-1],b=rows[j][i-1],c=rows[j][i],d=rows[j-1][i];
    terrainFace(t,a,b,c,'dirt');terrainFace(t,a,c,d,'dirt');
  }
  const rim=[...rows[0],...rows.slice(1).map(r=>r[r.length-1]),...rows[12].slice(0,-1).reverse(),...rows.slice(1,-1).reverse().map(r=>r[0])];
  for(let i=0;i<rim.length;i++) {
    const a=rim[i],b=rim[(i+1)%rim.length],loA=v3(a.x,-5,a.z),loB=v3(b.x,-5,b.z);
    terrainFace(t,a,b,loB,'rock');terrainFace(t,a,loB,loA,'rock');terrainFace(t,v3(359,-5,-271),loA,loB,'rock');
  }
  level.colliders.push(makeTerrain('ac_catch_hollow',t));
}
export function appendForestSociety(level:Level,b:Builder) {
  catchHollow(level);
  const own=(c:ReturnType<Builder['ramp']>,id:string)=>{c.id=id;return c;};
  own(b.ramp(368,-1.05,-258,368,4.14,-246.5,5,'dirt'),'ac_hollow_exit');
  own(b.cyl(344,12.5,-271,7.3,1.2,'wood'),'ac_old_fork');
  const trunk=b.cyl(344,16,-274,2.1,17,'wood','ac_old_trunk');trunk.hidden=true;
  const branch=own(b.ramp(343,4,-244.5,343,12.58,-264.2,3.4,'wood',.55),'ac_phipps_branch');
  branch.on=false;branch.hidden=true;level.rootWalks.push({flag:AC_PHIPPS_WALK,col:branch});
  for (const n of AC_CAST) {
    level.npcs.push({...n,pos:{...n.pos}});
    const r=n.id==='ac_phipps' ? 1.05 : .55,h=n.id==='ac_phipps' ? 4.2 : 1.9;
    const col=b.cyl(n.pos.x,n.pos.y+h,n.pos.z,r,h,'wood',n.id+'_body');col.hidden=true;
  }
  const t=AC_NURSERY_GRIP,solid=b.box(t.start.x,t.start.y+.75,t.start.z,.19,.75,.825,'wood',0,t.id+'_solid');
  solid.hidden=true;level.gripTargets.push({...t,solid});
  for(const side of [-1,1]) b.box(350.4,4.85,-240+side*1.02,.175,.85,.08,'wood',0,'ac_outlet_post_'+side).hidden=true;
  b.box(350.4,5.65,-240,.175,.09,1.1,'wood',0,'ac_outlet_top').hidden=true;
  for(let i=1;i<AC_FLUME.length;i++) {
    const a=AC_FLUME[i-1],c=AC_FLUME[i];
    const col=own(b.ramp(a.x,a.y-.025,a.z,c.x,c.y-.025,c.z,1.3,'wood',.09),'ac_flume_'+i);col.hidden=true;
  }
  level.updrafts.push({id:'ac_clinic_draft',pos:v3(359,-1,-251),r:10.5,height:26,needFlag:AC_NURSERY_WATER},
    {id:'ac_phipps_draft',pos:v3(342,4,-240),r:12,height:29,needFlag:AC_PHIPPS_AIR});
  level.collectibles.push({id:AC_CANOPY_REWARD,type:'funny',pos:v3(340.5,13.35,-271),zone:'ac_grove',optional:true});
  const sign=(id:string,pos:V3,title:string,text:string[])=>{
    level.signs.push({id,pos,yaw:0,title,text});b.prop('sign',pos.x,pos.y,pos.z,0,1,{text:title});
  };
  sign('ac_clinic_notice',v3(363.5,4,-239),'Celia\'s crop',['Dry spores do not lift anything. The high-bank intake and lower outlet feed this bed.','Once the crop breathes, jump above it and hold {jump} with your Wing. Steer northwest across the rising pollen to the old fork. The low hollow has a walking exit.']);
  sign('ac_porch_notice',v3(338.5,4,-232),'Phipps: visitors',['The nursery brace is up on the old fork. Release it from that side.','Afterward this porch marker can lower a walking branch or raise it for a quiet patch below and a tall draft above. You can change your mind here.']);
  sign('ac_catch_notice',v3(369,-1,-259),'Path back up',['The broad dirt slope reaches the nursery path. A missed flight has not undone the water or your reward.']);
  for(const [i,[x,z,s]] of [[334,-284,1.7],[374,-285,2],[380,-270,1.5],[335,-257,1.4]].entries()) {
    b.prop('tributary_tree',x,-1.1,z,i, s);const col=b.cyl(x,-1.1+3*s,z,.56*s,3*s,'wood','ac_hollow_tree_'+i);col.hidden=true;
  }
}
