import { brow, eye, mouth } from './face2d';

type C2 = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;

function ellipse(c:C2,fill:Paint,x:number,y:number,rx:number,ry:number) {
  c.fillStyle=fill;
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}

function polygon(c:C2,fill:Paint,points:readonly number[]) {
  c.fillStyle=fill;
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath();c.fill();
}

function rect(c:C2,fill:Paint,x:number,y:number,w:number,h:number) {
  c.fillStyle=fill;c.fillRect(x,y,w,h);
}

function stroke(c:C2,color:string,width:number,points:readonly number[]) {
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.stroke();
}

function wash(c:C2,top:string,bottom:string,y0=6,y1=64) {
  const g=c.createLinearGradient(0,y0,0,y1);
  g.addColorStop(0,top);g.addColorStop(1,bottom);
  return g;
}

function background(c:C2,light:string,dark:string,x=31) {
  const g=c.createRadialGradient(x,23,2,x,27,52);
  g.addColorStop(0,light);g.addColorStop(1,dark);
  rect(c,g,0,0,64,64);
}

function mabel(c:C2,open:boolean) {
  background(c,'#7b6550','#282320',29);
  for(const [x,y] of [[0,9],[51,17],[2,31],[52,39]] as const) {
    rect(c,'#443936',x,y,12,12);
    rect(c,'#9a7955',x,y,12,1);
    rect(c,'#a88c68',x+2,y+7,8,2);
  }
  polygon(c,wash(c,'#d98aa4','#99566f',46,64),
    [2,64,6,55,16,50,26,49,38,49,53,54,61,64]);
  polygon(c,'#d1bba5',[20,55,42,53,47,64,16,64]);
  polygon(c,'#f2ead8',[24,55,39,54,42,64,21,64]);
  ellipse(c,'#aa762c',34,11,10,8);
  ellipse(c,'#e2b04a',31,9.5,8.2,6.1);
  stroke(c,'#f2d078',1.25,[26,10,31,6,36,6]);

  ellipse(c,wash(c,'#b3c590','#78966f',19,55),31.5,36.6,16.9,18.5);
  ellipse(c,'#90a676',15.3,38.5,3.2,4.2);
  ellipse(c,'#81966b',47.4,38.4,2.7,4.3);
  for(const x of [21.4,42.1]) ellipse(c,'#af806f',x,43.3,3.6,2.25);
  polygon(c,'#7d9468',[31,35,33.7,40.5,30.0,41.2,29.2,39.7]);
  eye(c,24.1,34.4,5.55,4.5,'#6c4a32',{lid:.18,lash:'#45452c',look:[.24,0]});
  eye(c,39.4,35.4,4.45,3.75,'#6c4a32',{lid:.15,lash:'#45452c',look:[.20,.08]});
  brow(c,23.7,27.5,11,.11,'#69482d',1.95);
  brow(c,39.8,28.7,9,-.10,'#69482d',1.8);
  stroke(c,'#475b3e',1.15,[42.5,43.7,46.9,50.2]);
  for(const [x,y] of [[43.4,45],[44.8,47.1],[46.1,49.1]] as const) {
    stroke(c,'#475b3e',.85,[x-1.35,y+.76,x+1.37,y-.74]);
  }
  mouth(c,30.7,47.4,open?12.6:14.8,open?'open':'smile','#492638');
  polygon(c,wash(c,'#f0ca69','#b48234',14,28),
    [13.8,28.2,16.6,18.8,24.2,13.9,35.6,13.1,44.8,16.8,49.0,24.0,46.2,28.4,42.5,23.2,35.7,26.0,32.4,22.1,25.9,26.5,24.9,22.1,18.5,24.1]);
  stroke(c,'#f8dd94',1.35,[18,20.5,24,17,32.3,16,40.8,18]);
  polygon(c,'#75492f',[49,56,57,56,56.4,64,50.1,64]);
  ellipse(c,'#eddbbb',53,56.2,4.05,1.85);
  ellipse(c,'#62412b',53,56.2,2.8,.9);
}

function ledger(c:C2,open:boolean) {
  background(c,'#645365','#211b2a',37);
  for(const x of [5,55]) {
    rect(c,'#776774',x,12,3,43);
    rect(c,'#978083',x-1,10,5,2);
  }
  polygon(c,'#341d40',[2,64,7,48,20,51,29,55,38,55,55,48,62,64]);
  polygon(c,wash(c,'#8a1a2e','#4a1024',29,63),[6,64,9,31,24,43,28,59,36,59,42,44,58,32,60,64]);
  polygon(c,'#1b1823',[15,64,24,50,39,50,51,64]);
  polygon(c,'#902834',[30,54,34,54,36,64,28,64]);
  ellipse(c,'#1a1722',32.8,23.2,14.8,16.5);
  polygon(c,wash(c,'#f0efea','#b9bed0',16,55),
    [19.5,25,23,17,30.5,14.8,39.4,17,45,25.6,46,38.4,41.1,46.8,36.1,53.2,30.6,54.6,25.3,51.1,21,45.2,18.9,35.1]);
  polygon(c,'#171622',[18.1,29.9,18.4,18.7,23,12.2,30.9,10.4,39.6,11.8,45.9,17.2,46.9,29.4,42.3,23.1,38.1,20.5,33.0,24.9,28.2,21.6,23.6,23.4,20.5,30.2]);
  stroke(c,'#4d495b',1.27,[23.2,16.2,28.1,13.4,35.7,13.3,41.2,16.1]);
  eye(c,25.6,33.4,4.7,3.65,'#bd2e45',{lid:.37,lash:'#35303a',look:[.32,0]});
  eye(c,38.9,33,4.65,3.75,'#bd2e45',{lid:.42,lash:'#35303a',look:[.29,.03]});
  brow(c,25.2,28.9,9.5,.27,'#282331',1.7);
  brow(c,39.1,28.3,9,-.21,'#282331',1.7);
  polygon(c,'#9fa4b9',[32,33.8,34.8,40.6,31.2,41.3,30.0,40.3]);
  mouth(c,32.6,46.2,open?12.1:13.3,open?'open':'frown','#541d35');
  for(const x of [29,35.1]) polygon(c,'#fff1d3',
    [x,45.3,x+2.2,45.6,x+1.0,open?50.2:48.1]);
}

interface SheetPose { x:number; edge:readonly number[]; tilt:number; cloth:string; shadow:string; openWidth:number }
function civicGhost(c:C2,open:boolean,p:SheetPose) {
  c.save();
  c.translate(p.x-32,0);
  c.rotate(p.tilt);
  polygon(c,wash(c,p.cloth,p.shadow,16,64),p.edge);
  stroke(c,'rgba(247,250,237,.66)',1.35,[14,53,15,39,18,28,23,22]);
  stroke(c,'rgba(75,107,126,.43)',1.25,[45,31,47,43,49,58,53,62]);
  ellipse(c,'#332721',32,18.4,21.4,4.1);
  polygon(c,wash(c,'#77543c','#443029',4,18),[16,18.2,18.9,8,24.3,4.3,36.6,4.1,45.1,8.2,47.4,18.5]);
  rect(c,'#352521',17.7,13.7,28.1,3.8);
  stroke(c,'#a07a56',1.18,[22.0,9.0,28.6,6.7,37.2,6.7]);
  ellipse(c,'#684b37',31.8,17.1,21.7,2.28);
  for(const [i,x] of [25,38.3].entries()) {
    const y=32.1+(i===0?0:.55);
    const radius=i===0?3.45:3.08;
    ellipse(c,'#20232e',x,y,radius,5.7);
    ellipse(c,'#f2f1de',x-1.11,y-2.4,.81,.91);
  }
  ellipse(c,'#232430',32.1,open?48.4:46.8,open?p.openWidth:2.9,open?5.0:2.1);
  c.restore();
}

function nell(c:C2,open:boolean) {
  background(c,'#728991','#293c4b',24);
  rect(c,'#526b79',48,24,16,39);
  stroke(c,'#96a896',1.65,[41,48,63,51]);
  stroke(c,'#adab8f',1.1,[49,54,64,56]);
  for(const x of [52,58]) rect(c,'#674d41',x,27,1.8,21);
  stroke(c,'#9a7755',2.2,[49,30,63,27]);
  civicGhost(c,open,{x:27.2,tilt:.058,cloth:'#f0f6f3',shadow:'#95b3c5',openWidth:4.1,
    edge:[10,61,10,51,13,33,19,22,27,17,35,18,44,25,48,39,49,51,54,63,45,60,38,64,31,61,23,64,17,61,12,64]});
  stroke(c,'#6b4936',2.05,[8,40,6,57]);
  polygon(c,'#8896a0',[4.2,55.4,9.5,56.2,9.1,61.6,6.4,64,3.9,62]);
}

function attendant(c:C2,open:boolean) {
  background(c,'#6e6d54','#312e27',34);
  for(const y of [15,28,41,54]) {
    rect(c,'#4e4134',0,y,15,2);
    for(const [i,tone] of ['#657a73','#ab754d','#a39b76'].entries()) {
      rect(c,tone,2+i*4.05,y-8+(i%2),3.35,7.7-(i%2));
      rect(c,'#cdbb93',2.58+i*4.05,y-6,2.08,1.08);
    }
  }
  civicGhost(c,open,{x:36,tilt:-.021,cloth:'#f2f6fa',shadow:'#9baeb8',openWidth:4.55,
    edge:[12,64,12,53,15,33,19,22,25,18,33,17,41,20,48,32,51,44,53,62,46,60,40,64,32,61,25,64,20,61]});
  polygon(c,'#6a5140',[0,59,18,56,29,58,26,64,0,64]);
  polygon(c,'#d2bc91',[4,58,17,57,24,59,23,62,4,63]);
  stroke(c,'#8b6348',.93,[8,59.7,17,59,20.8,59.6]);
}

function central(c:C2,open:boolean) {
  background(c,'#667e72','#253831',37);
  rect(c,'#5f4535',2,17,19,28);
  rect(c,'#d5c49a',4,20,15,22);
  rect(c,'#374a43',4,20,15,4);
  for(const y of [28,33,38]) {
    rect(c,'#6c6a4c',6,y,9-(y===38?2:0),1.3);
    rect(c,y===33?'#934d46':'#526d5a',16,y,1.5,1.3);
  }
  stroke(c,'#9c885a',1.22,[11,5,11,16.5]);
  civicGhost(c,open,{x:37.1,tilt:.029,cloth:'#edf5fa',shadow:'#96afc5',openWidth:3.75,
    edge:[11,63,13,45,16,33,19,24,24,20,34,18,42,22,49,37,51,50,54,64,46,61,42,64,34,61,27,64,21,61,16,64]});
  polygon(c,'#674f3c',[0,63,12,55,24,56,30,61,28,64,0,64]);
  polygon(c,'#dccda3',[10,56,19,54,24,55.7,22,60.1,11,61.2]);
  rect(c,'#9c7a51',16,54.2,4.2,1.6);
}

function mender(c:C2,open:boolean) {
  background(c,'#7e735d','#34362f',21);
  rect(c,'#c5bd9a',3,7,13,35);
  rect(c,'#687266',7,7,1.7,35);
  rect(c,'#6e766a',2,22,15,.95);
  polygon(c,'#805b51',[4,64,10,55,22,48,37,49,52,55,60,64]);
  polygon(c,'#a48a70',[18,53,39,51,45,64,14,64]);
  ellipse(c,'#c0b09a',29.8,44.5,6.5,8);
  ellipse(c,wash(c,'#e7d6bb','#b0a18a',15,53),30.35,31.8,16,18.3);
  polygon(c,'#b8a790',[16,36,21.7,42,23.7,46.8,18.8,43.7]);
  const jaw=open?3.0:0;
  polygon(c,wash(c,'#d8c7aa','#ac9785',45,54+jaw),
    [20,44+jaw,39,43.5+jaw,41,48.4+jaw,34.8,52+jaw,26.9,52.6+jaw,22.1,50.3+jaw]);
  if(open) ellipse(c,'#474038',30.15,46.2,5.65,2.85);
  else stroke(c,'#5a5043',1.55,[24.7,45.3,29.8,45.8,35.0,45.2]);
  for(const x of [23.7,36.9]) {
    ellipse(c,'#47473e',x,33.3,5.3,4.6);
    ellipse(c,'#b6aa8b',x-1.1,31.8,.75,.72);
    c.strokeStyle='#535e57';c.lineWidth=1.75;c.beginPath();c.arc(x,33.3,6.32,0,Math.PI*2);c.stroke();
  }
  stroke(c,'#535e57',1.9,[29.5,32.7,31.1,31.95]);
  polygon(c,'#938571',[30.1,36.4,32.4,40.4,28.2,40.7]);
  polygon(c,wash(c,'#839077','#555f50',9,23),[13.8,22.7,14.8,16.2,21.7,11.9,28.5,10.8,37.8,11.1,43.7,14.1,46.0,19.4,45.3,22,36.5,20.7,27,20.9,19.7,21.4]);
  stroke(c,'#a6a68a',1.1,[17,17.1,23.4,14.9,32.2,13.9,39.7,15.2]);
  polygon(c,'#9d8b71',[45,57,59,54,64,58,64,64,47,64]);
  stroke(c,'#ddc7a1',1.2,[48.4,60.8,51,59.4,54.3,59.9,58.1,57.3]);
  stroke(c,'#e3dfc8',1.12,[54.5,58.8,61.2,50.5]);
}

/** Paint in the dialogue canvas's existing 64-unit transform. Unknown speakers are untouched. */
export function paintCivicPortrait(context:CanvasRenderingContext2D,who:string,open:boolean):boolean {
  let painter:(c:C2,open:boolean)=>void;
  switch(who) {
    case 'Mabel': painter=mabel;break;
    case 'Nell': painter=nell;break;
    case 'Count Ledger': painter=ledger;break;
    case 'Archive attendant': painter=attendant;break;
    case 'Central clerk': painter=central;break;
    case 'Mender': painter=mender;break;
    default: return false;
  }
  context.save();
  try { painter(context,open); }
  finally { context.restore(); }
  return true;
}
