import type { Builder, Level } from './level';
import type { Game } from './game';
import { makeTerrain, type Collider } from './colliders';
import { lerp, smooth, v3, type V3 } from './math';
import { createTerrain, terrainFace, terrainHeight } from './terrain';

const ID = 'dead_end_allotment_fit_';
export const ALLOTMENT_LEAF_PINNED = ID + 'leaf_pinned';
export const ALLOTMENT_FITTER_ID = ID + 'fitter';
type Point = readonly [x: number, z: number];
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type ClearLine = (a: V3, b: V3) => boolean;

interface Yard {
  deck: number;
  apron: number;
  talk: V3;
  screw: V3;
  pin: V3;
  folded: Collider;
  leaf: Collider;
}
const yards = new WeakMap<Level, Yard>();
const longThrows = new WeakSet<Game>();
const WEST: readonly Point[] = [[100.4,48.25],[104.8,48.82],[109.4,49.15],[114.42,49.4]];
const EAST: readonly Point[] = [[122.58,49.4],[126.85,50.2],[130.12,51.78],[133.8,53.7]];

function sampledGround(level: Level) {
  const common = level.colliders.find(c => c.id === 'b1_ground')?.terrain;
  const backing = level.colliders.find(c => c.id === 'dead_end_backing_landmass')?.terrain;
  if (!common || !backing) throw new Error('Allotment fitting yard requires the installed common and backing terrain');
  return (x: number, z: number): number => {
    const old = terrainHeight(common, x, z), base = terrainHeight(backing, x, z);
    if (old === null && base === null) throw new Error('Allotment fitting point outside installed ground: ' + x + ', ' + z);
    return Math.max(old ?? -Infinity, base ?? -Infinity);
  };
}

function pathRows(points: readonly Point[], width: number, deck: number, shedAtEnd: boolean,
  ground: ReturnType<typeof sampledGround>) {
  let distance = 0;
  const stations = points.slice(0,-1).flatMap(([x,z], i) => {
    const [ex,ez] = points[i+1], length = Math.hypot(ex-x,ez-z), count = Math.ceil(length);
    const samples = Array.from({ length: count }, (_, j) => {
      const t = j/count;
      return { x: lerp(x,ex,t), z: lerp(z,ez,t), distance: distance+t*length };
    });
    distance += length;
    return samples;
  });
  const [x,z] = points[points.length-1];
  stations.push({x,z,distance});
  return stations.map((p,i) => {
    const a = stations[Math.max(0,i-1)], b = stations[Math.min(stations.length-1,i+1)];
    const dx = b.x-a.x, dz = b.z-a.z, length = Math.hypot(dx,dz);
    const t = p.distance/distance, shed = shedAtEnd ? t : 1-t;
    const blend = smooth(shed);
    const shedEnd = stations[shedAtEnd ? stations.length-1 : 0];
    const shift = deck-ground(shedEnd.x,shedEnd.z)-.028;
    return [-width/2,0,width/2].map(offset => {
      const x = p.x + dz*offset/length, z = p.z - dx*offset/length;
      const natural = ground(x,z)+.028;
      const center = ground(p.x,p.z)+.028+shift*blend;
      return v3(x,lerp(natural+shift*blend,center,blend),z);
    });
  });
}

function installPath(level: Level, b: Builder, name: string, rows: V3[][], railFromShed: boolean) {
  const base = Math.min(...rows.flat().map(p => p.y))-.56;
  const terrain = createTerrain(base);
  const lower = (p: V3) => v3(p.x,base,p.z);
  for (let i=1;i<rows.length;i++) for (let j=1;j<rows[i].length;j++) {
    const a=rows[i-1][j-1], d=rows[i-1][j], nextA=rows[i][j-1], c=rows[i][j];
    terrainFace(terrain,a,c,d,'stone'); terrainFace(terrain,a,nextA,c,'stone');
    terrainFace(terrain,lower(a),lower(d),lower(c),'brick');
    terrainFace(terrain,lower(a),lower(c),lower(nextA),'brick');
  }
  const end=rows[rows.length-1];
  const rim=[...rows[0],...rows.slice(1).map(row=>row[2]),end[1],end[0],...rows.slice(1,-1).reverse().map(row=>row[0])];
  for (let i=0;i<rim.length;i++) {
    const a=rim[i], b=rim[(i+1)%rim.length];
    terrainFace(terrain,a,b,lower(b),'brick'); terrainFace(terrain,a,lower(b),lower(a),'brick');
  }
  level.colliders.push(makeTerrain(ID+name,terrain));
  if (!railFromShed) return;
  for (const side of [0,2]) {
    for (let i=Math.floor(rows.length*.39);i<rows.length-1;i++) {
      const a=rows[i][side], z=rows[i+1][side];
      const rail=b.ramp(a.x,a.y+.91,a.z,z.x,z.y+.91,z.z,.13,'wood',.64);
      rail.id=ID+name+'_kerb_'+side+'_'+i;
    }
  }
}

export function allotmentFittingPose(game: Game) {
  const yard = yards.get(game.level);
  if (!yard) return null;
  return { yard, pinned: game.flags.has(ALLOTMENT_LEAF_PINNED), long: longThrows.has(game) };
}

export function restoreAllotmentFittings(game: Game) {
  const yard = yards.get(game.level);
  if (!yard) return;
  longThrows.delete(game);
  const pinned = game.flags.has(ALLOTMENT_LEAF_PINNED);
  yard.folded.on = !pinned;
  yard.leaf.on = pinned;
}

export function allotmentFittingsInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const pose = allotmentFittingPose(game);
  if (!pose || !game.player.grounded) return;
  const { yard,pinned,long } = pose;
  const player = game.player;
  const offer = (p: V3, label: string, kind: string, act: () => void, range = 1.73) => {
    if (Math.abs(player.pos.y-player.r-p.y)<.68 && Math.hypot(player.pos.x-p.x,player.pos.z-p.z)<range
      && clearLine(player.pos,v3(p.x,p.y+.72,p.z))) consider(p,range,label,kind,act);
  };
  offer(yard.talk,'Talk to the fitting keeper','talk',()=>game.say([
    { who:'Fitting keeper', text:pinned
      ? 'I rolled the sizing blocks straight onto the apron. The inspector says I must still allow room for his clipboard.'
      : 'I fit the boards while the inhabitants can still complain about their length. The south leaf stops short of the apron. Set the screw to the long throw, then pin the leaf so it bears on the stone shoe.' },
    { who:'Fitting keeper', text:'Meadow walk on the west, ridge walk on the east. Both doors are public.' },
  ]));
  offer(yard.screw,pinned?'Inspect the seated screw':long?'Set screw to short throw':'Set screw to long throw',pinned?'read':'lever',()=>{
    if (pinned) { game.toast('Long throw pinned. The leaf bears on the stone shoe.'); return; }
    if (long) longThrows.delete(game); else longThrows.add(game);
    game.sfx('lever',yard.screw.x,yard.screw.y,yard.screw.z);
    game.toast(long?'Short throw. The gauge falls inside the white mark.':'Long throw. The gauge reaches the white bearing mark.');
  });
  if (!pinned) offer(yard.pin,'Pin the loading leaf','lever',()=>{
    if (!long) { game.sfx('deny'); game.toast('The leaf would hang short of the apron. Set the screw to the long throw.'); return; }
    game.flags.add(ALLOTMENT_LEAF_PINNED);
    restoreAllotmentFittings(game);
    game.sfx('unlock',yard.pin.x,yard.pin.y,yard.pin.z);
    if (game.save()) game.toast('Leaf pinned. Walk straight out to the work apron.');
  });
}


export function appendAllotmentFittings(level: Level, b: Builder) {
  if (yards.has(level)) return;
  const ground=sampledGround(level);
  const deck=Math.max(...[114.32,118.5,122.69].flatMap(x=>[46.63,49.4,52.61].map(z=>ground(x,z))))+.12;
  const apron=Math.max(deck-1.03,...[117.56,119.12,121.18].flatMap(x=>[55.48,57.62].map(z=>ground(x,z)+.075)));
  const floor=(id:string,x0:number,z0:number,x1:number,z1:number,y:number,thick:number,mat:string)=>{
    b.floor(x0,z0,x1,z1,y,thick,mat).id=ID+id;
  };
  const box=(id:string,x:number,y:number,z:number,hx:number,hy:number,hz:number,mat:string)=>
    b.box(x,y,z,hx,hy,hz,mat,0,ID+id);
  const at=(x:number,z:number)=>v3(x,ground(x,z),z);
  const post=(p:V3,title:string,yaw:number)=>{
    b.prop('shopsign',p.x,p.y+1.37,p.z,yaw,.62,{text:title});
  };

  installPath(level,b,'meadow_walk',pathRows(WEST,3.35,deck,true,ground),true);
  installPath(level,b,'ridge_walk',pathRows(EAST,3.35,deck,false,ground),false);
  floor('shed',114.3,46.62,122.7,52.67,deck,.41,'plank');
  floor('work_apron',117.56,55.4,121.14,57.72,apron,.46,'stone');
  installPath(level,b,'work_grade',pathRows([[119.35,57.64],[119.32,59.01],[119.53,60.2]],2.48,apron,false,ground),false);
  for (const x of [114.62,117.49,121.96]) for (const z of [46.92,52.35]) {
    const h=deck-ground(x,z)+.18;
    box('shed_pier_'+x+'_'+z,x,deck-h/2,z,.23,h/2,.27,'brick');
  }
  for (const x of [117.82,120.88]) {
    const h=apron-ground(x,56.5)+.17;
    box('apron_pier_'+x,x,apron-h/2,56.5,.22,h/2,.54,'brick');
  }

  // The meadow and ridge apertures face each other. The leaf sits on the third, south sill.
  box('north_back',118.5,deck+1.36,46.76,4.12,1.36,.15,'plank');
  for (const x of [114.43,122.57]) {
    box('door_north_'+x,x,deck+1.37,47.15,.19,1.37,.53,'wood');
    box('door_south_'+x,x,deck+1.37,51.91,.19,1.37,.65,'wood');
    box('lintel_'+x,x,deck+2.97,49.52,.23,.25,2.84,'wood');
  }
  box('south_left',115.91,deck+1.36,52.52,1.51,1.36,.15,'plank');
  box('south_right',121.63,deck+1.36,52.52,1.02,1.36,.15,'plank');
  box('south_head',119.04,deck+3.09,52.59,1.62,.20,.18,'wood');
  b.ramp(118.5,deck+3.17,46.38,118.5,deck+3.78,49.43,9.06,'roof',.31).id=ID+'roof_back';
  b.ramp(118.5,deck+3.78,49.43,118.5,deck+3.15,52.92,9.06,'roof',.31).id=ID+'roof_front';

  box('fitting_table',118.84,deck+.53,47.38,1.36,.53,.53,'plank');
  box('screw_bracket',121.39,deck+.48,51.78,.37,.48,.38,'wood');
  box('pin_bracket',116.87,deck+.48,51.85,.28,.48,.32,'wood');
  floor('apron_bearing',117.59,55.42,120.56,55.69,apron+.019,.058,'copper');

  const folded=box('leaf_folded',119.03,deck+1.425,52.73,1.52,1.425,.125,'wood');
  folded.hidden=true;
  const leaf=b.ramp(119.03,deck,52.48,119.03,apron+.011,55.53,3.04,'plank',.21);
  leaf.id=ID+'leaf_open';
  leaf.hidden=true;
  leaf.on=false;
  level.rootWalks.push({flag:ALLOTMENT_LEAF_PINNED,col:leaf});

  const resident=v3(116.04,deck,47.27);
  b.cyl(resident.x,deck+1.88,resident.z,.39,1.88,'stone',ID+'keeper_solid').hidden=true;
  level.npcs.push({id:ALLOTMENT_FITTER_ID,kind:'ghost',name:'Fitting keeper',pos:resident,yaw:0});
  const yard={deck,apron,talk:v3(116.15,deck,48.35),screw:v3(121.4,deck,51.12),
    pin:v3(117.05,deck,51.21),folded,leaf};
  yards.set(level,yard);

  post(at(100.68,47.0),'FITTINGS / RIDGE',Math.PI/2);
  post(at(133.07,52.35),'FITTINGS / MEADOW',0);
  post(v3(114.18,deck+1.38,49.39),'PUBLIC FITTING SHED',-Math.PI/2);
  post(v3(122.86,deck+1.38,49.39),'PUBLIC FITTING SHED',Math.PI/2);
  post(v3(119.03,apron,57.35),'WORK APRON',0);
}
