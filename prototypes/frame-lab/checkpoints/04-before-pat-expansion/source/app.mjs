import { createScene, sceneData } from './scene/stress-scene.mjs';
import { LiveSession } from './ui/session.mjs';
import { SCENARIOS, comparePolicies, comparisonCSV } from './replay/replay.mjs';

const VERSION = '0.3.0';
const $ = id => document.getElementById(id);
const text = (id, value) => { $(id).textContent = value; };
const format = (value, digits = 1, suffix = '') => Number.isFinite(value) ? value.toFixed(digits) + suffix : '--';
const names = { uncapped: 'Every callback', fixed60: 'Fixed 60', fixed30: 'Fixed 30', adaptive: 'Adaptive' };
const palette = ['#8a9aa4', '#80afed', '#e8ab71', '#8bd4b0'];
const session = new LiveSession();
let scene = null, report = null, busy = false, lastHud = 0, raf = null, longTasks = 0, observer = null;
let liveError = '', hiddenStarted = null, hiddenMs = 0, restarting = false;

for (const scenario of SCENARIOS) {
  const option = document.createElement('option'); option.value = scenario.id;
  option.textContent = scenario.name; option.title = scenario.description; $('scenario').append(option);
}
text('provenance', `${sceneData.surfaces.length} exterior surfaces, ${sceneData.props.length} prop records, ${sceneData.collectibles.length} collectible markers and ${sceneData.landmarks.length} checkpoint markers from ${sceneData.provenance.source} (${sceneData.provenance.sourceCommit}). Authored terrain faces are reused; materials and props are simplified. No gameplay or save state runs in the lab.`);

function emitDownload(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a'); link.href = url; link.download = name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function applyQuality() {
  if (!scene) return;
  const q = session.quality; scene.setQuality({ ...q, detail: q.density });
}
function resizeScene() {
  if (!scene) return;
  const rect = $('scene').getBoundingClientRect();
  scene.resize(rect.width, rect.height, window.devicePixelRatio || 1);
  applyQuality();
}
function updateState() {
  text('run-state', liveError ? 'Renderer unavailable' : restarting ? 'Starting renderer' : !session.visible ? 'Hidden / suspended' : session.paused ? 'Paused' : 'Live');
  text('pause', session.paused ? 'Resume live' : 'Pause live');
  $('pause').disabled = !scene;
}
function failRenderer(error) {
  liveError = error instanceof Error ? error.message : String(error);
  session.setPaused(true, performance.now());
  text('backend', 'Renderer unavailable');
  text('renderer-note', `${liveError} Replay remains available. Try forcing WebGL2 and restarting.`);
  updateState();
}
async function startRenderer() {
  if (restarting) return;
  restarting = true; liveError = ''; $('restart-renderer').disabled = true;
  session.setPaused(true, performance.now()); updateState();
  text('renderer-note', 'Initializing the local graphics backend. First shader compilation may take a moment.');
  try {
    if (scene) await scene.dispose(); scene = null;
    // A canvas cannot reliably change context type after a backend was created.
    const previous = $('scene'), canvas = document.createElement('canvas');
    canvas.id = 'scene'; canvas.setAttribute('aria-label', 'Animated representative Bon3D stress scene');
    previous.replaceWith(canvas);
    scene = await createScene(canvas, { forceWebGL: $('force-gl').checked, onLost: failRenderer });
    session.setPaused(false, performance.now()); session.reset(performance.now());
    resizeScene(); text('backend', scene.backend);
    text('renderer-note', 'Live rendering workload. CPU submit timing includes scene animation; GPU execution and physical display timing are unavailable.');
  } catch (error) { failRenderer(error); }
  finally { restarting = false; $('restart-renderer').disabled = false; updateState(); updateHud(); }
}

function chart(canvas, series, { maxY = 60, unit = 'ms' } = {}) {
  const width = Math.max(1, canvas.clientWidth || 700), height = 150;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width*dpr) || canvas.height !== Math.round(height*dpr)) {
    canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
  }
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,width,height);
  const left=46,right=16,top=12,bottom=23,plotW=width-left-right,plotH=height-top-bottom;
  ctx.font='10px monospace'; ctx.lineWidth=1;
  for(let n=0;n<=3;n++){
    const y=top+plotH*n/3;ctx.strokeStyle='#2b3b42';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(width-right,y);ctx.stroke();
    ctx.fillStyle='#94aab0';ctx.fillText((maxY*(1-n/3)).toFixed(0),10,y+4);
  }
  const finitePoints=series.flatMap(s=>s.points).filter(p=>p.y!==null&&Number.isFinite(p.y));
  if(!finitePoints.length){ctx.fillStyle='#94aab0';ctx.fillText('Waiting for samples',left+12,65);return;}
  const start=Math.min(...finitePoints.map(p=>p.x)),end=Math.max(start+1,...finitePoints.map(p=>p.x));
  for(const line of series){ctx.strokeStyle=line.color;ctx.lineWidth=1.5;ctx.beginPath();let drawn=false;
    for(const p of line.points){if(p.y===null||!Number.isFinite(p.y))continue;
      const x=left+(p.x-start)/(end-start)*plotW,y=top+plotH*(1-Math.min(maxY,Math.max(0,p.y))/maxY);
      if(drawn)ctx.lineTo(x,y);else ctx.moveTo(x,y);drawn=true;}ctx.stroke();}
  ctx.fillStyle='#94aab0';ctx.fillText(unit,left,height-5);ctx.fillText(`${((end-start)/1000).toFixed(1)}s window`,Math.max(left,width-120),height-5);
}

function updateHud() {
  const s = session.summary(), stats = scene?.stats();
  text('fps', format(s.renderedHz)); text('p95', format(s.p95IntervalMs,1,' ms'));
  text('cpu', format(s.cpuMs,2,' ms')); text('quality', `${s.quality.name} / ${format(s.quality.targetHz,0)}`);
  text('resolution', stats ? `${stats.bufferWidth} x ${stats.bufferHeight} pixels / ${stats.decorativeInstances.toLocaleString()} decorations` : 'Waiting for renderer');
  text('steps', `Fixed ticks: ${s.simTicks.toLocaleString()}`);
  text('discard', `Discarded: ${format(s.droppedMs,1)} ms + ${format(session.scheduler.totalBoundaryDiscardMs ?? 0,1)} ms at pause boundaries`);
  text('draws', stats ? `Calls: ${stats.drawCalls ?? '--'} / triangles: ${stats.triangles?.toLocaleString() ?? '--'}` : 'Draw calls: --');
  text('longtasks', `Page long tasks: ${observer ? longTasks : 'API unavailable'}`);
  text('callback-rate', `Observed callback rate: ${format(s.callbackHz)} Hz.`);
  text('policy-reason', `${s.quality.reason}. ${s.quality.signal}. Tier changes: ${s.quality.changes}. First 2 seconds are excluded from adaptation.`);
  text('scene-name', stats?.view ?? $('view').selectedOptions[0].textContent);
  const recent = session.samples.slice(-300);
  chart($('timing-chart'), [
    {color:'#8bd4b0',points:recent.map(p=>({x:p.nowMs,y:p.callbackMs}))},
    {color:'#e8ab71',points:recent.map(p=>({x:p.nowMs,y:p.cpuMs}))},
    {color:'#80afed',points:recent.map(p=>({x:p.nowMs,y:p.intervalMs}))},
  ], {maxY:Math.max(50,...recent.map(p=>Math.max(p.callbackMs,p.cpuMs??0,p.intervalMs??0)))});
}

function consumeCPU(ms) {
  if (ms <= 0) return;
  const end = performance.now() + ms;
  let value = 0;
  while(performance.now() < end) { value = Math.sin(value + .031); }
  return value;
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!scene || restarting || liveError) return;
  const plan = session.frame(now);
  if (plan?.render) {
    const start = performance.now();
    try {
      applyQuality(); consumeCPU(Number($('load').value) + plan.stallMs);
      scene.render({ time: plan.simTick / 60, alpha: plan.alpha, stress: Number($('stress').value)/100, view:$('view').value });
      session.complete(plan, performance.now() - start);
    } catch (error) { failRenderer(error); }
  }
  if(now-lastHud>=300){lastHud=now;updateHud();}
}

function renderReplay() {
  if(!report)return;
  $('comparison').replaceChildren();
  for(const result of report.results){
    const s=result.summary,row=document.createElement('tr');
    const values=[names[result.mode],format(s.scheduledHz),format(s.p95IntervalMs,2,' ms'),format(s.modeledOverBudgetPercent,1,'%'),format(s.workProxyMs/1000,2,' s'),format(s.meanPixelFraction*100,1,'%'),String(s.qualityChanges),`${s.simTicks} / ${s.checksum}`];
    for(const value of values){const cell=document.createElement('td');cell.textContent=value;row.append(cell);} $('comparison').append(row);
  }
  chart($('replay-chart'), report.results.map((r,i)=>({color:palette[i],points:r.timeline.map(p=>({x:p.nowMs,y:3-p.level}))})),{maxY:3,unit:'tier 0 = Reserve / tier 3 = Clear'});
  const trace=report.trace;
  text('replay-status', `${report.deterministic?'Integrity matched':'INTEGRITY MISMATCH'}: same fixed tick count, canonical probe hash and trace ${trace.hash}. ${trace.refreshHz} Hz / seed ${trace.seed} / ${trace.durationMs/1000}s / ${report.results[0].profile}.`);
  const s=report.results[0].summary;
  text('replay-detail', `Legend: gray every callback, blue fixed60, amber fixed30, mint adaptive. Hidden ${format(s.hiddenMs,0)} ms; dropped stall debt ${format(s.droppedMs,1)} ms; boundary discard ${format(s.boundaryDiscardMs,1)} ms. Costs do not delay the supplied callbacks, so scheduled Hz is not achieved FPS. Pixel area is relative to each envelope's starting DPR, not measured power. Checksum covers only the fixed-tick lab probe.`);
}
async function runComparison() {
  if(busy)return;busy=true; $('compare').disabled=true;
  const wasPaused=session.paused;session.setPaused(true,performance.now());updateState();
  text('replay-status','Comparing identical seeded traces locally...');
  // Yield the button state before a short, bounded model run. Suspend live timing
  // so computation in the comparison does not masquerade as GPU pressure.
  await new Promise(resolve=>setTimeout(resolve,0));
  try{
    const seed=Number($('seed').value);
    if(!Number.isInteger(seed)||seed<1||seed>4294967295)throw new Error('Seed must be an integer from 1 to 4294967295.');
    report=comparePolicies({scenario:$('scenario').value,seed,refreshHz:Number($('refresh').value),durationMs:Number($('duration').value),profile:$('profile').value});
    renderReplay();$('export-replay').disabled=false;$('export-csv').disabled=false;
  }catch(error){text('replay-status',`Comparison failed: ${error.message}`);}
  finally{busy=false;$('compare').disabled=false;session.setPaused(wasPaused,performance.now());updateState();}
}

$('pause').addEventListener('click',()=>{session.setPaused(!session.paused,performance.now());updateState();});
$('reset').addEventListener('click',()=>{session.reset(performance.now());longTasks=0;hiddenMs=0;applyQuality();updateHud();});
$('spike').addEventListener('click',()=>{session.injectStall(80);text('renderer-note','One 80 ms CPU stall queued for the next rendered frame. Dropped simulation time is reported explicitly.');});
for(const id of ['policy','profile','refresh'])$(id).addEventListener('change',()=>{
  session.configure({mode:$('policy').value,profile:$('profile').value,refreshHz:Number($('refresh').value)},performance.now());
  applyQuality();updateHud();text('replay-status',report?'Inputs changed. The table retains the last receipt; compare again to use these settings.':'Ready. Compare all policies with the selected envelope and refresh.');
});
$('stress').addEventListener('input',()=>text('stress-value',`${$('stress').value}%`));
$('load').addEventListener('input',()=>text('load-value',`${$('load').value} ms`));
$('restart-renderer').addEventListener('click',()=>void startRenderer());
$('compare').addEventListener('click',()=>void runComparison());
$('export-replay').addEventListener('click',()=>{if(report)emitDownload(`frame-lab-replay-${report.trace.hash}.json`,JSON.stringify({version:VERSION,...report},null,2));});
$('export-csv').addEventListener('click',()=>{if(report)emitDownload(`frame-lab-replay-${report.trace.hash}.csv`,comparisonCSV(report),'text/csv');});
$('export-live').addEventListener('click',()=>emitDownload('frame-lab-live.json',JSON.stringify({
  version:VERSION,exportedAt:new Date().toISOString(),...session.receipt(),renderer:scene?.stats()??null,
  sceneProvenance:sceneData.provenance,controls:{stress:Number($('stress').value)/100,cpuLoadMs:Number($('load').value),view:$('view').value},
  hiddenMs,longTasks:observer?longTasks:null,error:liveError||null,
},null,2)));
document.addEventListener('visibilitychange',()=>{
  const now=performance.now();session.setVisible(!document.hidden,now);
  if(document.hidden)hiddenStarted=now;else if(hiddenStarted!==null){hiddenMs+=now-hiddenStarted;hiddenStarted=null;}updateState();
});
window.addEventListener('resize',()=>{resizeScene();updateHud();renderReplay();});
window.addEventListener('pagehide',event=>{if(event.persisted)return;if(raf!==null)cancelAnimationFrame(raf);observer?.disconnect();void scene?.dispose();});
try{
  if(typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')){
    observer=new PerformanceObserver(list=>{longTasks+=list.getEntries().length;});observer.observe({entryTypes:['longtask']});
  }
}catch{observer=null;}
session.setVisible(!document.hidden,performance.now());
raf=requestAnimationFrame(frame);
// The initial report is deterministic, requires no graphics and remains useful on
// machines that cannot create either local renderer backend.
void runComparison().then(startRenderer);
