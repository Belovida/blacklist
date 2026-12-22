import * as T from 'three';

// District dressing for San Ardo. Every builder works in the route frame of reborn.js: +X is the driver's left,
// +Z runs with the traffic, distances are metres. Everything is instanced except the few things that move.
export function dress(k){
 const {scene,distLoop,frame,trackPoint,headingAt,canvasTex,roadsDist,n,seg,mobile,block,bar,stone,face,free,hit,plaque,pine,local,movers,skin,rnd,wet,turn,clearOf}=k;
 const pi=Math.PI,M=T.Matrix4,V=T.Vector3;
 const steel=0x59636f,ink=0x182135,ivory=0xffeabe,amber=0xffac40,cyan=0x5deafc,coral=0xfc5165,rose=0xff3896,white=0xf2efe6,concrete=0xaaa59c,sand=0xe3c795;
 const models=[]; // ready-made buildings asked for here are streamed in with the rest of env-models
 const straight=(i,m=40,lim=.12)=>{const s=Math.round(m/seg);return Math.abs(turn(i,s))<lim&&Math.abs(turn(i-s,s))<lim;};
 const drum=(r,c,rad,h,x,y,z,on)=>block(r,c,rad,h,rad,x,y,z,!!on,'drum');
 const cone=(r,c,rad,h,x,y,z,on)=>block(r,c,rad,h,rad,x,y,z,!!on,'cone');

 // ---------- facades drawn once and shared ----------
 function facade(cols,rows,wall,draw,top='#0000'){
  return skin(()=>{const map=canvasTex(256,256,(c,w,h)=>{
   c.fillStyle=wall;c.fillRect(0,0,w,h);
   for(let j=0;j<900;j++){c.fillStyle=j%2?'#0000000d':'#ffffff0b';c.fillRect(rnd(j*3)*w,rnd(j*7+1)*h,2+rnd(j)*7,1.5);}
   const u=w/cols,v=h/rows;for(let a=0;a<cols;a++)for(let b=0;b<rows;b++)draw(c,a*u,b*v,u,v,rnd(a*31+b*17+cols));
   if(top!=='#0000'){c.fillStyle=top;c.fillRect(0,0,w,5);}
  });return new T.MeshBasicMaterial({map,toneMapped:false});});
 }
 const pane=(c,x,y,w,h,r,warm='#ffcf86',cold='#26344d')=>{const g=c.createLinearGradient(x,y,x,y+h);if(r>.62){g.addColorStop(0,'#fff0c4');g.addColorStop(1,warm);}else{g.addColorStop(0,r>.4?'#4d6688':'#33435f');g.addColorStop(1,cold);}c.fillStyle=g;c.fillRect(x,y,w,h);};
 const lazy=f=>{let q;return()=>q??=f();};
 const skins={
  brick:lazy(()=>facade(6,5,'#6d3a30',(c,x,y,u,v,r)=>{
   c.fillStyle='#51291f';for(let q=0;q<v;q+=4)c.fillRect(x,y+q,u,.8);
   c.fillStyle='#c9b79c';c.fillRect(x+u*.2,y+v*.14,u*.6,v*.08);c.fillRect(x+u*.16,y+v*.8,u*.68,v*.07);
   pane(c,x+u*.25,y+v*.22,u*.5,v*.58,r);c.fillStyle='#2d1a18';c.fillRect(x+u*.485,y+v*.22,u*.03,v*.58);c.fillRect(x+u*.25,y+v*.49,u*.5,v*.03);})),
  deco:lazy(()=>facade(7,5,'#8c7f72',(c,x,y,u,v,r)=>{
   const g=c.createLinearGradient(x,0,x+u,0);g.addColorStop(0,'#b3a48e');g.addColorStop(.22,'#6d6259');g.addColorStop(1,'#93836f');c.fillStyle=g;c.fillRect(x,y,u,v);
   pane(c,x+u*.3,y+v*.1,u*.46,v*.62,r,'#ffc56e','#1d2536');c.fillStyle='#c99a4a';c.fillRect(x+u*.3,y+v*.76,u*.46,v*.05);c.fillStyle='#4b4440';c.fillRect(x+u*.3,y+v*.83,u*.46,v*.14);})),
  ribbon:lazy(()=>facade(8,6,'#39465a',(c,x,y,u,v,r)=>{
   c.fillStyle='#93a0ad';c.fillRect(x,y,u,v*.3);c.fillStyle='#5f6d7d';c.fillRect(x,y+v*.26,u,v*.05);
   pane(c,x,y+v*.32,u-1.4,v*.66,r,'#ffe0a4','#1a2c44');})),
  teal:lazy(()=>facade(9,7,'#0f2b38',(c,x,y,u,v,r)=>{
   const g=c.createLinearGradient(x,y,x+u,y+v);g.addColorStop(0,r>.8?'#c9f6ff':'#3f8697');g.addColorStop(.5,r>.8?'#76d9ec':'#1f5667');g.addColorStop(1,'#123a49');c.fillStyle=g;c.fillRect(x+.8,y+.8,u-1.6,v-1.6);})),
  decks:lazy(()=>facade(4,4,'#8f8b86',(c,x,y,u,v,r)=>{
   c.fillStyle='#16181f';c.fillRect(x,y+v*.2,u,v*.5);c.fillStyle='#ffe9b0';c.fillRect(x+u*.2,y+v*.235,u*.42,v*.045);
   c.fillStyle=['#813030','#2f5673','#9a9da0','#30343c'][Math.floor(r*4)];c.fillRect(x+u*.14,y+v*.49,u*.6,v*.21);c.fillRect(x+u*.26,y+v*.4,u*.34,v*.11);
   c.fillStyle='#77736e';c.fillRect(x+u*.94,y,u*.06,v);c.fillStyle='#b9b4ab';c.fillRect(x,y+v*.7,u,v*.07);})),
  shops:lazy(()=>skin(()=>{const names=['RECORDS','NOODLES','24H DELI','PAWN','CAFE 9','TATTOO'];const map=canvasTex(512,96,(c,w,h)=>{
   c.fillStyle='#1b2230';c.fillRect(0,0,w,h);
   for(let j=0;j<4;j++){const x=j*w/4,q=['#c0392b','#14808a','#c98a1d','#6b3fa0'][j];
    const g=c.createLinearGradient(0,30,0,h);g.addColorStop(0,'#fff1c6');g.addColorStop(1,'#e59a3c');c.fillStyle=g;c.fillRect(x+7,34,w/4-14,54);
    c.fillStyle='#432c22';for(let s=0;s<4;s++)c.fillRect(x+7+s*(w/4-14)/3-1,34,2,54);c.fillRect(x+7,70,w/4-14,3);
    for(let s=0;s<8;s++){c.fillStyle=s%2?'#f5ead6':q;c.fillRect(x+5+s*(w/4-10)/8,24,(w/4-10)/8,11);}
    c.fillStyle='#10141d';c.fillRect(x+6,3,w/4-12,19);c.fillStyle=['#ff8f8a','#8df4ff','#ffd278','#dcb0ff'][j];c.font='900 15px "OWE Display",Arial';c.textAlign='center';c.fillText(names[j],x+w/8,18);}
  });return new T.MeshBasicMaterial({map,toneMapped:false});})),
  dock:lazy(()=>facade(3,1,'#4e5f6b',(c,x,y,u,v,r)=>{
   for(let q=0;q<u;q+=5){c.fillStyle=q%10?'#44545f':'#5b6d79';c.fillRect(x+q,y,3,v);}
   c.fillStyle='#20262e';c.fillRect(x+u*.16,y+v*.36,u*.68,v*.64);
   const lit=r>.35,g=c.createLinearGradient(0,y+v*.4,0,y+v);g.addColorStop(0,lit?'#ffdc92':'#39434e');g.addColorStop(1,lit?'#c96d23':'#262d35');c.fillStyle=g;c.fillRect(x+u*.2,y+v*.41,u*.6,v*.59);
   if(!lit){c.fillStyle='#55606b';for(let q=.44;q<1;q+=.06)c.fillRect(x+u*.2,y+v*q,u*.6,1.4);}
   c.fillStyle='#f0a13a';c.fillRect(x+u*.16,y+v*.3,u*.68,v*.035);})),
  glasshouse:lazy(()=>facade(5,2,'#e9dcc6',(c,x,y,u,v,r)=>{c.fillStyle='#4a3b36';c.fillRect(x+2,y+v*.12,u-4,v*.76);pane(c,x+4,y+v*.16,u-8,v*.68,r+.25,'#ff9f55','#3b4a63');})),
 };
 // four textured sides of a box standing on the ground (or at height y)
 function shell(r,s,w,h,d,x,y,z,tile=16){
  for(let q=0;q<h-.5;q+=tile){const t=Math.min(tile,h-q),rr=local(r,0,y+q,0);
   face(rr,s,w,t,x,z-d/2-.04,pi);face(rr,s,w,t,x,z+d/2+.04,0);face(rr,s,d,t,x-w/2-.04,z,-pi/2);face(rr,s,d,t,x+w/2+.04,z,pi/2);}
 }

 // ---------- downtown ----------
 function streetTree(r,x,z,lights){
  block(r,0x4a3527,.22,3.2,.22,x,1.9,z);
  stone(r,0x2c5a3d,x,4.6,z,1.55,1.5,1.55);stone(r,0x3d7349,x+.5,5.5,z-.4,1.1,1.05,1.1);
  if(lights)for(let j=0;j<5;j++)block(r,j%2?ivory:amber,.13,.13,.13,x+Math.cos(j*1.3)*1.45,4.2+j*.38,z+Math.sin(j*1.3)*1.45,true);
  block(r,0x71695f,1.5,.35,1.5,x,.45,z);
 }
 function roofKit(r,w,h,d,x,z,j){
  block(r,0x2a303b,w+.8,.7,d+.8,x,h+.35,z);
  for(let a=0;a<2+j%2;a++)block(r,0x8d949c,2.4,1.5,2,x-w*.25+a*w*.25,h+1.4,z+d*(.2-a*.18));
  if(j%3===0){for(const a of [-1,1])for(const b of [-1,1])block(r,0x3a2e29,.2,3,.2,x+a*1.1,h+2.1,z+b*1.1);drum(r,0x7b4c33,1.6,2.8,x,h+5,z);cone(r,0x54352a,1.9,1.4,x,h+7.1,z);}
  else if(j%3===1){block(r,steel,.18,9,.18,x+w*.2,h+5,z);block(r,0xff3b30,.42,.42,.42,x+w*.2,h+9.6,z,true);}
 }
 function brickBlock(i,s,j){
  const x=s*25,r=frame(i),h=16+Math.floor(rnd(j*5)*3)*5,d=25;if(!free(i,x,13))return false;hit(i,x,8,d/2);
  block(r,0x4d2a24,16,h,d,x,h/2,0);shell(r,skins.brick(),16,h-4.4,d,x,4.4,0,16.5);
  face(r,skins.shops(),d,4.4,x-s*8.1,0,-s*pi/2);face(r,skins.shops(),16,4.4,x,-d/2-.08,pi);
  block(r,0xd7c5a6,17,.55,d+1,x,4.7,0);block(r,0xd7c5a6,17.2,.9,d+1.2,x,h-.2,0);roofKit(r,16,h,d,x,0,j);
  for(let y=8;y<h-2;y+=4){block(r,0x1c1f27,1.1,.12,5,x-s*8.65,y,6);for(const z of [3.6,6,8.4])block(r,0x1c1f27,.07,1,.07,x-s*9.15,y+.5,z);bar(r,0x1c1f27,[x-s*8.9,y,4],[x-s*8.9,y+4,8],.1);}
  return true;
 }
 function decoTower(i,s,j){
  const x=s*29,r=frame(i);if(!free(i,x,13))return false;hit(i,x,11,11);let y=0;
  for(const [w,h] of [[22,24],[17,26],[12,18],[7,9]]){block(r,0x6d6156,w,h,w,x,y+h/2,0);shell(r,skins.deco(),w,h,w,x,y,0,13);y+=h;block(r,0xd2a85a,w+.7,.6,w+.7,x,y,0);for(const a of [-1,1])for(const b of [-1,1])block(r,amber,.3,1.8,.3,x+a*w*.47,y+1,b*w*.47,true);}
  cone(r,0xd9b061,2.6,13,x,y+6.5,0,true);block(r,0xff3b30,.5,.5,.5,x,y+13.6,0,true);
  block(r,0x3b2b28,5,.6,12,x-s*13,5.1,0);for(let z=-5;z<=5;z+=1.25)block(r,ivory,4.6,.16,.22,x-s*13,4.74,z,true);
  return true;
 }
 function plaza(i,s,j){
  const r=frame(i),x=s*28;if(!free(i,x,14))return false;
  block(r,0x6f7480,24,.3,27,x,.2,0);for(let a=-10;a<=10;a+=4)block(r,0x8f95a0,.18,.04,26,x+a,.37,0);
  drum(r,0x9aa3ad,5.4,.9,x,.6,0);drum(r,0x3fb9dd,4.9,.1,x,1.08,0,true);drum(r,0xb9c0c7,1.3,2.6,x,1.6,0);
  for(let a=0;a<8;a++)bar(r,0xbdf3ff,[x,3.4,0],[x+Math.cos(a*pi/4)*3.4,1.2,Math.sin(a*pi/4)*3.4],.09,true);
  for(const a of [-1,1])for(const z of [-9,-3,3,9])streetTree(r,x+a*9.4,z,true);
  hit(i,x,5.6,5.6);
  if(free(i,s*64,16)){const h=70+j%3*16;block(r,ink,24,h,24,s*62,h/2,0);shell(r,skins[j%2?'teal':'ribbon'](),24,h,24,s*62,0,0,24);roofKit(r,24,h,24,s*62,0,1);block(r,cyan,24.6,.5,24.6,s*62,h-3,0,true);}
  return true;
 }
 function carPark(i,s){
  const x=s*26,r=frame(i),h=15,d=26;if(!free(i,x,13))return false;hit(i,x,9,d/2);
  block(r,0x55524e,18,h,d,x,h/2,0);shell(r,skins.decks(),18,h,d,x,0,0,15);block(r,0xb4aea5,18.6,1,d+.6,x,h+.4,0);
  plaque(r,'P','#1c63c9','#ffffff',x-s*9.4,9.5,-d/2-.5,3.4,4.2);for(let z=-9;z<=9;z+=6)block(r,ivory,.25,3,.25,x,h+2,z);
  return true;
 }
 function site(i,s){
  const x=s*30,r=frame(i);if(!free(i,x,14))return false;hit(i,s*18.5,.5,13);
  for(let z=-12;z<=12;z+=4)block(r,z%8?0xf2f2ee:0xff7a26,.16,2.6,3.9,s*18.5,1.3,z);
  for(let f=0;f<7;f++){block(r,0x9a948a,18,.5,20,x,4.2*(f+1),0);for(const a of [-1,0,1])for(const b of [-1,0,1])block(r,0x827c73,.8,4.2,.8,x+a*8,4.2*f+2.1,b*9);if(f<4)block(r,0xffd88b,.5,.3,14,x,4.2*(f+1)-.5,0,true);}
  const cr=0xf5b21c,cx=x+s*3,cz=13;for(const a of [-1,1])for(const b of [-1,1])block(r,cr,.28,62,.28,cx+a,31,cz+b);
  for(let y=0;y<60;y+=4){bar(r,cr,[cx-1,y,cz-1],[cx+1,y+4,cz-1],.14);bar(r,cr,[cx+1,y,cz+1],[cx-1,y+4,cz+1],.14);}
  block(r,cr,46,1.1,1.1,cx-s*13,61,cz);block(r,cr,1.4,8,1.4,cx,65,cz);bar(r,ink,[cx,69,cz],[cx-s*34,61.8,cz],.14);bar(r,ink,[cx,69,cz],[cx+s*9,61.8,cz],.14);
  block(r,0x6b655d,5,2.6,2.4,cx+s*8,60,cz);block(r,0xdfe6ea,1.8,2,1.8,cx-s*1.6,59.4,cz);for(let a=-8;a<=32;a+=8)block(r,0xff3b30,.4,.4,.4,cx-s*a,61.9,cz,true);
  bar(r,ink,[cx-s*22,60.6,cz],[cx-s*22,40,cz],.12);block(r,0xb23a2a,4,.6,1,cx-s*22,39.6,cz);
  return true;
 }
 const screens=lazy(()=>[['OWEDRIVE','BEFORE SUNRISE','#ff5b16','#ffd9a0','#2a0f33'],['SAN ARDO','FM 106.3','#ff3f92','#8ff3ff','#0c1c46'],['NITRO','COLA','#e01f2d','#ffffff','#4a0710'],['TORQUE','LAB','#23c7b4','#fff2c4','#06302f']].map(([a,b,c1,c2,bg],q)=>{
  const map=canvasTex(384,240,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,bg);g.addColorStop(1,c1);c.fillStyle=g;c.fillRect(0,0,w,h);
   c.globalAlpha=.4;c.fillStyle=c2;for(let j=-6;j<14;j++){c.beginPath();c.moveTo(j*52,h);c.lineTo(j*52+16,h);c.lineTo(j*52+110,0);c.lineTo(j*52+94,0);c.fill();}c.globalAlpha=1;
   c.fillStyle='#fff';c.textAlign='center';c.font='italic 900 88px "OWE Display",Arial';c.fillText(a,w/2,118,w-30);c.fillStyle=c2;c.font='italic 900 62px "OWE Display",Arial';c.fillText(b,w/2,190,w-40);},true);
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});movers.push(t=>{const p=(t+q*1.7)%9;map.offset.y=p<.5?Math.sin(p*2*pi/2)*.08:0;mat.color.setScalar(.86+.14*Math.sin(t*3+q));});return mat;}));
 function screen(r,q,x,y,z,w,h,ry){const m=new T.Mesh(new T.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z),screens()[q%4]);m.applyMatrix4(r);scene.add(m);}
 function crossing(i,h){
  if(!straight(i,30))return;const r=frame(i);for(const s of [-1,1]){const p=trackPoint(i,-s*19);if(roadsDist(p.x,p.z)<17)return;}
  block(r,0x26303f,44,.7,5,0,h,0);block(r,0x26303f,44,.6,5,0,h+4,0);block(r,0x6fb6cc,44,3.2,.1,0,h+2,-2.4,true);block(r,0x6fb6cc,44,3.2,.1,0,h+2,2.4,true);
  for(let x=-20;x<=20;x+=4)for(const z of [-2.5,2.5])block(r,0x26303f,.3,3.4,.16,x,h+2,z);block(r,amber,44,.16,.12,0,h-.4,-2.55,true);
 }
 function downtown(at,length,lead,tower){
  const gap=29;let j=0;
  for(let m=-lead;m<length-lead-12;m+=gap,j++)for(const s of [-1,1]){
   const i=at(m),q=(j*3+(s>0?0:5))%12,g=frame(i);let done=false;
   if(q===1||q===6)done=brickBlock(i,s,j);else if(q===2||q===9)done=decoTower(i,s,j);else if(q===4)done=plaza(i,s,j);else if(q===7)done=carPark(i,s);
   else if(q===10&&j%4===1)done=site(i,s);
   else if((q===3||q===11)&&free(i,s*25,13)){hit(i,s*24,7,12);const pair=q===3?['env-apartments','env-store']:['env-club','env-apartments'];
    pair.forEach((name,u)=>models.push({name:name.slice(4),i,x:s*23.5,z:u?7.2:-6.6,s,scale:1.18}));block(g,0x272d38,15,.3,28,s*24.5,.15,0);done=true;}
   if(!done)tower(i,s,38+Math.floor(rnd(j+4*s)*4)*19,j+(s>0?0:1)+64);
   const p=trackPoint(i,-s*14.2);if(roadsDist(p.x,p.z)>15)for(const z of mobile?[8]:[-7,7])streetTree(g,s*14.4,z,true);
  }
  for(const f of [.27,.71])crossing(at(length*f),15);
  // the screen square: four animated boards facing the oncoming traffic
  for(let q=0;q<6;q++){const i=at(length*.5+q*26),s=q%2?1:-1,r=frame(i),p=trackPoint(i,-s*17);if(roadsDist(p.x,p.z)<16)continue;
   block(r,0x1b2130,.9,15,.9,s*17.2,7.5,0);block(r,0x1b2130,13.4,8.6,.7,s*18.6,13.4,.2);screen(r,q,s*18.6,13.4,-.2,12.6,7.9,pi);block(r,q%2?rose:cyan,13.4,.25,.9,s*18.6,17.9,.1,true);hit(i,s*17.2,.6,.6);}
 }

 // ---------- port ----------
 function ship(i,s,j){
  const r=frame(i),X=s*66,q=new V();for(const m of [-50,0,50])if(!free(at0(i,m),X,22))return;
  // the hull is straight and the quay is not: every part of it has to stay well clear of the road
  for(let z=-52;z<=66;z+=8)for(const a of [-12,12]){q.set(X+a,0,z).applyMatrix4(r);if(distLoop(q.x,q.z)<30||roadsDist(q.x,q.z)<26)return;}
  const hull=[0x7c1f24,0x17365c,0x1f4d43][j%3];
  block(r,hull,22,9,104,X,3.6,0);block(r,hull,14,9,12,X,4.4,57);block(r,0xc7452f,22.3,1.6,104.4,X,-.2,0);block(r,0xe9e4d6,22.4,.6,104.5,X,8.3,0);
  for(let z=-26;z<=48;z+=12.6)for(let a=-1;a<=1;a++)for(let l=0,L=2+Math.floor(rnd(z+a*9+j)*3);l<L;l++)block(r,[0xb3362a,0x1f5a9e,0xd9822b,0x2e7d4f,0x8a8f99,0x7a3f8f][Math.floor(rnd(z*3+a+l*5+j)*6)],6,2.6,12,X+a*6.4,9.8+l*2.7,z);
  block(r,0xe6e2d8,18,17,9,X,16.5,-40);for(let y=11;y<24;y+=3)block(r,0xffd98a,18.2,.9,.2,X,y,-44.6,true);block(r,0xffd98a,.2,1,8,X-s*9.1,22,-40,true);
  block(r,0x20262f,20,2.6,5,X,24.6,-39);drum(r,0xc7452f,1.9,7,X,29,-37);block(r,0xffffff,.4,.4,.4,X,34,-40,true);
  for(let z=-48;z<=52;z+=20)block(r,ivory,.3,.4,.3,X-s*11.2,9.2,z,true);
 }
 const at0=(i,m)=>i+m/seg;
 function sheds(i,s,j){
  const x=s*52;if(!free(i,x,19))return;const r=frame(i),h=11+j%2*3;block(r,0x3c4853,26,h,34,x,h/2,0);shell(r,skins.dock(),26,h,34,x,0,0,h);
  for(let z=-14;z<=14;z+=5.6){block(r,0x6d7a84,26.4,2.4,.5,x,h+1.2,z);bar(r,0x57636e,[x-13,h+2.3,z],[x-13,h+.1,z+5.2],.3,false,.3);block(r,0x9adbe8,25.8,1.7,.16,x,h+1.2,z-.32,true);}
  plaque(r,['CARGO 7','ARDO COLD|STORAGE','PIER 12'][j%3],'#1c2a36','#ffc36a',x-s*13.3,h-2.2,0,9,2.4,-s*pi/2);
 }
 function tanks(i,s,j){
  const x=s*66;if(!free(i,x,22))return;const r=frame(i);
  for(const [a,b,c] of [[-9,-10,8],[8,-11,6.6],[-4,9,9]]){drum(r,0xcfd2cf,c,11,x+a,5.5,b);drum(r,0xa8412f,c+.06,1.2,x+a,9.4,b);drum(r,0x8c9296,c*.98,.5,x+a,11.2,b);bar(r,steel,[x+a-c,0,b],[x+a,11.4,b-c],.35);}
  block(r,0x77706a,30,1.2,.6,x,.6,-20);
 }
 function refinery(i,s,j){
  const x=s*104;if(!free(i,x,26))return;const r=frame(i);
  for(let q=0;q<6;q++){const a=-18+q*7.2,h=20+rnd(j+q)*26,z=Math.sin(q*2+j)*9;drum(r,0x8d959b,1.2+q%3*.5,h,x+a,h/2,z);for(let y=6;y<h;y+=7){block(r,0x3a434c,5,.25,5,x+a,y,z);block(r,q%2?ivory:amber,.35,.35,.35,x+a+2.3,y+.6,z-2.3,true);}
   if(q)bar(r,0xa8adb0,[x+a-7.2,8+q,z],[x+a,9+q,z],.6);}
  drum(r,0x5d666e,.7,52,x+22,26,0);const flame=new T.Mesh(new T.ConeGeometry(1.5,6,7).translate(0,3,0),new T.MeshBasicMaterial({color:0xffa23a,toneMapped:false}));
  flame.position.set(x+22,52,0).applyMatrix4(r);scene.add(flame);movers.push(t=>{flame.scale.set(1+.2*Math.sin(t*13),1+.35*Math.sin(t*9+1),1);});
 }
 function port(at,length,lead){
  let j=0;for(let m=150-lead;m<length-lead-80;m+=172,j++)ship(at(m),-1,j);
  j=0;for(let m=24-lead;m<length-lead-20;m+=46,j++){const i=at(m);if(j%5===2)tanks(i,1,j);else sheds(i,1,j);if(j%6===4)refinery(i,1,j);}
  for(const [k,f] of [.16,.44,.68,.9].entries()){ // a trolley crane that really moves a box from the ship to the quay
   const i=at(length*f),r=frame(i);if(!free(i,-34,9))continue;const rig=new T.Group();rig.applyMatrix4(r);scene.add(rig);
   const part=(c,w,h,d,x,y,z,on)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),on?new T.MeshBasicMaterial({color:c,toneMapped:false}):new T.MeshLambertMaterial({color:c}));o.position.set(x,y,z);return o;};
   for(const x of [-26,-42])for(const z of [-7,7])rig.add(part(0x2f6f86,1.1,27,1.1,x,13.5,z));for(const z of [-7,7])rig.add(part(0x2f6f86,58,1.5,1.1,-46,27,z));for(const x of [-26,-42])rig.add(part(0x2f6f86,1.1,1.3,15,x,27,0));rig.add(part(amber,.5,.5,.5,-74,28.3,0,true),part(0xff3b30,.6,.6,.6,-18,28.3,0,true));
   const cab=new T.Group(),box=new T.Group();cab.add(part(0xe9e4d6,3.4,1.8,12,0,27.4,0));for(const a of [-1,1])for(const b of [-4,4])box.add(part(ink,.08,1,.08,a,.5,b));box.add(part([0xd9822b,0x1f5a9e,0xb3362a,0x2e7d4f][k%4],2.5,2.6,12,0,-1.4,0));cab.add(box);rig.add(cab);
   const ropes=box.children.slice(0,4);movers.push(t=>{const u=(t*.055+k*.27)%1,out=u<.5?u*2:2-u*2,e=out*out*(3-2*out),drop=Math.max(0,1-Math.min(out,1-out)*6);cab.position.x=-30-36*e;const y=24-drop*(e<.5?17:11);box.position.y=y;for(const o of ropes){o.scale.y=27-y;o.position.y=(27-y)/2;}});hit(i,-26,1,8);hit(i,-42,1,8);
  }
  {const tug=new T.Group(),mk=(c,g,x,y,z,on)=>{const o=new T.Mesh(g,on?new T.MeshBasicMaterial({color:c,toneMapped:false}):new T.MeshLambertMaterial({color:c}));o.position.set(x,y,z);tug.add(o);};
   mk(0x1d2733,new T.BoxGeometry(6,2.6,17),0,.9,0);mk(0xc7452f,new T.BoxGeometry(6.3,.7,17.4),0,2,0);mk(0xf1ecdf,new T.BoxGeometry(4.2,3,6),0,3.6,1);mk(0xffdf9a,new T.BoxGeometry(4.3,.8,6.1),0,4.3,1,true);mk(0xc7452f,new T.CylinderGeometry(.7,.8,3,10),0,6,-1.4);mk(0xffffff,new T.BoxGeometry(.4,.4,.4),0,8.2,1,true);scene.add(tug);
   movers.push(t=>{const m=((t*4.2)%(length+200))-100,i=at(m),p=trackPoint(((i%n)+n)%n,128),q=trackPoint((((i+8)%n)+n)%n,128);tug.position.set(p.x,.25+.16*Math.sin(t*1.1),p.z);tug.rotation.set(.02*Math.sin(t*.9),Math.atan2(q.x-p.x,q.z-p.z),.03*Math.sin(t*1.3));tug.visible=distLoop(p.x,p.z)>40;});}
  for(let m=20-lead;m<length-lead;m+=62){const i=at(m),r=frame(i),p=trackPoint(i,24);if(!free(i,-28,3))continue;
   drum(r,0xe0402f,1.3,1.6,-40,.6,0);cone(r,0xe0402f,1,2.4,-40,2.4,0);block(r,0x7dff9e,.5,.5,.5,-40,3.9,0,true);}
 }

 // ---------- highway: bay bridge first, then open desert ----------
 function mesa(i,s,x,j,big){
  if(!free(i,s*x,big?30:15))return;const r=frame(i,s*x),c=[0xb0603c,0xc67a4b,0x98513a][j%3];let w=big?34:15,y=-1;
  for(let l=0;l<(big?4:3);l++){const h=(big?9:4.5)+rnd(j+l)*(big?7:3);stone(r,l%2?0xd1915c:c,rnd(l+j)*3-1.5,y+h*.35,rnd(l*3+j)*4-2,w,h,w*(1.1+rnd(j)*.5));y+=h*.92;w*=.8;}
  for(let a=0;a<(big?9:6);a++)stone(r,a%2?0xa85c3b:0xcb8655,Math.cos(a*1.1)*(big?36:15),.6,Math.sin(a*1.1)*(big?40:18),2+rnd(a+j)*3,1.6+rnd(a)*2.6,2+rnd(a*2+j)*3);
 }
 function canyon(at,m0,m1){
  for(let m=m0;m<m1;m+=9)for(const s of [-1,1]){const i=at(m);if(!free(i,s*24,5))continue;const e=Math.min(1,Math.min(m-m0,m1-m)/60),h=(7+13*rnd(m+s*3))*(.35+.65*e),r=frame(i,s*(21.5+rnd(m)*2.5));
   stone(r,[0xa9583a,0xc1734a,0x95503a][Math.floor(rnd(m*3)*3)],0,h*.25,0,6.4,h,8);stone(r,0xd69a66,s*5,h*.55,2,7,h*.8,8.4);if(Math.floor(m/9)%2)stone(r,0x7f4330,-s*2.8,.5,3,2.2,2.3,3);hit(i,s*20.5,3.5,5);}
  const mid=at((m0+m1)/2),r=frame(mid); // natural arch
  for(let a=0;a<=10;a++){const u=a/10*pi,x=Math.cos(u)*20,y=Math.sin(u)*19;stone(r,a%2?0xb7663f:0xcf8757,x,y,Math.sin(a)*1.2,5.2+(a<2||a>8?2.4:0),4.2,6.5);}
 }
 const rotor=lazy(()=>{const g=[];for(let b=0;b<3;b++)g.push(new T.BoxGeometry(1.3,21,.3).translate(.35,11,0).rotateZ(b*2*pi/3));const pos=[],nor=[];for(const q of g.map(q=>q.toNonIndexed())){pos.push(...q.attributes.position.array);nor.push(...q.attributes.normal.array);}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return [o,new T.MeshLambertMaterial({color:0xf5f3ee})];});
 function turbine(i,x,j){
  if(!free(i,x,10))return;const r=frame(i,x);drum(r,0xf2f0ea,1.5,16,0,8,0);drum(r,0xf2f0ea,1.15,16,0,24,0);drum(r,0xf2f0ea,.8,16,0,40,0);block(r,0xe6e3dc,2,2,5.4,0,48.6,-.6);block(r,0xff3b30,.5,.5,.5,0,50,1,true);
  const m=new T.Mesh(...rotor());const g=new T.Group();g.applyMatrix4(r);m.position.set(0,48.6,-3.6);g.add(m);scene.add(g);movers.push(t=>{m.rotation.z=t*(.9+rnd(j)*.35)+j;});
 }
 function pylons(at,m0,m1,x){
  let last=null;for(let m=m0;m<m1;m+=66){const i=at(m);if(!free(i,x,4)){last=null;continue;}const r=frame(i,x),c=0x6d7681;
   for(const a of [-1,1])for(const b of [-1,1])bar(r,c,[a*2.4,0,b*2.4],[a*.45,25,b*.45],.22);for(const y of [17,21,25])block(r,c,y===21?13:10,.35,.35,0,y,0);
   const p=new V().setFromMatrixPosition(r),now=[-5,5].map(a=>new V(a,17,0).applyMatrix4(r)).concat([-6.4,6.4].map(a=>new V(a,21,0).applyMatrix4(r)));
   if(last)now.forEach((q,w)=>{const a=last[w],id=new M(),h=a.clone().add(q).multiplyScalar(.5);h.y-=2.6;bar(id,0x2b313a,a.toArray(),h.toArray(),.09);bar(id,0x2b313a,h.toArray(),q.toArray(),.09);});last=now;}
 }
 function pumpjack(i,x,j){
  if(!free(i,x,6))return;const r=frame(i,x);block(r,0x5b5650,9,.5,3,0,.25,0);for(const a of [-1,1])bar(r,0xb8452c,[a*1.6,0,0],[0,5.6,0],.34);block(r,0x34383f,1.8,1.8,1.6,3.6,1.3,0);
  const g=new T.Group(),beam=new T.Group();g.applyMatrix4(r);beam.position.y=5.8;g.add(beam);scene.add(g);const mat=new T.MeshLambertMaterial({color:0xd9a02b});
  for(const [w,h,d,px,py] of [[8.6,.7,.6,0,0],[1.1,2.6,.8,-4.5,-.5],[1.6,1.4,.9,3.6,-.2]]){const q=new T.Mesh(new T.BoxGeometry(w,h,d),mat);q.position.set(px,py,0);beam.add(q);}movers.push(t=>{beam.rotation.z=.28*Math.sin(t*1.3+j);});
 }
 function solar(at,m0,m1,s){
  for(let m=m0;m<m1;m+=9){const i=at(m);for(const x of [28,37,46]){if(!free(i,s*x,5))continue;const r=frame(i,s*x);block(r,0x4b525a,.25,1.6,.25,0,.8,0);const q=r.clone().multiply(new M().makeTranslation(0,2,0)).multiply(new M().makeRotationZ(.5*s));block(q,0x18315f,7.4,.14,7.6,0,0,0);block(q,0x4f86c9,7.2,.03,.12,0,.09,0,true);block(q,0x4f86c9,.12,.03,7.4,0,.09,0,true);}}
 }
 // a freight train that follows the road along its own track
 function train(at,m0,m1,x){
  const ok=[];for(let m=m0;m<=m1;m+=4){const i=at(m);ok.push(free(i,x,3));}
  if(ok.filter(Boolean).length<ok.length*.93)return;
  for(let m=m0;m<=m1;m+=4){const r=frame(at(m),x);block(r,0x6f655b,4.4,.35,4.3,0,.12,0);for(const a of [-1,1])block(r,0x8c8f92,.14,.16,4.3,a*.75,.42,0);for(const z of [-1.4,0,1.4])block(r,0x4b3a2e,2.8,.12,.4,0,.32,z);}
  const count=13,box=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),count*2),q=new M(),c=new T.Color();
  for(let a=0;a<count;a++){box.setColorAt(a*2,c.set(a?[0xa8402c,0x2f6b78,0xd29a3a,0x59636d][a%4]:0x1f3c66));box.setColorAt(a*2+1,c.set(a?0x2c3036:0xf0a22c));}box.frustumCulled=false;scene.add(box);
  const span=(m1-m0)-count*13.5;movers.push(t=>{const u=(t*17)%(2*span),head=u<span?u:2*span-u;for(let a=0;a<count;a++){const i=at(m0+head+a*13.4+6);const r=frame(i,x);box.setMatrixAt(a*2,q.makeScale(3.1,a?3.2:3.9,12.4).setPosition(0,a?2.7:3,0).premultiply(r));box.setMatrixAt(a*2+1,q.makeScale(2.6,.7,12.9).setPosition(0,.95,0).premultiply(r));}box.instanceMatrix.needsUpdate=true;});
 }
 function gantry(i,a,b){
  const r=frame(i);for(const s of [-1,1]){block(r,steel,.5,8.6,.5,s*13.9,4.3,0);}for(const y of [7.6,8.8])block(r,steel,28,.22,.3,0,y,0);for(let x=-13;x<13;x+=2.6)bar(r,steel,[x,7.6,0],[x+2.6,8.8,0],.12);
  plaque(r,a,'#006b4a','#f2f7dd',5.6,8.3,-.35,10,3.4);plaque(r,b,'#006b4a','#f2f7dd',-5.6,8.3,-.35,10,3.4);
 }
 function highway(at,length,metro){
  const end=metro?length:length-120,go=metro?330:440,L=end-go;const p=f=>go+L*f;
  for(let m=go-30;m<go+34;m+=7)for(const s of [-1,1]){const r=frame(at(m),s*(20+rnd(m)*20));stone(r,0x8c6a52,0,0,0,7,3+rnd(m)*3,7);}
  for(let m=p(0);m<end;m+=metro?70:88){const j=Math.round(m);mesa(at(m),j%2?1:-1,120+rnd(j)*110,j,true);mesa(at(m+30),j%2?-1:1,150+rnd(j+3)*90,j+1,true);if(rnd(j*2)>.35)mesa(at(m+14),rnd(j)>.5?1:-1,34+rnd(j+5)*26,j,false);}
  for(let j=0,m=p(.02);m<p(.24);m+=58,j++){turbine(at(m),64+rnd(j)*34,j);if(j%2)turbine(at(m+20),-(70+rnd(j)*40),j+9);}
  pylons(at,p(.02),p(.62),-46);
  canyon(at,p(.27),p(.27)+(metro?120:330));
  if(!metro){solar(at,p(.42),p(.52),1);train(at,p(.5),p(.93),-31);for(const [f,x] of [[.44,-26],[.47,-33],[.56,30],[.6,38],[.63,28]])pumpjack(at(p(f)),x,f*50);
   gantry(at(p(.24)),'101   SOUTH|DESERT PASS','LAST GAS|1 MILE');gantry(at(p(.66)),'SAN ARDO|2 MILES','EXIT 12|SALT FLATS');
   const f=at(p(.72));if(free(f,33,14)){const r=frame(f);block(r,0x57504a,34,.12,46,s1*34,.08,0);models.push({name:'diner',i:f,x:36,z:-14,s:1,scale:1.15},{name:'gas2',i:f,x:33,z:10,s:1,scale:1});block(r,steel,.7,20,.7,19,10,-20);plaque(r,'LAST|CHANCE|GAS','#c2261d','#ffe9b0',19,18,-20.6,7,8);hit(f,35,9,20);}
   const g=at(p(.82));if(free(g,-33,16)){models.push({name:'motel',i:g,x:-32,z:0,s:-1,scale:1.1});hit(g,-32,8,17);const r=frame(g);plaque(r,'MOTEL|VACANCY','#1a2247','#ff7fb6',-19,9,-18,6,5);block(r,steel,.4,9,.4,-19,4.5,-17.7);}
  }
 }
 const s1=1;

 // ---------- old town ----------
 function vine(r,s,x,z,h,j){ // bougainvillea spilling from a balcony: many small leaves instead of a few boulders
  for(let q=0;q<(mobile?14:46);q++){const u=rnd(q*3+j),v=rnd(q*7+j),w=1-u*.6;stone(r,[0xd8256f,0xf0468f,0xb81d5c,0xff7a9e,0x3f7a45][Math.floor(rnd(q+j*5)*5)],x-s*(.12+.25*rnd(q+2)),h-u*4.6,z+(v-.5)*5.2*w,.12,.17+.17*rnd(q),.2+.17*v);}
 }
 function stall(r,s,z,j){
  const c=[0xc8372d,0x2a7f86,0xe0a02d][j%3],x=s*14.3;for(const a of [-1,1])for(const b of [-1,1])block(r,0x6d4b32,.12,2.5,.12,x+a*1.1,1.6,z+b*1.5);
  for(let q=0;q<5;q++)block(r,q%2?0xf6ead2:c,2.7,.14,.68,x,2.95,z-1.36+q*.68);block(r,0x8a5c3a,2,.9,2.8,x,.85,z);for(let q=0;q<8;q++)stone(r,[0xe5532d,0xf2b134,0x5f9a3c,0xb3305a][q%4],x-.6+q%2*1.1,1.45,z-1.1+Math.floor(q/2)*.72,.3,.24,.28);
 }
 function oldtown(at,length,lead,mission){
  const tint=['mission','missionOchre','missionRose','missionSky'];
  let j=0;for(let m=-lead;m<length-lead-10;m+=25,j++)for(const s of [-1,1]){
   if(s<0&&m===50)continue;const i=at(m),q=j+(s>0?0:2),r=frame(i);
   mission(i,j+64,s,tint[(q*3+(j>>2))%4],(jj,h)=>{vine(r,s,s*16.9,-6+4*rnd(j),h*.62,j+s*9);if(j%2)vine(r,s,s*16.9,7,h*.45,j+s*4);});
   const p=trackPoint(i,-s*14.3);if(j%3===1&&roadsDist(p.x,p.z)>16)for(const z of [-4,0,4])stall(r,s,z,j+z);
  }
 }

 // ---------- hills and coast ----------
 function stonePine(r,x,z,h,y=0){block(r,0x7a5540,.45,h,.45,x,y+h/2,z);for(let q=0;q<5;q++)stone(r,q%2?0x35603c:0x477848,x+Math.cos(q*1.26)*h*.2,y+h+.3+rnd(q)*.7,z+Math.sin(q*1.26)*h*.2,h*.24,h*.1,h*.24);}
 function cypress(r,x,z,h,y=0){block(r,0x5b4232,.3,1,.3,x,y+.5,z);block(r,0x274a34,h*.13,h,h*.13,x,y+h*.55,z,false,'cone');block(r,0x34603f,h*.11,h*.55,h*.11,x+.1,y+h*.36,z,false,'cone');}
 function terraces(i,s,j){
  const X=s*27;if(!free(i,X,10))return;const r=frame(i);
  for(let l=0;l<4;l++){const x=s*(19+l*6),h=1.6+l*2.3;block(r,l%2?0xb39a78:0xa1886a,6.4,h,24,x+s*.2,h/2,0);block(r,0x5f7d3c,6,.2,23.6,x+s*.2,h+.1,0);
   for(let z=-10.5;z<=10.5;z+=mobile?3:1.75)for(const a of [-1.6,.9]){block(r,0x6b4a33,.12,1.2,.12,x+a,h+.7,z);stone(r,(z+l)%3?0x4a7a35:0x69953f,x+a,h+1.3,z,.55,.62,.8);}}
  cypress(r,s*43,-9,10,9);cypress(r,s*43,8,12,9);
 }
 function modern(i,s,j){
  const x=s*27;if(!free(i,x,12))return;const r=frame(i),b=3.2;
  block(r,0x9c8468,18,b,25,x,b/2,0);for(let q=0;q<14;q++)stone(r,q%2?0x8a735a:0xb39a7c,x-s*9.1,.6+rnd(q)*2.2,-11.5+q*1.75,.4,.75,1.05);
  block(r,0xf4efe6,12,4,15,x+s*2,b+2,-3);face(local(r,0,b,0),skins.glasshouse(),14,3.6,x-s*4.06,-3,-s*pi/2);face(local(r,0,b,0),skins.glasshouse(),11,3.6,x+s*2,-10.56,pi);
  block(r,0xe5ddd0,15,.5,18,x+s*.8,b+4.2,-3);block(r,0xf4efe6,8,3.2,9,x+s*3,b+6,-1);face(local(r,0,b+4.5,0),skins.glasshouse(),8.4,2.8,x-s*1.06,-1,-s*pi/2);block(r,0xe5ddd0,10,.4,11,x+s*2.6,b+7.8,-1);
  block(r,0x3fc6e8,5,.12,7.6,x-s*4.6,b+.1,8.4,true);block(r,0xf6f1e8,5.8,.16,8.4,x-s*4.6,b+.02,8.4);cypress(r,x+s*7,10.5,11,b);stonePine(r,x-s*7.4,-11.6,6.5,b);
  for(const z of [5,8.4,11.8])block(r,0xffe0a0,.3,.3,.3,x-s*8.4,b+.5,z,true);
 }
 function grove(i,s,j,coast){
  if(!free(i,s*28,9))return;const r=frame(i);
  for(let q=0;q<3;q++)stone(r,[0x8f9a4a,0x7a8b43,0xa9a052][q],s*(24+q*9),-.4,-5+q*5,12,3.4+q*1.7,14);
  for(let q=0;q<5;q++)stonePine(r,s*(20+rnd(j+q)*20),-10+q*5,7+rnd(q+j*2)*5,2+q*.5);
  for(let q=0;q<16;q++)stone(r,[0xf5c13c,0xe8597a,0xfff0c9,0xb07ae0][q%4],s*(17.6+rnd(q+j)*4),.5+rnd(q)*.4,-11+q*1.45,.42,.36,.42);
  if(coast)for(let q=0;q<4;q++){const x=s*(18+q*1.7),z=-8+q*5;for(let a=0;a<7;a++)bar(r,0x7fa08a,[x,.3,z],[x+Math.cos(a*.9)*1.3,1.5,z+Math.sin(a*.9)*1.3],.16);}
 }
 function fall(i,s){
  const X=s*30;if(!free(i,X,14))return;const r=frame(i);for(let q=0;q<8;q++)stone(r,q%2?0x8a5646:0x9d6a50,s*(27+rnd(q)*9),9+rnd(q*3)*6,-13+q*3.7,8,15+rnd(q)*6,6);
  const map=canvasTex(64,256,(c,w,h)=>{c.fillStyle='#bfeaf5';c.fillRect(0,0,w,h);for(let q=0;q<150;q++){c.fillStyle=q%3?'#ffffffb0':'#7cc4dcb0';c.fillRect(rnd(q)*w,rnd(q+9)*h,1+rnd(q+3)*3,12+rnd(q+1)*50);}const e=c.createLinearGradient(0,0,w,0);for(const [t,a] of [[0,1],[.16,.75],[.30,0],[.72,0],[.86,.7],[1,1]])e.addColorStop(t,`rgba(0,0,0,${a})`);c.globalCompositeOperation='destination-out';c.fillStyle=e;c.fillRect(0,0,w,h);for(let q=0;q<26;q++){const x=q%2?rnd(q)*w*.3:w*(1-rnd(q)*.3);c.fillStyle='#000';c.fillRect(x,rnd(q+4)*h,2+rnd(q)*4,20+rnd(q+2)*60);}},true);
  const back=map.clone();back.repeat.set(1,.7);const layers=[[map,9,20.4,.95,.55],[back,6.4,19.9,.7,.86]];
  for(const [tex,w,x,o] of layers){const m=new T.Mesh(new T.PlaneGeometry(w,21).rotateY(-s*pi/2).translate(s*x,10,0),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:o,depthWrite:false,toneMapped:false}));m.material.userData.outlineParameters={visible:false};m.applyMatrix4(r);scene.add(m);}
  const mistMap=canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffffffb0');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,64,64);}),mist=[];
  for(let q=0;q<5;q++){const m=new T.Sprite(new T.SpriteMaterial({map:mistMap,transparent:true,depthWrite:false,opacity:.5}));m.position.set(s*19,1,-4+q*2).applyMatrix4(r);m.userData.y=m.position.y;scene.add(m);mist.push(m);}
  movers.push(t=>{for(const [tex,,,,v] of layers)tex.offset.y=t*v;mist.forEach((m,q)=>{const u=(t*.4+q*.21)%1;m.position.y=m.userData.y+u*3.4;m.scale.setScalar(3+u*5);m.material.opacity=.55*(1-u)*Math.min(1,u*5);});});
  drum(r,0x74cbe4,5.5,.2,s*19.6,.16,0,true);for(let q=0;q<7;q++)stone(r,0x6d6a66,s*(18+rnd(q)*5),.4,-6+q*2,1.3,1,1.3);
 }
 function hills(at,length,lead,ridge,id){
  const coast=id==='spillway';let j=0;
  for(let m=-lead;m<length-lead-10;m+=25,j++){const i=at(m);if(id==='hills'&&Math.abs(m-86)<=38)continue;
   const q=j%7;ridge(i,j+64,id,q===0||q===3||q===4);
   if(q===1||q===5)(coast&&q===5?grove:terraces)(i,-1,j,coast);else if(q===2)modern(i,-1,j);else if(q===6)grove(i,-1,j,coast);
  }
  if(!coast)for(const f of [.31,.74])for(const o of [0,40,-40,80]){const i=at(length*f+o);if(free(i,-30,14)&&straight(i,20,.2)){fall(i,-1);break;}}
 }

 // ---------- beaches: sand, parasols, lifeguard huts, foam ----------
 function beach(at,length,lead,s,j0=0){
  let j=j0;for(let m=-lead;m<length-lead;m+=6.5,j++){const i=at(m),x=s*(19+rnd(j)*11);if(!free(i,x,1.5))continue;const r=frame(i,x);
   if(j%2===0){const c=[0xe8453c,0x1f9fb4,0xf2b22e,0xf06aa0][j/2%4];block(r,0xf3efe4,.09,2.5,.09,0,1.25,0);block(r,c,1.55,.62,1.55,0,2.55,0,false,'cone');block(r,0xf8f2e2,1.05,.44,1.05,0,2.78,0,false,'cone');block(r,[0xfaf3e0,0x4bb6c9,0xf28f3b][j%3],.9,.07,2,1.5,.13,.3);}
   if(j%17===5){const q=frame(i,s*24);for(const a of [-1,1])for(const b of [-1,1])bar(q,0xe9e2d2,[a*1.8,0,b*1.8],[a*1.3,2.6,b*1.3],.18);block(q,[0x39b7c4,0xf06a86,0xf4c542][j%3],3.4,2.3,3.4,0,3.9,0);block(q,0xfaf6ea,4.4,.22,4.6,0,2.65,0);block(q,0xfaf6ea,4.2,.3,4.2,0,5.2,0);block(q,0x23384d,.1,1,1.8,-s*1.72,4.1,0);block(q,0xe8453c,.05,.7,1.1,0,6.6,.6);block(q,0xf3efe4,.07,2,.07,0,6.2,0);}
   if(j%23===11){for(const z of [-3.6,3.6])block(r,0xf3efe4,.1,2.4,.1,0,1.2,z);block(r,0xf3efe4,.05,.9,7.2,0,1.9,0);}
  }
 }
 function strip(s,ids,zone){ // sand and a breathing line of foam along the water
  const sandP=[],sandUV=[],sandI=[],foamP=[],foamUV=[],foamI=[];
  for(let i=0;i<n;i+=3){if(!ids.includes(zone(i)))continue;const j=Math.min(n,i+3),q=trackPoint((i+j)/2,-s*15);if(roadsDist(q.x,q.z)<14)continue;
   for(const [P,U,I,a,b,y] of [[sandP,sandUV,sandI,15.6,34,.03],[foamP,foamUV,foamI,31.5,38,.045]]){const v=P.length/3;for(const t of [i,j])for(const d of [a,b]){const p=trackPoint(t,-s*d);P.push(p.x,y,p.z);U.push((d-a)/(b-a),t*seg/18);}I.push(v,v+1,v+2,v+2,v+1,v+3);}}
  const mk=(P,U,I,mat)=>{if(!I.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const m=new T.Mesh(g,mat);scene.add(m);return m;};
  const sm=canvasTex(128,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#e9cf9d');g.addColorStop(.8,'#dfbf88');g.addColorStop(1,'#a9875c');c.fillStyle=g;c.fillRect(0,0,w,h);for(let q=0;q<700;q++){c.fillStyle=q%2?'#00000012':'#ffffff1c';c.fillRect(rnd(q)*w,rnd(q+5)*h,1+rnd(q)*4,1);}},true);
  mk(sandP,sandUV,sandI,new T.MeshLambertMaterial({map:sm,side:T.DoubleSide}));
  const fm=canvasTex(128,256,(c,w,h)=>{c.clearRect(0,0,w,h);for(let y=0;y<h;y+=2){const a=w*(.42+.16*Math.sin(y*2*pi/h*3)+.07*Math.sin(y*2*pi/h*11));const g=c.createLinearGradient(a-26,0,a+30,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.35,'#ffffffe8');g.addColorStop(.6,'#ffffff66');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(a-26,y,56,2);}},true);
  const mat=new T.MeshBasicMaterial({map:fm,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});if(mk(foamP,foamUV,foamI,mat))movers.push(t=>{fm.offset.x=.07*Math.sin(t*.8);fm.offset.y=t*.006;mat.opacity=.55+.25*Math.sin(t*.8+1);});
 }
 function pier(at,length,lead){
  let j=0;for(let m=210-lead;m<length-lead-20;m+=64,j++){const i=at(m);if(!free(i,30,11))continue;const r=frame(i);
   block(r,0x8a5a3c,17,.5,20,24.5,.55,0);for(let z=-9;z<=9;z+=2.2)block(r,0x6f4630,17.1,.06,.1,24.5,.83,z);for(const a of [17,24,32])for(const z of [-9,9])drum(r,0x4b3326,.4,3,a,-.8,z);
   for(const [x,z] of [[22,-5],[27,4]]){const c=[rose,cyan,amber,0x9a6bff][(j+(z>0))%4];block(r,0xf6e9d2,4.4,2.4,4.4,x,2,z);for(let q=0;q<4;q++)block(r,q%2?0xfff4dd:c,4.7,.5,.62,x,3.1,z-1.7+q*1.15);cone(r,c,3.6,2.6,x,4.7,z);block(r,ivory,.4,.4,.4,x,6.3,z,true);for(let q=-2;q<=2;q++)block(r,q%2?c:ivory,.2,.2,.2,x-2.4,2.95,z+q*.9,true);}
   for(let z=-9;z<=9;z+=3){block(r,0xf0dcb8,.12,1.1,.12,33,1.35,z);block(r,j%2?rose:cyan,.22,.22,.22,33,2.05,z,true);}
   if(free(i,44,7)){block(r,0xf2f0ea,3.4,1.3,9,43,.6,2);block(r,0x24476b,3.5,.35,9.1,43,.35,2);block(r,0xe6e1d6,2.2,1.6,3.4,43,1.9,1);block(r,ivory,2.25,.45,.1,43,2.2,-.75,true);}
  }
 }

 // ---------- corners: neon arrows on the outside, kerbs on the inside, braking boards, rubber ----------
 function corners(zone,night){
  const w=Math.round(12/seg),k=i=>turn(i-w,2*w)/(2*w*seg),list=[];let cur=null;
  for(let i=0;i<n;i++){const v=k(i);if(Math.abs(v)>1/72){if(!cur||Math.sign(v)!==cur.s){if(cur)list.push(cur);cur={s:Math.sign(v),a:i,b:i,sum:0,r:1e9};}cur.b=i;cur.sum+=Math.abs(v)*seg;cur.r=Math.min(cur.r,1/Math.abs(v));}else if(cur&&i-cur.b>w){list.push(cur);cur=null;}}
  if(cur)list.push(cur);
  const sharp=list.filter(c=>c.sum>.62);
  for(const c of sharp){
   const o=-c.s,id=zone(c.a),col=night||['downtown','pier','vista','port'].includes(id)?(o>0?cyan:rose):amber; // heading grows to the left (+X), so the outside is the other side
   for(let i=c.a+Math.round(6/seg);i<=c.b+Math.round(8/seg);i+=Math.max(2,Math.round(9/seg))){const p=trackPoint(i,-o*13.4);if(roadsDist(p.x,p.z)<15||!clearOf(p))continue;
    const r=frame(i,o*13.5).multiply(new M().makeRotationY(o*.5));block(r,0x10151f,2.5,1.5,.16,0,1.75,0);for(const a of [-.9,.9])block(r,0x39424e,.13,1.4,.13,a,.7,.05);
    for(const u of [-.55,.35])for(const a of [-1,1])bar(r,col,[u-o*-.38,1.75+a*.5,-.12],[u+o*-.38,1.75,-.12],.2,true,.08);}
   for(let i=c.a-Math.round(4/seg);i<=c.b+Math.round(4/seg);i++){const p=trackPoint(i,c.s*10.4);void p;const q=Math.floor(i*seg/2.4);if(Math.floor((i-1)*seg/2.4)===q)continue;block(frame(i,c.s*10.35),q%2?0xe9e4da:0xc92f2a,1.15,.05,2.45,0,.055,0);}
   if(c.sum>1){for(const [d,t] of [[60,'50'],[110,'100'],[160,'150']]){const i=c.a-Math.round(d/seg);if(!straight(i,14,.16))continue;const p=trackPoint(i,-o*13.3);if(roadsDist(p.x,p.z)<15||!clearOf(p))continue;const r=frame(i,o*13.3);block(r,0x39424e,.12,2.6,.12,0,1.3,.08);plaque(r,t,'#f4f2ec','#14181f',0,2.6,-.02,1.7,1.15);}
    for(const a of [-1,1])for(let q=0;q<7;q++){const i=c.a-Math.round((64-q*8)/seg);block(frame(i,-o*2.4+a*.82+Math.sin(c.a)*1.2),0xffffff,.27,.004,8.4,0,.041,0,'mark');}}
  }
  return sharp.length;
 }
 return {models,downtown,port,highway,oldtown,hills,beach,strip,pier,corners};
}
