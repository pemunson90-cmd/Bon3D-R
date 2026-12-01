// Bounded ordinary-input simulation. No browser, GPU, network listener or main-game tests.
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const loader=await createServer({configFile:false,root,server:{middlewareMode:true},appType:'custom'});
const lines=[];
const assert=(ok,description)=>{if(!ok)throw new Error(description);lines.push('PASS '+description);};
try{
  const {createGame,step}=await loader.ssrLoadModule('/src/sim.ts');
  const {emptyInput}=await loader.ssrLoadModule('/src/types.ts');
  const creators=[];
  for(const [file,name] of [['scareground','createScareground'],['resort','createResort'],['heights','createHeights']])creators.push((await loader.ssrLoadModule(`/src/worlds/${file}.ts`))[name]);
  function session(factory){
    const w=factory(),g=createGame(w),tape=[];
    const tick=(value={},frames=1)=>{for(let i=0;i<frames;i++){const input={...emptyInput(),...value};step(w,g,input);tape.push({input,position:[g.player.x,g.player.y,g.player.z],progress:w.hud(g).progress});}};
    const go=(x,z,limit=1000)=>{
      for(let i=0;i<limit;i++){
        const p=g.player,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
        if(d<.32&&Math.hypot(p.vx,p.vz)<.8)return;
        const k=Math.min(1,d*.9),brake=d<.5;
        tick({x:dx/Math.max(.001,d)*k,z:dz/Math.max(.001,d)*k,brake});
      }
      throw new Error(`${w.title} cannot reach ${x},${z}: ${JSON.stringify(g.player)}`);
    };
    return {w,g,tick,go,tape};
  }
  const scare=session(creators[0]);
  scare.go(0,15.9);scare.tick({interact:true});assert(!scare.g.completed,'Scareground prize rejects zero tickets');
  scare.go(-8,-3.8);scare.tick({z:-1},45);assert(scare.w.hud(scare.g).progress.startsWith('0/3'),'Walking into a pin cannot score');
  for(const x of [-8,0,8]){scare.go(x,4);scare.tick({z:-1,skill:true});scare.tick({z:-1},45);scare.tick({brake:true},30);}
  assert(scare.w.hud(scare.g).progress.includes('3/3 tickets'),'Rib Rocket physical strikes collect all three tickets');
  scare.go(0,15.9);scare.tick({interact:true});assert(scare.g.completed,'Scareground completes through prize counter input');
  const resort=session(creators[1]);
  resort.go(0,9);resort.tick({interact:true});assert(!resort.g.completed,'Resort sun console rejects missing lenses');
  for(const [x,z] of [[-8,-6],[0,-13],[8,-7]]){
    resort.go(x,z);resort.tick({brake:true},180);
    assert(resort.g.player.y<-.5,'Lens approach reaches the seabed without oxygen failure');
    resort.tick({skill:true,brake:true});resort.tick({brake:true},180);
  }
  assert(resort.w.hud(resort.g).progress.startsWith('3/3'),'Buoyancy and physical surface contact collect all three sun lenses');
  resort.go(0,9);resort.tick({interact:true});assert(resort.g.completed,'Dead Sea Resort completes through lighthouse console input');
  const heights=session(creators[2]);
  heights.go(-3,-11);heights.tick({skill:true,brake:true});heights.tick({interact:true,brake:true});assert(heights.w.hud(heights.g).progress.startsWith('0 / 3'),'Grounded skill and frozen rope interaction cannot ring an ice bell');
  for(const [x,z] of [[-3,-11],[4,2],[-2,12]]){
    heights.go(x,z);heights.tick({jump:true,brake:true});heights.tick({brake:true},9);heights.tick({skill:true,brake:true});heights.tick({brake:true},22);heights.tick({interact:true,brake:true});
  }
  assert(heights.w.hud(heights.g).progress.startsWith('3 / 3'),'Airborne Heel Hammer landings expose all three ringable bells');
  heights.go(-11,16.3);heights.tick({interact:true});assert(heights.g.completed,'Bone Chilling Heights completes at lodge through ordinary inputs');
  for(const [i,s] of [scare,resort,heights].entries()){
    assert(s.g.falls===0,`${s.w.title} completion route needs no recovery or teleport`);
    const fresh=session(creators[i]);fresh.tick();assert(!fresh.g.completed&&fresh.g.elapsed<1&&fresh.w.hud(fresh.g).progress.startsWith(i===2?'0 / 3':'0/3'),`${s.w.title} factory restart clears goals and timer`);
    const ids=s.w.props.map(p=>p.id);assert(new Set(ids).size===ids.length,`${s.w.title} render props have unique identities`);
    assert(s.w.props.every(p=>[p.x,p.y,p.z,p.sx,p.sy,p.sz].every(Number.isFinite)),`${s.w.title} post-route render transforms remain finite`);
    lines.push(`ROUTE ${s.w.title}: ${s.g.elapsed.toFixed(2)} simulated seconds, ${s.tape.length} fixed steps, no teleport.`);
    mkdirSync(join(root,'qa'),{recursive:true});writeFileSync(join(root,'qa',`route-${s.w.id}.json`),JSON.stringify({world:s.w.id,identity:'atlas35.2',kind:'ordinary-input simulation, not browser replay',elapsed:s.g.elapsed,frames:s.tape},null,0)+'\n');
  }
  lines.push('LIMIT: No GPU, browser rendering, real-time feel, audio listening, touch hardware or physical controller evidence.');
}catch(error){lines.push('FAIL '+error.stack);process.exitCode=1;}finally{await loader.close();mkdirSync(join(root,'qa'),{recursive:true});writeFileSync(join(root,'qa/simulation.txt'),lines.join('\n')+'\n');console.log(lines.join('\n'));}
