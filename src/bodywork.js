import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Each car has its own stance, shoulder width, roof drop, accent, lamp
// treatment, optical centre (front/rear), diffuser fins and graphics.
const fleet={
 tuner:      [1.045,.055,.042,0xff7539,0,.47,.54,5,1],
 muscle:     [1.046,.062,.028,0xffb53d,1,.48,.52,4,2],
 lilvee:     [1.04,.047,.026,0xff5fc4,2,.44,.50,3,3],
 doc:        [1.026,.038,.025,0x47d5e6,0,.44,.49,4,0],
 twins:      [1.041,.055,.042,0xffd65f,3,.43,.54,5,2],
 ghost:      [1.053,.057,.047,0x99deff,0,.46,.52,6,1],
 viper:      [1.041,.054,.023,0xc0f263,3,.46,.53,4,3],
 senator:    [1.017,.019,.014,0xd2ac70,2,.43,.50,2,0],
 jackal:     [1.051,.069,.027,0xff743e,1,.46,.54,6,3],
 hollywood:  [1.043,.06,.043,0xffcc74,3,.49,.54,5,2],
 hatch90:    [1.029,.036,.02,0xffcf81,2,.43,.51,2,1],
 wedge80:    [1.049,.052,.028,0xff4868,0,.47,.52,4,2],
 rally:      [1.048,.066,.018,0xffb42e,1,.45,.51,4,3],
 pickup:     [1.033,.04,.025,0xff913c,2,.47,.47,3,1],
 hotrod:     [1.04,.045,.017,0xcbff6c,1,.44,.50,3,3],
 widebody:   [1.064,.081,.04,0xff7438,3,.46,.52,6,1],
 gt2k:       [1.043,.051,.035,0x47d1ea,0,.46,.55,4,2],
 neon:       [1.039,.042,.042,0xfd5cce,2,.45,.52,4,3],
 touge:      [1.034,.04,.028,0xa4d5ff,3,.47,.54,3,0],
 stripe:     [1.051,.062,.038,0xe5e0cd,1,.46,.52,4,2],
 drifter:    [1.062,.062,.042,0xfb5249,3,.47,.57,5,3],
 graphite:   [1.029,.045,.035,0xf09a43,0,.45,.51,4,1],
 exotic:     [1.049,.054,.044,0xffc12f,0,.47,.55,6,0],
 gangvan:    [1.027,.024,.024,0xfc77d8,2,.41,.44,2,3],
 nightsedan: [1.026,.043,.032,0x60e1d1,0,.43,.49,4,1],
 dragtruck:  [1.049,.058,.04,0xff663e,1,.43,.44,3,2],
 jade:       [1.048,.056,.039,0xffc474,3,.45,.55,5,0],
 steelgt:    [1.058,.066,.033,0x93c5d5,0,.48,.56,6,3],
 bronzefast: [1.04,.061,.031,0xffcc80,1,.45,.51,4,2],
 timeattack: [1.06,.075,.05,0xff5c34,2,.48,.52,7,3],
 hyper:      [1.05,.065,.042,0xd37cff,0,.48,.56,6,1],
 police:     [1.03,.039,.02,0x84c8ff,2,.44,.48,3,0]
};
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
const cache=new Map();
// Resculpt the shared mesh ONCE at import in vehicle coordinates. UVs and
// tyre contact points survive. Measuring accessories happens after this pass.
export function formShell(root,id){
 const cfg=fleet[id];if(!cfg||root.userData.form)return;
 const [stance,arch,drop]=cfg;
 root.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(root,true),size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
 const v=new T.Vector3();
 root.traverse(o=>{
  if(!o.isMesh)return;
  // Meshopt may store positions as normalized integers. A wider body can exceed
  // the packed input range, so always write the shaped vertices into floats.
  const geo=o.geometry.clone(),src=geo.attributes.position,inv=o.matrixWorld.clone().invert();
  const p=new T.BufferAttribute(new Float32Array(src.count*3),3);
  const unit=new T.BufferAttribute(new Float32Array(p.count*3),3);
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(src,j).applyMatrix4(o.matrixWorld);
   const x=(v.x-c.x)/size.x,y=(v.y-b.min.y)/size.y,z=(v.z-c.z)/size.z;
   const fender=Math.exp(-((Math.abs(z)-.305)**2)/.011)*smooth((y-.19)/.23)*(1-smooth((y-.55)/.19));
   const cap=smooth((y-.55)/.45),shoulder=1-smooth((y-.56)/.27);
   v.x=c.x+(v.x-c.x)*(1+(stance-1)*(.27+.73*shoulder)+arch*fender*.68);
   v.y-=size.y*(cap*drop+.012*smooth((z-.22)/.27)*smooth((y-.26)/.25));
   v.z+=size.z*(.012*smooth((z-.28)/.22)*smooth(y/.23)-.012*cap);
   unit.setXYZ(j,x,y,z);
   v.applyMatrix4(inv);p.setXYZ(j,v.x,v.y,v.z);
  }
  geo.setAttribute('position',p);geo.setAttribute('saPanel',unit);geo.computeBoundingBox();geo.computeBoundingSphere();o.geometry=geo;
 });
 root.userData.form=id;
}

// Normalized panel coordinates follow the moving car, including on a replay.
// Low sill flashes and the twin racing stripes yield to an equipped vinyl.
const paintPass=`
 vec3 sa=saCoord;
 float saX=abs(sa.x),saZ=abs(sa.z);
 float saLum=dot(diffuseColor.rgb,vec3(.26,.61,.13));
 float saPaint=smoothstep(.012,.074,saLum);
 float sideArea=smoothstep(.33,.44,saX)*(1.-smoothstep(.187,.26,saZ));
 float hoodArea=smoothstep(.18,.245,sa.z)*(1.-smoothstep(.42,.455,sa.z))*smoothstep(.32,.5,sa.y);
 float lineY=.27+.1*pow(1.-smoothstep(-.21,.135,sa.z),2.);
 float saDist=abs(sa.y-lineY);
 float graphic=0.;
 if(saSpec.w>.5&&saSpec.w<1.5){
    graphic=sideArea*(1.-smoothstep(.009,.014,saDist));
    graphic+=sideArea*.52*(1.-smoothstep(.003,.007,abs(sa.y-lineY+.033)));
 }else if(saSpec.w>1.5&&saSpec.w<2.5){
    graphic=(1.-smoothstep(.029,.033,abs(saX-.089)))*hoodArea;
    graphic+=sideArea*(1.-smoothstep(.014,.022,abs(sa.y-.27)));
 }else if(saSpec.w>2.5){
    float stripe=fract(33.*(sa.z-.16*sa.y));
    graphic=sideArea*step(.26,sa.y)*step(sa.y,.47)*step(.09,sa.z)*step(stripe,.48);
    graphic+=sideArea*(1.-smoothstep(.01,.016,saDist));
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,saAccent*(.48+.64*saLum),saArt*saPaint*clamp(graphic,0.,1.)*.88);
`;
const lampPass=`
 float rear=1.-step(0.,sa.z);
 float dy=sa.y-mix(saSpec.x,saSpec.y,rear);
 float atEnd=smoothstep(.371,.453,saZ);
 float saMask=smoothstep(.183,.20,saX)*(1.-smoothstep(.397,.418,saX))*atEnd;
 float lens=0.;
 if(saSpec.z<.5){
   float d=abs(dy-.19*max(saX-.29,0.));
   lens=1.-smoothstep(.009,.022,d);
   lens+=.57*step(.34,saX)*(1.-smoothstep(.012,.021,abs(dy+.036)));
 }else if(saSpec.z<1.5){
   lens=(1.-smoothstep(.041,.055,abs(dy)))*(1.-smoothstep(.017,.025,abs(mod(saX+.012,.069)-.034)));
 }else if(saSpec.z<2.5){
   lens=1.-smoothstep(.008,.017,abs(abs(dy)-.024));
 }else{
   float d=length(vec2((abs(saX-.304)-.053)*1.38,dy));
   lens=1.-smoothstep(.008,.016,abs(d-.04));
 }
 float saRed=smoothstep(.09,.45,diffuseColor.r)*step(diffuseColor.g*4.+.01,diffuseColor.r);
 float isLens=saRed*rear*saMask*(1.-smoothstep(.04,.095,abs(dy)));
 vec3 diodes=mix(vec3(.76,1.03,1.33),vec3(1.15,.018,.008)*(1.+saBrake*1.8),rear);
 outgoingLight+=isLens*vec3(.37,.006,.003)*(.6+saBrake);
 outgoingLight=mix(outgoingLight,diodes,clamp(lens*saMask*.83,0.,1.));
`;
export function enamel(shader,id,controls){
 const [,,,color,style,nose,tail]=fleet[id];
 shader.vertexShader='attribute vec3 saPanel; varying vec3 saCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsaCoord=saPanel;');
 Object.assign(shader.uniforms,{saSpec:{value:new T.Vector4(nose,tail,style,fleet[id][8])},saAccent:{value:new T.Color(color)},saArt:controls.art,saBrake:controls.brake});
 shader.fragmentShader='uniform vec3 saAccent;uniform vec4 saSpec; uniform float saArt,saBrake; varying vec3 saCoord;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',paintPass+'\n#include <color_fragment>')
    .replace('#include <opaque_fragment>',lampPass+'\n#include <opaque_fragment>');
}

// Form a wraparound splitter and valance from measured bumper sections.
// Only the factory trim is shared, never user paint, tuning or brake state.
function hardware(model,id,b){
 const cfg=fleet[id],color=cfg[3],fins=cfg[7],W=b.max.x-b.min.x,L=b.max.z-b.min.z,H=b.max.y-b.min.y;
 const cx=(b.max.x+b.min.x)/2,cz=(b.max.z+b.min.z)/2,steel=0x39404d,black=0x131725;
 const root=new T.Group(),ray=new T.Raycaster();
 const vec=(...p)=>new T.Vector3(...p);
 function cast(origin,dir){
  ray.set(origin,dir);return ray.intersectObject(model,true)[0]?.point;
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.32,side:T.DoubleSide});
 mat.userData.outlineParameters={visible:false};
 function part(name,draw){
  const pieces=[];
  function box(a,b,width,depth,hex){
   const start=vec(...a),delta=vec(...b).sub(start),length=delta.length();
   const cross=Math.abs(delta.x)>=Math.abs(delta.z);
   const geom=cross?new T.BoxGeometry(length+.004,width,depth):new T.BoxGeometry(width,depth,length+.004);
   geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(cross?vec(Math.sign(delta.x)||1,0,0):vec(0,0,Math.sign(delta.z)||1),delta.clone().normalize()));
   geom.translate(...start.addScaledVector(delta,.5).toArray());
   const c=new T.Color(hex),cols=new T.BufferAttribute(new Float32Array(geom.attributes.position.count*3),3);
   for(let i=0;i<cols.count;i++)cols.setXYZ(i,c.r,c.g,c.b);
   geom.setAttribute('color',cols);pieces.push(geom);
  }
  draw(box);
  if(pieces.length){
   const o=new T.Mesh(mergeGeometries(pieces),mat);
   o.name=name;root.add(o);
  }
 }
 const rise=Math.min(.4,Math.max(.205,H*.178)),height=b.min.y+rise;
 for(const end of [1,-1])part(end===1?'front':'rear',bar=>{
   const pt=[];
   for(let i=-6;i<=6;i++){
    const r=i/6,x=cx+r*W*.414,y=height+.048*r*r;
    let offset=0;
    for(const dy of [.015,.095,.17]){
     const hit=cast(vec(x,y+dy,cz+end*(L*.5+1)),vec(0,0,-end));
     if(hit)offset=Math.max(offset,(hit.z-cz)*end);
     if(offset>L*.44)break;
    }
    const z=cz+end*(Math.min(L*.501,Math.max(offset,L*(.466-r*r*.044)))+.019);
    pt.push([x,y,z]);
   }
   for(let i=1;i<pt.length;i++){
    const a=pt[i-1],v=pt[i],t=(p,h,d)=>[p[0],p[1]+h,p[2]+end*d];
    bar(t(a,0,-.066),t(v,0,-.066),.083,.216,black);
    bar(t(a,.026,.046),t(v,.026,.046),.019,.022,i<5||i>8?color:steel);
    if(end<0&&i>1&&i<12){
      bar(t(a,.086,-.055),t(v,.086,-.055),.088,.118,black);
    }
   }
   if(end<0)for(let j=0;j<fins;j++){
     const u=(j/(fins-1)-.5)*W*.48;
     const z=pt[Math.round(6+u/W*14)][2];
     bar([cx+u,height-.048,z-.084],[cx+u,height+.024,z+.192],.031,.124,steel);
   }
 });
 part('skirts',bar=>{
  for(const s of [-1,1]){
   const out=cast(vec(cx+s*(W+1),height+.104,cz),vec(-s,0,0));
   const x=cx+s*Math.min(.5*W,Math.max(.39*W,Math.abs((out?.x??(cx+W*.44))-cx))+.015);
   const a=cz-L*.163,z=cz+L*.161;
   bar([x-s*.041,height,a],[x-s*.041,height,z],.148,.126,black);
   bar([x+s*.033,height+.012,a],[x+s*.033,height+.012,z],.016,.024,color);
   bar([x+s*.033,height+.012,a],[x+s*.033,height+.11,a-.12],.02,.037,color);
  }
 });
 return root;
}
export function fitBody(car,model,box,controls){
 const id=model.userData.carId;
 if(!fleet[id])return;
 if(!cache.has(id))cache.set(id,hardware(model,id,box));
 const trim=cache.get(id).clone();
 trim.name='sa-factory';trim.userData.bakedBody=true;car.g.add(trim);
 car.design={id,trim,...controls};
}
export function stockTrim(car,cfg){
 if(!car.design)return;
 for(const child of car.design.trim.children)child.visible=!cfg[child.name]||cfg[child.name]==='stock';
}
