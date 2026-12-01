// Original non-canon course. Drawn solids and player/camera solids share these boxes.
export const BUILD = 'Camera Lab 0.4.0 | 2026-12-01';
const floorIds=new Set(['arrival','alley-floor','catch-basin','step-one','step-two','step-three','step-four','upper-court','narrow-bridge','finish-island']);
const box = (id, x, y, z, w, h, d, color, kind = floorIds.has(id)?'floor':'solid') => ({id, min:{x:x-w/2,y,z:z-d/2}, max:{x:x+w/2,y:y+h,z:z+d/2},color,kind});
const stone=[.23,.31,.34], wall=[.32,.35,.42], cap=[.42,.47,.49], moss=[.32,.43,.36];
export const world = {
  boxes: [
    box('arrival',0,-1,0,16,1,12,stone),
    box('alley-floor',2,-1,14,12,1,16,stone),
    box('left-alley',-2.7,0,11.5,1,4.2,13,wall),
    box('right-alley',2.7,0,8.5,1,4.6,7,wall),
    box('dogleg-wall',-.6,0,12.6,3.2,3.5,1,wall),
    box('outer-dogleg',5.1,0,16.5,.8,4,11,wall),
    box('roof-left-post',1.3,0,16,.6,2.8,4.6,wall),
    box('low-roof',3.2,2.8,16,4.4,.55,4.6,cap),
    box('roof-end-pillar',4.3,0,19,.7,3.8,.8,wall),
    box('catch-basin',.5,-2.1,28,17,.8,12,moss),
    box('step-one',3.3,-1.3,23.1,3.6,1.9,3.4,cap),
    box('step-two',3.3,-1.3,26.9,3.2,2.6,3.2,cap),
    box('step-three',-.2,-1.3,29.4,3.4,3.3,3.4,cap),
    box('step-four',-3.7,-1.3,32,3.4,4,3.4,cap),
    box('upper-court',-3.8,1.7,37,7.6,1,6.8,stone),
    box('court-left',-7.5,2.7,36.5,.7,4.4,7.8,wall),
    box('court-back',-5.3,2.7,33.7,3.8,4.4,.7,wall),
    box('court-pillar',-.5,2.7,37,1,4.8,1.3,wall),
    box('narrow-bridge',-4,2.1,43,2, .6,6,cap),
    box('finish-island',-4,1.5,50,11,1.2,8,moss),
    box('finish-screen',-.8,2.7,48,.75,4.8,3,wall),
    box('finish-monument',-7.1,2.7,51,1.3,4.2,1.3,cap),
  ],
  beacons: [
    {id:'arrival-lamp',x:0,y:1.4,baseY:0,z:4.5,color:[.4,.9,.78]},
    {id:'roof-lamp',x:3.1,y:1.5,baseY:0,z:20,color:[.4,.9,.78]},
    {id:'court-lamp',x:-3.7,y:4.2,baseY:2.7,z:38.5,color:[1,.69,.33]},
    {id:'finish-lamp',x:-4,y:4.2,baseY:2.7,z:51,color:[1,.69,.33]},
  ],
  pads: [
    {id:'start',name:'01 / Arrival',x:0,y:0,z:0,yaw:0,description:'Walk into the narrow lane. Drag the view to inspect the walls.'},
    {id:'dogleg',name:'02 / Blind dogleg',x:0,y:0,z:9.5,yaw:0,description:'Go around the end of the blocking wall, then pass beneath the low roof.'},
    {id:'roof',name:'03 / Low roof',x:3.1,y:0,z:16,yaw:0,description:'Orbit under the roof. Watch the camera pull in and wait before extending.'},
    {id:'steps',name:'04 / Rising gaps',x:3.3,y:0,z:20.5,yaw:0,description:'Jump onto each pale step toward the upper court.'},
    {id:'corner',name:'05 / Upper corner',x:-6.1,y:2.7,z:35.2,yaw:Math.PI/2,description:'Back into the corner and orbit. Compare side recovery with the simple boom.'},
    {id:'bridge',name:'06 / Narrow bridge',x:-4,y:2.7,z:38.5,yaw:0,description:'Cross the narrow bridge. Lock the gold beacon only when you want orientation help.'},
  ],
  gates: [
    {name:'Arrival',x:0,y:0,z:3.6,r:2},
    {name:'Dogleg',x:3.3,y:0,z:13.5,r:1.6},
    {name:'Underpass',x:3.1,y:0,z:19.9,r:1.6},
    {name:'First landing',x:3.3,y:.6,z:23.1,r:1.2},
    {name:'Second landing',x:3.3,y:1.3,z:26.9,r:1.2},
    {name:'Third landing',x:-.2,y:2,z:29.4,r:1.25},
    {name:'Upper court',x:-3.7,y:2.7,z:34.7,r:1.9},
    {name:'Bridge',x:-4,y:2.7,z:43,r:.85},
    {name:'Finish',x:-4,y:2.7,z:49.5,r:2},
  ]
};
export const spawn = {...world.pads[0]};
