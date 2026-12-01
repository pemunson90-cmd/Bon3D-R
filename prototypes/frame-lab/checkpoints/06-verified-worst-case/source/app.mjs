import { createScene, sceneData } from './scene/stress-scene.mjs';
import { LiveSession } from './ui/session.mjs';
import { SCENARIOS, comparePolicies, comparisonCSV } from './replay/replay.mjs';
import { PLAYER_PRESETS } from './core/presets.mjs';
import { compareResponsiveness } from './replay/responsiveness.mjs';
import { drawFrameGraph } from './ui/frame-graph.mjs';

const VERSION = '0.4.0';
const $ = id => document.getElementById(id);
const text = (id, value) => { $(id).textContent = value; };
const format = (value, digits = 1, suffix = '') => Number.isFinite(value) ? value.toFixed(digits) + suffix : '--';
const names = { uncapped: 'Every callback', fixed60: 'Fixed 60', fixed30: 'Fixed 30', adaptive: 'Adaptive' };
const palette = ['#8a9aa4', '#80afed', '#e8ab71', '#8bd4b0'];
const session = new LiveSession();
let scene = null, report = null, busy = false, lastHud = 0, raf = null, longTasks = 0, observer = null;
let liveError = '', hiddenStarted = null, hiddenMs = 0, restarting = false;
let responseReport = null, frozenSamples = null;

for (const preset of PLAYER_PRESETS) {
  const option = document.createElement('option'); option.value = preset.id;
  option.textContent = preset.name; $('preset').append(option);
}
const custom = document.createElement('option'); custom.value = 'custom'; custom.textContent = 'Custom settings'; $('preset').append(custom);
$('preset').value = 'balanced';
text('preset-note', PLAYER_PRESETS.find(p => p.id === 'balanced').tradeoff);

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
  $('pulse').disabled = !scene || session.paused || !session.visible || Boolean(liveError) || restarting;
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
  text('p99', format(s.p99IntervalMs,1,' ms')); text('worst', format(s.maxIntervalMs,1,' ms')); text('late-frames', String(s.lateFrames));
  text('live-response', s.inputCount ? `#${s.inputCount} / last ${format(s.lastInputSubmitMs,1,' ms')} / P95 ${format(s.p95InputSubmitMs,1,' ms')} / ${s.coalescedInputs} coalesced / ${s.suspendedInputs} suspended` : 'No input samples');
  text('resolution', stats ? `${stats.bufferWidth} x ${stats.bufferHeight} pixels / ${stats.decorativeInstances.toLocaleString()} decorations` : 'Waiting for renderer');
  text('steps', `Fixed ticks: ${s.simTicks.toLocaleString()}`);
  text('discard', `Discarded: ${format(s.droppedMs,1)} ms + ${format(session.scheduler.totalBoundaryDiscardMs ?? 0,1)} ms at pause boundaries`);
  text('draws', stats ? `Calls: ${stats.drawCalls ?? '--'} / triangles: ${stats.triangles?.toLocaleString() ?? '--'}` : 'Draw calls: --');
  text('longtasks', `Page long tasks: ${observer ? longTasks : 'API unavailable'}`);
  text('callback-rate', `Observed callback rate: ${format(s.callbackHz)} Hz.`);
  text('policy-reason', `${s.quality.reason}. ${s.quality.signal}. Tier changes: ${s.quality.changes}. First 2 seconds are excluded from adaptation.`);
  text('scene-name', stats?.view ?? $('view').selectedOptions[0].textContent);
  const graph = drawFrameGraph($('timing-chart'), { samples: frozenSamples ?? session.samples,
    series: [{key:'intervalMs',label:'Draw interval',color:'#80afed'},{key:'cpuMs',label:'CPU submit',color:'#e8ab71'},{key:'callbackMs',label:'Callback',color:'#8bd4b0'}],
    targetMs: frozenSamples?.at(-1)?.targetMs ?? 1000 / s.quality.targetHz, windowMs: Number($('graph-window').value), rangeMs: Number($('graph-range').value), title: frozenSamples ? 'Frozen live capture / end budget' : 'Live frame times / current budget' });
  text('graph-summary', `${frozenSamples?'Frozen capture':'Live'} / fixed scale ${$('graph-range').value} ms / spikes above scale remain marked. ${graph.clippedSpikes?.length ?? graph.clippedSpikes ?? 0} clipped samples.`);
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
      scene.render({ time: plan.simTick / 60, alpha: plan.alpha, stress: Number($('stress').value)/100, view:$('view').value, response: plan.response });
      const end = performance.now(); session.complete(plan, end - start, end);
    } catch (error) { failRenderer(error); }
  }
  if(now-lastHud>=300){lastHud=now;updateHud();}
}

function renderReplay() {
  if(!report)return;
  $('comparison').replaceChildren();
  for(const result of report.results){
    const s=result.summary,row=document.createElement('tr');
    const values=[names[result.mode],format(s.scheduledHz),format(s.p95IntervalMs,2,' ms'),format(s.maxIntervalMs,2,' ms'),format(s.modeledOverBudgetPercent,1,'%'),format(s.workProxyMs/1000,2,' s'),format(s.meanPixelFraction*100,1,'%'),String(s.qualityChanges),`${s.simTicks} / ${s.checksum}`];
    for(const value of values){const cell=document.createElement('td');cell.textContent=value;row.append(cell);} $('comparison').append(row);
  }
  chart($('quality-chart'), report.results.map((r,i)=>({color:palette[i],points:r.timeline.map(p=>({x:p.nowMs,y:3-p.level}))})),{maxY:3,unit:'tier 0 = Reserve / tier 3 = Clear'});
  drawReplayGraph();
  const trace=report.trace;
  text('replay-status', `${report.deterministic?'Integrity matched':'INTEGRITY MISMATCH'}: same fixed tick count, canonical probe hash and trace ${trace.hash}. ${trace.refreshHz} Hz / seed ${trace.seed} / ${trace.durationMs/1000}s / ${report.results[0].profile}.`);
  const s=report.results[0].summary;
  text('replay-detail', `Legend: gray every callback, blue fixed60, amber fixed30, mint adaptive. Hidden ${format(s.hiddenMs,0)} ms; dropped stall debt ${format(s.droppedMs,1)} ms; boundary discard ${format(s.boundaryDiscardMs,1)} ms. Costs do not delay the supplied callbacks, so scheduled Hz is not achieved FPS. Pixel area is relative to each envelope's starting DPR, not measured power. Checksum covers only the fixed-tick lab probe.`);
}
function drawReplayGraph() {
  if (!report) return;
  const result = report.results.find(row => row.mode === $('inspect-policy').value);
  const cursorMs = report.trace.durationMs * Number($('replay-cursor').value) / 1000;
  const graph = drawFrameGraph($('replay-chart'), { samples: result.timeline,
    series: [{key:'intervalMs',label:'Draw interval',color:'#80afed'},{key:'cpuMs',label:'CPU model',color:'#e8ab71'},{key:'gpuMs',label:'GPU model',color:'#b3a0ed'}],
    rangeMs: Number($('replay-range').value), windowMs: report.trace.durationMs, maxSamples: 16384,
    cursorMs, title: `${names[result.mode]} / ${report.trace.scenario} / modeled service`, targetMs: 1000/result.timeline[0].targetHz });
  const selected = graph.cursor?.sample;
  text('replay-cursor-note', selected ? `t ${format(selected.nowMs/1000,2)}s / ${selected.label} / interval ${format(selected.intervalMs,2,' ms')} / CPU ${format(selected.cpuMs,2,' ms')} / GPU ${format(selected.gpuMs,2,' ms')} / target ${selected.targetHz} Hz / quality ${selected.level} (0 clearest, 3 leanest).` : 'No sample at this time.');
}
function readComparisonOptions() {
  const seed=Number($('seed').value);
  if(!Number.isInteger(seed)||seed<1||seed>4294967295)throw new Error('Seed must be an integer from 1 to 4294967295.');
  return { scenario:$('scenario').value,seed,refreshHz:Number($('refresh').value),durationMs:Number($('duration').value),profile:$('profile').value };
}
function markComparisonStale() {
  text('replay-status',report?'Inputs changed. The table retains the last receipt; compare again to use these settings.':'Ready. Compare all policies with the selected envelope and refresh.');
  text('response-status', responseReport ? 'Inputs changed. Response table retains its previous input tape; compare again for new settings.' : 'Ready to compare the same inputs across all four player presets.');
}
function configureLive(customSettings = true) {
  session.configure({mode:$('policy').value,profile:$('profile').value,refreshHz:Number($('refresh').value)},performance.now());
  if(customSettings){$('preset').value='custom';text('preset-note','Custom timing and detail settings. Preset comparison still includes all four named preferences.');}
  frozenSamples=null;text('freeze-graph','Freeze graph');applyQuality();updateHud();markComparisonStale();
}
function renderResponse() {
  if (!responseReport) return;
  $('response-comparison').replaceChildren();
  for (const result of responseReport.results) {
    const s=result.summary,row=document.createElement('tr');
    const values=[result.name,format(s.inputToSimulationMs.p95,1,' ms'),format(s.inputToSubmitMs.p95,1,' ms'),format(s.estimatedVisibleMs.p95,1,' ms'),format(s.estimatedVisibleMs.max,1,' ms'),`${s.estimatedVisibleInputs} / ${s.inputCount}`,`${s.coalescedInputs} / ${s.hiddenInputs}`];
    for(const value of values){const cell=document.createElement('td');cell.textContent=value;row.append(cell);} $('response-comparison').append(row);
  }
  const series=responseReport.results.map((result,i)=>({label:result.name,color:palette[i],points:result.inputs.map(input=>({x:input.atMs,y:input.estimatedVisibleMs}))}));
  const maxDelay=Math.max(50,...responseReport.results.map(result=>result.summary.estimatedVisibleMs.max ?? 0));
  drawFrameGraph($('response-chart'), { series,windowMs:responseReport.durationMs,rangeMs:Math.ceil(maxDelay/50)*50,title:'Estimated input-to-visible delay / hypothetical pipeline',targetMs:1000/responseReport.refreshHz,maxSamples:16384 });
  $('input-tape').replaceChildren();
  for (const input of responseReport.inputs.events.slice(0,16)) {
    const token=document.createElement('span'); token.textContent=`${format(input.atMs/1000,2)}s ${input.value>0?'RIGHT':'LEFT'}`; $('input-tape').append(token);
  }
  const remaining=document.createElement('span');remaining.className='tape-note';remaining.textContent=`First 16 of ${responseReport.inputs.events.length} timestamped values. Full tape is in the receipt.`;$('input-tape').append(remaining);
  const integrity=responseReport.integrity;
  text('response-status', `${integrity.sameInputHash&&integrity.sameTraceHash&&integrity.canonicalPerRun?'Shared input verified':'INTEGRITY MISMATCH'} / tape ${responseReport.inputHash} / ${responseReport.scenario} / seed ${responseReport.seed} / ${responseReport.refreshHz} Hz / ${responseReport.durationMs/1000}s.`);
  const missing=responseReport.results.map(r=>`${r.name}: ${r.summary.notVisibleInputs} not visible, ${r.summary.missedCallbacks} blocked callbacks, ${r.summary.simTicks} ticks`).join('; ');
  text('response-detail', `Each percentile includes only values reaching that stage. ${missing}. Inputs are latest-value marker directions, not game action edges. Model uses a ${responseReport.assumptions.queueDepth}-frame GPU queue and ideal periodic display; presets also change detail. Different tick totals under blocking are valid; each run checks its own canonical probe. No physical input or display delay was observed.`);
}
async function runResponseComparison() {
  if (busy) return;busy=true;$('compare-response').disabled=true;$('compare').disabled=true;
  const wasPaused=session.paused;session.setPaused(true,performance.now());updateState();
  text('response-status','Comparing the same timestamped inputs through four hypothetical pipelines...');
  await new Promise(resolve=>setTimeout(resolve,0));
  try {
    responseReport=compareResponsiveness({...readComparisonOptions(),contenders:PLAYER_PRESETS});
    renderResponse();$('export-response').disabled=false;
  } catch (error) { text('response-status',`Response comparison failed: ${error.message}`); }
  finally {busy=false;$('compare-response').disabled=false;$('compare').disabled=false;session.setPaused(wasPaused,performance.now());updateState();}
}
async function runComparison() {
  if(busy)return;busy=true; $('compare').disabled=true; $('compare-response').disabled=true;
  const wasPaused=session.paused;session.setPaused(true,performance.now());updateState();
  text('replay-status','Comparing identical seeded traces locally...');
  // Yield the button state before a short, bounded model run. Suspend live timing
  // so computation in the comparison does not masquerade as GPU pressure.
  await new Promise(resolve=>setTimeout(resolve,0));
  try{
    report=comparePolicies(readComparisonOptions());
    renderReplay();$('export-replay').disabled=false;$('export-csv').disabled=false;
  }catch(error){text('replay-status',`Comparison failed: ${error.message}`);}
  finally{busy=false;$('compare').disabled=false;$('compare-response').disabled=false;session.setPaused(wasPaused,performance.now());updateState();}
}

$('pause').addEventListener('click',()=>{session.setPaused(!session.paused,performance.now());updateState();});
$('reset').addEventListener('click',()=>{session.reset(performance.now());longTasks=0;hiddenMs=0;frozenSamples=null;text('freeze-graph','Freeze graph');applyQuality();updateHud();});
$('pulse').addEventListener('click',()=>{const pulse=session.pulse(performance.now());if(pulse)text('live-response',`Input #${pulse.sequence} queued for the next fixed tick.`);});
$('preset').addEventListener('change',()=>{
  const preset=PLAYER_PRESETS.find(p=>$('preset').value===p.id);if(!preset)return;
  $('policy').value=preset.mode;$('profile').value=preset.profile;configureLive(false);text('preset-note',preset.tradeoff);
});
$('spike').addEventListener('click',()=>{session.injectStall(80);text('renderer-note','One 80 ms CPU stall queued for the next rendered frame. Dropped simulation time is reported explicitly.');});
for(const id of ['policy','profile','refresh'])$(id).addEventListener('change',()=>configureLive(id!=='refresh'));
for(const id of ['scenario','seed','duration'])$(id).addEventListener('change',markComparisonStale);
for(const id of ['graph-window','graph-range'])$(id).addEventListener('change',updateHud);
$('freeze-graph').addEventListener('click',()=>{frozenSamples=frozenSamples?null:session.samples.map(s=>({...s}));text('freeze-graph',frozenSamples?'Unfreeze graph':'Freeze graph');updateHud();});
for(const id of ['inspect-policy','replay-range'])$(id).addEventListener('change',drawReplayGraph);
$('replay-cursor').addEventListener('input',drawReplayGraph);
$('stress').addEventListener('input',()=>text('stress-value',`${$('stress').value}%`));
$('load').addEventListener('input',()=>text('load-value',`${$('load').value} ms`));
$('restart-renderer').addEventListener('click',()=>void startRenderer());
$('compare').addEventListener('click',()=>void runComparison());
$('compare-response').addEventListener('click',()=>void runResponseComparison());
$('export-response').addEventListener('click',()=>{if(responseReport)emitDownload(`frame-lab-response-${responseReport.inputHash}.json`,JSON.stringify({version:VERSION,...responseReport},null,2));});
$('export-replay').addEventListener('click',()=>{if(report)emitDownload(`frame-lab-replay-${report.trace.hash}.json`,JSON.stringify({version:VERSION,...report},null,2));});
$('export-csv').addEventListener('click',()=>{if(report)emitDownload(`frame-lab-replay-${report.trace.hash}.csv`,comparisonCSV(report),'text/csv');});
$('export-live').addEventListener('click',()=>emitDownload('frame-lab-live.json',JSON.stringify({
  version:VERSION,exportedAt:new Date().toISOString(),...session.receipt(),renderer:scene?.stats()??null,
  sceneProvenance:sceneData.provenance,controls:{stress:Number($('stress').value)/100,cpuLoadMs:Number($('load').value),view:$('view').value},
  hiddenMs,longTasks:observer?longTasks:null,error:liveError||null,graphFrozen:Boolean(frozenSamples),preset:$('preset').value,
},null,2)));
document.addEventListener('visibilitychange',()=>{
  const now=performance.now();session.setVisible(!document.hidden,now);
  if(document.hidden)hiddenStarted=now;else if(hiddenStarted!==null){hiddenMs+=now-hiddenStarted;hiddenStarted=null;}updateState();
});
window.addEventListener('resize',()=>{resizeScene();updateHud();renderReplay();renderResponse();});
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
