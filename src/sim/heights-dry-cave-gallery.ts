import type { Builder, Level } from './level';
import type { Game } from './game';
import { terrainHeight, type Terrain } from './terrain';
import { v3, type V3 } from './math';

const ID='hn_dry_gallery_';
export const DRY_GALLERY_KEEPER={id:ID+'keeper',kind:'ghost',name:'Snow survey keeper',pos:v3(1667.25,19.65,230.35),yaw:0} as const;
export const DRY_GALLERY_PLAN={
  floor:19.65,
  mouth:v3(1664.21,19,239.65),
  westJoin:v3(1664.21,19.65,235.68),
  recoveryToe:v3(1677.94,19.65,232.88),
  crest:[1677.94,238.03] as const,
  counter:v3(1667.25,19.65,231.99),
  gauge:v3(1671.09,19.65,231.94),
  recoveryLook:v3(1676.15,19.65,231.9),
  gaugeBody:v3(1671.1,19.65,230.82),
} as const;
const installed=new WeakSet<Level>();
const sampleTime=new WeakMap<Game,number>();
type Consider=(p:V3,range:number,label:string,kind:string,act:()=>void)=>void;
type ClearLine=(a:V3,b:V3)=>boolean;

/** Clip only the 2 m mountain vertices under the new structure and its rise. */
export function dryCaveGalleryHeight(x:number,z:number,original:number) {
  if(z<228||z>238||x<1660||x>1680) return original;
  if(z<=236&&x<=1676) return Math.min(original,19.31);
  if(z===238&&x>=1662&&x<=1666) return Math.min(original,18.92);
  if(z<=236&&x>=1674) {
    const ceiling=19.32+Math.max(0,z-232.88)*.44;
    return Math.min(original,ceiling);
  }
  return original;
}

export function dryGalleryState(game:Game) {
  if(!installed.has(game.level)) return null;
  return {openSince:sampleTime.get(game)};
}

export function resetDryCaveGallery(game:Game) { sampleTime.delete(game); }

export function dryCaveGalleryInteract(game:Game,consider:Consider,clear:ClearLine,drained:boolean) {
  const state=dryGalleryState(game);
  if(!state||!game.player.grounded) return;
  const player=game.player;
  const {counter,gauge,recoveryLook}=DRY_GALLERY_PLAN;
  const offer=(p:V3,label:string,kind:string,act:()=>void,range=1.77)=>{
    if(Math.abs(player.pos.y-player.r-p.y)<.72&&Math.hypot(player.pos.x-p.x,player.pos.z-p.z)<range
      &&clear(player.pos,v3(p.x,p.y+.72,p.z))) consider(p,range,label,kind,act);
  };
  const reading=()=>drained
    ? 'Drain open. The lower line has dropped. The coffin shelves are now seated at the upper store.'
    : 'Water held in the lower store. The old dry-store door still needs the drain released below.';
  offer(counter,'Ask the snow survey keeper','talk',()=>game.say([
    {who:DRY_GALLERY_KEEPER.name,text:state.openSince===undefined
      ?'Open the sampler to see whether the lower shelf is still holding water. I can hear it through the pipe but the echo never says how deep.'
      :'Leave the sampler open if you want to compare the water line after visiting the store.'},
    {who:DRY_GALLERY_KEEPER.name,text:'The east door is a foot route to the summit. You can see the return grade from the rail before choosing the descent.'},
  ]));
  offer(gauge,state.openSince===undefined?'Open the meltwater sampler':'Close the meltwater sampler','lever',()=>{
    if(sampleTime.has(game)){sampleTime.delete(game);game.sfx('lever',gauge.x,gauge.y,gauge.z);return;}
    sampleTime.set(game,game.time);
    game.sfx('lever',gauge.x,gauge.y,gauge.z);
    game.toast(reading());
  });
  offer(recoveryLook,'Read the recovery grade plate','read',()=>game.say([
    {who:'Recovery grade',text:'Turn right from this rail and walk up the stone grade to the summit. The blue tray chute is beyond the crest. This walk can be taken downhill in the other direction.'},
    {who:'Recovery grade',text:'For the dry-store door, walk back through the survey room to the lower cave shelf. The old door still uses its original drain condition.'},
  ]));
}

export function appendDryCaveGallery(level:Level,b:Builder,ground:Terrain) {
  if(installed.has(level)) return;
  const plan=DRY_GALLERY_PLAN, y=plan.floor;
  const floor=(id:string,x0:number,z0:number,x1:number,z1:number,top:number,thick:number,mat:string)=>{
    b.floor(x0,z0,x1,z1,top,thick,mat).id=ID+id;
  };
  const box=(id:string,x:number,cy:number,z:number,hx:number,hy:number,hz:number,mat:string)=>
    b.box(x,cy,z,hx,hy,hz,mat,0,ID+id);
  const ramp=(id:string,a:V3,z:V3,width:number,mat:string,thick:number)=>{
    b.ramp(a.x,a.y,a.z,z.x,z.y,z.z,width,mat,thick).id=ID+id;
  };
  const rail=(id:string,a:V3,z:V3)=>{
    ramp(id,v3(a.x,a.y+.93,a.z),v3(z.x,z.y+.93,z.z),.15,'wood',.76);
  };
  const sign=(p:V3,text:string,yaw:number,s=.65)=>b.prop('shopsign',p.x,p.y+1.61,p.z,yaw,s,{text});
  const [ex,ez]=plan.crest;
  const crestY=terrainHeight(ground,ex,ez);
  if(crestY===null) throw new Error('Dry gallery recovery grade needs the installed summit surface');
  const crest=v3(ex,crestY+.032,ez);

  ramp('dry_shelf_connection',plan.mouth,plan.westJoin,3.24,'hn_worked',.39);
  floor('survey_floor',1662.3,229.31,1674.96,235.76,y,.46,'hn_sandstone');
  floor('outlook',1674.78,230.24,1679.54,233.02,y,.42,'plank');
  ramp('recovery_walk',plan.recoveryToe,crest,3.13,'hn_worked',.42);
  for(const side of [-1,1]) {
    const dx=side*1.51;
    rail('recovery_kerb_'+side,v3(plan.recoveryToe.x+dx,y,plan.recoveryToe.z),
      v3(crest.x+dx,crest.y-.13,crest.z-.24));
  }
  rail('outlook_north',v3(1675.03,y,230.34),v3(1679.44,y,230.34));
  rail('outlook_east',v3(1679.43,y,230.34),v3(1679.43,y,232.99));
  rail('lookout_south',v3(1674.92,y,232.93),v3(1676.36,y,232.93));
  rail('dry_shelf_guard',v3(1662.59,19.10,239.06),v3(1662.59,19.62,235.81));

  // The southern mouth is separate from the old cave door. The bore is wide enough to walk upright.
  box('rock_wall_north',1668.60,y+1.80,229.41,6.31,1.80,.18,'rock');
  box('rock_wall_west',1662.42,y+1.80,232.48,.15,1.80,3.1,'rock');
  box('southern_jamb',1662.41,y+1.80,235.63,.18,1.80,.15,'rock');
  box('rock_wall_south',1670.35,y+1.80,235.64,4.51,1.80,.15,'rock');
  box('southern_lintel',1664.21,y+3.18,235.7,1.8,.39,.27,'wood');
  box('east_lower_jamb',1674.85,y+1.80,229.88,.15,1.80,.55,'rock');
  box('east_upper_jamb',1674.85,y+1.80,234.69,.15,1.80,1.05,'rock');
  box('east_lintel',1674.87,y+3.18,231.74,.28,.39,1.50,'wood');
  floor('bore_roof',1662.06,229.14,1675.13,235.94,y+3.75,.47,'rock');
  ramp('drift_north',v3(1668.52,y+3.69,228.94),v3(1668.52,y+4.34,232.11),12.96,'hn_snow',.41);
  ramp('drift_south',v3(1668.52,y+4.34,232.11),v3(1668.52,y+3.78,236.02),12.96,'hn_snow',.41);
  for(const x of [1663.05,1665.55,1670.25,1673.85])
    box('timber_north_'+x,x,y+1.63,229.79,.125,1.63,.145,'wood');

  box('survey_counter',1667.21,y+.52,231.04,1.29,.52,.43,'plank');
  box('sample_stand',1671.11,y+.52,230.78,.63,.52,.39,'wood');
  box('case_bench',1672.43,y+.42,234.99,1.1,.42,.31,'wood');
  b.cyl(DRY_GALLERY_KEEPER.pos.x,y+1.81,DRY_GALLERY_KEEPER.pos.z,.41,1.81,'stone',ID+'keeper_solid').hidden=true;
  level.npcs.push(DRY_GALLERY_KEEPER);
  sign(v3(1664.20,y+1.41,235.92),'DRY CAVE / SURVEY',0,.69);
  sign(v3(1668.8,y+.67,230.18),'MELTWATER / SAMPLER',0);
  sign(v3(1675.65,y+.6,230.49),'FOOT GRADE / SUMMIT',0);
  sign(v3(1679.1,crest.y,237.72),'DRY CAVE / WALK DOWN',0);
  installed.add(level);
}
