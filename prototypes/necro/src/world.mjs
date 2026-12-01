// Atlas 2 only. Shared collision and visible surfaces, provisional geography.
import { appendQuays } from './quays-world.mjs';
const surfaces = [];
const solids = [];
const decor = [];
const interactions = [];

// Shared physical volume: simulation, view and camera use one underside definition.
export function surfaceBase(surface) {
  if(surface.ramp) return Math.min(surface.ramp.from,surface.ramp.to)-.25;
  const thickness=surface.scene==='city'&&surface.y===0&&!surface.id.includes('bridge')?3.85:.22;
  return surface.y-thickness;
}

const addFloor = (id,x0,x1,z0,z1,y,color=0x536270,scene='city',extra={}) => surfaces.push({id,scene,x0,x1,z0,z1,y,color,...extra});
const addSolid = (id,x0,x1,z0,z1,y0,y1,color=0x34374c,scene='city',extra={}) => solids.push({id,scene,x0,x1,z0,z1,y0,y1,color,...extra});
const action = (id,kind,label,x,y,z,extra={}) => interactions.push({id,kind,label,x,y,z,scene:'city',radius:2.15,...extra});
const building = (id,x0,x1,z0,z1,height,color,extra={}) => {
  addSolid(id,x0,x1,z0,z1,0,height,color,'city',extra);
  // Gables are authored walkable slopes, so a rooftop landing cannot fall into art.
  if(!extra.flat){
    const middle=(x0+x1)/2,rise=(x1-x0)/4,roof=extra.roofColor||0x413e58;
    addFloor(`${id}_roof_west`,x0,middle,z0,z1,height,roof,'city',{ramp:{axis:'x',from:height,to:height+rise}});
    addFloor(`${id}_roof_east`,middle,x1,z0,z1,height,roof,'city',{ramp:{axis:'x',from:height+rise,to:height}});
  }
  decor.push({type:'building',id,x0,x1,z0,z1,height,color,authoredRoof:!extra.flat,...extra});
};

// Street slabs leave the canal promenade and station descents physically open.
addFloor('civic_streets',-38,1,-38,32,0,0x57616d);
addFloor('west_lane',-49,-38,-24,24,0,0x505a68);
addFloor('south_square',-49,8,24,32,0,0x57616d);
// Split the southern plaza around the descent rather than masking its ramp.
surfaces.pop();
addFloor('south_square_east',-38,8,24,32,0,0x57616d);
addFloor('south_square_west',-49,-46,24,32,0,0x57616d);
addFloor('south_station_ramp',-46,-38,24,40,0,0x687482,'city',{ramp:{axis:'z',from:0,to:-4}});
addFloor('north_station_ramp',-46,-38,-42,-24,-4,0x687482,'city',{ramp:{axis:'z',from:-4,to:0}});
addFloor('north_canal_landing',-10,8,-41,-38,0,0x5d6673);
addFloor('canal_north_ramp',1,7,-38,-26,0,0x4e6570,'city',{ramp:{axis:'z',from:0,to:-3}});
addFloor('canal_walk',1,7,-26,8,-3,0x40545f);
addFloor('canal_south_ramp',1,7,8,20,-3,0x4e6570,'city',{ramp:{axis:'z',from:-3,to:0}});
addFloor('canal_south_landing',1,8,20,32,0,0x57616d);
addFloor('undertaking_court',-38,-8,-42,-38,0,0x5c5969);
addFloor('financial_streets',18,49,-34,32,0,0x626375);
addFloor('financial_ramp',36,44,-42,-26,-4,0x777884,'city',{ramp:{axis:'z',from:-4,to:0}});
// Exclude the ramp from the east street slab.
const east = surfaces.find(s=>s.id==='financial_streets');
east.z0=-26;
addFloor('financial_north_west',18,36,-34,-26,0,0x626375);
addFloor('financial_north_east',44,49,-34,-26,0,0x626375);
addFloor('permit_bridge',7,19,14,22,0,0x87939a);
addFloor('closed_north_bridge',7,19,-34,-28,0,0x687682);
addSolid('permit_gate',8.1,9.1,13.7,22.3,-4,9,0xa9845d,'city',{unless:'permit',gate:true});
addSolid('north_gate',8.1,9.1,-34.3,-27.7,-4,9,0xa9845d,'city',{unless:'permit',gate:true});
addSolid('financial_embankment_gate',17.5,18,-51,36,-4,24,0xa9845d,'city',{unless:'permit',gate:true});
addSolid('financial_station_gate',35.7,44.3,-38,-37.4,-4,9,0xa9845d,'city',{unless:'permit',gate:true});
// Broad perimeter railway cuttings, connected by the same loop used by the train.
addFloor('rail_south',-57,57,36,48,-4,0x343e4b);
addFloor('rail_north',-57,57,-48,-40,-4,0x343e4b);
addFloor('rail_west',-57,-50,-40,36,-4,0x343e4b);
addFloor('rail_east',50,57,-40,36,-4,0x343e4b);
addFloor('arrival_platform',-48,-35,37,44,-4,0x7c8588);
addFloor('undertaking_platform',-48,-35,-46,-40,-4,0x7c8588);
addFloor('financial_platform',33,47,-46,-40,-4,0x7c8588);

// Roof circuit: west ramp, shared roof lanes, crosswalk, optional jump perch.
addFloor('roof_ramp',-47,-39,-8,12,0,0x946c69,'city',{ramp:{axis:'z',from:6,to:0}});
addFloor('roof_landing',-47,-31,-13,-8,6,0x8d6664);
building('roof_west',-38,-29,-35,-12,5.8,0x56516e,{flat:true});
building('roof_east',-26,-16,-35,-12,5.8,0x64516c,{flat:true});
addFloor('roof_west_walk',-38,-29,-35,-12,6,0x9d7370);
addFloor('roof_east_walk',-26,-16,-35,-12,6,0xa87a74);
addFloor('roof_crosswalk',-29,-26,-20,-16,6,0xb48b6f);
building('keepsake_perch',-13,-7,-32,-26,5.8,0x5c5975,{flat:true});
addFloor('keepsake_roof',-13,-7,-32,-26,6,0xa47d84);
addSolid('roof_chimney',-35.3,-33.5,-29,-27,6,8.8,0x4a465c);
addSolid('roof_water_tank',-23,-20,-17,-14,6,9.2,0x4d5860);
// The low lintel admits a folded torso; the north ramp offers a standing route.
addSolid('canal_lintel',1,7,-6,-4,-2.02,0.4,0x343d4d);
addSolid('canal_outer_wall',7,8,-26,8,-3,0.3,0x4a5564);
addSolid('canal_inner_wall',0.45,1,-26,8,-3,0.7,0x4a5564);

building('dead_letter_office',-31,-20,-7,1,7.5,0x746075,{sign:'DEAD LETTER OFFICE',signSide:'south',roofColor:0x4d465d});
building('joint_custody',-17,-8,8,16,8,0x536c70,{sign:'JOINT CUSTODY',signSide:'south',roofColor:0x344e5d});
building('undertaker',-34,-23,-47,-42,11,0x4f5366,{sign:'UNDERTAKING',signSide:'south',roofColor:0x393a53});
building('monthly_leave',-49,-41,-23,-14,8.6,0x61576c,{sign:'MONTHLY LEAVE',signSide:'east',roofColor:0x413b55});
building('red_fright_club',-17,-5,23,31,10,0x655274,{sign:'LILITH / AFTER HOURS',signSide:'north',roofColor:0x38364d});
building('bank',29,44,-21,-8,15,0x6a657e,{sign:'FINANCIAL CRYPT',signSide:'south',roofColor:0x41445f});
building('estate',26,36,6,15,9,0x6a5c70,{sign:'ETERNAL LETTINGS',signSide:'south',roofColor:0x463c58});
building('insurance',40,49,22,31,12,0x596b72,{sign:'MARROW TOMORROW',signSide:'north',roofColor:0x3c4f5b});
// Landmark and street furniture are actual solid masses, with readable open routes.
addSolid('clock_base',-12,-5,-6,1,0,1.2,0x897f86);
addSolid('clock_column',-10.4,-6.6,-4.4,-0.6,1.2,13.8,0x666377);
decor.push({type:'clock',x:-8.5,y:13.8,z:-2.5});
addSolid('office_counter',-7,7,-1,0.5,0,1.25,0x73625f,'office');
addFloor('office_floor',-12,12,-12,12,0,0x867263,'office');
addSolid('office_north_wall',-12.3,12.3,-12.3,-12,0,6.5,0x554d66,'office');
addSolid('office_west_wall',-12.3,-12,-12,12,0,6.5,0x554d66,'office');
addSolid('office_east_wall',12,12.3,-12,12,0,6.5,0x554d66,'office');
// Front wall is intentionally open for the viewing camera; door travel is explicit.
addSolid('office_sorting_left',-10,-7,-10,-4,0,3.6,0x6b5755,'office');
addSolid('office_sorting_right',7,10,-10,-4,0,3.9,0x6b5755,'office');
addFloor('office_gallery',-11.8,-7.8,-10,0,3.8,0xa68772,'office');
addFloor('office_gallery_ramp',-11.8,-7.8,0,10,0,0x977962,'office',{ramp:{axis:'z',from:3.8,to:0}});
decor.push({type:'office',scene:'office'});

const stations = [
  {id:'arrival',name:'Last Stop Central',x:-42,y:-4,z:40,scene:'city',railIndex:0},
  {id:'undertaking',name:'Undertaking Exchange',x:-42,y:-4,z:-42,scene:'city',railIndex:5},
  {id:'financial',name:'Financial Crypt',x:40,y:-4,z:-42,scene:'city',need:'permit',railIndex:7},
];
const rail = [
  {x:-42,y:-4,z:44},{x:-51,y:-4,z:44},{x:-54,y:-4,z:38},{x:-54,y:-4,z:-38},
  {x:-50,y:-4,z:-44},{x:-42,y:-4,z:-44},{x:0,y:-4,z:-44},{x:40,y:-4,z:-44},
  {x:51,y:-4,z:-44},{x:54,y:-4,z:-38},{x:54,y:-4,z:38},{x:50,y:-4,z:44},
  {x:0,y:-4,z:44},
];
action('office_in','door','Enter Dead Letter Office',-26,0,3.1);
action('office_out','door','Return to the city',0,0,10.5,{scene:'office'});
action('clerk','clerk','Speak to Mabel, postal clerk',0,0,2.4,{scene:'office',radius:2.5});
action('roof_mail','parcel','Recover rooftop letter',-23.5,6,-28);
action('canal_mail','parcel','Recover canal letter',4,-3,-18);
action('roof_lever','lever','Release municipal lift',-33,6,-18);
action('roof_lift','lift','Ride the municipal lift',-33,0,-8,{need:'lift',to:{scene:'city',x:-33,y:6,z:-10}});
action('roof_down','lift','Lower lift to street',-33,6,-10,{need:'lift',to:{scene:'city',x:-33,y:0,z:-8}});
action('souvenir','souvenir','Keep the commuter token',-10,6,-29,{radius:1.7});
for(const station of stations) action(station.id,'station',`Board at ${station.name}`,station.x,station.y,station.z,{need:station.need,radius:2.7});
action('dispatcher','npc','Talk to Agnes, night dispatcher',-34,0,25);
action('tenant','npc','Talk to Vera, ghost tenant',-20,0,11);
action('porter','npc','Talk to Nell, monthly porter',-36,0,-38);
action('banker','npc','Talk to Count Ledger, banker',26,0,-3,{need:'permit'});
action('city_map','sign','Read the city directory',-25,0,20);
action('financial_gate','sign','Read the bridge notice',5.7,0,21);
action('roof_sign','sign','Read the roof route board',-41,0,14);
action('canal_sign','sign','Read the canal works sign',4,0,22);
action('club_sign','sign','Read the after-hours notice',-11,0,20.5);
action('gallery_note','sign','Read the night-post exhibit',-9.6,3.8,-7,{scene:'office',radius:1.6});

const districts = [
  {id:'office',name:'Dead Letter Office',subtitle:'Nobody leaves a forwarding address',scene:'office',x0:-20,x1:20,z0:-20,z1:20},
  {id:'roofs',name:'The Borrowed Skyline',subtitle:'Another floor. The same rent.',scene:'city',x0:-48,x1:-6,z0:-36,z1:12,minY:4.4},
  {id:'canal',name:'Undertow Walk',subtitle:'Low overheads. Literally.',scene:'city',x0:0,x1:8,z0:-38,z1:19,maxY:-0.5},
  {id:'financial',name:'Financial Crypt',subtitle:'Your interest outlives you',scene:'city',x0:18,x1:60,z0:-52,z1:36,need:'permit'},
  {id:'undertaking',name:'Undertaking District',subtitle:'A quiet place to make a living',scene:'city',x0:-60,x1:8,z0:-52,z1:-32},
  {id:'red_fright',name:'Red Fright District',subtitle:'The night shift has a night shift',scene:'city',x0:-19,x1:0,z0:18,z1:36},
  {id:'arrival',name:'Last Stop Central',subtitle:'Welcome to the city that never wakes',scene:'city',x0:-60,x1:-19,z0:20,z1:52},
  {id:'plaza',name:'Civic Afterlife',subtitle:'Please take a number. It may take a lifetime.',scene:'city',x0:-60,x1:18,z0:-52,z1:52},
];

for(const [x,z] of [[-35,19],[-20,20],[-3,15],[-37,3],[-37,-9],[-28,-39],[-4,-37],[6,25],[22,22],[25,-24],[46,0],[43,17]]) decor.push({type:'lamp',x,y:0,z});
for(const [x,z] of [[-21,15],[-36,17],[-3,7],[23,25],[29,-4]]) decor.push({type:'bench',x,y:0,z});
for(const [x,z] of [[-4,9],[-35,8],[-20,18],[22,-5]]) decor.push({type:'planter',x,y:0,z});
// Keep a dry maintenance fork beside the new culvert entrance.
decor.push({type:'canal',x:13,y:-3.8,z:-18,width:10,length:52});
decor.push({type:'canal',x:16.5,y:-3.8,z:22,width:3,length:28});
decor.push({type:'canal',x:8.5,y:-3.8,z:22,width:1,length:28});
decor.push({type:'lift',x:-33,y:0,z:-8,top:6});
decor.push({type:'district_banner',x:-30,y:8,z:29,text:'NECROPOLIS'});

const quayRoutes=appendQuays({addFloor,addSolid,action,building,decor,stations,districts});

export const WORLD = {
  id:'necro-atlas-2',spawn:{x:-32,y:0,z:27},bounds:{x0:-59,x1:59,z0:-51,z1:132},
  surfaces,solids,decor,interactions,stations,rail,districts,
  doors:{office_in:{scene:'office',x:0,y:0,z:8},office_out:{scene:'city',x:-26,y:0,z:5.2}},
  routes:{
    office:[[-32,0,27],[-35,0,15],[-35,0,5],[-26,0,3.1]],
    rooftop:[[-43,0,14],[-43,0,12],[-43,6,-9],[-33,6,-10],[-33,6,-18],[-24,6,-18],[-24,6,-28]],
    canal:[[-2,0,21],[4,0,21],[4,-3,8],[4,-3,-18]],
    canalStanding:[[-2,0,-36],[4,0,-39],[4,-3,-26],[4,-3,-18]],
    arrival:[[-42,0,23],[-42,-4,40]],undertaking:[[-42,0,-23],[-42,-4,-42]],
    financial:[[4,0,24],[6,0,18],[22,0,18],[22,0,-24],[40,0,-24],[40,-4,-42]],
    ...quayRoutes,
  },
};
