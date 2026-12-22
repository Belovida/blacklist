import * as T from 'three';
import {dress} from './scenery.js';
import {grained,canopyShapes,seaMaterial,HEAVENS,TOWN,DUST} from './nature.js';

// Distances along the route are in metres. Local +X is the driver's left.
// Use the same builders on the continuous loop and individual career circuits.
export function reborn({scene,sky,frame,trackPoint,headingAt,put,canvasTex,COLL,roadsDist,distLoop,zone,n,seg,metro,regions,mobile,building,face,wheel,port,observatory,campanile,skin,tinted,wet,night,inTunnel=()=>false}){
 const pi=Math.PI,V=T.Vector3,Mat=T.Matrix4,up=new V(0,1,0);
 const ink=0x182135,ivory=0xffeabe,coral=0xfc5165,amber=0xffac40,cyan=0x5deafc,rose=0xff3896,red=0xc8392b;
 const frac=a=>a-Math.floor(a),rnd=j=>frac(Math.sin(j*731.47+17)*816.49);
 const lit=new T.MeshBasicMaterial({toneMapped:false}),solid=grained(new T.MeshLambertMaterial(),'wall'),rough=grained(new T.MeshLambertMaterial(),'rock'),leafy=grained(new T.MeshLambertMaterial(),'leaf',.16),rubber=new T.MeshBasicMaterial({color:0,transparent:true,opacity:.26,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 rubber.userData.outlineParameters={visible:false};
 const shapes={box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(1,0),pebble:new T.IcosahedronGeometry(1,0),cone:new T.ConeGeometry(1,1,8),drum:new T.CylinderGeometry(1,1,1,16),...canopyShapes()};
 leafy.userData.outlineParameters={visible:false};
 const green=c=>{const r=c>>16&255,g=c>>8&255,b=c&255;return g>r*1.04&&g>b*1.08;};
 const groups=new Map(),movers=[];
 const local=(r,x,y,z)=>new Mat().multiplyMatrices(r,new Mat().makeTranslation(x,y,z));
 function add(shape,c,m,on){
  const e=m.elements;
  if(e[13]<9.4&&inTunnel(e[12],e[14]))return;
  const size=Math.hypot(e[0],e[1],e[2]);
  let look=solid;
  if(!on){
   if(shape==='cone'&&green(c)){shape='fir';look=leafy;}
   else if(shape==='rock'){look=size<1.1||green(c)&&size<6.5?leafy:rough;if(look===leafy&&size>=.9)shape='crown';}
  }
  if(shape==='rock'&&size<1.1)shape='pebble';
  const k=[Math.floor(e[12]/240),Math.floor(e[14]/240),shape,on==='mark'?2:on?1:look===rough?3:look===leafy?4:0].join(':');
  if(!groups.has(k))groups.set(k,{geom:shapes[shape],material:on==='mark'?rubber:on?lit:look,items:[]});
  groups.get(k).items.push([m,c]);
 }
 function block(r,c,w,h,d,x,y,z,on=false,shape='box',ry=0){
  const m=new Mat().makeRotationY(ry).scale(new V(w,h,d)).setPosition(x,y,z);
  add(shape,c,m.premultiply(r),on);
 }
 function bar(r,c,a,b,t,on=false,depth=t){
  const v=new V(...a),dir=new V(...b).sub(v),l=dir.length();
  const m=new Mat().compose(v.addScaledVector(dir,.5),new T.Quaternion().setFromUnitVectors(up,dir.normalize()),new V(t,l,depth));
  add('box',c,m.premultiply(r),on);
 }
 const stone=(r,c,x,y,z,w,h,d)=>block(r,c,w,h,d,x,y,z,false,'rock',x+z);
 function free(i,x,radius){
  const p=trackPoint(i,-x);
  return roadsDist(p.x,p.z)>12+radius&&distLoop(p.x,p.z)>12+radius;
 }
 function hit(i,x,w,d){const p=trackPoint(i,-x);COLL.push([p.x,p.z,headingAt(i),w,d]);}
 function plaque(r,label,bg,fg,x,y,z,w,h,ry=pi){
  {const q=new Mat().makeTranslation(x,y,z).premultiply(r).elements;if(y<7.6&&inTunnel(q[12],q[14]))return;}
  const key='reborn-sign-'+label+bg;
  put(key,()=>{
   const vertical=h>w*1.6,W=vertical?72:384,H=vertical?384:100;
   const map=canvasTex(W,H,(c,a,b)=>{
    c.fillStyle=bg;c.fillRect(0,0,a,b); c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(4,4,a-8,b-8);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;
    c.shadowBlur=10;c.shadowColor=fg;
    const lines=vertical?Array.from(label):label.split('|');
    c.font='900 '+Math.floor(Math.min(70,(b-12)/lines.length*.92))+'px Arial, sans-serif';
    lines.forEach((s,j)=>c.fillText(s,a*.5,6+(b-12)*(j+.5)/lines.length,a-19));
   });
   return new T.MeshBasicMaterial({map,toneMapped:false});
  },new T.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z),r);
 }
 function garland(r,night){
  const y=x=>8.8+.018*x*x;
  for(const s of [-1,1])block(r,ink,.18,13,.18,s*15,6.5,0);
  for(let j=0;j<24;j++){
   const x=-15+j*1.25,col=[coral,cyan,amber,ivory,rose][j%5];
   bar(r,ink,[x,y(x),0],[x+1.25,y(x+1.25),0],.05);
   if(night)block(r,col,.24,.35,.24,x,y(x)-.15,0,true,'rock');
   else{
    const flag=local(r,x+.58,y(x+.58)-.62,0).multiply(new Mat().makeRotationZ(pi));
    block(flag,col,.56,1.24,.05,0,0,0,true,'cone');
   }
  }
 }
 function planters(r,s,bloom){
  block(r,0xb57953,1.6,.58,5,s*14.9,.6,0);
  for(let k=-1;k<=1;k++){
   stone(r,0x26674a,s*14.9,1,k*1.48,1,.81,1.16);
   if(bloom)stone(r,k?0xe82b6c:0xff7858,s*14.45,1.45,k*1.42,.65,.55,.64);
  }
 }
 function pine(r,x,h,y=0){
  block(r,0x694739,.52,h,.52,x,y+h/2,0);
  for(let k=0;k<3;k++)block(r,[0x153741,0x1e5048,0x326453][k],h*(.24-k*.04),h*.55,h*(.24-k*.04),x,y+h*(.43+k*.19),0,false,'cone');
 }
 function hotel(i,j){
  const h=13+Math.floor(rnd(j)*5)*3.5;
  const kind=j%3===1?3:0;
  if(!building(i,-1,kind,h,22,15,17,j%5===2?tinted(kind,0xffd9c0):j%5===4?tinted(kind,0xc4e4ff):kind))return;
  const r=frame(i);
  for(let y=5;y<h+1;y+=3.5){
   block(r,0xffdeb1,3,.32,19,-16.8,y,0);
   block(r,0x467b81,.19,.82,19,-15.45,y+.58,0);
   block(r,ivory,.24,.1,19,-15.38,y+1,0,true);
   block(r,0xffe2b8,1.52,.33,1.52,-16.8,y,-9.5,false,'drum');
  }
  if(j%3!==2)plaque(r,j%3?'VISTA':'HOTEL','#c42653','#fff2cd',-15.2,9,-10.95,2.15,10);
  if(j%2)planters(r,-1,true);
 }
 const WASH={missionOchre:0xffdfae,missionRose:0xffc9c4,missionSky:0xd2e6f2};
 function mission(i,j,s,wash,decor){
  const h=9+Math.floor(rnd(j+s*5)*3)*2;
  if(!building(i,s,1,h,21,13,17,WASH[wash]?tinted(1,WASH[wash]):1))return;
  const r=frame(i),x=23.5*s;
  for(const a of [-1,1]){
   bar(r,0xb84728,[x,h+2.58,0],[x+a*7.5,h+.32,0],.56,false,22);
   for(let k=-10;k<=10;k+=mobile?4:2)bar(r,0xe47a45,[x,h+2.82,k],[x+a*7.5,h+.56,k],.23);
  }
  if(j%2===0){
   planters(r,s,true);
  }
  decor?.(j,h);
 }
 function gate(i){
  const r=frame(i),wall=0xf1bb80;
  for(const s of [-1,1]){
   block(r,wall,4,15,4,s*14,7.5,0);hit(i,s*14,2,2);
   for(const y of [1,7,15])block(r,0xc9623c,4.55,.53,4.55,s*14,y,0);
   block(r,red,3.5,4,3.5,s*14,17,0,false,'cone');
  }
  for(let k=-12;k<12;k++){
   const y=x=>6.3+6.1*Math.sqrt(1-(x/12)**2),base=y(k+.5);
   block(r,wall,1.04,15-base,3.2,k+.5,(15+base)/2,0);
   bar(r,ivory,[k,y(k),0],[k+1,y(k+1),0],1.2,false,3.7);
  }
  block(r,red,26,.62,4,0,15.26,0);
  plaque(r,'SANTA LUCIA','#663a2b','#ffe3ae',0,14,-1.68,10,2);
 }
 function tower(i,s,h,j){
  const x=s*29,r=frame(i),neon=[cyan,coral,ivory,0x7f8dff][j%4];
  if(!free(i,x,13))return;
  hit(i,x,11,11);
  block(r,ink,22,h,22,x,h*.5,0);
  for(let y=0;y<h-.1;y+=19){
   const rr=local(r,0,y,0),t=Math.min(h-y,19);
   const f=y===0?2:4+j%3;
   face(rr,f,21.95,t,x,-11.04,pi);face(rr,f,21.95,t,x,11.04,0);face(rr,f,21.95,t,x-s*11.04,0,-s*pi/2);
   face(rr,f,21.95,t,x+s*11.04,0,s*pi/2);
  }
  for(const a of [-1,1])block(r,neon,.31,h,.35,x-s*11.2,h*.5,a*10.93,true);
  if([0,3,7].includes(j%10)){
   block(r,ink,4.2,17,1,s*16.3,12,-9);
   plaque(r,({0:'LUX',3:'VOLT',7:'NOVA'})[j%10],j%10===7?'#3261b0':j%10===3?'#821065':'#00889e','#ffffff',s*16.3,12,-9.6,4,16.8);
  }
  if(j===64){
   plaque(r,'CRANE','#9d1237','#ffedd2',x,24,-11.36,5,26);
   for(let u=-10;u<=10;u+=5)block(r,coral,.29,h,.29,x+u,h*.5,-11.18,true);
  }
  if(j%3===0||j===64)for(let k=0;k<4;k++){
   const w=22-5*k;
   block(r,0x452839,w,5,w,x,h+k*5+2.5,0);
   block(r,coral,w+.35,.65,w+.35,x,h+k*5+.4,0,true);
   for(let a=-1;a<=1;a++)block(r,ivory,.3,5,.26,x+a*w*.4,h+k*5+2.5,-w/2-.1,true);
  }
 }
 function transit(i,freight=false){
  const r=frame(i),h=freight?10:12;
  for(const s of [-1,1]){block(r,ink,2,h,4,s*15,h/2,0);hit(i,s*15,1,2);}
  block(r,0x465363,118,1.6,5,0,h,0);
  for(const z of [-2.51,2.51])block(r,freight?amber:cyan,118,.22,.08,0,h,z,true);
  const rig=new T.Group(),train=new T.Group();rig.applyMatrix4(r);rig.add(train);scene.add(rig);
  const part=(c,w,hh,d,x,y,z,on=false)=>{
    const o=new T.Mesh(shapes.box,on?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
    o.scale.set(w,hh,d);o.position.set(x,y,z);train.add(o);
  };
  for(let j=-2;j<=2;j++){
   part(freight?[red,0x295a6c,amber][(j+2)%3]:0xd4dbe1,12,3,3,12.6*j,h+2.5,0);
   part(freight?0x39434a:0x172843,11.95,1.4,3.04,12.6*j,h+2.63,0);
   if(!freight)part(ivory,11,.78,3.09,12.6*j,h+2.68,0,true);
  }
  movers.push(t=>{train.position.x=44*Math.sin(t*.27)*(freight?-1:1);});
 }
 function suspension(at){
  const paint=0xe14b2c;
  for(const m of [76,212]){
   const i=at(m),r=frame(i);
   for(const s of [-1,1]){
    const x=s*14.5;
    block(r,paint,3.8,52,5,x,26,0);hit(i,x,1.9,2.5);
    for(const u of [-1,1])block(r,0xff8558,.23,51,.2,x+u*1.62,25.5,-2.51,true);
    block(r,coral,1,.75,1,x,52.3,0,true);
   }
   for(const y of [16,30,44]){
    block(r,paint,29,2.1,3,0,y,0);
    for(let k=-2;k<2;k++)bar(r,paint,[k*6.5,y,0],[(k+1)*6.5,y+6,0],.83,false,1.4);
    block(r,paint,29,.95,2,0,y+6,0);
   }
  }
  const a=new Mat();
  for(const s of [-1,1]){
   let prev;
   for(let m=-4;m<=292;m+=4){
    const u=m<76?(76-m)/80:(m-212)/80;
    const y=m>=76&&m<=212?14+36*((m-144)/68)**2:50-47*u;
    const b=trackPoint(at(m),-s*13.65);b.y=y;
    if(prev)bar(a,paint,prev,b.toArray(),.56);
    prev=b.toArray();if(m%8===0)bar(a,red,[b.x,.4,b.z],prev,.14);
   }
  }
  for(const d of [48,330]){
   const i=at(d),r=frame(i);
   block(r,ink,29,.44,.42,0,10,0);
   for(const s of [-1,1]){
    block(r,ink,.4,10,.4,s*13.65,5,0);
    plaque(r,s>0?'101   NORTH|↑   SAN ARDO':'EXIT   7|MIRADOR   ↗','#006647','#f2f7dd',s*5.3,9.4,-.29,10,3.7);
   }
  }
  for(const m of [-4,292]){
   const i=at(m),r=frame(i);
   for(const s of [-1,1])block(r,paint,2.3,5,3.8,s*13.65,2.5,0);
  }
  const r=frame(at(365)).multiply(new Mat().makeRotationY(.43));
  block(r,0xb9ac9d,138,2.5,13,0,12,0);
  for(let x=-54;x<=54;x+=27)if(x)block(r,0x7a7074,3.6,12,6,x,6,0);
 }
 function beacon(i){
  const r=frame(i,31);
  for(let k=0;k<7;k++)stone(r,k%2?0x79615c:0xa17b61,Math.sin(k*7)*8,1,Math.cos(k*7)*9,6,5+k%3,8);
  stone(r,0x678441,0,5,0,12,3,13);
  for(let k=0;k<6;k++){
   const w=5-k*.4;
   block(r,k%2?0xe33729:0xfff6dc,w,4.35,w,0,9+4.3*k,0,false,'drum');
   block(r,ink,1,2,.2,0,9+k*4.3,-w);
  }
  block(r,ink,4.6,1,4.6,0,33,0,false,'drum');
  block(r,0xfff9b9,3,4,3,0,35,0,true,'drum');
  for(const s of [-1,1])block(r,ink,.36,4,.36,2.4*s,35,-1.9);
  block(r,red,4.3,4,4.3,0,39,0,false,'cone');
  block(r,ink,.18,5,.18,0,41,0);
  const glow=new T.Sprite(new T.SpriteMaterial({map:canvasTex(96,96,(c)=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fffeda');g.addColorStop(.26,'#fffbb391');g.addColorStop(1,'#ffdc7e00');c.fillStyle=g;c.fillRect(0,0,96,96);
  }),blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  glow.position.set(0,35,-3.2).applyMatrix4(r);scene.add(glow);
  movers.push(t=>glow.scale.setScalar(10+13*Math.pow(.5+.5*Math.cos(t*2),8)));
 }
 function sail(i,x){
  const r=frame(i,x);
  block(r,ivory,10,1.35,4,0,.72,0);
  block(r,ink,.19,14,.19,0,7,0);
  for(let j=0;j<10;j++){
   const w=6-j*.57;
   block(r,j===2?coral:ivory,w,1.18,.22,-w/2,2.4+j*1.08,0,true);
  }
 }
 function carnival(at){
  wheel(at(111));
  for(const d of [28,112,183,268])garland(frame(at(d)),true);
  for(const x of [25,30]){
   let last;
   for(let j=0;j<42;j++){
    const i=at(115+j*4),p=trackPoint(i,-x),y=14+6*Math.sin(.32*j)+3*Math.sin(.17*j);
    const v=[p.x,y,p.z],r=new Mat();
    if(last)bar(r,x===25?rose:cyan,last,v,.43,true);
    if(j%2===0)bar(r,0xb96376,[p.x,.3,p.z],v,.36);
    last=v;
   }
  }
 }
 function cargo(i,j){
  const r=frame(i,21);
  for(let l=0;l<=j%3;l++){
   block(r,[red,0x247c8e,0x2a4467,0xf78435][(j+l)%4],5,3.1,12,0,1.57+l*3.15,0);
   for(let z=-5;z<=5;z+=mobile?2:1)block(r,0x414355,.12,2.96,.14,-2.5,1.56+l*3.15,z);
  }
  hit(i,21,2.5,6);
  if(j%4===0){
   block(r,ink,.33,20,.33,-5,10,0);
   block(r,ink,5,2,.5,-5,20,0);
   for(let t=-2;t<=2;t++)block(r,ivory,.78,1.7,.85,-5+t,20,0,true);
  }
  for(let k=0;k<3;k++)block(r,0xf7a526,2.4,.014,.33,-11.5,.056,k*1.3,true,'box',.6);
 }
 function ridge(i,j,id,rocks=true){
  if(rocks&&free(i,-27,10)){
   const r=frame(i,-27),h=7+12*rnd(j*7);
   stone(r,j%2?0x8a5646:0xa26f55,0,1,0,10,h,15);
   for(let q=-2;q<=2;q++){
    const b=3+5*rnd(j+q);
    stone(r,q%2?0x986749:0xb78560,6,1,q*5,3.7,b,4.8);
    stone(r,q%2?0x48683a:0x5b753a,8,1.5,q*4,2.3,2.3,3.7);
   }
   pine(r,2,8+j%5,h*.83);if(j%2)pine(r,6,h*.65+3,3);
   if(id==='hills'&&j%3===1){
    block(r,0xc88868,13,5,11,0,h+1,0);block(r,ink,14,.48,12,0,h+3.7,0);
    for(let a=-2;a<=2;a++)block(r,amber,.25,2,1.15,6.52,h+1,a*2,true);
   }
  }
  if(free(i,16,2))planters(frame(i),1,true);
  if(id==='hills'){
   if(free(i,91,14)&&j%5!==2){
    const h=9+29*rnd(j+5),r=frame(i,91);
    block(r,0x3f3858,15,h,16,0,h*.5,0);
    for(let y=0;y<h;y+=18){
     const rr=local(r,0,y,0),f=4+j%3,b=Math.min(18,h-y);
     for(const s of [-1,1]){face(rr,f,15,b,0,s*8.1,s===1?0:pi);face(rr,f,16,b,s*7.6,0,s*pi/2);}
    }
    block(r,j%2?amber:coral,15.1,.33,16.12,0,h,0,true);
   }
  }
 }
 const turn=(i,steps)=>{const d=headingAt(i+steps)-headingAt(i);return Math.atan2(Math.sin(d),Math.cos(d));};
 const clearOf=p=>!COLL.some(c=>(c[0]-p.x)**2+(c[1]-p.z)**2<4);
 const deco=dress({scene,distLoop,frame,trackPoint,headingAt,canvasTex,roadsDist,n,seg,mobile,block,bar,stone,face,free,hit,plaque,pine,local,movers,skin,rnd,wet,turn,clearOf});
 const districts=metro?regions:[zone(0)];
 for(const [index,id] of districts.entries()){
  const start=Math.round(index*n/districts.length),length=n*seg/districts.length,at=m=>start+m/seg;
  if(id==='railyard'){campanile(at(53));gate(at(79));for(const m of [21,63,142,244])garland(frame(at(m)),false);}
  if(id==='downtown'){transit(at(56));plaque(frame(at(56)),'CRANE TOWER','#510b28','#ff9582',0,11.8,-2.65,12,2.2);}
  if(id==='highway')suspension(at);
  if(id==='hills'){
   observatory(at(86));
   for(let k=-3;k<25;k++){
    const t=at(k*27),x=42+rnd(k)*23;
    if(free(t,x,14)){
     const r=frame(t,x);
     stone(r,0x433151,0,-1,0,16,4+rnd(k+2)*7,22);
     for(let j=-1;j<2;j++)if(!mobile||j===0)pine(r,j*4,7+5*rnd(k+j),1);
    }
   }
  }
  if(id==='spillway')beacon(at(90));
  if(id==='pier')carnival(at);
  if(id==='port'){
   port(at(54));transit(at(160),true);
   for(const d of [46,115,208,332]){
    const r=frame(at(d),-32);
    if(!free(at(d),-32,9))continue;
    for(const s of [-1,1]){
     bar(r,0xeb5723,[s*8,0,0],[s*2,35,0],1.5,false,2.8);
     bar(r,ivory,[0,36,-.6],[s*22,22,-.6],.19,true);
     bar(r,0x6f3429,[s*2,33,0],[s*26,22,0],.26);
    }
    block(r,0xd95621,57,1.8,2.9,0,22,0);block(r,amber,6,2.5,4,2,25,0,true);
    block(r,coral,1.2,.9,1.2,0,36,0,true);
    for(const a of [9,15])block(r,ink,.18,10,.18,a,17,0);
    block(r,0xe07728,9,3.3,3,12,12,0);
   }
  }
  if(id==='vista'){
   const r=frame(at(187),42);
   stone(r,0x8a5a51,0,0,0,34,16,27);
   plaque(r,'SAN ARDO','#583b43','#fff7d9',0,17,-9,40,7);
  }
  const spacing=id==='port'?15:id==='downtown'?28:25;
  const lead=metro?Math.round(.018*n*seg):0;
  if(id==='downtown')deco.downtown(at,length,lead,tower);
  if(id==='railyard')deco.oldtown(at,length,lead,mission);
  if(id==='hills'||id==='spillway')deco.hills(at,length,lead,ridge,id);
  if(id==='port')deco.port(at,length,lead);
  if(id==='highway')deco.highway(at,length,metro);
  if(id==='pier')deco.pier(at,length,lead);
  if(id==='vista'||id==='spillway')deco.beach(at,length,lead,1);
  for(let j=-Math.floor(lead/spacing);j*spacing<length-lead-10;j++){
   const m=j*spacing,i=at(m),k=j+64;
   if(id==='vista')hotel(i,k);
   if(id==='pier'){
    const r=frame(i);
    if(building(i,-1,k%2?3:0,10+k%4,20,13,17)){
     plaque(r,['ARCADE','NEON PIER','BOWLING','WAVES'][k%4],k%2?'#3d1663':'#ac1868',k%2?'#50fafa':'#ffdfbd',-17,6,-10.4,8,2.2);
     for(let a=0;a<3;a++)block(r,[cyan,rose,amber][a],2.1,.19,21,-16.45,4+a*.32,0,true);
    }
   }
   if(id==='port'&&(m<20||m>90)&&free(i,21,7))cargo(i,k);
   if((id==='spillway'||id==='vista')&&k%6===1&&free(i,72,14))sail(i,72);
  }
 }
 // Follow the spline with an unbroken quayside, keeping junctions clear.
 const seas={highway:['#294968','#7595b0'],vista:['#376384','#fcb979'],spillway:['#1487b0','#8df5eb'],port:['#243a56','#ff943b'],pier:['#302958','#fd56ab']};
 for(const [id,[deep,surf]] of Object.entries(seas)){
  const pos=[],uv=[],idx=[],s=id==='port'?-1:1;
  for(const side of id==='highway'?[1,-1]:[s])for(let i=0;i<n;i+=3){
   if(zone(i)!==id||id==='highway'&&!wet(i))continue;
   const s=side,near=id==='vista'||id==='spillway'?33:16;
   const j=Math.min(n,i+3),w=(j-i)*seg,pt=trackPoint((i+j)*.5,-s*14.9);
   if(roadsDist(pt.x,pt.z)<14)continue;
   const v=pos.length/3;
   for(const t of [i,j])for(const d of [near,id==='highway'?190:near+120]){
    const q=trackPoint(t,-s*d);
    pos.push(q.x,.014,q.z);uv.push(d/32,t*seg/32);
   }
   idx.push(v,v+1,v+2,v+2,v+1,v+3);
   if(id==='highway')continue;
   const r=frame((i+j)/2,14.9*s);
   block(r,0x394557,.17,1,.17,0,.84,0);
   block(r,id==='vista'?ivory:0x9aa7b9,.27,.18,w+.6,0,1.29,0);
   block(r,id==='pier'?rose:amber,.29,.09,.25,0,1.39,0,true);
   hit((i+j)/2,14.9*s,.21,w*.5+.05);
   if(id==='pier')block(r,0xbb8053,7,.25,w+.86,s*4.6,.12,0);
  }
  if(!idx.length)continue;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  scene.add(new T.Mesh(geo,seaMaterial(sky,deep,surf,{pier:1,port:.55,vista:.25}[id]||0)));
 }
 for(let i=0;i<n;i+=4){
  const id=zone(i);if(!['highway','hills'].includes(id))continue;
  for(const s of [-1,1]){
   const x=s*12.55,r=frame(i,x),p=trackPoint(i,-x);
   if(roadsDist(p.x,p.z)<16)continue;
   block(r,0x787e89,.21,.9,.23,0,.75,0);
   block(r,0xbdbbac,.27,.4,4*seg+.51,0,1.08,0);
   block(r,amber,.29,.17,.42,0,1.34,0,true);
   hit(i,x,.16,seg*2);
  }
 }
 deco.strip(1,['vista','spillway'],zone);
 deco.corners(zone,night);
 const cells=[],color=new T.Color();
 for(const {geom,material,items} of groups.values()){
  const batch=new T.InstancedMesh(geom,material,items.length);
  items.forEach(([m,c],k)=>{batch.setMatrixAt(k,m);batch.setColorAt(k,color.set(c));});
  batch.computeBoundingSphere();batch.receiveShadow=material!==lit&&material!==rubber;
  scene.add(batch);cells.push(batch);
 }
 groups.clear();
 function tick(t,x,z){
  for(const a of cells){
   const {center:p,radius:r}=a.boundingSphere;
   a.visible=(p.x-x)**2+(p.z-z)**2<(r+(mobile?320:550))**2;
  }
  for(const fn of movers)fn(t);
 }
 return {tick,districts,models:deco.models,batches:cells.length};
}

// Sky, horizon, haze, fill, key, key intensity, solar disc, wetness, panorama.
const lights={
 vista:[0x755699,0xffab62,0xf8a678,0xffdcc0,0xffac5b,3,.98,.17,.47],
 downtown:[0x080e34,0x496a9d,0x2c425e,0x8eb8ff,0x94b9ff,1.15,0,.96,.13],
 railyard:[0x4a80ba,0xffca89,0xf8ba86,0xffecd1,0xffc167,3,.83,.23,.15],
 hills:[0x472f83,0xfc7897,0xbf6b8b,0xe1c1f8,0xff966a,1.65,.53,.21,.42],
 highway:[0x5d96c8,0xffcd96,0xe8b8a0,0xffebd5,0xffbd85,3.1,.8,.21,.24],
 spillway:[0x0770ce,0xa1e4ff,0x9ed9f3,0xcfefff,0xfff0d3,3.35,.33,.06,.04],
 pier:[0x130d44,0x863798,0x513375,0xb1abff,0xff6fba,1.15,0,.9,.21],
 port:[0x172344,0xb86b52,0x7e5954,0x96b4e4,0xff8b4a,1.67,.26,.84,.25]
};
export function atmosphere({sky,sun,hemi,scene,weather,road,zone,n,headingAt,regions,metro}){
 const u=sky.material.uniforms,c=new T.Color(),v=new T.Vector3();
 let last=-1;
 return (i,dt,finale)=>{
  const id=zone(i),l=lights[id];if(!l)return;
  const delta=Math.abs(last-i),a=last===-1||Math.min(delta,n-delta)>n/18?1:1-Math.exp(-dt*1.72);
  last=i;
  if(metro)weather.enterDistrict(id);
  const rain=weather.kind==='rain',fog=weather.kind==='fog',dim=weather.kind!=='clear',night=id==='downtown'||id==='pier';
  const mix=(obj,value)=>obj.value+=(value-obj.value)*a;
  const h=headingAt(metro?n*regions.indexOf(id)/8:0)+(id==='vista'?.245:.29);
  v.set(Math.sin(h),id==='spillway'?.48:id==='vista'?.134:.092,Math.cos(h)).normalize();
  u.sunRay.value.lerp(v,a);
  mix(u.solar,dim||finale?0:l[6]);mix(u.panoramaWeight,finale?.85:l[8]);
  mix(road.amount,rain?1:l[7]);mix(road.town,TOWN[id]??.15);
  const [grit,much]=DUST[id]||[0x8a8070,0];mix(road.dust,rain?much*.3:much);road.tone.value.lerp(c.set(grit),a);
  const [stars,clouds,bright,shadow,moon]=HEAVENS[id]||[0,0,0xffffff,0x888888,0];
  mix(u.stars,dim||finale?0:stars);mix(u.clouds,dim||finale?0:clouds);mix(u.moon,dim||finale?0:moon);
  u.cloudLit.value.lerp(c.set(bright).convertLinearToSRGB(),a);u.cloudDark.value.lerp(c.set(shadow).convertLinearToSRGB(),a);
  u.moonRay.value.lerp(v.set(Math.sin(h-.62),.36,Math.cos(h-.62)).normalize(),a);
  road.left.value.lerp(c.set(id==='pier'?0xff379e:id==='downtown'?0x29bffc:0xffbf66),a);
  road.right.value.lerp(c.set(id==='pier'?0x25ecff:id==='downtown'?0xff2752:0xff7041),a);
  if(finale)return;
  u.skyCast.value.lerp(v.setScalar(night?.47:1),a);
  u.top.value.lerp(c.set(l[0]).convertLinearToSRGB().multiplyScalar(dim?.82:1),a);
  u.bot.value.lerp(c.set(l[1]).convertLinearToSRGB().multiplyScalar(fog?.81:dim?.72:1),a);
  scene.fog.color.lerp(c.set(l[2]),a);
  sun.color.lerp(c.set(l[4]),a);sun.intensity+=(l[5]*(dim?.6:1)-sun.intensity)*a;
  hemi.color.lerp(c.set(l[3]),a);
  hemi.groundColor.lerp(c.set(night?0x66468a:0xb48172),a);
  hemi.intensity+=((night?1.12:1.64)-hemi.intensity)*a;
 };
}
