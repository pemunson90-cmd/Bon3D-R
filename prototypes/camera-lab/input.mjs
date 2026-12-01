export function deadzone(x,y,threshold=.18) {
  const length=Math.hypot(x,y);if(length<threshold)return {x:0,y:0};
  const scale=Math.min(1,(length-threshold)/(1-threshold))/length;return {x:x*scale,y:y*scale};
}
export function gamepadSample(pad,previous=[]) {
  if(!pad || pad.connected===false)return {move:{x:0,y:0},look:{x:0,y:0},jump:false,toggleLock:false,recenter:false,pause:false,swap:false,precision:false,buttons:[]};
  const buttons=pad.buttons.map(b=>!!b.pressed || b.value>.5);
  const edge=i=>!!buttons[i]&&!previous[i];
  return {move:deadzone(pad.axes[0]||0,-(pad.axes[1]||0)),look:deadzone(pad.axes[2]||0,pad.axes[3]||0),jump:edge(0),toggleLock:edge(6),recenter:edge(11),pause:edge(9),swap:edge(3),precision:!!buttons[7],buttons};
}
export function createInput(canvas,root) {
  const keys=new Set(),pulses=new Set(),pointers=new Map();
  let dx=0,dy=0,padPrev=[],move={x:0,y:0},device='Keyboard';
  const focused=()=>['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName);
  const actions={Space:'jump',KeyL:'toggleLock',KeyV:'recenter',KeyP:'pause',Escape:'pause',KeyC:'swap',KeyR:'reset'};
  const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||focused())return;
    if(actions[e.code]||movement.includes(e.code)){e.preventDefault();keys.add(e.code);device='Keyboard';if(!e.repeat&&actions[e.code])pulses.add(actions[e.code]);}
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  function release(){keys.clear();pulses.clear();pointers.clear();dx=0;dy=0;move={x:0,y:0};padPrev=[];root.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));}
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
  window.addEventListener('orientationchange',release);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  function bindSurface(el,type){
    el.addEventListener('pointerdown',e=>{
      if(type==='look'&&e.pointerType==='mouse'&&e.button!==0&&e.button!==2)return;
      if(type==='move'&&Array.from(pointers.values()).some(p=>p.type==='move'))return;
      e.preventDefault();if(type==='look')canvas.focus({preventScroll:true});el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{type,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY});device=e.pointerType==='touch'?'Touch':'Mouse';el.classList.add('held');
    });
    el.addEventListener('pointermove',e=>{
      const p=pointers.get(e.pointerId);if(!p)return;
      if(p.type==='move'){move={x:Math.max(-1,Math.min(1,(e.clientX-p.ox)/48)),y:Math.max(-1,Math.min(1,(p.oy-e.clientY)/48))};}
      else {dx+=e.clientX-p.x;dy+=e.clientY-p.y;}
      p.x=e.clientX;p.y=e.clientY;
    });
    const end=e=>{const p=pointers.get(e.pointerId);if(p?.type==='move')move={x:0,y:0};pointers.delete(e.pointerId);el.classList.remove('held');};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,end);
  }
  bindSurface(canvas,'look');bindSurface(root.querySelector('#move-pad'),'move');
  root.querySelectorAll('[data-action]').forEach(el=>{
    el.addEventListener('click',()=>{pulses.add(el.dataset.action);el.blur();});
  });
  return {release,pulse:a=>pulses.add(a),read(dt){
    let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}
    const pad=Array.from(pads).find(p=>p&&p.connected!==false),g=gamepadSample(pad,padPrev);padPrev=g.buttons;
    if(pad&&(Math.hypot(g.move.x,g.move.y,g.look.x,g.look.y)>.05||g.buttons.some(Boolean)))device='Controller';
    let x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+move.x+g.move.x;
    let z=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)+move.y+g.move.y;
    const m=Math.hypot(x,z);if(m>1){x/=m;z/=m;}
    const lookX=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0)+g.look.x)*dt*1.8+dx*.004;
    const lookY=((keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0)+g.look.y)*dt*1.45+dy*.004;
    const result={x,z,lookX,lookY,precision:keys.has('ShiftLeft')||keys.has('ShiftRight')||g.precision,device};
    for(const a of ['jump','toggleLock','recenter','pause','swap','reset'])result[a]=pulses.has(a)||!!g[a];
    pulses.clear();dx=0;dy=0;return result;
  }};
}
