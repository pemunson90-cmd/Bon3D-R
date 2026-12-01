// Shared action vocabulary for keyboard, touch and standard gamepads.
export class ForestInput {
  constructor(canvas, actions) {
    this.keys = new Set(); this.edges = {}; this.touch = {x:0,z:0,jump:false};
    this.lookX=0;this.lookY=0;this.zoom=0;this.padPrevious=[];this.padMove={x:0,z:0};this.padJump=false;
    this.actions=actions;this.lookPointer=null;this.movePointer=null;this.jumpPointer=null;this.lastLook=null;
    const bindings={Space:'jump',KeyE:'interact',KeyQ:'form',KeyR:'recover',KeyC:'recenter',Escape:'pause',Tab:'guide'};
    window.addEventListener('keydown',e=>{
      if(e.target instanceof HTMLInputElement)return;
      if(this.actions.isModal?.()&&e.code!=='Escape')return;
      if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
      if(!e.repeat&&bindings[e.code])this.trigger(bindings[e.code]);this.keys.add(e.code);
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('blur',()=>{this.clear();actions.blur?.();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clear();actions.blur?.();}});
    canvas.addEventListener('pointerdown',e=>{if(this.lookPointer!==null)return;this.lookPointer=e.pointerId;this.lastLook={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(e.pointerId!==this.lookPointer||!this.lastLook)return;this.lookX+=(e.clientX-this.lastLook.x)*.006;this.lookY+=(e.clientY-this.lastLook.y)*.005;this.lastLook={x:e.clientX,y:e.clientY};});
    const endLook=e=>{if(e.pointerId===this.lookPointer){this.lookPointer=null;this.lastLook=null;}};
    canvas.addEventListener('pointerup',endLook);canvas.addEventListener('pointercancel',endLook);canvas.addEventListener('lostpointercapture',endLook);
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom+=e.deltaY*.008;},{passive:false});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    const stick=document.querySelector('#stick'),knob=document.querySelector('#stick-knob');
    const move=e=>{if(e.pointerId!==this.movePointer)return;const rect=stick.getBoundingClientRect();const dx=e.clientX-(rect.left+rect.width/2),dz=e.clientY-(rect.top+rect.height/2),len=Math.hypot(dx,dz),r=rect.width*.33;this.touch.x=dx/Math.max(r,len);this.touch.z=dz/Math.max(r,len);knob.style.transform=`translate(${this.touch.x*r}px,${this.touch.z*r}px)`;};
    stick.addEventListener('pointerdown',e=>{e.preventDefault();if(this.movePointer!==null)return;this.movePointer=e.pointerId;stick.setPointerCapture(e.pointerId);move(e);});stick.addEventListener('pointermove',move);
    const endMove=e=>{if(e.pointerId===this.movePointer){this.movePointer=null;this.touch.x=0;this.touch.z=0;knob.style.transform='';}};
    for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,endMove);
    for(const button of document.querySelectorAll('[data-action]')){
      button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);const action=button.dataset.action;if(action==='jump'){if(this.jumpPointer!==null)return;this.jumpPointer=e.pointerId;this.touch.jump=true;}this.trigger(action);});
      const release=e=>{if(e.pointerId===this.jumpPointer){this.jumpPointer=null;this.touch.jump=false;}};
      for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release);
    }
    document.querySelector('#touch-camera').addEventListener('click',()=>this.trigger('recenter'));
  }
  trigger(action){if(this.actions[action])this.actions[action]();else this.edges[action]=true;}
  clear(){this.keys.clear();this.edges={};this.touch={x:0,z:0,jump:false};this.padMove={x:0,z:0};this.padJump=false;this.lookX=0;this.lookY=0;this.zoom=0;this.lookPointer=null;this.movePointer=null;this.jumpPointer=null;this.lastLook=null;const knob=document.querySelector('#stick-knob');if(knob)knob.style.transform='';}
  poll(dt,paused){
    const pads=navigator.getGamepads?.()||[],pad=Array.from(pads).find(p=>p?.connected&&p.mapping==='standard');
    this.padMove={x:0,z:0};this.padJump=false;
    if(!pad){this.padPrevious=[];return;}
    const dead=v=>Math.abs(v)<.16?0:Math.sign(v)*(Math.abs(v)-.16)/.84;
    this.padMove={x:dead(pad.axes[0]||0),z:dead(pad.axes[1]||0)};this.padJump=!!pad.buttons[0]?.pressed;
    const edge=i=>!!pad.buttons[i]?.pressed&&!this.padPrevious[i];
    if(edge(9))this.trigger('pause');
    if(paused){
      const modal=Array.from(document.querySelectorAll('.veil')).find(el=>!el.hidden);
      const buttons=modal?Array.from(modal.querySelectorAll('button')).filter(b=>!b.hidden&&!b.disabled):[];
      if(edge(12)||edge(13)){const idx=buttons.indexOf(document.activeElement);buttons[(idx+(edge(13)?1:-1)+buttons.length)%buttons.length]?.focus();}
      if(edge(0)){if(buttons.includes(document.activeElement))document.activeElement.click();else buttons[0]?.focus();}
      if(edge(1))this.trigger('pause');
    }else{
      this.lookX+=dead(pad.axes[2]||0)*dt*2;this.lookY+=dead(pad.axes[3]||0)*dt*1.4;
      for(const [i,name]of [[0,'jump'],[1,'interact'],[4,'form'],[3,'guide'],[11,'recenter']])if(edge(i))this.trigger(name);
    }
    this.padPrevious=pad.buttons.map(b=>b.pressed);
  }
  consume(yaw){
    let x=Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft'))+this.touch.x+this.padMove.x;
    let z=Number(this.keys.has('KeyS')||this.keys.has('ArrowDown'))-Number(this.keys.has('KeyW')||this.keys.has('ArrowUp'))+this.touch.z+this.padMove.z;
    const len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}
    const result={mx:x*Math.cos(yaw)+z*Math.sin(yaw),mz:-x*Math.sin(yaw)+z*Math.cos(yaw),jumpHeld:this.keys.has('Space')||this.touch.jump||this.padJump,...this.edges};this.edges={};return result;
  }
  consumeLook(){const result={x:this.lookX,y:this.lookY,zoom:this.zoom};this.lookX=0;this.lookY=0;this.zoom=0;return result;}
}
