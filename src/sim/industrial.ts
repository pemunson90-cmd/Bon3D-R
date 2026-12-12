import type { Builder, Level } from './level';
import type { Player, SimInput } from './player';
import { v3 } from './math';

export const CLUTCH = 'industrial_clutch';
export const ROTOR = 'industrial_rotor';
export const FREIGHT = 'industrial_yard_freight';
export const SERVICE = 'industrial_service';
export const AIRFLOW = 'industrial_airflow';
export const FAN = v3(619, -3, 24);
export const INSPECTION_POINTS = [v3(626,3.5,25),v3(621,2,21),v3(616,.5,22)];
// Shared dimensions drive both transport and animated tread geometry.
export const BELTS = [
  { x0: 2718, x1: 2738, z0: 348, z1: 352, y: 0, speed: -7 },
  { x0: 610, x1: 630, z0: 6, z1: 10, y: 0, speed: 4 },
  { x0: 606, x1: 630, z0: 30, z1: 34, y: 4, speed: -8 },
  { x0: 622, x1: 631, z0: 11.5, z1: 14.5, y: 0, speed: 8 },
];
export const SOCKET = v3(633, 0, 8);
export const PRESS = v3(635, 4, 32);
export const WINCH = v3(44, 0, 33);
export const SERVICE_CATCH = v3(621, 0, 13);

export function industrialObjective(flags: ReadonlySet<string>) {
  if (flags.has(AIRFLOW)) return 'The extraction fan is running permanently. From the south lip of the grate, jump and hold Jump toward the upper belt.';
  if (flags.has(SERVICE)) return 'The maintenance passage now links the loading floor to the release bench. The Yard freight route remains available.';
  if (flags.has(FREIGHT)) return 'Optional: the low RETURNS duct beside the drive blows parts out. Fold and steer against it with the clutch to reach its inside catch.';
  if (flags.has(CLUTCH)) return 'Clutch fitted: fold and steer against a belt to grip it. Bring the clutch back to the freight winch in Francis\'s Yard.';
  if (flags.has(ROTOR)) return 'The drive is seated. Walk up the side ramp, stand at the release bench and claim the magnetic clutch.';
  return 'Ride the lower belt folded under the sizing hood. Use Interact while folded in the round drive socket, then climb to the release bench.';
}

export function conveyor(p: Player, inp: SimInput, flags: ReadonlySet<string>, extension?: { speed: number }) {
  if (!p.grounded) return 0;
  const belt = BELTS.find(b => p.pos.x > b.x0 && p.pos.x < b.x1 && p.pos.z > b.z0 && p.pos.z < b.z1 && Math.abs(p.pos.y - p.r - b.y) < .16) ?? extension;
  if (!belt) return 0;
  const gripping = flags.has(CLUTCH) && p.form === 'torso' && inp.mx * belt.speed < -.1;
  return belt.speed * (gripping ? .12 : 1);
}

export function appendIndustrial(level: Level, b: Builder) {
  // A shallow catch floor makes a fall a walk back, not a death or a one-way trap.
  b.floor(598, 1, 643, 39, -3, 13, 'stone');
  // Factory retaining walls, not another suspended grass island.
  b.box(620.5, 2.5, 1, 22.5, 5.5, .35, 'plaster2');
  b.box(643, 2.5, 20, .35, 5.5, 19, 'iron');
  b.box(620.5, 2.5, 39, 22.5, 5.5, .35, 'plaster2');
  b.floor(599, 3, 610, 13, 0, 1, 'yard');
  b.floor(630, 3, 641, 13, 0, 1, 'yard');
  b.ramp(604, -2.98, 21, 604, .2, 13.5, 5, 'iron');
  b.ramp(635, .03, 11, 635, 4.06, 29, 5, 'iron');
  b.floor(630, 28, 641, 37, 4, 1, 'yard');
  b.floor(601, 28, 606, 37, 4, 1, 'yard');
  for (const belt of BELTS) {
    b.floor(belt.x0, belt.z0, belt.x1, belt.z1, belt.y, .5, 'iron');
    for (const z of [belt.z0 - .17, belt.z1 + .17]) b.floor(belt.x0, z - .12, belt.x1, z + .12, belt.y + .18, .35, 'copper');
  }
  // The sizing hood physically rejects standing. Side walls prevent walking around on the belt.
  b.box(619, 2.1, 8, 3, .8, 2.35, 'iron');
  for (const z of [5.8, 10.2]) b.box(619, .65, z, 3, .65, .2, 'copper');
  // Optional rediscovery: a fast, low material return beside the familiar body drive.
  b.floor(620,11.5,622,14.5,0,.5,'iron');
  b.box(625.5,2.1,13,5.5,.8,1.7,'iron');
  for (const z of [11.3,14.7]) b.box(625.5,.65,z,5.5,.65,.2,'copper');
  b.box(619.8, .65, 13, .2, .65, 1.7, 'iron');
  b.ramp(630.8, .015, 13, 634.8, .52, 13, 2.7, 'iron', .3);
  b.prop('shopsign', 632, 2.3, 13, Math.PI/2, .65, {text:'RETURNS / AGAINST FLOW'});
  b.prop('shopsign', 615.7, 1.85, 8, -Math.PI / 2, .8, {text:'FOLD FOR FITTING'});
  const gate = b.box(635, 5.7, 28, 2.5, 1.7, .15, 'gate');
  gate.hidden = true; gate.tag = 'gate';
  level.gates.push({id:'industrial_drive_gate', cols:[gate], rule:{flag:ROTOR}, pos:v3(635,4,28), yaw:Math.PI/2, w:5, h:3.4, style:'bars'});
  b.prop('gear', 633, .2, 8, 0, 1.1);
  b.prop('shopsign', 638.6, 2, 8, -Math.PI/2, .8, {text:'BODY DRIVE / FOLD + USE'});
  b.box(637.5, 4.6, 33, .7, .6, 1.3, 'copper');
  b.prop('gear', 637.5, 5.6, 33, 0, 1.3);
  b.prop('shopsign', 635.6, 6.4, 35.7, Math.PI, .85, {text:'RELEASE / STAND + USE'});
  for (const [x,z] of [[600,4],[640,4],[640,36],[600,36]]) {
    b.box(x, 5.5, z, .4, 8.5, .4, 'iron');
    b.prop('gear', x, 7, z, 0, 1.7);
  }
  b.box(620, 11, 36, 20, .45, .45, 'iron');
  b.prop('shopsign', 620, 9.5, 36, Math.PI, 1.4, {text:'INDUSTRIAL REANIMATION'});
  b.prop('shopsign', 605, 2.6, 4, 0, .8, {text:'RETURN ASSEMBLY / TRIAL FLOOR'});
  level.npcs.push({id:'industrial_fitter',kind:'ghoul',name:'Shift fitter',pos:v3(607.5,0,4.5),yaw:Math.PI});
  b.prop('shopsign', 606, 2.6, 12.5, Math.PI, .65, {text:'MAINTENANCE / INSIDE CATCH'});
  b.prop('shopsign', 631, 6.3, 28, 0, .8, {text:'WING INSPECTION / FAN START'});
  b.prop('shopsign', 615, -1.2, 25, Math.PI/2, .7, {text:'EXTRACTION / HOLD GLIDE'});
  b.floor(618.35,20.6,619.65,21.4,-2.98,.02,'copper');
  b.prop('shopsign',616,-1.2,21,Math.PI/2,.65,{text:'LAUNCH / HOLD JUMP'});
  level.updrafts.push({id:'industrial_extraction',pos:FAN,r:5.8,height:11,needFlag:AIRFLOW});
  level.activities.push({
    id:'industrial_wing_inspection',name:'Wing inspection',zone:'industrial',flag:AIRFLOW,
    needCapability:'glide',localFavor:false,failOnLanding:true,seconds:18,
    description:'Step off the upper edge and hold Glide through three inspection rings without landing. A miss resets on landing; the catch-floor ramp brings you back.',
    reward:'Extraction fan running permanently. From the south lip of the grate, jump and hold Jump toward the upper belt.',
    stages:[
      {pos:v3(631,4,29),radius:1.5},
      ...INSPECTION_POINTS.map(pos => ({pos,radius:1.5,gliding:true})),
    ],
  });
  level.signs.push({id:'industrial_instructions', pos:v3(606,0,5), yaw:0, title:'Fitting line (provisional)', text:[
    'Replacement joints go through this line before we fit them to customers. Today the test body supplies itself. Fold under the hood, then use the round drive socket.',
    'The clutch resists moving steel when you roll against it. Francis has a freight winch with a missing coupling. Return here at any time; the exit never locks.',
  ]});
  level.checkpoints.push(
    {id:'cp_industrial', name:'Industrial Reanimation / Fitting Line', pos:v3(604,0,8), yaw:.86},
    {id:'cp_industrial_press', name:'Industrial Reanimation / Release Bench', pos:v3(639,4,31), yaw:-Math.PI/2, needFlag:ROTOR},
  );
  level.doors.push(
    {id:'industrial_in', label:'Visit Industrial Reanimation', at:v3(35,0,35), to:v3(604,0,8), yaw:.86, checkpoint:'cp_industrial', needFlag:'rail_unlocked', hint:'Reunite with Francis before visiting his supplier.'},
    {id:'industrial_out', label:'Return to Francis\'s Yard', at:v3(602,0,6), to:v3(35,0,35), yaw:Math.PI/2, checkpoint:'cp_yard'},
    {id:'industrial_dispatch', label:'Return with the fitted clutch', at:v3(639,4,35), to:v3(35,0,35), yaw:Math.PI/2, checkpoint:'cp_yard', needFlag:CLUTCH},
    {id:'industrial_service_up', label:'Take maintenance passage to release bench', at:v3(606,0,11), to:v3(639,4,31), yaw:-Math.PI/2, checkpoint:'cp_industrial_press', needFlag:SERVICE, hint:'The inside catch sits behind the fast RETURNS duct. A fitted clutch can hold against its belt.'},
    {id:'industrial_service_down', label:'Take maintenance passage to loading floor', at:v3(640,4,29), to:v3(604,0,8), yaw:.86, checkpoint:'cp_industrial', needFlag:SERVICE},
    {id:'industrial_freight', label:'Ride repaired freight to the Works', at:v3(44,0,33), to:v3(17,14,-46.2), yaw:Math.PI/2, checkpoint:'cp_stationB', needFlag:FREIGHT, hint:'The freight winch needs a clutch from Industrial Reanimation. Fit it using Interact.'},
    {id:'industrial_freight_back', label:'Ride freight back to Francis', at:v3(15,14,-48.4), to:v3(44,0,33), yaw:-Math.PI/2, checkpoint:'cp_yard', needFlag:FREIGHT},
  );
  b.prop('shopsign', 33.8, 2.4, 35, Math.PI/2, .7, {text:'INDUSTRIAL / FITTING LINE'});
  b.floor(42.7,31.7,45.3,34.3,.04,.04,'copper');
  b.prop('gear', 45.5, 1.2, 33, 0, 1);
  b.prop('shopsign', 45.7, 2.8, 33, -Math.PI/2, .7, {text:'WORKS FREIGHT'});
}
