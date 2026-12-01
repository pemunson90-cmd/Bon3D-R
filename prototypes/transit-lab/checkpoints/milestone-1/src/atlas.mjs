export const BUILD = 'transit-lab 0.1.0';
export const stations = [
  {id:'dead', name:'Dead End', short:'Dead End', x:110, y:375, icon:'home', color:'#cfb782', scene:'The little station at the edge of everything.', notice:'Francis has left a route card by the gate. Start with the green H line.', landmark:'Workshop lamps'},
  {id:'necro', name:'Necropolis', short:'Necropolis', x:370, y:300, icon:'city', color:'#b9a8e3', scene:'Crooked towers, canal bridges and a concourse that never sleeps.', notice:'Four services share this concourse. Match the letter AND the destination before boarding.', landmark:'Municipal clock'},
  {id:'wood', name:'Mourning Wood', short:'Mourning Wood', x:125, y:130, icon:'tree', color:'#a5d192', scene:'A huge tree holds the skyline. Roots have opinions about the timetable.', notice:'A branch connection to Scareground needs stamps from both ends. No chopping required.', landmark:'The central tree'},
  {id:'scare', name:'Scareground', short:'Scareground', x:410, y:100, icon:'wheel', color:'#f0a6ac', scene:'An observation wheel turns above an impatient midway.', notice:'Mourning Wood is closer than the hub suggests. Visit both, then open the branch here.', landmark:'Observation wheel'},
  {id:'sea', name:'Dead Sea Resort', short:'Dead Sea Resort', x:710, y:115, icon:'sun', color:'#8cd9dd', scene:'An overcast boardwalk, a lighthouse, and skeletons who packed no sunscreen.', notice:'C line continues toward De Nile. Necropolis is in the opposite direction.', landmark:'Boardwalk lighthouse'},
  {id:'nile', name:'De Nile', short:'De Nile', x:875, y:290, icon:'pyramid', color:'#e5c689', scene:'Pyramids rise behind the station. The burial office has numbered the sand.', notice:'The kitchen freight branch links Bone Appétit once both stations are visited.', landmark:'Stepped pyramids'},
  {id:'industry', name:'The Industrial Reanimation', short:'Industrial Reanimation', x:550, y:455, icon:'factory', color:'#f0ad7c', scene:'Factory stacks and assembly gantries blink across the valley.', notice:'A high connection reaches Bone Chilling Heights. Survey both platforms to open it.', landmark:'Assembly gantries'},
  {id:'appetit', name:'Bone Appétit', short:'Bone Appétit', x:820, y:470, icon:'pot', color:'#e8b3cf', scene:'Giant kitchens steam behind a station that smells worryingly like stock.', notice:'De Nile supplies the pantry branch. Two endpoint stamps make it usable.', landmark:'Copper stockpots'},
  {id:'heights', name:'Bone Chilling Heights', short:'Bone Chilling Heights', x:360, y:620, icon:'mountain', color:'#b6d9eb', scene:'Frozen peaks frame a sheltered platform. The onward line climbs above the clouds.', notice:'A works connection skips Necropolis after both end stations are visited.', landmark:'Three frozen peaks'},
  {id:'beyond', name:'The Great Beyond', short:'The Great Beyond', x:685, y:650, icon:'star', color:'#d2c0ef', scene:'Celestial islands drift around an observatory and a very ordinary ticket desk.', notice:'A terminus is still a way home. A line back toward Necropolis leaves from this platform.', landmark:'Island observatory'}
];
export const lines = [
  {id:'H', name:'Hearth', color:'#9ace83', stops:['dead','necro','wood']},
  {id:'C', name:'Coast', color:'#71c9dd', stops:['necro','scare','sea','nile']},
  {id:'F', name:'Furnace', color:'#edaa75', stops:['necro','industry','appetit']},
  {id:'A', name:'Astral', color:'#b5a0ee', stops:['necro','heights','beyond']},
  {id:'K1', name:'Canopy branch', color:'#e4d279', stops:['wood','scare'], shortcut:true},
  {id:'K2', name:'Pantry branch', color:'#e4d279', stops:['nile','appetit'], shortcut:true},
  {id:'K3', name:'Summit branch', color:'#e4d279', stops:['industry','heights'], shortcut:true}
];
export const station = id => stations.find(s => s.id === id);
export const line = id => lines.find(l => l.id === id);
export const edges = lines.flatMap(l => l.stops.slice(1).map((to,i) => ({id:`${l.id}-${i}`, line:l.id, a:l.stops[i], b:to, cost:l.shortcut ? 1 : 2})));
export const missions = [
  {id:'roots', title:'01 / First connection', to:'wood', text:'From Dead End, find the green H service. Visit Necropolis, then continue to Mourning Wood.'},
  {id:'midway', title:'02 / The long way round', to:'scare', text:'Reach Scareground using the main services. Read its board to compare the nearby Canopy branch.'},
  {id:'canopy', title:'03 / A useful return', to:'wood', via:'K1', text:'Open the Canopy branch and ride it back to Mourning Wood. Turn a three-leg return into one.'},
  {id:'sky', title:'04 / Above the timetable', to:'beyond', text:'Reach The Great Beyond. Use the Astral service and inspect the intermediate mountain station.'},
  {id:'kitchen', title:'05 / Dinner connection', to:'appetit', text:'Find Bone Appétit. Discover the Furnace service and the Industrial Reanimation on the way.'},
  {id:'sand', title:'06 / Coastal survey', to:'nile', require:'sea', text:'Visit Dead Sea Resort, then continue to De Nile. The pantry connection becomes available after the survey.'},
  {id:'home', title:'07 / All lines lead home', to:'dead', text:'Return to Dead End with your atlas stamps. Every discovered route remains available for free exploration.'}
];
