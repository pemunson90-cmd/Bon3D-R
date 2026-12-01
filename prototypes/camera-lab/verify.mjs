import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {world,BUILD} from './world.mjs';
import {createPlayer,stepPlayer,moveIntent,angle} from './sim.mjs';
import {createCamera,stepCamera,pointBlocked,segmentHit} from './camera.mjs';
import {createOrientation,stepOrientation} from './orientation.mjs';
import {deadzone,gamepadSample} from './input.mjs';

// Bounded lab verification only. No browser, network, test runner or game runtime.
const base=fileURLToPath(new URL('.',import.meta.url));
const dt=1/120,results=[];
const opts={distance:5.4,recoveryStrength:1,returnSpeed:2.5,radius:.26,aspect:1.6,fov:62};
const orientOpts={sensitivity:1,invertX:false,invertY:false,autoFollow:false,turnRate:1.5};
const pose={x:0,y:0,z:0,yaw:0,grounded:true,vx:0,vz:0};
const box=(id,min,max)=>({id,min,max});
const wall=box('wall',{x:-2,y:-1,z:-2},{x:2,y:5,z:-1.5});
const pillar=box('pillar',{x:-.45,y:-1,z:-2},{x:.45,y:5,z:-1.5});
const roof=box('roof',{x:-5,y:2.8,z:-5},{x:5,y:3.2,z:5});
function test(name,fn){
  try{const detail=fn();results.push({name,pass:true,detail});console.log(`PASS ${name}`);}
  catch(e){results.push({name,pass:false,error:e.message,detail:e.detail});console.log(`FAIL ${name}: ${e.message}`);}
}
function tickCam(c,p=pose,intent={yaw:0,pitch:.32},boxes=[],o=opts,n=1){for(let i=0;i<n;i++)stepCamera(c,p,intent,boxes,o,dt);return c;}
function finiteCamera(c){for(const k of ['x','y','z'])assert(Number.isFinite(c.position[k]));assert(Number.isFinite(c.distance));}

test('Continuous wall, roof and near-plane clearance',()=>{
  let cases=0,minVisibility=1,maxClearance=0;
  for(const mode of ['classic','recovery'])for(const aspect of [.45,1.6,4])for(const [name,boxes] of [['wall',[wall]],['roof',[roof]],['pillar',[pillar]]]){
    const c=createCamera(mode),o={...opts,aspect,fov:100};
    for(let i=0;i<240;i++){
      stepCamera(c,pose,{yaw:Math.sin(i/90)*.18,pitch:name==='roof'?.68:.32},boxes,o,dt);
      finiteCamera(c);assert(!pointBlocked(c.position,boxes,c.clearance),`${mode}/${name}/${aspect} lens overlaps`);
      assert(!segmentHit(c.target,c.position,boxes,.02),`${mode}/${name}/${aspect} subject ray blocked`);
      minVisibility=Math.min(minVisibility,c.visibility);maxClearance=Math.max(maxClearance,c.clearance);
    }
    cases++;
  }
  return {cases,steps:cases*240,minVisibility,maxClearance};
});

test('Recovery improves pillar distance and holds its chosen side',()=>{
  const a=createCamera('classic'),b=createCamera('recovery');let signs=0,last=0,maxSide=0;
  for(let i=0;i<360;i++){
    tickCam(a,pose,undefined,[pillar]);tickCam(b,pose,undefined,[pillar]);
    const sign=Math.abs(b.sideAngle)>.05?Math.sign(b.sideAngle):0;
    if(sign&&last&&sign!==last)signs++;if(sign)last=sign;
    maxSide=Math.max(maxSide,Math.abs(b.sideAngle));
  }
  assert(b.distance>a.distance+1,`Recovery ${b.distance} did not improve classic ${a.distance}`);
  assert.equal(signs,0);assert(maxSide<=50*Math.PI/180+1e-6);
  const held=b.sideAngle,recoveredDistance=b.distance;tickCam(b,pose,undefined,[],opts,30);
  assert(Math.abs(b.sideAngle-held)<1e-6,'Side returned before clear dwell elapsed');
  tickCam(b,pose,undefined,[],opts,600);
  assert(Math.abs(b.sideAngle)<.001);assert(Math.abs(b.distance-opts.distance)<.02);
  return {classicDistance:a.distance,recoveryDistanceBeforeClear:recoveredDistance,maxSideRadians:maxSide,sideFlips:signs,returnedDistance:b.distance};
});

test('Shared pose and intent remain immutable across both modes',()=>{
  const p=createPlayer(),intent={yaw:0,pitch:.32},a=createCamera('classic'),b=createCamera('recovery');
  for(let i=0;i<240;i++){
    const input=moveIntent(.15,.9,intent.yaw);stepPlayer(p,input,dt);
    const frozen=JSON.stringify(p),wanted=JSON.stringify(intent),boxes=JSON.stringify(world.boxes);
    stepCamera(a,p,intent,world.boxes,opts,dt);stepCamera(b,p,intent,world.boxes,opts,dt);
    assert.equal(JSON.stringify(p),frozen);assert.equal(JSON.stringify(intent),wanted);assert.equal(JSON.stringify(world.boxes),boxes);
    assert.deepEqual(a.target,b.target);
  }
  assert.deepEqual(moveIntent(1,0,0),{x:-1,z:0});
  return {steps:240,samePlayer:true,sameTarget:true,mutation:false};
});

test('Zero recovery strength preserves requested orientation',()=>{
  const c=tickCam(createCamera('recovery'),pose,{yaw:0,pitch:.32},[pillar],{...opts,recoveryStrength:0},360);
  assert.equal(c.sideAngle,0);assert(Math.abs(c.position.x)<1e-9);assert(c.distance<2);
  return {sideAngle:c.sideAngle,distance:c.distance};
});

test('Lock is opt-in, releases when obscured and cancels on manual look',()=>{
  const t={id:'test-target',x:3,y:1.5,z:6},s=createOrientation();
  stepOrientation(s,pose,{},[t],[],orientOpts,dt);assert.equal(s.lockId,null);
  stepOrientation(s,pose,{toggleLock:true},[t],[],orientOpts,dt);assert.equal(s.lockId,t.id);
  const lockedYaw=s.yaw;
  stepOrientation(s,pose,{lookX:.1},[t],[],orientOpts,dt);assert.equal(s.lockId,null);assert.equal(s.lockStatus,'Released by look');
  stepOrientation(s,pose,{toggleLock:true},[t],[],orientOpts,dt);assert.equal(s.lockId,t.id);
  const occluder=box('screen',{x:-1,y:0,z:2},{x:4,y:4,z:3});
  for(let i=0;i<60;i++)stepOrientation(s,pose,{},[t],[occluder],orientOpts,dt);
  assert.equal(s.lockId,null);assert.equal(s.lockStatus,'Lock released: obstructed');
  stepOrientation(s,pose,{toggleLock:true},[t],[occluder],orientOpts,dt);
  assert.equal(s.lockId,null);assert.equal(s.lockStatus,'No visible landmark');
  stepOrientation(s,pose,{},[t],[],orientOpts,dt);assert.equal(s.lockId,null,'Lock silently reacquired');
  return {lockedYaw,releaseAfterSeconds:.5,finalStatus:s.lockStatus};
});

test('Inversion, sensitivity, recenter and turn-rate controls',()=>{
  const a=createOrientation(),b=createOrientation();
  stepOrientation(a,pose,{lookX:.1,lookY:.1},[],[],orientOpts,dt);
  stepOrientation(b,pose,{lookX:.1,lookY:.1},[],[],{...orientOpts,invertX:true,invertY:true,sensitivity:2},dt);
  assert(Math.abs(a.yaw+.1)<1e-9);assert(Math.abs(b.yaw-.2)<1e-9);assert(Math.abs(a.pitch-.42)<1e-9);assert(Math.abs(b.pitch-.12)<1e-9);
  const s=createOrientation(-2),p={...pose,yaw:1.1};
  stepOrientation(s,p,{recenter:true},[],[],orientOpts,dt);
  let maxDelta=0;
  for(let i=0;i<1200;i++){const before=s.yaw;stepOrientation(s,p,{},[],[],orientOpts,dt);maxDelta=Math.max(maxDelta,Math.abs(angle(s.yaw-before)));}
  assert(Math.abs(angle(s.yaw-p.yaw))<.02);assert(maxDelta<=orientOpts.turnRate*dt+1e-8);assert.equal(s.lockId,null);
  return {maxYawStep:maxDelta,rateLimit:orientOpts.turnRate*dt,recenterError:Math.abs(angle(s.yaw-p.yaw))};
});

test('Gamepad deadzone, action edges and disconnect release',()=>{
  assert.deepEqual(deadzone(.05,-.05),{x:0,y:0});assert(Math.hypot(...Object.values(deadzone(1,1)))<=1.000001);
  const pad={connected:true,axes:[.8,-.8,.5,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
  for(const i of [0,6,7,11])pad.buttons[i]={pressed:true,value:1};
  const first=gamepadSample(pad);assert(first.jump&&first.toggleLock&&first.recenter&&first.precision);
  const held=gamepadSample(pad,first.buttons);assert(!held.jump&&!held.toggleLock&&!held.recenter&&held.precision);
  const gone=gamepadSample(null,held.buttons);assert.deepEqual(gone.move,{x:0,y:0});assert.deepEqual(gone.look,{x:0,y:0});assert(!gone.jump&&!gone.precision);assert.equal(gone.buttons.length,0);
  return {deadzone:true,oneEdgePerPress:true,disconnectedStateCleared:true};
});

test('Ordinary-input obstacle course including all landings',()=>{
  const p=createPlayer(),a=createCamera('classic'),b=createCamera('recovery');
  const route=[],camera={classic:{minDistance:Infinity,noClearance:0},recovery:{minDistance:Infinity,noClearance:0,safetyResets:0}};
  let steps=0,jumps=0,events=[];
  function drive(name,x,z,jump=false,maxSeconds=7){
    let first=true,arrived=false;
    for(let frame=0;frame<maxSeconds/dt;frame++){
      const dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz);
      const speed=jump&&!p.grounded?4.5:4.5;
      const gain=jump&&!p.grounded?5:3;
      const input={x:Math.max(-1,Math.min(1,dx*gain/speed)),z:Math.max(-1,Math.min(1,dz*gain/speed)),jump:jump&&first};
      if(input.jump)jumps++;
      const event=stepPlayer(p,input,dt);steps++;first=false;
      if(event)events.push({step:steps,event,gate:p.gate,x:p.x,y:p.y,z:p.z});
      const intent={yaw:p.yaw,pitch:.32};stepCamera(a,p,intent,world.boxes,opts,dt);stepCamera(b,p,intent,world.boxes,opts,dt);
      for(const c of [a,b]){finiteCamera(c);camera[c.mode].minDistance=Math.min(camera[c.mode].minDistance,c.distance);if(c.status==='no clearance')camera[c.mode].noClearance++;}
      if(b.safetyReset)camera.recovery.safetyResets++;
      if(dist<.065&&p.grounded&&Math.hypot(p.vx,p.vz)<.3){arrived=true;break;}
      if(p.falls)break;
    }
    route.push({name,arrived,x:p.x,y:p.y,z:p.z,gate:p.gate,falls:p.falls,steps});
    if(!arrived){const e=new Error(`Route blocked at ${name}: x=${p.x.toFixed(3)}, y=${p.y.toFixed(3)}, z=${p.z.toFixed(3)}, gate=${p.gate}, falls=${p.falls}`);e.detail={route,events,camera,jumps};throw e;}
  }
  drive('arrival',0,4);drive('lane',0,10.7);drive('dogleg inside',1.65,10.7);drive('dogleg turn',1.65,12.6);drive('dogleg outside',3.3,12.6);drive('underpass',3.3,20);
  drive('first takeoff',3.3,20.95);drive('first landing',3.3,23.1,true);
  drive('second takeoff',3.3,24.25);drive('second landing',3.3,26.9,true);
  drive('third takeoff',2.2,27.7);drive('third landing',.2,29.4,true);
  drive('fourth takeoff',-1.5,30.65);drive('fourth landing',-3.5,32,true);
  drive('court approach',-2.6,32.7);drive('court wall bypass',-2.6,34.7);drive('upper court',-3.7,35.1);drive('bridge approach',-4,39);drive('bridge',-4,43);drive('finish',-4,49.5);
  assert.equal(p.gate,world.gates.length);assert(p.finished);assert.equal(p.falls,0);assert(jumps>=4);
  assert.equal(camera.classic.noClearance,0);assert.equal(camera.recovery.noClearance,0);
  return {steps,seconds:steps*dt,jumps,gates:p.gate,falls:p.falls,route,events,camera};
});

const sourceHashes={};
for(const file of ['world.mjs','sim.mjs','camera.mjs','orientation.mjs','input.mjs','verify.mjs'])sourceHashes[file]=createHash('sha256').update(readFileSync(base+file)).digest('hex');
const evidence={build:BUILD,verifiedAt:new Date().toISOString(),kind:'Node synthetic verification',browserUsed:false,networkUsed:false,sourceHashes,passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length,results,limits:['No real browser or GPU output observed.','No physical controller, touchscreen, Fold7 or camera comfort acceptance.','This validates the isolated lab, not current game runtime or campaign.']};
mkdirSync(base+'evidence',{recursive:true});writeFileSync(base+'evidence/verification.json',JSON.stringify(evidence,null,2)+'\n');
mkdirSync(base+'checkpoints',{recursive:true});writeFileSync(base+'checkpoints/verification.md',`# Synthetic verification checkpoint\n\nBuild: ${BUILD}\n\nRan \`node prototypes/camera-lab/verify.mjs\` locally. ${evidence.passed} questions passed, ${evidence.failed} failed. Exact details and source hashes: \`evidence/verification.json\`. No browser, network, dependencies or game runtime used.\n\n${results.filter(r=>!r.pass).map(r=>'- '+r.name+': '+r.error).join('\n')||'Next action: integrate this bounded evidence with the parent renderer/UI checks and report browser/hardware/comfort limits.'}\n`);
console.log(`${evidence.passed} passed, ${evidence.failed} failed; evidence/verification.json`);
if(evidence.failed)process.exitCode=1;
