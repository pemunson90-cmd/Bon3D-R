// Kit exchanges change the available vocabulary while retaining physical puzzle state.
// These routes and atlas contexts are reversible laboratory fixtures, not campaign canon.
const pad=(id,x,y,z,w,d,color,extra={})=>({id,x,y,z,w,h:1.3,d,color,...extra});
const ring=(id,x,y,z,label,extra={})=>({id,x,y,z,r:1.8,label,...extra});
const goal=(x,y,z)=>({x,y,z,r:2.1,label:'Land at the completed exchange'});
const course=data=>({anchors:[],winds:[],objects:[],sockets:[],gates:[],rings:[],requirements:[],stations:[],checkpoints:[],stages:[],signs:[],bounds:{minX:-12,maxX:80,minZ:-19,maxZ:19},...data});

export const EXPANSION_PUZZLES=[
  course({
    id:'15-nursery-exchange',name:'15 / Nursery Exchange',region:'Mourning Wood',
    subtitle:'CROSS-KIT PUZZLE / Heart, hands, then flight',kit:'heart',color:'#bbdf8d',
    description:'Grow a route with Heart On, exchange that kit for arms to climb it, then borrow a Wing on the canopy dock. The seed stays planted when the body kit changes. Two flights carry the result across the nursery park.',
    hint:'Stand behind the seed socket and hold HEART. Then visit the striped kit dock and tap GRAB to exchange Heart for arms.',
    spawn:{x:-3,y:0,z:0},
    platforms:[
      pad('nursery-floor',0,0,0,13,12,'#4f7655'),
      pad('first-growth',8,3.6,0,7,9,'#7e9c59',{h:4.9,requires:'nursery-socket'}),
      pad('canopy-growth',21,7.2,0,18,11,'#a6bc73',{h:8.5,requires:'nursery-socket'}),
      pad('nursery-lookout',44,12.2,0,14,13,'#c1d096',{h:3}),
      pad('pollinator-island',66,7.2,0,14,14,'#9cbd90',{h:3}),
    ],
    objects:[{id:'nursery-seed',x:3,y:0,z:-4,kind:'seed',socket:'nursery-socket',color:'#e1ee88'}],
    sockets:[{id:'nursery-socket',x:3,y:0,z:0,r:1.5,objectId:'nursery-seed',label:'Nursery root system'}],
    anchors:[
      {id:'nursery-lower-grip',x:4.1,y:5.3,z:0,kind:'climb',range:9,requires:'nursery-socket'},
      {id:'nursery-upper-grip',x:11.6,y:8.9,z:0,kind:'climb',range:9,requires:'nursery-socket'},
    ],
    winds:[{id:'pollinator-draft',x:31,y:11.2,z:0,w:10,h:14,d:10,vx:2,vy:32,vz:0,requires:'nursery-socket'}],
    stations:[
      {id:'root-exchange',x:-2,y:0,z:3,r:1.8,kits:['heart','arms'],label:'Root dock: Heart / arms',requires:'nursery-socket'},
      {id:'canopy-exchange',x:24,y:7.2,z:2,r:1.8,kits:['arms','wing'],label:'Canopy dock: arms / Wing',requires:'nursery-socket'},
    ],
    rings:[
      ring('nursery-heart',3,.7,2,'Planting approach',{kit:'heart'}),
      ring('nursery-lower',8,4.3,0,'Lower grown ledge',{kit:'arms'}),
      ring('nursery-canopy',17,7.9,0,'Canopy grown ledge',{kit:'arms'}),
      ring('nursery-lift',32,12.2,0,'Pollinator updraft',{kit:'wing',r:2.6}),
      ring('nursery-lookout-ring',44,12.9,0,'Lookout landing',{kit:'wing',r:2.3}),
      ring('nursery-flight',56,12,0,'Long nursery crossing',{kit:'wing',r:3.1}),
      ring('nursery-arrival',65,7.9,0,'Pollinator arrival',{kit:'wing',r:2.4}),
    ],
    checkpoints:[
      {id:'nursery-roots-saved',x:0,y:0,z:2,r:1.7,label:'Planted roots',requires:'nursery-socket',requiresRings:['nursery-heart']},
      {id:'nursery-canopy-saved',x:23,y:7.2,z:0,r:1.9,label:'Canopy exchange',requiresRings:['nursery-canopy']},
      {id:'nursery-lookout-saved',x:46,y:12.2,z:0,r:1.8,label:'Nursery lookout',requiresRings:['nursery-lookout-ring']},
    ],
    stages:[
      {id:'plant',label:'1. Plant the route',hint:'Walk behind the green socket, hold HEART, then visit the root dock at the left side of the starting pad.',rings:['nursery-heart'],events:['socket']},
      {id:'hands',label:'2. Climb what you grew',hint:'Tap GRAB at the root kit dock to borrow arms. Reel up each striped grip and Jump to mantle onto the two grown ledges.',rings:['nursery-lower','nursery-canopy'],events:['kit:arms','climb']},
      {id:'lift',label:'3. Trade hands for Wing',hint:'At the canopy dock, tap GRAB for Wing. Jump near the bank, hold JUMP in the teal draft and rise above the lookout before crossing.',rings:['nursery-lift','nursery-lookout-ring'],events:['kit:wing','wind']},
      {id:'crossing',label:'4. Carry the result onward',hint:'The lookout is a checkpoint. Jump from its far lip, hold JUMP through the flight ring, then release to land at the lower island.',rings:['nursery-flight','nursery-arrival'],events:['glide']},
    ],
    signs:[
      {x:-4,y:0,z:-3,title:'HEART PLANTS',detail:'Pull the seed to the circle'},
      {x:8,y:3.6,z:-3,title:'ARMS CLIMB',detail:'Forward reels; Jump mantles'},
      {x:25,y:7.2,z:-3,title:'WING CARRIES',detail:'Ride the draft before crossing'},
      {x:47,y:12.2,z:-4,title:'SECOND FLIGHT',detail:'Jump at the lip; lower island ahead'},
    ],
    goal:goal(70,7.2,0),requirements:['heart','socket','kit:arms','climb','kit:wing','glide','wind'],
    steps:['Plant the seed with Heart On from behind the socket.','At the root dock, tap GRAB to change to arms without resetting the planted world.','Climb both grown ledges with GRAB, forward reeling and JUMP mantle.','Change to Wing at the canopy dock; ride the updraft to the high lookout.','Use the lookout checkpoint, then jump and glide to the lower finishing island.'],
  }),
  course({
    id:'16-freight-exchange',name:'16 / Freight Exchange',region:'The Industrial Reanimation',
    subtitle:'CROSS-KIT PUZZLE / handling, clearance, attraction',kit:'arms',color:'#f4c488',
    description:'Throw a battery to raise a loading shutter, exchange arms for a compact torso to reach the service deck, then borrow Heart On and retrieve a counterweight. The counterweight builds the final bridge. Each kit solves a different physical obstacle.',
    hint:'GRAB the gold battery, carry it toward the floor socket, then face the socket and GRAB again to throw. The first exchange dock is beyond the shutter.',
    spawn:{x:-3,y:0,z:0},
    platforms:[
      pad('freight-floor',9,0,0,32,12,'#5b6c71'),
      pad('service-floor',29,0,0,24,9,'#7c8582'),
      pad('compact-service-roof',29,3,0,10,9,'#b09578',{h:1.8,low:true}),
      pad('freight-ramp',41,1.2,0,8,8,'#c7aa7d',{h:3,slopeX:.3}),
      pad('counterweight-deck',50,2.4,0,10,11,'#bda387'),
      pad('counterweight-shelf',51,2.4,-7,7,4,'#caaf83'),
      pad('counterweight-bridge',59,2.4,0,8,7,'#9fbdad',{requires:'counterweight-socket'}),
      pad('dispatch-island',68,2.4,0,12,13,'#82a391'),
    ],
    objects:[
      {id:'freight-battery',x:1,y:0,z:0,kind:'crate',socket:'freight-socket',color:'#ffcb74'},
      {id:'freight-weight',x:51,y:2.4,z:-7,kind:'crate',socket:'counterweight-socket',color:'#e4a8ca'},
    ],
    sockets:[
      {id:'freight-socket',x:11,y:0,z:0,r:2.2,objectId:'freight-battery',label:'Loading battery'},
      {id:'counterweight-socket',x:51,y:2.4,z:-1,r:1.5,objectId:'freight-weight',label:'Bridge counterweight'},
    ],
    gates:[{id:'freight-shutter',x:16,y:5,z:0,w:1,h:5,d:12,requires:'freight-socket'}],
    stations:[
      {id:'compact-exchange',x:21,y:0,z:0,r:1.8,kits:['arms','torso'],label:'Service dock: arms / torso',requires:'freight-socket'},
      {id:'heart-exchange',x:48,y:2.4,z:3,r:1.8,kits:['torso','heart'],label:'Salvage dock: torso / Heart'},
    ],
    rings:[
      ring('freight-loaded',19,0.7,0,'Loaded freight',{kit:'arms'}),
      ring('freight-compact',29,.5,0,'Compact service clearance',{kit:'torso',form:'torso'}),
      ring('freight-crest',44,2.8,0,'Service ramp crest',{kit:'torso',r:2}),
      ring('freight-salvage',51,3.1,1.6,'Counterweight salvage position',{kit:'heart'}),
      ring('freight-bridge-ring',58.5,3.1,0,'Counterweight bridge',{kit:'heart'}),
      ring('freight-dispatch',67,3.1,0,'Dispatch arrival',{kit:'heart',r:2.2}),
    ],
    checkpoints:[
      {id:'freight-loaded-saved',x:20,y:0,z:0,r:1.7,label:'Loading shutter passed',requires:'freight-socket',requiresRings:['freight-loaded']},
      {id:'freight-deck-saved',x:48,y:2.4,z:0,r:1.7,label:'Salvage deck',requiresRings:['freight-crest']},
    ],
    stages:[
      {id:'load',label:'1. Handle the battery',hint:'Use arms to carry the battery and throw it into the broad socket. Pass the shutter and collect the arms ring before changing kit.',rings:['freight-loaded'],events:['carry','throw','socket']},
      {id:'clearance',label:'2. Trade reach for clearance',hint:'Tap GRAB at the service dock for torso. Hold REV to charge, release through the low roof, then steer up the ramp.',rings:['freight-compact','freight-crest'],events:['kit:torso','rev']},
      {id:'salvage',label:'3. Attract the counterweight',hint:'Visit the side dock on the raised deck for Heart. Stand on the pink ring and hold HEART to draw the side-shelf weight into the bridge socket.',rings:['freight-salvage'],events:['kit:heart','heart']},
      {id:'dispatch',label:'4. Follow the bridge you made',hint:'Wait for the counterweight to latch and the pale bridge to become solid, then walk across to the common dispatch beacon.',rings:['freight-bridge-ring','freight-dispatch'],events:[]},
    ],
    signs:[
      {x:-2,y:0,z:-4,title:'ARMS LOAD',detail:'Carry, face the socket, throw'},
      {x:22,y:0,z:-3,title:'TORSO FITS',detail:'Change kit before entering'},
      {x:47,y:2.4,z:-3,title:'HEART RETRIEVES',detail:'Pull the counterweight to build a bridge'},
      {x:64,y:2.4,z:-4,title:'DISPATCH',detail:'All three kits did real work'},
    ],
    goal:goal(71,2.4,0),requirements:['carry','throw','socket','kit:torso','rev','kit:heart','heart'],
    steps:['Carry and throw the battery onto the first socket to raise the shutter.','Collect the arms freight ring, then tap GRAB at the service dock to become torso.','Charge REV, roll under the low roof and steer up the service ramp.','At the raised salvage dock, tap GRAB to change to Heart while keeping the shutter solved.','Pull the side-shelf counterweight onto its socket, then cross the new bridge and finish.'],
  }),
];
