// Bounded state fixtures, not whole-player route evidence. No browser or renderer is run.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {KITS} from './kits.mjs';
import {createLab,stepLab,restartLab,switchKit,stationAt,pickTarget,FIXED_DT} from './model.mjs';
const kit=id=>KITS.find(k=>k.id===id);
const floor={id:'floor',x:0,y:0,z:0,w:24,h:1,d:8};
const station={id:'dock',x:0,y:0,z:0,r:1.5,kits:['arms','heart','wing','torso'],label:'Fixture dock'};
const fixture=(extra={})=>({id:'declared-invariant-fixture',name:'Declared invariant fixture',hint:'Fixture only',kit:'arms',spawn:{x:0,y:0,z:0},bounds:{minX:-30,maxX:100,minZ:-20,maxZ:20},platforms:[{...floor}],anchors:[],winds:[],objects:[],sockets:[],gates:[],rings:[],requirements:[],stages:[],checkpoints:[],stations:[{...station,kits:[...station.kits]}],goal:{x:80,y:0,z:0,r:1},...extra});
const advance=(lab,seconds,input={})=>{for(let i=0;i<seconds/FIXED_DT;i++)stepLab(lab,typeof input==='function'?input(lab):input,FIXED_DT);};
const until=(lab,predicate,input,seconds=10)=>{let n=0;while(!predicate(lab)&&n++<seconds/FIXED_DT)stepLab(lab,typeof input==='function'?input(lab):input,FIXED_DT);assert.ok(predicate(lab),'Bounded fixture input did not reach its condition');};
const walk=(lab,x,z=0)=>{const dx=x-lab.p.x,dz=z-lab.p.z,d=Math.hypot(dx,dz),s=Math.min(1,d/1.2);return {mx:d?dx/d*s:0,mz:d?dz/d*s:0};};
const results=[];
function check(name,setup,fn){try{const detail=fn();results.push({name,status:'pass',setup,detail});}catch(error){results.push({name,status:'fail',setup,error:error.message});}}

check('Kit station authority: remote, airborne and unavailable requests',
  'Small declared flat fixture. Spawn locations are authored in separate courses; jumps are ordinary input.',()=>{
    const remote=createLab(fixture({spawn:{x:6,y:0,z:0}}),kit('arms'));advance(remote,.08);assert.equal(stationAt(remote),null);assert.equal(switchKit(remote,'heart'),false);assert.equal(remote.kit.id,'arms');
    const air=createLab(fixture(),kit('arms'));advance(air,.08);stepLab(air,{jump:true});assert.equal(air.p.grounded,false);assert.equal(switchKit(air,'heart'),false);assert.equal(air.kit.id,'arms');
    const limited=createLab(fixture({stations:[{...station,kits:['arms','heart']}]}),kit('arms'));advance(limited,.08);assert.equal(switchKit(limited,'wing'),false);assert.equal(switchKit(limited,'not-a-kit'),false);assert.equal(limited.metrics.kitSwitches,0);
    const locked=createLab(fixture({stations:[{...station,requires:'not-yet-open'}]}),kit('arms'));advance(locked,.08);assert.equal(switchKit(locked,'heart'),false);
    return {remoteRejected:true,airborneRejected:true,unavailableRejected:true,lockedStationRejected:true};
  });

check('Carried load blocks kit change and GRAB releases before exchanging',
  'Ordinary grab, walking, switch request and release inputs on a declared crate/dock fixture.',()=>{
    const c=fixture({stations:[{...station,x:4,kits:['arms','heart']}],objects:[{id:'load',x:1,y:0,z:0,kind:'crate'}]});
    const lab=createLab(c,kit('arms'));advance(lab,.08);stepLab(lab,{grab:true});assert.equal(lab.p.carrying,'load');
    until(lab,l=>Math.abs(l.p.x-4)<.2&&l.p.grounded,l=>walk(l,4));assert.ok(stationAt(lab));assert.equal(switchKit(lab,'heart'),false);assert.equal(lab.kit.id,'arms');
    stepLab(lab,{grab:true});assert.equal(lab.p.carrying,null);assert.equal(lab.kit.id,'arms');stepLab(lab,{grab:true});assert.equal(lab.kit.id,'heart');
    return {carriedRejected:true,releaseDidNotChangeKit:true,nextGrabChangedKit:true};
  });

check('Successful exchange preserves progress/time/start kit and resets transient abilities',
  'A ring and an object/socket overlap are explicit authored fixture state, earned by stepping. Transient motor flags are then explicitly seeded to isolate reset behavior.',()=>{
    const c=fixture({rings:[{id:'stamp',x:0,y:.7,z:0,r:1,label:'Fixture stamp'}],objects:[{id:'token',x:8,y:0,z:0,kind:'seed'}],sockets:[{id:'seeded',x:8,y:0,z:0,r:1,objectId:'token',label:'Fixture latch'}]});
    const lab=createLab(c,kit('wing'));advance(lab,.08);assert.ok(lab.collected.has('stamp'));assert.ok(lab.latched.has('seeded'));
    Object.assign(lab.p,{charge:.8,boost:1,gliding:true,wingTime:.4,airJump:1,jumpBuffer:.1,jumpChain:3});
    Object.assign(lab,{wasGliding:true,wasWind:true,wasHeart:true,heartPulse:1,heartTarget:'token',target:{id:'token'}});
    const time=lab.time;assert.equal(switchKit(lab,'heart'),true);assert.equal(lab.time,time);assert.equal(lab.startKit.id,'wing');assert.ok(lab.collected.has('stamp'));assert.ok(lab.latched.has('seeded'));
    assert.equal(lab.p.charge,0);assert.equal(lab.p.boost,0);assert.equal(lab.p.gliding,false);assert.equal(lab.p.wingTime,4);assert.equal(lab.p.airJump,0);assert.equal(lab.p.jumpBuffer,0);assert.equal(lab.p.jumpChain,0);assert.equal(lab.wasGliding,false);assert.equal(lab.wasWind,false);assert.equal(lab.wasHeart,false);assert.equal(lab.heartTarget,null);assert.equal(lab.target,null);
    return {preservedRings:[...lab.collected],preservedSockets:[...lab.latched],time,originalKit:lab.startKit.id,currentKit:lab.kit.id};
  });

check('Retry restores original kit, loose object positions and clean transient state',
  'Declared flat station fixture. The successful kit switch is real; moved object and stale effect flags are explicitly seeded as unfinished-attempt state.',()=>{
    const c=fixture({objects:[{id:'crate',x:7,y:0,z:0,kind:'crate'}]});const lab=createLab(c,kit('arms'));advance(lab,.08);assert.equal(switchKit(lab,'wing'),true);
    Object.assign(lab.objects[0],{x:10,y:2,z:1,vx:4,vy:2,vz:1});Object.assign(lab,{wasGliding:true,wasWind:true,wasHeart:true,heartTarget:'crate'});
    restartLab(lab);assert.equal(lab.kit.id,'arms');assert.equal(lab.startKit.id,'arms');assert.equal(lab.time,0);assert.equal(lab.events.size,0);assert.equal(lab.collected.size,0);assert.equal(lab.latched.size,0);assert.equal(lab.checkpointId,'');assert.equal(lab.objects[0].x,7);assert.equal(lab.objects[0].y,0);assert.equal(lab.objects[0].vx,0);
    assert.notEqual(lab.wasGliding,true,'Retry retained wasGliding');assert.notEqual(lab.wasWind,true,'Retry retained wasWind');assert.notEqual(lab.wasHeart,true,'Retry retained wasHeart');assert.ok(lab.heartTarget==null,'Retry retained an old Heart target');
    return {originalKitRestored:true,objectsReset:true,transientEffectsCleared:true};
  });

check('Kit-specific rings reject the wrong kit at identical geometry',
  'Declared ring overlaps a dock. Both observations use stepLab and the validated kit exchange.',()=>{
    const lab=createLab(fixture({rings:[{id:'heart-only',x:0,y:.7,z:0,r:1.5,label:'Heart stamp',kit:'heart'}]}),kit('arms'));advance(lab,.08);assert.equal(lab.collected.has('heart-only'),false);
    assert.equal(switchKit(lab,'heart'),true);stepLab(lab,{});assert.equal(lab.collected.has('heart-only'),true);return {wrongKitRejected:true,correctKitCollected:true};
  });

check('Checkpoint requires rings and grounded contact; recovery preserves solved progress/current kit',
  'Authored small course, normal walking/jump/kit exchange/fall. A distant object begins on its explicit fixture socket; no player coordinates or collection state are assigned.',()=>{
    const c=fixture({rings:[{id:'stamp',x:4,y:.7,z:0,r:.8,label:'Before recovery'}],objects:[{id:'token',x:8,y:0,z:0,kind:'seed'}],sockets:[{id:'solved',x:8,y:0,z:0,r:1,objectId:'token',label:'Fixture solved socket'}],checkpoints:[{id:'safe',x:0,y:0,z:0,r:1.5,label:'Fixture recovery',requiresRings:['stamp']}]});
    const lab=createLab(c,kit('arms'));advance(lab,.08);assert.equal(lab.checkpointId,'');
    until(lab,l=>l.collected.has('stamp'),{mx:1});assert.equal(lab.checkpointId,'');
    until(lab,l=>l.p.x<3.15&&l.p.vx<0,{mx:-1});stepLab(lab,{mx:-1,jump:true});until(lab,l=>l.p.x<.7,{mx:-1});assert.equal(lab.p.grounded,false);assert.equal(lab.checkpointId,'');
    until(lab,l=>l.checkpointId==='safe',l=>walk(l,0));until(lab,l=>Math.abs(l.p.x)<.3&&l.p.grounded,l=>walk(l,0));assert.equal(switchKit(lab,'heart'),true);
    until(lab,l=>l.falls>0,{mz:1},8);assert.equal(lab.checkpointId,'safe');assert.equal(lab.kit.id,'heart');assert.ok(lab.collected.has('stamp'));assert.ok(lab.latched.has('solved'));assert.equal(lab.p.x,0);assert.equal(lab.p.y,0);assert.equal(lab.p.z,0);assert.equal(lab.p.grab,null);assert.equal(lab.p.carrying,null);
    return {checkpoint:lab.checkpointId,falls:lab.falls,preservedRing:true,preservedSocket:true,currentKit:lab.kit.id,recoveryPosition:{x:lab.p.x,y:lab.p.y,z:lab.p.z}};
  });

check('Wing posture and exactly one extra jump before landing',
  'Ordinary form, jump and hold inputs on a declared wide floor. No motor state injected.',()=>{
    const air=createLab(fixture(),kit('wing'));advance(air,.08);stepLab(air,{jump:true});advance(air,.12);stepLab(air,{jump:true});assert.equal(air.p.airJump,1);assert.equal(air.events.get('airjump'),1);const before=air.p.vy;stepLab(air,{jump:true});assert.equal(air.p.airJump,1);assert.equal(air.events.get('airjump'),1);assert.ok(air.p.vy<before);
    const compact=createLab(fixture(),kit('wing'));advance(compact,.08);stepLab(compact,{form:true});stepLab(compact,{jump:true});advance(compact,.4,{jumpHeld:true});assert.equal(compact.p.form,'torso');assert.equal(compact.p.gliding,false);assert.equal(compact.events.has('glide'),false);assert.equal(compact.p.grounded,false);stepLab(compact,{form:true,jumpHeld:true});assert.equal(compact.p.form,'upright');assert.equal(compact.p.gliding,true);
    return {extraJumpsBeforeLanding:air.events.get('airjump'),torsoCannotGlide:true,uprightCanGlide:true};
  });

check('Heart respects solid-gate line of sight and sees a latched gate open',
  'Declared gate between player and crate. The gate latch is explicitly seeded for the second observation to isolate visibility/cache invalidation.',()=>{
    const c=fixture({objects:[{id:'crate',x:4,y:0,z:0,kind:'crate'}],gates:[{id:'wall',x:2,y:4,z:0,w:1,h:4,d:6,requires:'gate-open'}]});const lab=createLab(c,kit('heart'));advance(lab,.08);assert.equal(pickTarget(lab,'heart'),null);advance(lab,.4,{heartHeld:true});assert.equal(lab.objects[0].x,4);assert.equal(lab.events.has('heart'),false);
    lab.latched.add('gate-open');assert.equal(pickTarget(lab,'heart')?.id,'crate');advance(lab,.3,{heartHeld:true});assert.ok(lab.objects[0].x<3.8);assert.equal(lab.events.get('heart'),1);return {closedGateBlocks:true,latchedGateAllows:true,objectXAfterPull:lab.objects[0].x};
  });

check('Finish requires grounded contact, requested action and completed stage',
  'Declared goal at spawn, required jump, and a stage requiring form change. A separate airborne authored spawn isolates the grounded requirement with every other condition already satisfied.',()=>{
    const lab=createLab(fixture({goal:{x:0,y:0,z:0,r:2},requirements:['jump'],stages:[{id:'form-stage',label:'Form fixture',rings:[],events:['form']}]}),kit('legs'));advance(lab,.08);assert.equal(lab.finished,false);stepLab(lab,{jump:true});assert.equal(lab.events.has('jump'),true);assert.equal(lab.p.grounded,false);assert.equal(lab.finished,false);until(lab,l=>l.p.grounded,{});assert.equal(lab.finished,false);stepLab(lab,{form:true});assert.equal(lab.p.grounded,true);assert.equal(lab.finished,true);
    const readyAir=createLab(fixture({spawn:{x:0,y:.8,z:0},goal:{x:0,y:0,z:0,r:2}}),kit('legs'));stepLab(readyAir,{});assert.equal(readyAir.p.grounded,false);assert.equal(readyAir.finished,false);until(readyAir,l=>l.p.grounded,{});assert.equal(readyAir.finished,true);
    return {missingActionRejected:true,airborneRejected:true,incompleteStageRejected:true,completedGroundedAccepted:true};
  });

const sourceHashes={};for(const name of ['model.mjs','verify-expansion-invariants.mjs'])sourceHashes[name]=createHash('sha256').update(await readFile(new URL(name,import.meta.url))).digest('hex');
const file=new URL('./evidence/expansion-invariants-history.json',import.meta.url);let history={kind:'Bounded explicitly declared state fixtures; not full player routes, browser, GPU or device evidence',runs:[]};try{history=JSON.parse(await readFile(file,'utf8'));}catch{}
history.runs.push({at:new Date().toISOString(),sourceHashes,results});await mkdir(new URL('./evidence/',import.meta.url),{recursive:true});await writeFile(file,JSON.stringify(history,null,2)+'\n');console.log(JSON.stringify(results,null,2));
if(results.some(r=>r.status!=='pass'))process.exitCode=1;
