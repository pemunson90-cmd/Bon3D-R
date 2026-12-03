import type {Builder,Level} from './level';
import type {Game} from './game';
import type {Line} from '../data/defs';
import {v3} from './math';

export const ROOT_CART='ac_root_cart',ROOT_LOADED='latch:ac_root_scale';
export const ROOT_DOCK=v3(433,2.6,-357);
export const ROOT_CAST=[
  {id:'ac_hettie',name:'Hettie',kind:'ac_root_ghost',pos:v3(416,2,-369),yaw:0},
  {id:'ac_len',name:'Len',kind:'ac_root_beetle',pos:v3(437,2,-352),yaw:-Math.PI/2},
];
export function rootyardLines(id:string,g:Game):Line[]|null {
  const done=g.flags.has(ROOT_LOADED);
  if(id==='ac_hettie')return [{who:'Hettie',text:done
    ? 'The cart is seated. These cuttings can finally stop traveling. Some of them have spent longer in transit than they spent alive.'
    : 'Root ward. We mend what the cutters leave attached. Len brought the grafting cart through before this root settled over the door.'},
    {who:'Hettie',text:done ? 'The scale holds the delivery hatch open. Upstairs is the canopy chute. It comes out beside Mrs. Phipps\'s old fork, and works both ways now.'
      : 'Fold under the low root, stand in the bay and push the loaded cart east onto the round scale. Your own weight opens the hatch briefly; the cart keeps it open.'}];
  if(id==='ac_len')return [{who:'Len',text:done
    ? 'Delivered. I was going to leave it at the door, but the door grew over it. That is difficult to put on a delivery card.'
    : 'I fit under the root. The cart fits under the root if I remove the roots from the cart. Hettie says that defeats the point.'},
    {who:'Len',text:done ? 'The open front hatch is the short walk out. The ramp behind the cart reaches the upper loading shelf and the canopy return.'
      : 'Come round the west side of the cart and push east. The rails keep it on this floor. Heart On can pull it back if you change your approach.'}];
  return null;
}
export function rootyardObjective(flags:ReadonlySet<string>) {
  return flags.has(ROOT_LOADED) ? 'The grafting cart is delivered. Walk out through the tall hatch, or use the upstairs chute to Mrs. Phipps\'s old fork.'
    : 'Fold beneath the low root. Push the grafting cart east onto the round scale to keep the delivery hatch open.';
}
/** Completed deliveries remain physically seated after Continue and later Heart pulses. */
export function rootyardSync(g:Game) {
  if(!g.flags.has(ROOT_LOADED))return;
  const cart=g.blocks.find(b=>b.def.id===ROOT_CART);if(cart){Object.assign(cart.col.c,ROOT_DOCK);cart.pullT=0;}
}
export function appendRootyard(l:Level,b:Builder) {
  const own=(c:ReturnType<Builder['box']>,id:string)=>{c.id=id;return c;};
  own(b.floor(394,-378,450,-332,2,6,'dirt'),'ac_root_floor');
  // A real low opening and a separate tall delivery hatch lead into the same occupied bay.
  for(const [i,x0,x1] of [[0,397,404.7],[1,411.3,431.2],[2,434.8,444]])
    own(b.box((x0+x1)/2,4.1,-347,(x1-x0)/2,2.1,.45,'wood'),'ac_root_front_'+i);
  own(b.box(408,3.65,-347.4,3.3,.55,2.2,'wood'),'ac_root_low');
  for(const x of [397,444])own(b.box(x,4.1,-361,.45,2.1,14,'wood'),'ac_root_side_'+x);
  own(b.box(420.5,4.1,-375,23.5,2.1,.45,'wood'),'ac_root_back');
  const gate=b.box(433,3.6,-347,1.8,1.6,.3,'wood',0,'ac_root_hatch_solid');gate.hidden=true;
  l.gates.push({id:'ac_root_hatch',cols:[gate],rule:{plate:'ac_root_scale'},pos:v3(433,2,-347),yaw:0,w:3.6,h:3.2,style:'wood'});
  l.plates.push({id:'ac_root_scale',pos:v3(433,2,-357),r:1.05});
  const cart=b.box(416,2.6,-357,.6,.6,.6,'wood',0,ROOT_CART);cart.hidden=true;
  l.blocks.push({id:ROOT_CART,col:cart,home:v3(416,2.6,-357),min:v3(413,2.6,-360),max:v3(435,2.6,-354),caged:false});
  own(b.floor(429,-374,441,-363,5.6,.5,'wood'),'ac_root_loading_shelf');
  own(b.ramp(425,2,-363,429.4,5.68,-370,3,'wood'),'ac_root_shelf_ramp');
  l.collectibles.push({id:'ac_funny_rootward',type:'funny',pos:v3(437,6.45,-371),zone:'ac_rootyard',optional:true});
  for(const n of ROOT_CAST){l.npcs.push({...n,pos:{...n.pos}});const c=b.cyl(n.pos.x,n.pos.y+1.8,n.pos.z,.58,1.8,'wood',n.id+'_body');c.hidden=true;}
  l.checkpoints.push({id:'ac_cp_rootyard',name:'Mourning Wood / Root Ward',pos:v3(404,2,-338),yaw:Math.PI});
  l.doors.push(
    {id:'ac_root_in',label:'Enter the root ward',at:v3(426,5,-292),to:v3(404,2,-338),checkpoint:'ac_cp_rootyard',yaw:Math.PI},
    {id:'ac_root_out',label:'Return to the graft beds',at:v3(404,2,-334),to:v3(426,5,-291),checkpoint:'ac_cp_graft',yaw:0},
    {id:'ac_root_canopy_out',label:'Take the delivery chute to the old fork',at:v3(437,5.6,-365),to:v3(347,12.5,-269),checkpoint:'ac_cp_landing',yaw:0,needFlag:ROOT_LOADED,hint:'Park the grafting cart on its scale to secure the delivery route.'},
    {id:'ac_root_canopy_in',label:'Follow the delivery chute to the root ward',at:v3(347,12.5,-269),to:v3(437,5.6,-365),checkpoint:'ac_cp_rootyard',yaw:Math.PI,needFlag:ROOT_LOADED,hint:'The root ward below the graft beds has not received its cart yet.'},
  );
  for(const [id,pos,title,text] of [
    ['ac_root_entry_sign',v3(428,5,-291),'ROOT WARD',['The north root has settled. The low gap remains open to small deliveries. The graft beds stay behind you.']],
    ['ac_root_sign',v3(408,2,-341),'LOW ROOT',['Fold with {form} to pass under the working root. Stand again inside the cart bay. The tall delivery hatch opens from the scale.']],
  ] as const){l.signs.push({id,pos,yaw:0,title,text:[...text]});b.prop('sign',pos.x,pos.y,pos.z,0,1,{text:title});}
}
