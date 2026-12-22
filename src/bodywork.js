import * as T from 'three';

// Stance, shoulder width, roof drop, accent colour, lamp style, optical centre of the
// head and tail lamps (fraction of height); the last two columns are kept for old saves' tests.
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
 // the patrol car stands on the Doc saloon, the pursuit unit on the graphite coupe
 police:     [1.026,.038,.025,0x84c8ff,0,.44,.49,4,0],
 'police-heavy':[1.029,.045,.035,0x84c8ff,0,.45,.51,4,1]
};
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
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

// Stock wheels, measured on every model: centre and radius of the front and rear
// tyre as a fraction of the car length, then length and height in metres.
const WHEELS={
 tuner:[0.2861,0.0801,-0.3008,0.0834,4.47,1.361],
 muscle:[0.3099,0.0761,-0.2583,0.0722,4.857,1.357],
 lilvee:[0.3024,0.0752,-0.332,0.0784,4.108,1.681],
 doc:[0.3192,0.0671,-0.2678,0.0721,4.957,1.374],
 twins:[0.2776,0.0788,-0.2682,0.0711,4.627,1.282],
 ghost:[0.2798,0.0706,-0.2557,0.0752,4.559,1.158],
 viper:[0.2747,0.0764,-0.3018,0.0764,4.352,1.235],
 senator:[0.3376,0.07,-0.2847,0.07,5.261,1.167],
 jackal:[0.2801,0.0786,-0.2492,0.0786,4.845,1.342],
 hollywood:[0.3017,0.0783,-0.2506,0.085,4.654,1.401],
 hatch90:[0.2943,0.0783,-0.3214,0.0783,3.947,1.421],
 wedge80:[0.28,0.0837,-0.276,0.085,4.452,1.306],
 rally:[0.2678,0.072,-0.2809,0.072,4.62,1.616],
 pickup:[0.3021,0.0785,-0.2761,0.0714,5.016,1.868],
 hotrod:[0.2818,0.0654,-0.3147,0.0654,4.048,1.427],
 widebody:[0.2871,0.0745,-0.2438,0.0705,4.566,1.158],
 gt2k:[0.2917,0.082,-0.2674,0.082,4.531,1.238],
 neon:[0.2921,0.0677,-0.2535,0.0705,4.564,1.254],
 touge:[0.2724,0.0778,-0.2666,0.068,4.049,1.16],
 stripe:[0.2897,0.0722,-0.273,0.0768,4.858,1.342],
 drifter:[0.285,0.0747,-0.2507,0.0661,4.557,1.279],
 graphite:[0.2857,0.0642,-0.2755,0.0642,4.811,1.233],
 exotic:[0.2384,0.07,-0.301,0.0709,4.561,1.078],
 gangvan:[0.3103,0.0842,-0.282,0.0842,5.091,2.334],
 nightsedan:[0.2822,0.0618,-0.27,0.0667,4.631,1.266],
 dragtruck:[0.3096,0.0773,-0.2863,0.0787,5.362,1.662],
 jade:[0.2958,0.066,-0.2471,0.0677,4.566,1.182],
 steelgt:[0.2868,0.0719,-0.25,0.0689,4.771,1.206],
 bronzefast:[0.2864,0.0716,-0.2439,0.0729,4.554,1.107],
 timeattack:[0.2781,0.0733,-0.2496,0.0705,4.868,1.351],
 hyper:[0.2594,0.0721,-0.3223,0.0721,4.642,1.116],
 police:[0.3192,0.0671,-0.2678,0.0721,4.957,1.374],
 'police-heavy':[0.2857,0.0642,-0.2755,0.0642,4.811,1.233]
};
// Body colour under the factory graphics. The texture's alpha marks the graphics
// (half alpha = livery), so a clean car is repainted exactly, panel by panel.
const STOCK={dragtruck:0x7b0109,drifter:0xcdcbcc,ghost:0xdddedc,graphite:0x4c4e4c,gt2k:0x9c9da1,hatch90:0xba625e,hollywood:0xb10c14,hotrod:0x71bb09,jade:0x04422f,lilvee:0xfc3eb0,neon:0x612d74,nightsedan:0xc8c7c6,steelgt:0x50514f,widebody:0xab3f02};
// Cars whose paint is itself red or white: their lamp mask would light up the panels.
const RED=new Set(['hollywood','hatch90','dragtruck','widebody','muscle','bronzefast']);
const PALE=new Set(['doc','ghost','drifter','nightsedan','wedge80','gt2k','police','hotrod','twins']);
const blank=new T.DataTexture(new Uint8Array([255,110,0,255]),1,1);blank.needsUpdate=true;
const header=`
uniform vec4 saWh; uniform vec4 saDim; uniform vec4 saSpec; uniform float saBrake,saFactory,saInk,saClean; uniform vec3 saStock; uniform sampler2D saMR; varying vec3 saCoord;
// distance from the wheel axle in tyre radii
float saAxle(){
  float f=length(vec2((saCoord.z-saWh.x)*saDim.x,saCoord.y*saDim.y-saWh.y*saDim.x))/(saWh.y*saDim.x);
  float r=length(vec2((saCoord.z-saWh.z)*saDim.x,saCoord.y*saDim.y-saWh.w*saDim.x))/(saWh.w*saDim.x);
  return min(f,r);
}
// 1 on rims and tyres, so body paint, clean panels and vinyls never reach them
float saWheel(){ return step(.24,abs(saCoord.x))*(1.-smoothstep(.80,.84,saAxle())); }
`;
const lampPass=`
 float rear=1.-step(0.,saCoord.z);
 float saLampY=mix(saSpec.x,saSpec.y,rear);
 float saZone=smoothstep(.36,.43,abs(saCoord.z))*smoothstep(.13,.19,abs(saCoord.x))*(1.-smoothstep(.07,.12,abs(saCoord.y-saLampY)));
 float saRed=smoothstep(.10,.34,diffuseColor.r)*step(diffuseColor.g*2.6+.01,diffuseColor.r)*step(diffuseColor.b*2.6,diffuseColor.r);
 float saWhite=smoothstep(.34,.70,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
 outgoingLight+=saZone*rear*saSpec.z*saRed*vec3(1.,.06,.03)*(.22+1.5*saBrake);
 outgoingLight+=saZone*(1.-rear)*saSpec.w*saWhite*vec3(.34,.38,.44);
`;
export function enamel(shader,id,controls,mr){
 const [,,drop,,,nose,tail]=fleet[id],q=WHEELS[id];
 shader.vertexShader='attribute vec3 saPanel; varying vec3 saCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsaCoord=saPanel;');
 Object.assign(shader.uniforms,{saWh:{value:new T.Vector4(q[0],q[1],q[2],q[3])},saDim:{value:new T.Vector4(q[4],q[5]/(1-drop),0,0)},
   saSpec:{value:new T.Vector4(nose,tail,RED.has(id)?0:1,PALE.has(id)?0:1)},saMR:{value:mr||blank},saInk:{value:id==='tuner'?1:0},saFactory:controls.factory,saClean:STOCK[id]?controls.clean:{value:0},saStock:{value:new T.Color(STOCK[id]??0xffffff)},saBrake:controls.brake});
 const sample='vec4 sampledDiffuseColor = texture2D( map, vMapUv );';
 shader.fragmentShader=header+shader.fragmentShader
    .replace('#include <map_fragment>',T.ShaderChunk.map_fragment)
    .replace(sample,sample+'\nsampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,saStock,saClean*clamp((1.-sampledDiffuseColor.a)*2.,0.,1.));sampledDiffuseColor.a=1.;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      // Oliver's old graffiti lives in a spare channel and returns only with the factory livery
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86),saInk*saFactory*(1.-texture2D(saMR,vMapUv).r));`)
    .replace('#include <opaque_fragment>',lampPass+'\n#include <opaque_fragment>');
}
export function fitBody(car,model,box,controls){
 const id=model.userData.carId;
 if(fleet[id])car.design={id,...controls};
}

// Stock paint of each model: hue and brightness (HSV) of its body colour. Repainting divides by that
// brightness, so the swatch you pick is the colour you get. "grey" bodies are matched by brightness alone.
export const PAINT={doc:['white',.8],wedge80:['white',.8],tuner:[0.612,0.7],muscle:[0.004,0.64],lilvee:[0.902,0.96],twins:[0.114,0.84],viper:[0.369,0.28],hollywood:[0.0,0.6],hatch90:[0.008,0.77],rally:[0.596,0.44],pickup:[0.078,0.82],hotrod:[0.239,0.73],widebody:[0.059,0.66],neon:[0.792,0.44],touge:[0.624,0.22],exotic:[0.129,0.79],gangvan:[0.769,0.56],dragtruck:[0.996,0.44],jade:[0.451,0.26],bronzefast:[0.071,0.44],timeattack:[0.053,0.5],hyper:[0.722,0.79],graphite:['grey',.30],steelgt:['grey',.31],nightsedan:['white',.78]};
// Boot-lid height (thousandths of the body height) every 2% of the length from the rear bumper. Whatever
// stands above it is the factory wing with its struts and end plates: a bought spoiler replaces them.
const WINGS={
 tuner:[750,750,750,756,763,783,810,837,861],twins:[744,744,741,742,756,773,789,813,836],rally:[684,684,680,692,705,724,755,784,810],
 widebody:[738,738,728,685,685,711,746,763,788],gt2k:[737,737,736,732,731,731,737,748,740],neon:[727,727,723,717,708,714,723,741,741],
 drifter:[700,700,700,704,708,712,715,718,732],nightsedan:[749,749,751,753,755,757,760,775,802],jade:[758,758,754,748,746,735,733,733,756],
 steelgt:[703,703,701,688,692,706,725,755,785],touge:[655,665,675,686,697,708,720,744,744]};
export function stockWing(model,visible){
 const lid=WINGS[model?.userData.carId];if(!lid)return;
 model.traverse(o=>{
  const full=o.userData.fullGeo||o.geometry,at=full?.attributes?.saPanel;if(!o.isMesh||!at)return;
  if(visible){if(o.userData.fullGeo)o.geometry=full;return;}
  if(!o.userData.noWing){
   const ix=full.index,n=ix?ix.count:at.count,keep=[],wing=(a,b,c)=>{const z=(at.getZ(a)+at.getZ(b)+at.getZ(c))/3,k=Math.max(0,Math.floor((z+.5)/.02));return k<lid.length&&(at.getY(a)+at.getY(b)+at.getY(c))/3>lid[k]/1000+.008;};
   for(let i=0;i<n;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;if(!wing(a,b,c))keep.push(a,b,c);}
   const g=new T.BufferGeometry();for(const k in full.attributes)g.setAttribute(k,full.attributes[k]);
   g.setIndex(keep);g.boundingBox=full.boundingBox;g.boundingSphere=full.boundingSphere;o.userData.fullGeo=full;o.userData.noWing=g;
  }
  o.geometry=o.userData.noWing;
 });
}
