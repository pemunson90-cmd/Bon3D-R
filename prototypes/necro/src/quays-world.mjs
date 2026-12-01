// Reversible atlas-2 expansion. One connected city, two useful delivery approaches.
export function appendQuays({addFloor,addSolid,action,building,decor,stations,districts}) {
  const stone=0x6b756f,roof=0x9c7867,canal=0x4a6668;
  addFloor('quay_pedestrian_bridge',-28,-20,31,63,0,0x9a927e);
  addFloor('quay_west_streets',-49,-14,60,126,0,stone);
  addFloor('quay_east_north',-14,-6,60,90,0,stone);
  addFloor('quay_east_south',-14,-6,98,126,0,stone);
  addFloor('quay_south_square',-49,3,126,129,0,stone);
  addFloor('quay_station_landing',-10,3,64,68,0,stone);
  addFloor('quay_station_ramp',-5,3,48,64,-4,0x73837d,'city',{ramp:{axis:'z',from:-4,to:0}});
  addFloor('quay_station_platform',-6,6,45.5,51,-4,0x87938a);

  // The old lower walk branches through a dry culvert under the rail cutting.
  addFloor('quay_canal_branch',7,15,9,13,-3,canal);
  addFloor('quay_culvert_descent',9,15,13,29,-3,canal,'city',{ramp:{axis:'z',from:-3,to:-7}});
  addFloor('quay_culvert_floor',9,15,29,50,-7,0x40585b);
  addFloor('quay_culvert_roof',8.8,15.2,28,50,-4.35,0x485a61);
  addFloor('quay_culvert_ascent',9,15,50,66,-7,canal,'city',{ramp:{axis:'z',from:-7,to:-3}});
  addFloor('quay_canal_bend',-3,15,66,72,-3,canal);
  addFloor('quay_towpath',-3,3,72,114,-3,canal);
  addFloor('quay_towpath_north_apron',-6,-3,72,90,-3,canal);
  addFloor('quay_towpath_south_apron',-6,-3,98,114,-3,canal);
  addFloor('quay_towpath_return',-3,3,114,126,-3,canal,'city',{ramp:{axis:'z',from:-3,to:0}});
  addFloor('quay_restored_ramp',-14,-2,90,98,0,0x9c9480,'city',{ramp:{axis:'x',from:0,to:-3}});
  addSolid('quay_shortcut_gate',-3.65,-3.1,89.8,98.2,-3,7.5,0x997b58,'city',{unless:'quayRestored',gate:true});
  addSolid('quay_culvert_west',8.65,9,28,50,-7,-4.35,0x354b54);
  addSolid('quay_culvert_east',15,15.35,28,50,-7,-4.35,0x354b54);

  // Continuous upper loop, with an optional two-jump water-tower detour.
  addFloor('quay_roof_west_ramp',-47,-41,60,76,0,roof,'city',{ramp:{axis:'z',from:0,to:8}});
  addFloor('quay_roof_landing',-47,-38,76,82,8,roof);
  building('quay_roof_house',-39,-26,78,106,7.8,0x6a716e,{flat:true,sign:'WIDOWS QUAY / NIGHT WARD',signSide:'north'});
  addFloor('quay_long_roof',-39,-26,78,106,8,roof);
  addFloor('quay_clinic_terrace',-26,-18,80,88,8,0xb29b7c);
  addFloor('quay_roof_south_ramp',-39,-31,106,122,8,roof,'city',{ramp:{axis:'z',from:8,to:0}});
  building('quay_clinic_base',-25,-17,73,79,7.8,0x708279,{flat:true,sign:'NIGHT CARE',signSide:'north'});
  addFloor('quay_clinic_roof',-25,-17,73,79,8,0xa19679);
  addFloor('quay_clinic_canopy',-25,-17,78.3,81.9,11.575,0xb3c6b0);
  for(const x of [-22.4,-21,-19.6])addSolid(`quay_clinic_cabinet_${x}`,x-.35,x+.35,79.3,79.9,8,9.1,0x698778);
  addFloor('quay_awning_step',-19,-15,89,92,9,0xb59877);
  addFloor('quay_water_tower_deck',-16,-8,92,102,10,0x8f9d85);
  for(const [x,z]of[[-15.5,93],[-15.5,101],[-8.5,101]])addSolid(`quay_tower_leg_${x}_${z}`,x-.2,x+.2,z-.2,z+.2,-3,9.8,0x556665);
  addSolid('quay_water_tank',-14,-10,92,95.5,10,13.5,0x4e7271);
  building('quay_laundry',-48,-41,88,99,7.2,0x7b6f72,{sign:'LATE LAUNDRY',signSide:'east',roofColor:0x635e6b});
  building('quay_lantern_shop',-28,-18,115,122,7.4,0x7e776a,{sign:'LANTERNS MENDED',signSide:'north',roofColor:0x586b69});
  addSolid('quay_cistern_base',-24,-20,101,105,0,1.1,0x8a9281);
  addSolid('quay_cistern_column',-23.2,-20.8,101.8,104.2,1.1,5.2,0x657c74);
  addSolid('quay_lantern_cage',-23,-21,102,104,5.2,8.5,0x688378);
  addSolid('quay_lantern_cap',-23.4,-20.6,101.6,104.4,8.5,8.85,0x48635d);
  decor.push({type:'quay_landmark',x:-22,y:5.2,z:103});
  decor.push({type:'quay_clinic',x:-21,y:8,z:78.9});
  decor.push({type:'quay_ferry',x:5.5,y:-3.8,z:83});
  addFloor('quay_ferry_deck',3.6,7.4,80,86,-3.45,0x997e65);
  addFloor('quay_mooring_bridge',2,4,81,83,-3,0x9b8a6d);
  addSolid('quay_ferry_hull',3.6,7.4,80,86,-4.05,-3.67,0x486b69);
  decor.push({type:'quay_valve',x:1,y:-3,z:96});
  decor.push({type:'quay_flood',x:-2.6,y:-2.65,z:94});
  decor.push({type:'quay_tower',x:-12,y:10,z:93.75});
  decor.push({type:'quay_banner',x:-24,y:6.5,z:61,text:"WIDOW'S QUAY"});
  decor.push({type:'canal',x:10,y:-3.8,z:98,width:12,length:60});
  for(const [x,y,z]of[[-28,0,67],[-37,0,67],[-16,0,73],[-43,0,105],[-30,0,112],[-8,0,120],[-35,8,82],[-29,8,101],[-20,8,86],[1,-3,74],[1,-3,106],[12,-7,34],[12,-7,46]])decor.push({type:y===-7?'wall_lantern':'lamp',x,y,z});
  for(const [x,z]of[[-32,68],[-18,109],[-40,124]])decor.push({type:'bench',x,y:0,z});
  decor.push({type:'quay_laundry_line',a:[-39,9,85],b:[-25,9,85]});
  decor.push({type:'quay_laundry_line',a:[-38,9,99],b:[-26,9,99]});

  stations.push({id:'quays',name:"Widow's Quay",x:0,y:-4,z:48,scene:'city',railIndex:12,need:'quayRestored'});
  action('quays','station',"Board at Widow's Quay",0,-4,48,{need:'quayRestored',radius:2.7});
  action('quay_keeper','npc','Speak to Ada, quay keeper',-24,0,66,{checkpoint:{scene:'city',x:-24,y:0,z:68}});
  action('quay_nurse','npc','Speak to Hester, night nurse',-21,8,84);
  action('quay_ferryman','npc','Speak to Rusk, parcel ferryman',0,-3,82);
  action('quay_valve','lever','Restore the quay pressure valve',1,-3,96,{radius:1.85,checkpoint:{scene:'city',x:0,y:-3,z:98.5}});
  action('quay_token','souvenir','Keep the copper ferry token',-12,10,97,{radius:1.7});
  action('quay_resident','npc','Speak to Iona, lantern mender',-18,0,112);
  action('quay_map','sign','Read the quay directory',-29,0,64);
  action('quay_roof_sign','sign','Read the rooftop route board',-38,0,62);
  action('quay_canal_sign','sign','Read the dry-culvert notice',0,-3,70);
  action('quay_shortcut_sign','sign','Read the sealed stair notice',-15,0,94);
  action('quay_station_sign','sign','Read the suspended-service notice',-7,0,66);
  districts.unshift(
    {id:'quay_roofs',name:'The Lantern Terraces',subtitle:'Care carries on above the rooftops',scene:'city',x0:-49,x1:-7,z0:60,z1:123,minY:5.5},
    {id:'quay_canal',name:'The Low Water Road',subtitle:'The city has another way through',scene:'city',x0:-4,x1:16,z0:9,z1:126,maxY:-1.3},
    {id:'quay',name:"Widow's Quay",subtitle:'Every window keeps a light for someone',scene:'city',x0:-51,x1:18,z0:52,z1:132},
  );
  return {
    quayUpper:[[-24,0,31],[-24,0,62],[-24,0,66]],
    quayLower:[[4,-2.75,9],[12,-3,11],[12,-3,13],[12,-7,29],[12,-7,50],[12,-3,66],[0,-3,69],[0,-3,82]],
    quayDirect:[[-24,0,66],[-36,0,66],[-38,0,61],[-44,0,60],[-44,8,77],[-38,8,80],[-28,8,84],[-21,8,84]],
    quayRelay:[[-24,0,66],[-15,0,68],[-7,0,66],[0,0,66],[0,-3,70],[0,-3,82]],
    quayValve:[[0,-3,82],[0,-3,96],[1,-3,96]],
    quayShortcut:[[1,-3,96],[-2,-3,94],[-14,0,94],[-17,0,94]],
    quayRoofReturn:[[-21,8,84],[-30,8,84],[-35,8,104],[-35,8,106],[-35,0,123],[-35,0,127],[0,0,127],[0,-3,113],[0,-3,96]],
    quayStation:[[-17,0,94],[-16,0,68],[-7,0,66],[0,0,66],[0,0,64],[0,-4,48]],
    quayToken:[[-21,8,84],[-18.7,8,87.5],[-17,9,90.5],[-12,10,97]],
  };
}
