import * as T from 'three';

// Landmarks use the same instancing/geometry buckets as regular city blocks.
// Coordinates in each frame are lateral, up and down the road, in metres.
export function streetscape({scene,trackPoint,headingAt,TRS,put,canvasTex,COLL,roadsDist,distLoop,zone,n,seg,metro,regions,atlas,signals,mobile}){
 const frame=(i,x=0)=>{const p=trackPoint(i,-x);return TRS(p.x,0,p.z,headingAt(i))};
 const color=(c,lit)=>lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.74});
 const paint=(r,c,g,lit=false)=>put('sa-'+c+'-'+lit,()=>color(c,lit),g,r);
 const box=(r,c,w,h,d,x,y,z,lit=false)=>paint(r,c,new T.BoxGeometry(w,h,d).translate(x,y,z),lit);
 const rod=(r,c,a,b,t,lit=false)=>{
  const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v);
  const g=new T.CylinderGeometry(t,t,d.length,6);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));
  paint(r,c,g.translate(...v.addScaledVector(d,.5).toArray()),lit);
 };
 const honey=0xffbd68,pink=0xff4379,cream=0xffebbd,slate=0x1e2841,steel=0x657388,terra=0xb84f36;
 const textures=['vista','plaza','office','motel'].map((key,i)=>{
   const map=new T.TextureLoader().load(atlas['sa-'+key]);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   return ()=>new T.MeshBasicMaterial({map,toneMapped:false});
 });
 function face(r,k,w,h,x,z,angle){
  put('sa-elevation'+k,textures[k],new T.PlaneGeometry(w,h).rotateY(angle).translate(x,.28+h/2,z),r);
 }
 function building(i,s,k,h=15,w=20,depth=14,offset=17){
  const x=s*(offset+depth/2),r=frame(i,x),p=trackPoint(i,-x);
  if(roadsDist(p.x,p.z)<11+w*.6||distLoop(p.x,p.z)<depth/2+13)return false;
  COLL.push([p.x,p.z,headingAt(i),depth/2,w/2]);
  box(r,k===2?slate:0xc58058,depth,h,w,0,h/2,0);
  face(r,k,w,h,-s*(depth/2+.03),0,-s*Math.PI/2);
  face(r,k===0?1:k,depth,h,0,-w/2-.03,Math.PI);
  face(r,k===0?1:k,depth,h,0,w/2+.03,0);
  box(r,slate,depth+.5,.45,w+.6,0,h+.52,0);
  box(r,k===0||k===3?pink:cream,.32,.17,w+.3,-s*(depth/2+.12),h+.25,0,true);
  if(k===0){
   for(const z of [-1,1])for(let a=0;a<3;a++)box(r,honey,.33,h*.77,.2,-s*(depth/2+.19),h*.62,z*(w/2-.35-a*.44),true);
   for(let j=0;j<3;j++)box(r,j===1?pink:cream,3.8,.14,w*.86,-s*(depth/2+1.65),4.55+j*.26,0,true);
   box(r,slate,3.7,.51,w*.85,-s*(depth/2+1.65),4.79,0);
   for(let j=-2;j<=2;j++)box(r,j%2?pink:honey,1.4,8-Math.abs(j)*2,.66,-s*depth*.46,h+1,j*1.25,true);
  }
  if(k===1){
   const cloth=[0xa73636,0x336259,0x305284,0xd7863f][Math.abs(i+(s<0?1:0))%4];
   for(let j=-1;j<=1;j++){
    const z=j*w*.31;
    box(r,cloth,2.45,.25,w*.26,-s*(depth/2+1.17),3.71,z);
    box(r,cloth,.15,.47,w*.26,-s*(depth/2+2.33),3.51,z);
    box(r,cream,.17,.06,w*.26,-s*(depth/2+2.33),3.35,z);
   }
  }
  if(k===1)for(let y=5;y<h-1;y+=4){
   box(r,0x563e4a,1.3,.18,w*.93,-s*depth*.52,y,0);
   box(r,0x392b40,.1,.12,w*.93,-s*(depth/2+.85),y+.85,0);
   for(let j=-4;j<=4;j++)box(r,0x483043,.09,.85,.09,-s*(depth/2+.85),y+.43,j*w*.11);
  }
  return true;
 }
 function towers(i){
  const r=frame(i);
  for(const s of [-1,1]){
   const x=s*34,h=s>0?83:97,p=trackPoint(i,-x);
   COLL.push([p.x,p.z,headingAt(i),13,13]);
   box(r,slate,26,h,26,x,h/2,0);
   for(let y=0;y<h-10;y+=20){
    face(new T.Matrix4().multiplyMatrices(r,new T.Matrix4().makeTranslation(0,y,0)),2,25,20,x,-13.05,Math.PI);
   }
   for(const u of [-12,-7,0,7,12]){
    box(r,0xb48c6a,1.25,h,1,x+u,h/2,-13);
    box(r,honey,.21,h-.5,.19,x+u,h/2,-13.6,true);
   }
   for(let j=0;j<5;j++){
    const w=26-4.8*j;
    box(r,0x8b6351,w,5,w,x,h+5*j+2.5,0);
    box(r,honey,w+.26,.54,w+.26,x,h+5*j,0,true);
    for(let t=-2;t<=2;t++)box(r,cream,.38,4.3,.34,x+t*w*.2,h+5*j+2.5,-w/2,true);
   }
   rod(r,honey,[x,h+25,0],[x,h+34,0],.21,true);
  }
  box(r,slate,44,5,6,0,33,0);
  for(let j=-9;j<=9;j++)box(r,honey,1.83,3.3,6.15,j*2.27,33,0,true);
  for(const y of [30.4,35.6])box(r,cream,44,.24,6.3,0,y,0,true);
 }
 function bridge(i){
  const r=frame(i);
  for(const s of [-1,1]){
   rod(r,0xd6dcec,[16*s,0,0],[0,52,0],1.32);
   rod(r,cream,[15.9*s,0,-1.3],[0,52,-1.3],.18,true);
   for(let k=1;k<10;k++){
    const a=k*6,pt=trackPoint(i-a/seg,-s*12);
    const b=pt.applyMatrix4(r.clone().invert());
    rod(r,0xffd9a5,[s*(11-k),18+k*3,0],[b.x,1,b.z],.074,true);
   }
  }
  box(r,steel,25,1.1,2.4,0,14,0);
 }
 function wheel(i){
  const r=frame(i,-48);
  for(const t of [-1,1])rod(r,cream,[t*11,0,0],[0,24,0],.62);
  for(let k=0;k<28;k++){
   const a=k*Math.PI/14,b=(k+1)*Math.PI/14,v=[21*Math.cos(a),24+21*Math.sin(a),0];
   rod(r,k%2?honey:pink,v,[21*Math.cos(b),24+21*Math.sin(b),0],.31,true);
   rod(r,cream,[0,24,0],v,.092,true);if(k%2)box(r,k%4===1?pink:0x44dcff,2.6,2.1,2.9,v[0],v[1]-.84,0,true);
  }
  box(r,0x875139,84,1.6,14,-4,.3,0);
  for(let x=-43;x<38;x+=4)box(r,honey,.3,2,.3,x,1.7,-6,true);
 }
 function port(i){
  const r=frame(i);
  for(const s of [-1,1])for(const z of [-6,6]){
   box(r,terra,1.45,24,1.5,15*s,12,z);
   box(r,honey,.22,23,.2,15*s,12,z-.8,true);
  }
  for(const z of [-6,6]){box(r,terra,63,2,2,-11,24,z);
   for(let x=-41;x<19;x+=5)rod(r,terra,[x,25,z],[x+5,29,z],.23);
   box(r,terra,63,.6,.6,-11,29,z);
  }
  for(let z=-5;z<=5;z+=5)box(r,honey,18,.16,.28,0,22.7,z,true);
  for(let j=0;j<4;j++)for(let l=0;l<3;l++){
   const rr=frame(i+(j*13-25)/seg,21);
   box(rr,[0x387d83,terra,0x47547c,honey][(j+l)%4],4,3,12,0,l*3.1+1.6,0);
   for(let z=-5;z<=5;z++)box(rr,0x353449,.16,2.9,.13,-2,l*3.1+1.6,z);
  }
  box(r,slate,20,8,84,-74,3,0);
  for(let j=-3;j<=3;j++)box(r,j%2?terra:0x317c85,16,7,11,-74,10,j*11);
  box(r,0xeae5d6,17,16,12,-74,16,28);
  box(r,honey,17.4,1,12.5,-74,21,28,true);
 }
 function observatory(i){
  const r=frame(i,-48);
  paint(r,0x975c47,new T.DodecahedronGeometry(1,1).scale(34,25,38));
  box(r,0xf0c996,29,9,35,0,25,0);
  for(let j=-4;j<=4;j++)box(r,honey,2,4,.3,j*3,25,-17.6,true);
  paint(r,0x799593,new T.SphereGeometry(12,20,9,0,Math.PI*2,0,Math.PI/2).translate(0,29,0));
  rod(r,slate,[0,34,0],[11,45,-8],1.35);
 }
 function campanile(i){
   const r=frame(i,-26);
   box(r,0xf0ae6b,9,28,9,0,14,0);
   for(let j=-1;j<=1;j++)box(r,slate,1.5,5,9.1,j*2.4,24,0);
   for(let y of [18,27,28])box(r,honey,10,.35,10,0,y,0,true);
   paint(r,terra,new T.ConeGeometry(7.4,9,4).rotateY(Math.PI/4).translate(0,32.5,0));
   paint(r,cream,new T.CircleGeometry(2.4,24).rotateY(Math.PI).translate(0,14,-4.6),true);
   box(r,slate,.22,1.9,.17,0,14.9,-4.7);box(r,slate,1.6,.25,.17,.8,14,-4.7);
 }
 const blocks=metro?regions:[zone(0)];
 for(const [j,id] of blocks.entries()){
  const start=Math.round(j*n/blocks.length),at=m=>Math.round(start+m/seg);
  if(id==='downtown'||id==='vista'){
    if(id==='vista')building(at(38),-1,0,18,24,16);
    else building(at(38),-1,2,22,21,15);
    building(at(13),1,1,13,22,15);building(at(41),1,2,23);
    if(id==='downtown')building(at(10),-1,2,28,18,17);
    else {
      // Open forecourt keeps the marquee visible on approach.
      const r=frame(at(10),-23);
      box(r,0xac7b68,15,.29,27,0,.14,0);
      for(let t=-1;t<=1;t++){
        box(r,slate,2.8,.88,4,0,.62,t*8);
        paint(r,0x296155,new T.DodecahedronGeometry(1,0).scale(1.65,1.4,2.1).translate(0,1.67,t*8));
        box(r,honey,.15,.1,4,1.41,.8,t*8,true);
      }
    }
    towers(at(108));
  }
  if(id==='railyard'){
   for(let m=4;m<=90;m+=22)for(const s of [-1,1])if(m!==48||s===1)building(at(m),s,1,11+((m+3*s+8)%7),19,13+(m%5),16+(m%4));
   campanile(at(48));
  }
  if(id==='port')port(at(27));
  if(id==='pier')wheel(at(71));
  if(id==='highway')bridge(at(82));
  if(id==='hills')observatory(at(76));
  if(id==='spillway'||id==='pier'||id==='highway'||id==='hills')building(at(34),1,3,12,25);
  if(id==='spillway'||id==='hills')for(let k=0;k<13;k++){
   const r=frame(at(61+10*k),24+k%4);paint(r,k%2?0x915242:0xbf774f,new T.DodecahedronGeometry(1,0).scale(7,10+k%5*3,8).rotateY(k).translate(0,3,0));
  }
 }

 // Reusable waterside stretches. Quays are solid for free driving.
 const waterMap=canvasTex(512,512,(ctx,w,h)=>{
  ctx.fillStyle='#205782';ctx.fillRect(0,0,w,h);
  for(let j=0;j<4600;j++){
   const y=j*29.25%h,x=(Math.sin(j*17)*.5+.5)*w;
   ctx.fillStyle=j%9?'rgba(113,203,227,.26)':'rgba(255,201,133,.61)';
   ctx.fillRect(x,y,2+j%29,1+j%3);
  }
 },true);
 for(let i=0;i<n;i+=3){
   const id=zone(i);
   if(!['pier','spillway','port'].includes(id))continue;
   const r=frame(i),w=3*seg,pt=trackPoint(i,13.9);
   if(roadsDist(pt.x,pt.z)<14)continue;
   const surf=new T.PlaneGeometry(172,w*1.13).rotateX(-Math.PI/2).translate(-102,.027,0);
   const uv=surf.attributes.uv;
   for(let k=0;k<4;k++)uv.setXY(k,uv.getX(k)*4,(i+3*uv.getY(k))*seg/43);
   put('sa-ocean',()=>new T.MeshStandardMaterial({map:waterMap,emissiveMap:waterMap,emissive:0x8096ae,roughness:.27}),surf,r);
   box(r,steel,.24,.24,w+.34,-13.9,1.2,0);box(r,slate,.19,.91,.18,-13.9,.82,0);
   COLL.push([pt.x,pt.z,headingAt(i),.21,w/2+.1]);
   if(id==='pier')box(r,0xe4b57c,11,.24,w+.35,-21.5,.05,0);
 }
 // One instanced crowd, using independent gait phases. Keep walkers on the sidewalk.
 const people=[];
 for(let i=6;i<n;i+=mobile?37:19){
   if(['highway','port','spillway'].includes(zone(i)))continue;
   const s=i%2?1:-1,p=trackPoint(i,s*12.8);
   if(roadsDist(p.x,p.z)>24)people.push({i,s,h:.88+.23*Math.abs(Math.sin(i)),v:.75+.35*Math.sin(i*11)});
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:1}),Math.max(1,people.length*6));
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const tmp=new T.Matrix4(),part=new T.Matrix4(),rot=new T.Matrix4(),tint=new T.Color();
 let last=-2,step=0;
 function walkers(time,px,pz){
  if(time>=last&&time-last<.05)return;
  last=time;let k=0;
  for(const a of people){
    const phase=a.i+time*a.v*.26,f=a.i+Math.sin(phase)*4/seg;
    const p=trackPoint(f,a.s*12.8);
    if((p.x-px)**2+(p.z-pz)**2>175**2)continue;
    const r=TRS(p.x,.35,p.z,headingAt(f)+(Math.cos(phase)>0?0:Math.PI),a.h,a.h,a.h);
    const shirt=[0xec8753,0x526cba,0xffe5af,0xb33560,0x386b62][a.i%5];
    const limb=(x,y,z,w,h,d,angle,c)=>{
     tmp.makeScale(w,h,d).premultiply(rot.makeRotationX(angle));tmp.setPosition(x,y,z);
     mesh.setMatrixAt(k,part.multiplyMatrices(r,tmp));mesh.setColorAt(k++,tint.set(c));
    };
    const stride=Math.sin(a.i+time*6)*.44*Math.abs(Math.cos(phase));
    limb(0,1.09,0,.44,.64,.26,0,shirt);limb(0,1.56,0,.24,.29,.24,0,a.i%3?0xbe8562:0x8a583d);
    for(const s of [-1,1]){
     limb(s*.11,.42,-s*stride*.38,.15,.84,.17,s*stride,0x232638);
     limb(s*.28,1.06,s*stride*.26,.12,.62,.15,-s*stride,shirt);
    }
  }
  mesh.count=k;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 const greens=signals.map((_,j)=>j%3);
 const phases=signals.map((_,j)=>[0,1,2].map((c)=>{
    const mat=new T.MeshBasicMaterial({color:0x251d20});
    return mat;
 }));
 const lamps=[0xf94032,0xffb029,0x40ffad];
 const phaseAt=(j,t)=>{const f=(t+greens[j]*6+9)%23;return f<8?0:f<20?2:1};
 function tick(time,x,z){
   for(let j=0;j<signals.length;j++)phases[j].forEach((m,c)=>m.color.set(phaseAt(j,time)===c?lamps[c]:0x211a24));
   walkers(time,x,z);
 }
 return {tick,phases,phaseAt,people:people.length};
}
