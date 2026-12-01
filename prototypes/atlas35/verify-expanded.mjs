// Opt-in bounded ordinary-input verification. No browser, GPU, teleport or external service.
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const runId=new Date().toISOString().replace(/[:.]/g,'-');
const out=join(root,'qa','atlas35.3',runId);mkdirSync(out,{recursive:true});
const loader=await createServer({configFile:false,root,server:{middlewareMode:true},appType:'custom'});
const lines=[],results=[];let failed=false;
const assert=(ok,text)=>{if(!ok)throw new Error(text);lines.push('PASS '+text);};
try{
  const {createGame,step}=await loader.ssrLoadModule('/src/sim.ts');
  const {emptyInput}=await loader.ssrLoadModule('/src/types.ts');
  const factories=[];
  for(const [file,name] of [['scareground','createScareground'],['resort','createResort'],['heights','createHeights']])factories.push((await loader.ssrLoadModule(`/src/worlds/${file}.ts`))[name]);
  function session(index){
    const w=factories[index](),g=createGame(w),tape=[],events=[];let distance=0;
    const tick=(value={},frames=1)=>{for(let i=0;i<frames;i++){
      const input={...emptyInput(),...value},x=g.player.x,z=g.player.z;step(w,g,input);
      distance+=Math.hypot(g.player.x-x,g.player.z-z);
      if(!Object.values(g.player).filter(v=>typeof v==='number').every(Number.isFinite))throw new Error('Nonfinite player state');
      tape.push({input:[input.x,input.z,+input.jump,+input.skill,+input.interact,+input.form,+input.brake],position:[g.player.x,g.player.y,g.player.z]});
    }};
    const go=(x,z,limit=1800)=>{
      if(x<w.bounds.minX+.45||x>w.bounds.maxX-.45||z<w.bounds.minZ+.45||z>w.bounds.maxZ-.45)throw new Error(`Waypoint ${x},${z} outside bounds`);
      for(let i=0;i<limit;i++){
        const p=g.player,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
        if(d<.32&&Math.hypot(p.vx,p.vz)<.8){events.push({step:tape.length,waypoint:[x,z],position:[p.x,p.y,p.z]});return;}
        const k=Math.min(1,d*.9);tick({x:dx/Math.max(.001,d)*k,z:dz/Math.max(.001,d)*k,brake:d<.5});
      }
      throw new Error(`Unreachable ${x},${z}: ${JSON.stringify(g.player)}; ${w.optionalGoals()[0].progress}`);
    };
    const route=points=>points.forEach(([x,z])=>go(x,z));
    const use=()=>tick({interact:true,brake:true});
    const form=value=>{if(g.player.form!==value)tick({form:true,brake:true});};
    const hammer=()=>{form('upright');tick({brake:true},30);tick({jump:true,brake:true});tick({brake:true},9);tick({skill:true,brake:true});tick({brake:true},22);};
    return {w,g,tape,events,tick,go,route,use,form,hammer,goal:()=>w.optionalGoals()[0],distance:()=>distance};
  }
  function mainScare(s){
    s.go(0,15.9);s.use();assert(!s.g.completed,'Scareground empty prize refusal preserved');
    s.go(-8,-3.8);s.tick({z:-1},45);assert(s.w.hud(s.g).progress.startsWith('0/3'),'Scareground walking cannot score');
    for(const x of [-8,0,8]){s.go(x,4);s.tick({z:-1,skill:true});s.tick({z:-1},45);s.tick({brake:true},30);}
    assert(s.w.hud(s.g).progress.includes('3/3 tickets'),'Original three bowling tickets still reachable');s.go(0,15.9);s.use();assert(s.g.completed,'Original Scareground finish preserved');
  }
  function mainResort(s){
    s.go(0,9);s.use();assert(!s.g.completed,'Resort empty sun console refusal preserved');
    for(const [x,z] of [[-8,-6],[0,-13],[8,-7]]){s.go(x,z);s.tick({brake:true},180);s.tick({skill:true,brake:true});s.tick({brake:true},180);}
    assert(s.w.hud(s.g).progress.startsWith('3/3'),'Original sun lens route still reachable');s.go(0,9);s.use();assert(s.g.completed,'Original Resort finish preserved');
  }
  function mainHeights(s){
    s.go(-3,-11);s.tick({skill:true,brake:true});s.use();assert(s.w.hud(s.g).progress.startsWith('0 / 3'),'Grounded hammer cannot free original bells');
    for(const [x,z] of [[-3,-11],[4,2],[-2,12]]){s.go(x,z);s.hammer();s.use();}
    assert(s.w.hud(s.g).progress.startsWith('3 / 3'),'Original rescue bells still reachable');s.go(-11,16.3);s.use();assert(s.g.completed,'Original Heights finish preserved');
  }
  function scareLoop(s,quiet,negative=false){
    s.route([[-12,13],[-24,8]]);
    if(negative){
      s.go(-28,-9);s.tick({z:-1,skill:true});s.tick({z:-1},45);s.tick({brake:true},30);
      assert(!s.goal().progress.includes('1/2'),'Unaccepted backstage rehearsal cannot score gong');s.go(-24,8);
    }
    s.use();assert(!s.goal().complete,'Accepting rehearsal cannot award optional completion');
    if(negative){s.route([[26,9],[26,-13]]);s.use();assert(!s.goal().complete&&!s.goal().progress.includes('review ready'),'Ghost review refuses missing cues');s.route([[26,9],[-12,13],[-28,-9]]);}
    s.go(-28,-9);s.tick({z:-1,skill:true});s.tick({z:-1},45);s.tick({brake:true},30);
    assert(s.goal().progress.includes('1/2'),'West gong accepts physical northward burst');
    s.route([[-28,-28],[5,-28]]);s.tick({x:1,skill:true});s.tick({x:1},45);s.tick({brake:true},30);
    assert(s.goal().progress.includes('2/2'),'Ridge gong accepts physical eastward burst');
    s.route([[25,-28],[26,-13]]);s.use();assert(!s.goal().complete,'Audience review still requires physical return to coach');
    s.route([[26,9],[18,13],[-12,13],[-24,8]]);s.form(quiet?'upright':'torso');s.use();
    assert(s.goal().complete&&s.goal().progress.includes(quiet?'Moonlight':'Panic'),quiet?'Quiet show branch completes':'Loud show branch completes');
    const booked=s.goal().progress;s.form(quiet?'torso':'upright');s.use();assert(s.goal().progress===booked,'Booked show cannot switch or duplicate on repeat interaction');
  }
  function resortLoop(s,coOp){
    s.go(-9,8.2);s.use();assert(!s.goal().complete,'Hotelier refuses empty-handed filing');
    s.tick({skill:true,brake:true});assert(!s.goal().progress.includes('carried'),'Shore skill cannot remotely retrieve lease');
    s.route([[-16,7],[-19,9],[-25,10],[-26,9]]);s.use();assert(!s.goal().complete,'Lookout clerk reveals branch without awarding lease');
    s.route([[-30,3],[-29,-8],[-27,-16],[-27,-23]]);s.tick({brake:true},180);s.use();
    assert(!s.goal().progress.includes('carried'),'Seabed walking and interact cannot collect anchored lease');
    s.tick({skill:true,brake:true});s.tick({brake:true},180);
    assert(s.goal().progress.includes('Lease carried'),'Buoyant cove ascent collects physical lease crate');
    if(coOp){s.route([[-27,-16],[-29,-8],[-30,3],[-25,10],[-26,9]]);s.tick({brake:true},30);s.use();}
    else{s.route([[-19,-25],[-12,-24],[-5,-20],[-9,-6],[-9,7],[-9,8.2]]);s.tick({brake:true},30);s.use();}
    assert(s.goal().complete&&s.goal().progress.includes(coOp?'guest co-op':'fixed hotel'),coOp?'Guest co-op uphill return branch completes':'Hotel lease seabed return branch completes');
    const filed=s.goal().progress;
    if(coOp)s.route([[-19,9],[-16,7],[-9,8.2]]);else s.route([[-16,7],[-19,9],[-25,10],[-26,9]]);
    s.use();assert(s.goal().progress===filed,'Second recipient cannot change filed lease');
    assert(s.w.props.filter(p=>p.id.startsWith('lease-guest-')&&p.visible).length===(coOp?3:0),'Lease branch visible guest state matches chosen recipient');
  }
  function heightsLoop(s,reverse){
    if(reverse){
      s.route([[-17,15],[-23,16]]);s.tick({brake:true},30);s.use();assert(!s.goal().complete,'Porter refuses empty-handed delivery');
      s.route([[-32,10],[-36,-3]]);s.tick({skill:true,brake:true});assert(s.goal().progress.startsWith('0/2'),'Grounded skill cannot open thermal cap');
      s.hammer();s.tick({brake:true},90);assert(s.goal().progress.startsWith('1/2'),'One steam vent cannot grant kettle despite physical ascent');
      s.go(-28,-18);s.hammer();s.go(-36,-3);
    }else{
      s.route([[-12,-20],[-28,-18]]);s.tick({skill:true,brake:true});assert(s.goal().progress.startsWith('0/2'),'Walking and grounded skill leave vent cap intact');
      s.hammer();assert(s.goal().progress.startsWith('1/2'),'Supply vent opens on actual hammer landing');s.go(-36,-3);s.hammer();
    }
    s.tick({brake:true},100);assert(s.goal().progress.includes('Kettle carried'),'Both vents and actual plume ascent yield airborne kettle contact');
    s.route([[-32,10],[-23,16]]);s.tick({brake:true},60);s.use();assert(s.goal().complete,'Physical lower-shelf return delivers kettle to Rime');
    s.use();assert(s.goal().complete&&s.g.message.includes('soup'),'Repeat porter encounter provides aftermath dialogue');
    s.route([[-17,15],[-11,16.3]]);
    if(!reverse)s.route([[-17,15],[-23,16],[-32,10],[-36,-3],[-28,-18],[-12,-20],[0,-20]]);
  }
  const cases=[
    {name:'scareground-post-main-quiet',index:0,run:s=>{mainScare(s);const time=s.g.mainTime;scareLoop(s,true);assert(s.g.mainTime===time&&s.g.elapsed>time,'Scareground main timer remains fixed during optional exploration');}},
    {name:'scareground-optional-loud',index:0,run:s=>{scareLoop(s,false,true);assert(!s.g.completed,'Scareground optional goal does not force primary finish');}},
    {name:'resort-post-main-hotel',index:1,run:s=>{mainResort(s);const time=s.g.mainTime;resortLoop(s,false);assert(s.g.mainTime===time&&s.g.elapsed>time,'Resort main timer remains fixed after optional return');}},
    {name:'resort-optional-coop',index:1,run:s=>{resortLoop(s,true);assert(!s.g.completed,'Resort optional lease does not award primary sun goal');}},
    {name:'heights-post-main-reverse',index:2,run:s=>{mainHeights(s);const time=s.g.mainTime;heightsLoop(s,true);assert(s.g.mainTime===time&&s.g.elapsed>time,'Heights primary timer remains fixed through thermal detour');}},
    {name:'heights-optional-forward-return',index:2,run:s=>{heightsLoop(s,false);assert(!s.g.completed,'Heights optional delivery does not ring main bells');}},
  ];
  const filter=process.argv[2];
  for(const scenario of cases.filter(c=>!filter||c.name.includes(filter))){
    const s=session(scenario.index);lines.push(`SCENARIO ${scenario.name}`);let pass=false;
    try{
      scenario.run(s);
      assert(s.g.falls===0,`${scenario.name}: zero teleports or recoveries`);
      assert(new Set(s.w.props.map(p=>p.id)).size===s.w.props.length,`${scenario.name}: unique render identities`);
      assert(s.w.props.every(p=>[p.x,p.y,p.z,p.sx,p.sy,p.sz].every(Number.isFinite)),`${scenario.name}: finite authored render transforms`);
      const fresh=session(scenario.index);fresh.tick();assert(!fresh.goal().complete&&!fresh.g.completed&&fresh.g.mainTime===null,`${scenario.name}: factory restart clears primary and optional states`);
      pass=true;
    }catch(error){failed=true;lines.push('FAIL '+error.stack);}
    const result={name:scenario.name,world:s.w.id,pass,seconds:s.g.elapsed,meters:s.distance(),steps:s.tape.length,goal:s.goal(),mainComplete:s.g.completed,mainTime:s.g.mainTime,recoveries:s.g.falls};results.push(result);
    writeFileSync(join(out,scenario.name+'.json'),JSON.stringify({...result,kind:'ordinary InputFrame simulation, not browser replay',events:s.events,frames:s.tape})+'\n');
    lines.push(`RESULT ${scenario.name}: ${pass?'PASS':'FAIL'}, ${s.g.elapsed.toFixed(2)} seconds, ${s.distance().toFixed(1)} traversed units, ${s.tape.length} steps.`);
  }
  if(results.length===0)throw new Error('No matching scenarios');
}catch(error){failed=true;lines.push('FAIL '+error.stack);}finally{
  await loader.close();
  lines.push('LIMIT: No browser, GPU, device, listening, FPS or real-time feel observation.');
  const sources=['src/sim.ts','src/types.ts','src/worlds/scareground.ts','src/worlds/resort.ts','src/worlds/heights.ts'].map(path=>({path,sha256:createHash('sha256').update(readFileSync(join(root,path))).digest('hex')}));
  writeFileSync(join(out,'results.json'),JSON.stringify({identity:'atlas35.3',runId,pass:!failed,sources,results},null,2)+'\n');writeFileSync(join(out,'output.txt'),lines.join('\n')+'\n');console.log(lines.join('\n'));console.log('Evidence: '+out);if(failed)process.exitCode=1;
}
