import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { CENTRAL_HALL, centralConcourseState } from '../sim/necropolis-central-concourse';
import { at, box, cyl, merge, plane, sph } from './geo';

const brass=0xb6925d, wood=0x523a35, iron=0x424c4a, page=0xe8d8a8;
const mat=new THREE.MeshBasicMaterial({vertexColors:true});
const mesh=(parts:THREE.BufferGeometry[])=>new THREE.Mesh(merge(parts),mat);
type HallState=NonNullable<ReturnType<typeof centralConcourseState>>;

function passenger(coat:number,hat:number,blanket:boolean) {
  const group=new THREE.Group();
  const head=new THREE.Group();
  group.add(mesh([
    at(box(.53,.58,.28,coat),0,.42,.068,0,0,-.04),
    at(box(.49,.16,.3,coat),0,.11,.13),
    ...[-.16,.16].flatMap(x=>[
      at(box(.16,.13,.4,coat),x,.12,.37),
      at(box(.145,.37,.16,wood),x,-.04,.51),
      at(box(.16,.12,.265,iron),x,-.40,.6),
      at(box(.12,.25,.16,coat),x*1.86,.34,.233,-.33),
    ]),
    ...(blanket?[
      at(box(.47,.076,.464,0x8e5a55),.05,.221,.39),
      at(box(.48,.027,.066,page),.05,.267,.51),
    ]:[
      at(box(.28,.28,.21,0x986943),.27,-.01,.61),
      at(torusHandle(),.27,.148,.61),
    ]),
  ]));
  head.position.set(0,.86,.081);
  head.add(mesh([
    at(sph(.223,0xcdb69d,0xa0886b,8,6),0,0,.01),
    at(cyl(.281,.281,.047,9,hat),0,.15,0),
    at(cyl(.180,.216,.15,8,hat),0,.25,0),
    ...[-.075,.075].map(x=>at(sph(.022,iron),x,.014,.213)),
  ]));
  group.add(head);
  return {group,head};
}

function torusHandle() {
  return merge([box(.119,.034,.051,brass),...[-.045,.045].map(x=>at(box(.031,.063,.05,brass),x,-.034,0))]);
}

export class CentralConcourseView {
  readonly group=new THREE.Group();
  private readonly sheet=document.createElement('canvas');
  private readonly paper=new THREE.CanvasTexture(this.sheet);
  private readonly passengers=[passenger(0x57736e,0x405459,true),passenger(0x855557,0x554754,false)];
  private readonly shutters=new THREE.Group();
  private key='';

  constructor() {
    this.sheet.width=384;
    this.sheet.height=160;
    this.paper.colorSpace=THREE.SRGBColorSpace;
    this.paper.magFilter=THREE.NearestFilter;
    const board=new THREE.Group();
    const {x,y,z}=CENTRAL_HALL.board;
    board.position.set(x,y,z);
    board.add(mesh([
      at(box(2.82,1.30,.18,wood),0,0,-.035),
      at(box(2.68,1.17,.06,iron),0,0,.066),
      ...[-1.29,1.29].map(x=>at(box(.17,.085,.11,brass),x,.56,.123)),
    ]));
    board.add(new THREE.Mesh(at(plane(2.57,1.069,0xffffff),0,0,.105),
      new THREE.MeshBasicMaterial({map:this.paper})));
    this.shutters.add(mesh([
      at(box(.47,.079,.06,brass),0,.473,.149),
      at(box(.108,.165,.06,brass),.17,.40,.156,0,0,-.58),
    ]));
    board.add(this.shutters);
    this.group.add(board);
    for(const [i,g] of this.passengers.entries()) {
      const p=CENTRAL_HALL.bench[i];
      g.group.position.set(p.x,p.y,p.z);
      g.group.rotation.y=Math.PI+(i === 0 ? .15 : -.09);
      this.group.add(g.group);
    }
    this.group.add(mesh([
      at(box(.67,.07,.36,0x85664a),146.12,1.13,-64.52),
      at(box(.46,.029,.287,page),146.09,1.18,-64.52,0,.18),
      at(box(.74,.12,.4,iron),147.99,1.096,-64.55),
      at(box(.50,.036,.33,page),147.99,1.17,-64.51,0,-.1),
      at(box(.73,.11,.34,wood),152.59,1.59,-66.16),
      at(box(.61,.04,.28,page),152.59,1.67,-66.16,0,.02),
      at(box(.25,.016,.157,0x698c80),152.45,1.70,-66.15),
    ]));
    this.group.visible=false;
  }

  private draw(state:HallState) {
    const ctx=this.sheet.getContext('2d');
    if(!ctx) return;
    ctx.fillStyle='#ded0a0';ctx.fillRect(0,0,384,160);
    ctx.fillStyle='#373c35';ctx.fillRect(0,0,384,35);
    ctx.fillStyle='#f1e6b9';ctx.font='bold 16px sans-serif';
    ctx.fillText('CENTRAL   /   SERVICE BOARD',17,24);
    ctx.fillStyle='#242c2a';ctx.font='bold 14px sans-serif';
    ctx.fillText('WEST   DEAD END',20,59);
    ctx.fillText('EAST   FINANCIAL CRYPT',20,88);
    ctx.fillStyle='#736440';ctx.fillRect(15,102,354,2);
    ctx.font='bold 15px sans-serif';
    if(!state.posted) {
      ctx.fillText('CLIP EMPTY   /   ASK AT DESK',20,134);
    } else {
      ctx.fillStyle=state.open?'#255341':'#783d36';
      ctx.fillText(state.open?'CLEARED':'HELD',257,59);
      ctx.fillStyle=state.crypt?'#255341':'#783d36';
      ctx.fillText(state.crypt?'CLEARED':'HELD',257,88);
      ctx.fillStyle='#242c2a';
      ctx.fillText(state.cart==='here'?'CAR AT CENTRAL':state.cart==='moving'?'CAR ON THE LINE':
        state.cart==='away'?'CAR ELSEWHERE':'NO DEPARTURES CALLED',20,134);
    }
    this.paper.needsUpdate=true;
  }

  update(game:Game,title:boolean,time:number) {
    const state=centralConcourseState(game);
    this.group.visible=!!state&&!title;
    if(!state||title) return;
    const key=[state.open,state.crypt,state.cart,state.posted].join(':');
    if(key!==this.key){this.key=key;this.draw(state);}
    this.shutters.rotation.z=state.posted?-.23:0;
    for(const [i,p] of this.passengers.entries()) {
      const glance=state.posted?(state.cart === 'here' ? .83 : state.crypt ? .35 : i === 1 ? -.49 : .24):0;
      p.head.rotation.y=glance+Math.sin(time*1.55+i*2)*.055;
      p.head.rotation.x=state.posted && i === 0 ? .12 : 0;
    }
  }
}
