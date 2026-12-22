// Driver Experience • vector instruments in a common 400 × 220 viewport.
const tau=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ivory='#fff6e4',aqua='#46ebff',amber='#ffba57',ink='#0b101a',red='#ff4934';
export const layouts=['Underground','Digital','Classic'];
export const colors=['#ff782b','#56e7fd','#ffd468','#bca6ff','#fb698a'];
export const signatures=['','#ffce73','#e96732','#9bbfcb','#ddae66','#55ffbe','#dddaff','#e881fe','#88edff','#ff629b','#ff4b30'];
export function factory(id){
 if(['muscle','pickup','stripe','bronzefast','gangvan','dragtruck','senator','wedge80'].includes(id))return 2;
 if(['hyper','steelgt','timeattack','doc','exotic','jade','gt2k','graphite','neon','rally'].includes(id))return 1;
 return 0;
}
export function styleFor(id,custom){
 const badge=custom?.badge||0;
 return {type:badge?[0,0,1,2,2,0,1,0,1,1,2][badge]:custom?.type??factory(id),tint:signatures[badge]||colors[custom?.color??0],badge};
}
export function instrument(canvas,{speed=0,rpm=1,gear=1,nitro=0,boost=false,type=0,tint=colors[0],mph=false,zone=null,hot=false,badge=0,needle=0}){
 const c=canvas.getContext('2d'),digits=Math.round(Math.abs(speed)*(mph?2.236936:3.6)),unit=mph?'MPH':'KM/H',rpmPct=clamp(rpm/9);
 const key=[digits,Math.round(rpm*85),gear,Math.round(nitro),boost,type,tint,mph,zone?.[0],hot,badge,needle].join('/');
 if(canvas._last===key)return;
 canvas._last=key;
 c.setTransform(canvas.width/400,0,0,canvas.height/220,0,0);c.clearRect(0,0,400,220);
 const write=(v,x,y,size,color=ivory,align='center',max=400,italic=true)=>{
  c.font=(italic?'italic ':'')+'900 '+Math.round(size*(size>40?.84:.95))+'px "OWE Display","Arial Black",sans-serif';c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;c.fillText(v,x,y,max)
 };
 const line=(x,y,u,v,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
 const arc=(x,y,r,a,b,col,w)=>{c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()};
 const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()};
 function plate(pts,fill,edge='#b1bfd975',width=2){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
  if(width){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
 }
 const face=c.createLinearGradient(0,55,14,208);face.addColorStop(0,'#202836f8');face.addColorStop(.55,'#0a0f18f8');face.addColorStop(1,'#141822f5');
 const chrome=c.createLinearGradient(0,18,0,205);
 ['#37353b','#f7eada','#867779','#272734','#fff3d5','#615655'].forEach((v,i)=>chrome.addColorStop(i/5,v));
 function pointer(x,y,r,a,col){
  const tip=needle===1?aqua:needle===2?ivory:col;
  c.save();c.translate(x,y);c.rotate(a);c.shadowColor=tip;c.shadowBlur=9;
  if(needle===2)plate([[r-15,-6],[r,0],[r-15,6]],tip,null,0);
  else if(needle===1)line(-5,0,r,0,tip,4);
  else plate([[-10,-3],[r,0],[-10,3]],tip,null,0);c.restore();
  dot(x,y,8,'#02040a');dot(x,y,5,'#525967');dot(x,y,3,ink)
 }
 function meter(x,y,r,a,b,val,steps,step,classic=false,tach=true){
  const angle=p=>a+(b-a)*p;
  const ticks=steps*5;
  arc(x,y,r,a,b,'#505c6c',2);
  if(tach)arc(x,y,r-4,angle(.78),b,red,6);
  arc(x,y,r+4,a,angle(val),classic?amber:tint,4);
  for(let i=0;i<=ticks;i++){
    const A=angle(i/ticks),cos=Math.cos(A),sin=Math.sin(A),major=i%5===0;
    const col=tach&&i/ticks>.77?'#ff6043':classic?'#ffda90':ivory,rr=r-(major?13:6);
    line(x+cos*r,y+sin*r,x+cos*rr,y+sin*rr,col,major?3:1.35);
    if(major)write(i*step/5,x+cos*(r-25),y+sin*(r-25),classic?14:18,col)
  }
  if(zone&&tach)arc(x,y,r-5,angle((1+zone[0]*7.4)/9),angle((1+zone[1]*7.4)/9),hot?'#f6ffdd':'#50f991',10);
  pointer(x,y,r-6,angle(val),classic?'#ff622a':tint)
 }
 function cells(x,y,w,h,p,count,col,rev=false){
  const dx=w/count;
  for(let i=0;i<count;i++){
   const a=x+dx*i,on=i+.5<=p*count,f=(i+.5)/count;
   let color=rev&&f>.78?red:col;
   if(rev&&zone&&f>(1+zone[0]*7.4)/9&&f<=(1+zone[1]*7.4)/9)color=hot?ivory:'#5aff90';
   plate([[a,y+h],[a+5,y],[a+dx+2,y],[a+dx-3,y+h]],on?color:color+(rev&&zone&&color!==red&&color!==col?'a0':'36'),null,0)
  }
 }
 const nit=boost?'#dcffff':aqua,n=clamp(nitro/100),brand=badge?'#'+badge+'  /  BLACKLIST':'OWEDRIVE';
 if(type===0){
  plate([[5,173],[20,85],[52,39],[107,18],[218,25],[242,45],[332,45],[388,96],[395,150],[362,207],[51,207]],face,'#77828f');
  for(let i=0;i<27;i++)line(176+i*6,54,136+i*6,182,'#ffffff09',2);
  dot(113,121,104,chrome);dot(113,121,100,ink);
  meter(113,121,91,Math.PI*.79,Math.PI*1.88,rpmPct,9,1);
  write('×1000',98,146,12,'#c3cbd4');
  plate([[128,181],[165,86],[343,86],[373,119],[363,172],[344,192],[149,192]],'#090d15ed','#535760',1.3);
  write(digits,253,135,98,'white','center',181);
  write(unit,347,177,16,'#d6ddea','right');
  for(let i=0;i<12;i++){
    const a=-1.48+i*.105;arc(270,150,102,a,a+.083,i+.5<=12*n?nit:'#2b4b5c',14)
  }
  write('N₂O',244,55,18,nit);write(Math.round(n*100),376,146,18,nit);
  plate([[58,182],[76,159],[173,159],[151,204],[46,204]],'#101723','#636f7d');
  write('GEAR',91,185,14);write(gear,139,185,42,tint);
  write(brand,270,192,13,tint);
 }else if(type===1){
  plate([[8,169],[27,60],[54,38],[357,38],[393,66],[375,184],[349,208],[34,208]],face,'#909ca5',2.5);
  write('RPM × 1000',53,56,13,tint,'left');write(brand,348,56,14,ivory,'right');
  cells(37,69,325,20,rpmPct,27,tint,true);
  if(needle)dot(37+325*rpmPct,68,5,needle===1?aqua:ivory);
  for(let i=0;i<10;i++)write(i,37+i*36,101,13,i<8?ivory:red);
  write(digits,123,143,80,'#fff','center',175);write(unit,237,154,19,tint);
  plate([[273,172],[284,113],[356,113],[346,172]],'#080d16',tint);
  write(gear,314,146,54,tint);
  write('N₂O',62,188,17,nit);cells(91,182,252,11,n,15,nit)
 }else{
  plate([[65,65],[332,65],[330,177],[66,177]],face,chrome,5);
  for(const x of [98,302]){
   dot(x,121,94,chrome);dot(x,121,88,'#100f11');arc(x,121,85,0,tau,'#674124',3);
   const bg=c.createRadialGradient(x,120,19,x,120,84);bg.addColorStop(0,'#121116');bg.addColorStop(1,'#39241c');dot(x,121,83,bg);
   const tach=x===302;meter(x,121,77,2.32,7.11,tach?rpmPct:clamp(digits/(mph?240:360)),tach?9:6,tach?1:mph?40:60,true,tach);
   write(tach?'RPM × 1000':unit,x,154,13,amber);
  }
  write(gear,200,99,38,tint);
  if(badge)write('#'+badge,200,130,14,tint);
  plate([[146,145],[253,145],[246,191],[153,191]],'#ffb34f',chrome,3);write(digits,200,170,39,'#2b1917');
  cells(148,200,100,7,n,9,nit);
 }
}

// Sample street centre lines once. Recompute the shortest-path tree only on waypoint changes.
export function routing(points,roads){
 const nodes=[],links=[],ids=new Map(),stride=8,dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
 const add=p=>{nodes.push(p);links.push([]);return nodes.length-1};
 const join=(i,j)=>{const len=dist(nodes[i],nodes[j]);links[i].push([j,len]);links[j].push([i,len])};
 points.forEach((p,i)=>{if(!(i%stride)){const j=add(p);ids.set(i,j);if(j)join(j-1,j)}});join(nodes.length-1,0);
 const anchor=i=>ids.get(Math.round(i/stride)*stride%points.length);
 for(const r of roads){
  let from=anchor(r.i),to=anchor(r.j);
  if(from==null||to==null)continue;
  for(let t=14;t<r.len-7;t+=14){const i=add({x:r.ax+r.dx*t,z:r.az+r.dz*t});join(from,i);from=i}
  if(!r.outer)join(from,to)
 }
 function closest(p){
  let best=Infinity,id=0;
  nodes.forEach((q,i)=>{const d=(p.x-q.x)**2+(p.z-q.z)**2;if(d<best){best=d;id=i}});
  return id;
 }
 let destination=null,next=[];
 return (pos,target)=>{
  if(!target)return [];
  if(target!==destination){
   destination=target;const goal=closest(target),cost=nodes.map(()=>Infinity),open=new Set([goal]);
   cost[goal]=0;next=[];
   while(open.size){
    let v;for(const i of open)if(v==null||cost[i]<cost[v])v=i;
    open.delete(v);
    for(const [i,delta] of links[v])if(cost[i]>cost[v]+delta){cost[i]=cost[v]+delta;next[i]=v;open.add(i)}
   }
  }
  let i=closest(pos),path=[];
  while(i!=null&&path.length<nodes.length){path.push(nodes[i]);i=next[i]}
  path.push(target);return path;
 };
}
export function createRadar(canvas,P,roads){
 const c=canvas.getContext('2d'),N=P.length;
 let heading=0,zoom=.5,last=0;
 return ({player:p,field,cops,traffic,free,events,stash,finish,route,opts,heat})=>{
  const now=performance.now(),dt=(now-last)/1000;
  if(dt<.034)return;last=now;
  const damp=dt>.35?1:1-Math.exp(-dt*8);
  const target=opts.north?0:p.h;
  heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*damp;
  zoom+=((free?.46:.65)/(1+Math.abs(p.speed)/58)-zoom)*damp;
  const a=Math.cos(heading),b=Math.sin(heading);
  const xy=q=>[100+zoom*((p.x-q.x)*a+(q.z-p.z)*b),120-zoom*((q.z-p.z)*a+(q.x-p.x)*b)];
  c.setTransform(1.6,0,0,1.6,0,0);c.clearRect(0,0,200,200);c.save();c.beginPath();c.arc(100,100,98,0,tau);c.clip();
  c.fillStyle='#0b1221de';c.fillRect(0,0,200,200);
  c.lineCap=c.lineJoin='round';
  function stroke(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  for(let k=1;k<5;k++){c.beginPath();c.arc(100,120,k*39,0,tau);stroke('#50648149',1)}
  const trail=(pts,step=1)=>{c.beginPath();for(let i=0;i<pts.length;i+=step)c.lineTo(...xy(pts[i]))};
  if(!opts.mmTrack){
   c.beginPath();for(const r of roads){c.moveTo(...xy({x:r.ax,z:r.az}));c.lineTo(...xy({x:r.ax+r.dx*r.len,z:r.az+r.dz*r.len}))}
   stroke('#657994',4)
  }
  trail(P,4);c.closePath();stroke('#050710',11);stroke('#6f8097',6);
  if(!free){
   c.beginPath();const span=Math.min(N,(finish-p.idx+N)%N||N);
   for(let k=0;k<=span;k+=3)c.lineTo(...xy(P[(p.idx+k)%N]));
   stroke('#ff782b',6);
   const [x,y]=xy(P[finish]);for(let j=0;j<2;j++)for(let i=0;i<4;i++){c.fillStyle=(j+i)%2?'white':'black';c.fillRect(x+i*5-10,y+j*5-5,5,5)}
  }else if(route.length){trail(route);stroke('#5cf9c1',5)}
  const dot=(q,col,r,str='')=>{
    const [x,y]=xy(q);if(Math.hypot(x-100,y-100)>104)return;
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();stroke('#101729',1.9);
    if(str){c.fillStyle=ink;c.font='850 14px "OWE Display",Arial';c.textAlign='center';c.fillText(str,x,y+4)}
  };
  const arrow=(q,col,size)=>{
   c.save();c.translate(...xy(q));c.rotate(heading-q.h);c.scale(size,size);c.beginPath();
   c.moveTo(0,-13);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);c.closePath();c.fillStyle=col;c.fill();stroke('#07101e',2);c.restore()
  };
  if(!opts.mmTrack)for(const t of traffic)dot(t.car.g.position,'#afb7ca',3);
  if(free){
    for(const o of stash)dot(o,amber,7,'$');
    for(const e of events)if(e.g.visible)dot(e,e.kind==='garage'?'#8bf6b6':'#ffe5af',8,({race:'◆',exit:'→',boss:'#',garage:'G'})[e.kind]||'•');
    if(route.length)dot(route.at(-1),'#66ffaa',8,'+')
  }
  for(const o of cops)if(o.mode!=='off')dot(o,Math.floor(now/180)%2?'#ff3853':'#4e86ff',6);
  for(const r of field)if(!r.out)arrow(r,'#ffdc6c',.84);
  arrow(p,aqua,1.15);
  c.restore();c.beginPath();c.arc(100,100,98,0,tau);stroke(heat?'#fe364c':'#ffffff61',2);
  c.fillStyle=ivory;c.font='850 15px "OWE Display",Arial';c.textAlign='center';c.fillText('N',100+89*Math.sin(heading),104-89*Math.cos(heading))
 }
}
