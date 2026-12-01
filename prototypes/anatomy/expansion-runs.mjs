// Longer linked movement runs. All spaces and routes are reversible lab fixtures.
const pad=(id,x,y,z,w,d,color,extra={})=>({id,x,y,z,w,d,h:1.3,color,...extra});
const ring=(id,x,y,z,label,extra={})=>({id,x,y,z,r:1.65,label,...extra});
const shift=(items,prefix,dx=0,dy=0,dz=0)=>items.map(item=>({...item,id:prefix+item.id,x:item.x+dx,y:item.y+dy,z:item.z+dz,...(item.requires?{requires:prefix+item.requires}:{}),...(item.objectId?{objectId:prefix+item.objectId}:{}),...(item.socket?{socket:prefix+item.socket}:{})}));
const empty=()=>({platforms:[],anchors:[],winds:[],objects:[],sockets:[],gates:[],rings:[]});
function segment(data,prefix,dx=0,dy=0,dz=0){const out=empty();for(const key of Object.keys(out))out[key]=shift(data[key]||[],prefix,dx,dy,dz);return out;}
function join(...segments){const out=empty();for(const s of segments)for(const k of Object.keys(out))out[k].push(...s[k]);return out;}
const cp=(id,x,y,z,label,requiresRings)=>({id,x,y,z,r:1.8,label,requiresRings});
const stage=(id,label,hint,rings,events)=>({id,label,hint,rings,events});
const base={stations:[],requirements:[],bounds:{minX:-12,maxX:105,minZ:-22,maxZ:24}};

const swing={
  platforms:[pad('bank',0,0,0,10,9,'#497a56'),pad('far-bank',17,0,0,14,10,'#638d57')],
  anchors:[{id:'branch',x:8,y:7,z:0,kind:'swing',range:9}],
  rings:[ring('arc',8,1.7,0,'Branch arc',{r:2.3}),ring('bank-ring',15,.7,0,'Far-bank landing')],
};
const climb={
  platforms:[pad('street',0,0,0,10,10,'#524769'),pad('low-roof',7,4,0,7,8,'#77648a',{h:5.3}),pad('high-roof',16,8,0,9,9,'#947aa4',{h:9.3})],
  anchors:[{id:'low-hold',x:3.1,y:5.7,z:0,kind:'climb',range:9},{id:'high-hold',x:11.1,y:9.7,z:0,kind:'climb',range:9}],
  rings:[ring('low-ring',7,4.7,0,'Lower watch roof'),ring('high-ring',16,8.7,0,'Upper watch roof')],
};
const hang={
  platforms:[pad('departure',0,3,0,11,10,'#605c89'),pad('observatory',25,2,0,13,12,'#8b7bb0')],
  anchors:[{id:'hook',x:9,y:11,z:0,kind:'swing',range:10}],
  rings:[ring('swing-ring',9,5.8,0,'High swing window',{r:2.6}),ring('flight-ring',17,5,0,'Long flight window',{r:3}),ring('landing-ring',23,2.8,0,'Crown observatory',{r:2.4})],
};
const service={
  platforms:[pad('floor',5,0,0,24,10,'#906c5a'),pad('hatch',6,3,0,6,10,'#be9072',{h:1.8,low:true}),pad('ramp',17,1.5,0,10,9,'#c7ac8c',{h:3.5,slopeX:.3}),pad('pass',31,2,0,11,12,'#d0a481')],
  rings:[ring('hatch-ring',6,.5,0,'Compact service hatch',{form:'torso'}),ring('launch-ring',21,3.2,0,'Tray launch',{r:2.1}),ring('flight-ring',25,3.5,0,'Rebuilt Wing transfer',{r:2.8,form:'upright'}),ring('pass-ring',30,2.7,0,'Serving pass landing')],
};
const legs={
  platforms:[pad('start',-1,0,0,10,10,'#6692a0'),pad('step-one',7,.8,0,5,8,'#89b9c8'),pad('step-two',14,1.6,0,5,8,'#9ac9d7'),pad('summit',22,2.8,0,9,10,'#b5dce4')],
  rings:[ring('one',7,1.5,0,'First rhythm landing'),ring('two',14,2.3,0,'Second rhythm landing'),ring('three',21,3.5,0,'High rhythm landing')],
};
const wind={
  platforms:[pad('boardwalk',0,1,0,12,11,'#568c8f'),pad('lighthouse',22,6,0,13,12,'#87beb8',{h:3})],
  winds:[{id:'draft',x:7,y:5,z:0,w:10,h:14,d:10,vx:2,vy:32,vz:0}],
  rings:[ring('draft-ring',8,6,0,'Updraft ascent',{r:2.6}),ring('arrival-ring',20,6.8,0,'High finish approach',{r:2.3})],
};
const growth={
  platforms:[pad('floor',0,0,0,13,12,'#4e7150'),pad('root',8,3.6,0,7,9,'#7c9957',{h:4.9,requires:'socket'}),pad('crown',17,7.2,0,10,10,'#a4b967',{h:8.5,requires:'socket'})],
  objects:[{id:'seed',x:3,y:0,z:-4,kind:'seed',socket:'socket',color:'#d7eb7b'}],
  sockets:[{id:'socket',x:3,y:0,z:0,r:1.5,objectId:'seed',label:'Relay nursery'}],
  anchors:[{id:'root-hold',x:4.1,y:5.3,z:0,kind:'climb',range:9,requires:'socket'},{id:'crown-hold',x:11.6,y:8.9,z:0,kind:'climb',range:9,requires:'socket'}],
  rings:[ring('root-ring',8,4.3,0,'Grown root landing'),ring('crown-ring',17,7.9,0,'Grown crown landing')],
};

export const EXPANSION_RUNS=[
  {...base,...join(segment(swing,'canopy-'),segment(climb,'watch-',20),segment(hang,'sky-',40,5,4)),
    id:'12-canopy-marathon',name:'12 / Canopy Marathon',region:'Mourning Wood',subtitle:'LONG RUN / creek swing, watch roofs, sky transfer',kit:'armwing',color:'#b9d994',
    description:'A continuous seventy-metre canopy circuit. Swing over the creek, climb the watch roofs, turn onto the upper branch and convert a second swing into a long Wing landing.',
    hint:'Start with a bank-edge jump and rising GRAB. Each safe terrace marks a new stage and recovery checkpoint.',spawn:{x:-2,y:0,z:0},goal:{x:68,y:7,z:4,r:2.1,label:'Canopy circuit finish'},
    requirements:['swing','climb','glide'],
    checkpoints:[cp('canopy-bank',19,0,0,'Creek crossed',['canopy-arc','canopy-bank-ring']),cp('canopy-roof',38,8,0,'Watch roof',['watch-low-ring','watch-high-ring'])],
    stages:[stage('creek','1 / Creek momentum','Jump near the edge, catch while rising, swing through the ring and JUMP to release.',['canopy-arc','canopy-bank-ring'],['swing']),stage('watch','2 / Watch-roof climb','GRAB each striped hold, reel forward, then JUMP near its top to mantle.',['watch-low-ring','watch-high-ring'],['climb']),stage('sky','3 / Sky transfer','Turn toward the upper branch. Catch after jumping from its lip, release upward through the ring and hold JUMP to glide.',['sky-swing-ring','sky-flight-ring','sky-landing-ring'],['glide'])],
    signs:[{x:1,y:0,z:3,title:'01 CREEK',detail:'Jump, catch, release'},{x:20,y:0,z:-3,title:'02 WATCH ROOFS',detail:'Two striped grips'},{x:40,y:8,z:7,title:'03 SKY TRANSFER',detail:'Swing into Wing'}],
    steps:['Cross the creek with a short rope catch and upward release.','Touch the far-bank recovery pad, then climb both watch roofs.','At the upper recovery pad turn toward the offset branch.','Jump near its lip, catch the gold hook, swing through the ring and release upward.','Glide through the flight window and land at the crown observatory.'],
  },
  {...base,...join(segment(service,'service-'),segment(legs,'rhythm-',40,2,-4),segment(wind,'breeze-',68,3.8,2)),
    id:'13-grand-service',name:'13 / Grand Service Circuit',region:'Bone Appetit',subtitle:'LONG RUN / torso launch, leg rhythm, coastal lift',kit:'wing',color:'#efbd9a',
    description:'A ninety-six-metre linked service route. A low hatch demands collapse, a tray launch demands reconstruction, three offset ledges reward landing rhythm, and a final current lifts you onto the high serving deck.',
    hint:'Collapse and charge through the service hatch. Rebuild after the launch; the offset ice steps and final draft continue the run.',spawn:{x:-3,y:0,z:0},goal:{x:93,y:9.8,z:2,r:2.1,label:'Grand service finish'},
    requirements:['form','rev','chain','glide','wind'],
    checkpoints:[cp('service-pass',34,2,0,'Serving pass',['service-hatch-ring','service-launch-ring','service-flight-ring','service-pass-ring']),cp('rhythm-summit',63,4.8,-4,'Rhythm summit',['rhythm-one','rhythm-two','rhythm-three'])],
    stages:[stage('service','1 / Full-body service','Collapse, charge, roll up the tray, jump and reconstruct in the air for a Wing transfer.',['service-hatch-ring','service-launch-ring','service-flight-ring','service-pass-ring'],['rev','form','glide']),stage('rhythm','2 / Offset leg rhythm','Turn toward the blue steps. Jump again just after landing, and pass each ring before the next jump.',['rhythm-one','rhythm-two','rhythm-three'],['chain']),stage('breeze','3 / High serving deck','Turn across the summit toward the teal draft. Hold the Wing in the column until above the deck, then cross and land.',['breeze-draft-ring','breeze-arrival-ring'],['wind'])],
    signs:[{x:0,y:0,z:3,title:'01 SERVICE HATCH',detail:'Compact route'},{x:39,y:2,z:-7,title:'02 LEG RHYTHM',detail:'Landing window'},{x:68,y:4.8,z:5,title:'03 HIGH DECK',detail:'Ride the current'}],
    steps:['FORM into torso and REV through the low hatch.','At the tray lip, JUMP, reconstruct, and hold JUMP to glide to the first recovery pad.','Turn to the blue stepping route and keep a landing-jump rhythm across three rising ledges.','Touch the summit recovery pad and turn toward the teal column.','Ride the Wing current until above the high deck, then steer across and land.'],
  },
  {...base,...join(segment(growth,'nursery-'),segment(service,'relay-',28,7.2,-3),segment(wind,'crown-',66,8.2,4)),
    id:'14-whole-body-relay',name:'14 / Whole Body Relay',region:'Mourning Wood',subtitle:'LONG RUN / grow, climb, collapse, rebuild, soar',kit:'all',color:'#bddc9a',
    description:'A ninety-four-metre relay joining world-changing Heart attraction, arm climbing, compact rolling, aerial reconstruction and an elevated wind exit. Every stage uses the state left by your last action.',
    hint:'Plant the seed with HEART, climb the grown ledges, then follow the upper service route and the final wind crossing.',spawn:{x:-3,y:0,z:0},goal:{x:91,y:14.2,z:4,r:2.1,label:'Whole-body relay finish'},
    requirements:['heart','socket','climb','form','rev','glide','wind'],
    checkpoints:[cp('nursery-crown',19,7.2,0,'Grown crown',['nursery-root-ring','nursery-crown-ring']),cp('relay-pass',60,9.2,-3,'Relay pass',['relay-hatch-ring','relay-launch-ring','relay-flight-ring','relay-pass-ring'])],
    stages:[stage('nursery','1 / Grow your route','Stand behind the green socket and attract the seed. Climb both new holds to reach the crown.',['nursery-root-ring','nursery-crown-ring'],['heart','socket','climb']),stage('relay','2 / Upper service run','Turn onto the service bridge. Collapse, REV through its hatch, launch and reconstruct for the Wing transfer.',['relay-hatch-ring','relay-launch-ring','relay-flight-ring','relay-pass-ring'],['form','rev','glide']),stage('crown','3 / Wind crown','Cross to the offset current. Hold Wing in its centre until above the destination, then steer toward the final crown.',['crown-draft-ring','crown-arrival-ring'],['wind'])],
    signs:[{x:0,y:0,z:4,title:'01 NURSERY',detail:'Heart grows holds'},{x:27,y:7.2,z:-6,title:'02 UPPER SERVICE',detail:'Fold, launch, rebuild'},{x:66,y:9.2,z:7,title:'03 WIND CROWN',detail:'Final high landing'}],
    steps:['Attract the seed into its nursery and climb the two grown holds.','Touch the crown recovery pad; turn onto the offset service bridge.','Collapse and charge through the hatch, then reconstruct after jumping from the tray lip.','Land on the relay pass and touch its recovery pad.','Turn to the final updraft, gain enough height and glide to the crown finish.'],
  },
];
