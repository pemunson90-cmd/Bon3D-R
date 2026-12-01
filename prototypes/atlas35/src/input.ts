import { emptyInput, type InputFrame } from './types';

export class Inputs {
  keys = new Set<string>(); edges = new Set<string>(); touch = new Set<string>(); touchEdges = new Set<string>();
  stick = {x:0,z:0}; previousButtons: boolean[]=[]; cameraTurn=0; gamepadConnected=false;
  stickPointer:number|null=null;
  onMenu = () => {}; onRestart = () => {}; onInteractGesture = () => {};
  onNavigate = (_direction:number) => {}; onConfirm = () => {}; onBack = () => {}; previousMenuAxis=0;
  enabled = false;
  constructor() {
    window.addEventListener('keydown',e=>{
      if(!this.enabled) { if(e.code==='Escape'&&!e.repeat)this.onMenu();if(e.code==='KeyR'&&!e.repeat)this.onRestart();return; }
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(e.code))e.preventDefault();
      if(!this.keys.has(e.code))this.edges.add(e.code);this.keys.add(e.code);
      if(!e.repeat&&e.code==='Escape')this.onMenu();
      if(!e.repeat&&e.code==='KeyR')this.onRestart();
      this.onInteractGesture();
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('blur',()=>this.clear());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clear();});
    const stick=document.querySelector<HTMLElement>('#stick')!, knob=document.querySelector<HTMLElement>('#knob')!;
    const move=(e:PointerEvent)=>{if(e.pointerId!==this.stickPointer)return;const r=stick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.34),z=(e.clientY-r.top-r.height/2)/(r.height*.34);const l=Math.max(1,Math.hypot(x,z));x/=l;z/=l;this.stick={x,z};knob.style.transform=`translate(${x*32}px,${z*32}px)`;};
    stick.addEventListener('pointerdown',e=>{if(this.stickPointer!==null)return;this.stickPointer=e.pointerId;stick.setPointerCapture(this.stickPointer);move(e);this.onInteractGesture();});
    stick.addEventListener('pointermove',move);
    const release=(e:PointerEvent)=>{if(this.stickPointer!==e.pointerId)return;this.stickPointer=null;this.stick={x:0,z:0};knob.style.transform='';};
    stick.addEventListener('pointerup',release);stick.addEventListener('pointercancel',release);stick.addEventListener('lostpointercapture',release);
    document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button=>{
      const action=button.dataset.action!;
      button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);this.touch.add(action);this.touchEdges.add(action);this.onInteractGesture();});
      const end=()=>this.touch.delete(action);
      button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);button.addEventListener('lostpointercapture',end);
    });
  }
  clear(){
    this.keys.clear();this.edges.clear();this.touch.clear();this.touchEdges.clear();this.stick={x:0,z:0};
    const pointer=this.stickPointer;this.stickPointer=null;
    if(pointer!==null){try{document.querySelector<HTMLElement>('#stick')!.releasePointerCapture?.(pointer);}catch{/* Capture may already be released by the platform. */}}
    document.querySelector<HTMLElement>('#knob')!.style.transform='';
  }
  read(yaw:number):InputFrame {
    const out=emptyInput();
    const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p&&p.mapping==='standard');
    this.gamepadConnected=!!pad;
    const buttons=pad?pad.buttons.map(b=>b.pressed):[];
    const edge=(i:number)=>!!buttons[i]&&!this.previousButtons[i];
    if(edge(9))this.onMenu();
    const dead=(n:number)=>Math.abs(n)>.16?(Math.abs(n)-.16)/.84*Math.sign(n):0;
    const menuAxis=pad?(pad.axes[0]>.55?1:pad.axes[0]<-.55?-1:0):0;
    if(!this.enabled){
      if(edge(15)||edge(13)||(menuAxis===1&&this.previousMenuAxis!==1))this.onNavigate(1);
      if(edge(14)||edge(12)||(menuAxis===-1&&this.previousMenuAxis!==-1))this.onNavigate(-1);
      if(edge(0))this.onConfirm();if(edge(1))this.onBack();
    }
    this.previousMenuAxis=menuAxis;
    if(this.enabled){
      const k=(a:string,b:string)=>+(this.keys.has(a)||this.keys.has(b));
      let x=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+this.stick.x+(pad?dead(pad.axes[0]):0);
      let z=k('KeyS','ArrowDown')-k('KeyW','ArrowUp')+this.stick.z+(pad?dead(pad.axes[1]):0);
      const len=Math.max(1,Math.hypot(x,z));x/=len;z/=len;
      out.x=x*Math.cos(yaw)+z*Math.sin(yaw);out.z=z*Math.cos(yaw)-x*Math.sin(yaw);
      out.jump=this.edges.has('Space')||this.touchEdges.has('jump')||edge(0);
      out.skill=this.edges.has('KeyE')||this.touchEdges.has('skill')||edge(2);
      out.interact=this.edges.has('KeyF')||this.touchEdges.has('interact')||edge(1);
      out.form=this.edges.has('Tab')||this.touchEdges.has('form')||edge(4);
      out.brake=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||this.touch.has('brake')||!!buttons[7];
      this.cameraTurn=+(this.keys.has('KeyC'))-+(this.keys.has('KeyQ'))+(pad?dead(pad.axes[2]):0);
    }else this.cameraTurn=0;
    this.previousButtons=buttons;this.edges.clear();this.touchEdges.clear();return out;
  }
}
