// Reversible practice arrangement of existing mechanics, not campaign geography.
export const ROUTE_COLORS = { outer: '#e5b66c', inner: '#b8ddd2', return: '#bfb4e1', advanced: '#ed9e82' };
export const REV_MARKERS = [[5,34],[12,43],[4,52],[16,61],[28,66]];
export const PASSAGES = [
  { id:'original', min:46, max:52, z:6, width:1.8 },
  { id:'practice', min:68.5, max:75.5, z:48, width:1.8 },
];
export const EXPANSION_BOXES = [
  ['loop_ground',44,-1,53,56,1,35,'ground'],
  ['loop_west',-12,1.2,53,.4,1.2,35,'stone'],
  ['loop_south',44,1.2,88,56,1.2,.4,'stone'],
  ['loop_east',100,1.2,53,.4,1.2,35,'stone'],
  ['loop_north_east',83,1.2,18,17,1.2,.4,'stone'],
  ['divide_north',40,2,19.5,.6,2,1.5,'stone'],
  ['return_grate',40,1.2,24,.4,1.2,3,'gate'],
  ['divide_middle',40,2,32,.6,2,5,'stone'],
  ['divide_long',40,2,53,.6,2,10,'stone'],
  ['divide_south',40,2,78.5,.6,2,9.5,'stone'],
  ['inner_bramble',40,1.2,40,.5,1.2,3,'bramble'],
  ['outer_bramble',40,1.2,66,.5,1.2,3,'bramble'],
  ['loop_legs_stand',51,.15,48,.7,.15,.7,'platform'],
  ['loop_step',61,.65,48,2.5,.65,3,'shelf'],
  ['loop_pipe_n',72,2,43,3,2,3,'stone'],
  ['loop_pipe_s',72,2,53,3,2,3,'stone'],
  ['loop_pipe_roof',72,2.4,48,3,1.14,2,'roof'],
  ['advanced_step',85,.65,48,2.5,.65,3,'shelf'],
  ['outlook_step',91,.35,65,5,.35,4,'shelf'],
  ['outlook_ramp',83,.15,65,3,.15,4,'shelf'],
];
export const TRAILS = [
  {id:'outer',shape:'ring',points:[[3,6],[9,1],[4,-5],[-2,0],[14,6]]},
  {id:'outer',shape:'ring',points:[[14,6],[14,24],[5,24],[5,34],[12,43],[4,52],[16,61],[28,66],[37,66],[43,66],[51,61],[51,48],[57,48]]},
  {id:'outer',shape:'ring',points:[[65,48],[68,48],[76,48],[79,56],[85,66],[95,74],[95,46],[88,26],[59,24],[59,10],[59,0]]},
  {id:'inner',shape:'triangle',points:[[14,24],[25,30],[31,40],[37,40],[43,40],[51,40],[51,48],[57,48]]},
  {id:'inner',shape:'triangle',points:[[65,48],[65,36],[82,36],[82,24],[59,24],[59,0]]},
  {id:'return',shape:'square',points:[[59,0],[59,24],[44,24],[40,24],[32,24],[14,24],[14,6]]},
  {id:'return',shape:'square',points:[[59,24],[82,24],[82,36],[78,48],[66,48],[66,36],[44,36],[44,24]]},
];
export const WAYPOSTS = [
  ['1 > 2 > 3 > 4\nTHEN BRAKE IN THE BAY',-4,3,7,'outer'],
  ['LONG LOOP / O\nSTART SOUTH',14,3,13,'outer'],
  ['O OUTER: REV PRACTICE\nTRIANGLE INNER: WALK',14,3,24,'inner'],
  ['O / REV CIRCUIT\nTORSO / INTERACT TO TRY',5,3,24,'advanced'],
  ['O / KEEP LEFT\nBRAKE BAY AHEAD',6,3,55,'outer'],
  ['O / HOLD BRAKE\nTHEN POKE THE THORNS',32,3,70,'outer'],
  ['TRIANGLE / POKE\nTHEN FOLLOW THE LEGS',35,3,36,'inner'],
  ['LEGS / BORROW HERE\nBOTH ROUTES REJOIN',51,3,48,'inner'],
  ['HIGH STEP / LEGS\nHOLD JUMP',58,3,51,'outer'],
  ['O / LOW CUT >\n1.26 m / TORSO',66,3,51,'outer'],
  ['TRIANGLE / STAY TALL\nAROUND THE NORTH END',65,3,36,'inner'],
  ['O / LOW CUT <\nRETURN IN TORSO',78,3,51,'outer'],
  ['ADVANCED / BODY RELAY\nINTERACT TO TRY',54,3,54,'advanced'],
  ['REASSEMBLE / HIGH STEP\nPOKE THE TOP TARGET',85,4,52,'advanced'],
  ['O / STATION LOOP\nFOLLOW RINGS NORTH',95,3,74,'outer'],
  ['TRIANGLE / STATION\nFOLLOW THE TRACKS',82,3,24,'inner'],
  ['RETURN / RIB ARCH\nFIRST CROSSING CAN BE HERE',82,3,36,'return'],
  ['RETURN CUT / SQUARE\nOPEN AFTER YOUR RETURN',44,3,24,'return'],
  ['RETURN CUT / LOCKED\nLATCH ON STATION SIDE',36,3,27,'return'],
  ['HOME / HOLD BRAKE\nCLOSE THE LOOP',14,3,3,'return'],
];

// Credit a real traversal, including a first reverse trip, never a partial entry + detour.
export function passageCrossings(player, tracking) {
  const crossed=[];
  for(const route of PASSAGES) {
    const p=player.pos,prev=player.prev;
    const suitable=Math.abs(p.z-route.z)<route.width && p.y-player.r<.25 && player.form==='torso';
    const inside=suitable && p.x>route.min && p.x<route.max;
    if(inside) {
      if(!tracking.has(route.id)) {
        const prevFits=Math.abs(prev.z-route.z)<route.width;
        if(prevFits&&prev.x<=route.min)tracking.set(route.id,'west');
        else if(prevFits&&prev.x>=route.max)tracking.set(route.id,'east');
      }
    } else if(tracking.has(route.id)) {
      const side=tracking.get(route.id);
      if(suitable&&((side==='west'&&p.x>=route.max)||(side==='east'&&p.x<=route.min)))crossed.push({id:route.id,from:side});
      tracking.delete(route.id);
    }
  }
  return crossed;
}
