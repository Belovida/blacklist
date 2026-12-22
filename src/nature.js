// The living layer of San Ardo: surface grain, wind, grass, water, sky details and small moving things.
// Everything here runs on the graphics card from one shared clock, so a frame costs a handful of draw calls.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const CLOCK = { value: 0 };
const frac = (a) => a - Math.floor(a), rnd = (j) => frac(Math.sin(j * 127.1 + 11.7) * 43758.5453);
const quiet = (m) => { m.userData.outlineParameters = { visible: false }; return m; };

/** Tileable cloud noise: three independent channels, each stretched to the full 0–1 range. */
export function noiseField(size, seed, octaves, base) {
  const out = new Float32Array(size * size); let amp = 1;
  for (let o = 0, cells = base; o < octaves; o++, cells *= 2, amp *= .52) {
    const at = (x, y) => rnd(seed + o * 91 + (x % cells) * 13.7 + (y % cells) * 57.3), k = cells / size;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x * k, v = y * k, a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, p = s * s * (3 - 2 * s), q = t * t * (3 - 2 * t);
      out[y * size + x] += amp * ((at(a, b) * (1 - p) + at(a + 1, b) * p) * (1 - q) + (at(a, b + 1) * (1 - p) + at(a + 1, b + 1) * p) * q);
    }
  }
  let lo = 1e9, hi = -1e9; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return out.map((v) => (v - lo) / (hi - lo));
}
export const GRAIN = (() => {
  const s = 128, r = noiseField(s, 3, 5, 4), g = noiseField(s, 41, 4, 8), b = noiseField(s, 77, 3, 26), data = new Uint8Array(s * s * 4);
  for (let i = 0; i < s * s; i++) data.set([r[i] * 255, g[i] * 255, b[i] * 255, 255], i * 4);
  const t = new T.DataTexture(data, s, s); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return { value: t };
})();
/** What lies on the upper faces of rocks: sand in the desert, grass on the coast. */
export const CAP = { value: new T.Color(0x8f8a78) };

const WIND = `
 vec3 breeze(vec3 p,float reach){
  float gust=.62+.38*sin(uClock*.43+p.x*.011+p.z*.013);
  return vec3(sin(uClock*1.35+p.x*.21+p.z*.17),0.,cos(uClock*1.08+p.x*.16-p.z*.23))*reach*gust;
 }
`;
const FACE_UV = `
 vec3 gN=normalize(cross(dFdx(vSite),dFdy(vSite)));
 vec2 gQ=abs(gN.y)>.62?vSite.xz:abs(gN.x)>abs(gN.z)?vSite.zy:vSite.xy;`;
const SITE = `vec4 site=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  site=instanceMatrix*site;
 #endif
 vSite=site.xyz;`;
const LOOKS = {
  // sediment bands, cracks, dust or grass on top and a darker foot
  rock: `vec3 gA=texture2D(uGrain,gQ*.043).rgb,gB=texture2D(uGrain,gQ*.19).rgb;
   float side=1.-abs(gN.y),band=.5+.5*sin(vSite.y*2.3+gA.r*7.);
   float crack=1.-smoothstep(.0,.045,abs(gB.r-.47));
   diffuseColor.rgb*=(.70+.42*gA.g+.26*(gB.b-.5)+.26*(band-.5)*side)*(1.-.34*crack*step(diffuseColor.g,diffuseColor.r));
   diffuseColor.rgb=mix(diffuseColor.rgb,uCap*(.72+.5*gB.g),smoothstep(.50,.82,abs(gN.y)+.3*(gA.r-.5))*.62);
   diffuseColor.rgb*=mix(.58,1.,smoothstep(-.3,3.2,vSite.y+gA.g));`,
  // clumps of leaves: light tips, dark gaps
  leaf: `vec3 gA=texture2D(uGrain,gQ*.23).rgb,gB=texture2D(uGrain,gQ*.71).rgb;
   float tips=smoothstep(.34,.72,gA.b*.55+gB.r*.55);
   diffuseColor.rgb*=mix(.62,1.42,tips)*(.90+.26*gA.g);
   diffuseColor.rgb*=mix(vec3(.80,.86,1.),vec3(1.1,1.08,.86),gA.r);`,
  // walls and props: a little unevenness, dirt near the ground
  wall: `vec3 gA=texture2D(uGrain,gQ*.071).rgb;
   diffuseColor.rgb*=(.90+.18*gA.r)*mix(.70,1.,smoothstep(-.1,2.4,vSite.y+gA.g*1.3));`,
};
/** Adds world-space grain to a lit material. `sway` lets it move in the wind (metres at 8 m height). */
export function grained(material, look, sway = 0) {
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uClock: CLOCK, uGrain: GRAIN, uCap: CAP });
    sh.vertexShader = 'uniform float uClock;varying vec3 vSite;\n' + (sway ? WIND : '') + sh.vertexShader.replace('#include <project_vertex>', SITE + (sway ? `
      site.xyz+=breeze(site.xyz,${sway.toFixed(3)}*smoothstep(.8,9.,site.y));` : '') + `
      vec4 mvPosition=modelViewMatrix*site;gl_Position=projectionMatrix*mvPosition;`);
    sh.fragmentShader = 'uniform sampler2D uGrain;uniform vec3 uCap;varying vec3 vSite;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{' + FACE_UV + (LOOKS[look] || '') + '}');
  };
  material.customProgramCacheKey = () => 'grained-' + look + sway;
  return material;
}
/** Wind only, for merged palms and trees whose colours are already painted. */
export function windy(material, sway) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uClock = CLOCK;
    sh.vertexShader = 'uniform float uClock;\n' + WIND + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed+=breeze(transformed,${sway.toFixed(3)}*smoothstep(1.5,10.,transformed.y));`);
  };
  material.customProgramCacheKey = () => 'windy-' + sway;
  return material;
}
/** Leafy versions of the plain ball and cone. */
export function canopyShapes() {
  const crown = new T.IcosahedronGeometry(1, 1), p = crown.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .84 + .3 * rnd(Math.round(x * 97) + Math.round(y * 89) * 3 + Math.round(z * 83) * 7); p.setXYZ(i, x * k, y * k, z * k); }
  crown.computeVertexNormals();
  const v = [], rim = (k) => { const a = k * Math.PI / 6, long = k % 2, r = long ? 1.06 : .68; return [Math.cos(a) * r, long ? -.5 : -.36, Math.sin(a) * r]; };
  for (let k = 0; k < 12; k++) { v.push(0, .5, 0, ...rim(k + 1), ...rim(k)); v.push(0, -.3, 0, ...rim(k), ...rim(k + 1)); }
  const fir = new T.BufferGeometry(); fir.setAttribute('position', new T.Float32BufferAttribute(v, 3)); fir.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); fir.computeVertexNormals();
  return { crown, fir };
}

/** Sea: moving ripples, sky in the shallow angles, a path of light under the sun or the moon. */
export function seaMaterial(sky, deep, surf, lamps = 0) {
  const s = sky.material.uniforms;
  return quiet(new T.ShaderMaterial({
    fog: true, toneMapped: false, side: T.DoubleSide,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uClock: CLOCK, uGrain: GRAIN, deep: { value: new T.Color(deep) }, surf: { value: new T.Color(surf) }, lamps: { value: lamps }, low: s.bot, high: s.top, sunRay: s.sunRay, solar: s.solar, moonRay: s.moonRay, moon: s.moon },
    vertexShader: `#include <fog_pars_vertex>
     varying vec3 vSea;varying vec2 vShore;
     void main(){vec4 w=modelMatrix*vec4(position,1.);vSea=w.xyz;vShore=uv;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
     #include <fog_vertex>
     }`,
    fragmentShader: `uniform float uClock,lamps,solar,moon;uniform sampler2D uGrain;uniform vec3 deep,surf,low,high,sunRay,moonRay;
     varying vec3 vSea;varying vec2 vShore;
     #include <common>
     #include <fog_pars_fragment>
     void main(){
      vec2 p=vSea.xz;float t=uClock;
      vec3 a=texture2D(uGrain,p*.013+vec2(t*.0065,t*.0040)).rgb,b=texture2D(uGrain,p*.047+vec2(-t*.0105,t*.0080)).rgb,c=texture2D(uGrain,p*.17+vec2(t*.021,-t*.017)).rgb;
      vec3 toCam=cameraPosition-vSea;float far=length(toCam);vec3 V=toCam/far;
      float calm=1./(1.+far*.012);
      vec2 tilt=(a.rg-.5)*.30+(b.rg-.5)*.42+(c.rg-.5)*.36*calm;
      vec3 N=normalize(vec3(tilt.x,1.,tilt.y));
      vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;
      float fres=.05+.95*pow(1.-clamp(dot(N,V),0.,1.),4.);
      float w=a.r*.5+b.g*.32+c.b*.18;
      vec3 body=mix(deep*.72,mix(deep,surf,.42),smoothstep(.30,.78,w));
      vec3 air=mix(pow(low,vec3(2.2)),pow(high,vec3(2.2)),pow(clamp(R.y,0.,1.),.55));
      vec3 col=mix(body,air,clamp(fres*.70,0.,.52));
      col+=surf*smoothstep(.70,.80,w+.10*(c.b-.5))*.30*calm;
      float g=max(dot(R,normalize(sunRay)),0.);
      col+=min(solar,1.)*vec3(1.,.62,.30)*(pow(g,220.)*3.+pow(g,24.)*.42);
      float q=max(dot(R,normalize(moonRay)),0.);
      col+=moon*vec3(.72,.78,1.)*(pow(q,260.)*2.4+pow(q,30.)*.22);
      if(lamps>0.){ // lights of the far shore, drawn out into columns
       float s=vShore.y*5.+(b.r-.5)*.22,id=floor(s),h=fract(sin(id*91.7)*4375.5);
       float beam=smoothstep(.5,.12,abs(fract(s)-.5))*step(.35,h)*smoothstep(.2,1.,b.g+.35);
       vec3 hue=h>.8?vec3(1.,.25,.55):h>.6?vec3(.25,.85,1.):vec3(1.,.66,.30);
       col+=lamps*hue*beam*smoothstep(.75,3.6,vShore.x)*.62;
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
     }`,
  }));
}

// ---------- sky: drifting clouds, stars, a moon ----------
export const skyUniforms = () => ({ uClock: CLOCK, uGrain: GRAIN, stars: { value: 0 }, clouds: { value: 0 }, cloudLit: { value: new T.Color(1, 1, 1) }, cloudDark: { value: new T.Color(.7, .8, .9) }, moon: { value: 0 }, moonRay: { value: new T.Vector3(.3, .3, 1).normalize() } });
export const SKY_PARS = `uniform float uClock,stars,clouds,moon;uniform sampler2D uGrain;uniform vec3 cloudLit,cloudDark,moonRay;`;
export const SKY_BODY = `
  float night=max(stars,moon),veil=0.;
  if(clouds>.01&&ray.y>.012){
   vec2 q=ray.xz/(ray.y+.17),drift=vec2(uClock*.0016,uClock*.0009);
   vec2 toSun=normalize(sunRay.xz+vec2(.001))*.35;
   float c=texture2D(uGrain,q*.085+drift).r*.60+texture2D(uGrain,q*.23+drift*1.6).g*.28+texture2D(uGrain,q*.33+drift*2.2).b*.12;
   float o=texture2D(uGrain,(q+toSun)*.085+drift).r*.60+texture2D(uGrain,(q+toSun)*.23+drift*1.6).g*.28+.06;
   float edge=.66-.24*clouds;
   veil=smoothstep(edge,edge+.13,c)*smoothstep(.012,.16,ray.y)*(1.-.55*smoothstep(.55,.95,ray.y));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(cloudDark,cloudLit,clamp(.55+(c-o)*3.4,0.,1.)),veil*min(1.,.45+clouds*.6));
  }
  if(night>.01){
   vec3 g=ray*150.,id=floor(g),f=fract(g)-.5;
   float h=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453);
   float spark=step(.972,h)*smoothstep(.34,.02,length(f+.22*(vec3(fract(h*91.),fract(h*57.),fract(h*23.))-.5)));
   spark*=.45+.55*fract(h*713.);spark*=.72+.28*sin(uClock*(1.4+3.*fract(h*37.))+h*80.);
   gl_FragColor.rgb+=stars*spark*(1.-veil)*smoothstep(.05,.34,ray.y)*mix(vec3(.72,.82,1.),vec3(1.,.88,.72),fract(h*331.));
   vec3 m=normalize(moonRay);float d=distance(ray,m);
   vec3 up=normalize(cross(m,vec3(0.,1.,.01)));vec2 spot=vec2(dot(ray,up),dot(ray,cross(up,m)))*9.;
   float face=.80+.26*texture2D(uGrain,spot*.22+.31).r-.20*smoothstep(.52,.70,texture2D(uGrain,spot*.13+.7).g);
   gl_FragColor.rgb+=moon*vec3(.42,.47,.72)*(.42*exp(-d*7.)+.40*exp(-d*24.));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.97,.88)*face,moon*(1.-smoothstep(.036,.0385,d))*(1.-.7*veil));
  }`;
export const HEAVENS = { // stars, clouds, lit side, shadow side, moon
  downtown: [.9, .42, 0x4d548c, 0x141a3a, 1], pier: [1, .40, 0x9c4797, 0x2c1656, 1], spillway: [0, .86, 0xffffff, 0xb4d3ea, 0], hills: [.32, 0, 0xffffff, 0x888888, 0], port: [.2, 0, 0xffffff, 0x888888, 0],
};

// ---------- asphalt ----------
/** Town: how much of the reflection comes from lit streets. Dust: sand blown over the edge of the road. */
export const TOWN = { downtown: 1, pier: .95, vista: .55, railyard: .4, port: .42 };
export const DUST = { highway: [0xc79a6c, .85], spillway: [0xdcc08c, .45], vista: [0xdcbf90, .4], hills: [0x9a8a62, .35], railyard: [0xa98863, .3] };
export const ROAD_PARS = `uniform float wetLight,town,dust;uniform vec3 refLeft,refRight,dustTone;uniform sampler2D uGrain;varying vec3 vRoadW;varying vec2 vTan;
 float rh(vec2 p){return fract(sin(dot(p,vec2(27.17,91.73)))*4375.545);}`;
export const ROAD_BASE = `
  vec3 g1=texture2D(uGrain,vRoadW.xz*.021).rgb,g2=texture2D(uGrain,vRoadW.xz*.13).rgb;
  float lat=(vMapUv.x/7.-.5)*22.,run=vMapUv.y*3.;
  float lane=abs(abs(abs(lat)-5.5)-2.75),track=smoothstep(.62,.1,abs(lane-.86));
  float pool=smoothstep(.50,.70,g1.r*.62+g1.g*.26+g2.g*.18)*step(.05,length(vTan));
  diffuseColor.rgb*=(.86+.26*g1.g)*(1.-.13*track*(.5+g2.r))*(1.-.42*pool*wetLight);
  float drift=smoothstep(7.4,11.2,abs(lat)+(g1.r-.5)*5.+(g2.b-.5)*1.6);
  diffuseColor.rgb=mix(diffuseColor.rgb,dustTone*(.8+.4*g2.g),drift*dust*.8);`;
export const ROAD_LIGHT = `
  if(wetLight*town>.01&&length(vTan)>.05){ // the lit street on both sides, seen in the wet surface
   vec3 rV=normalize(vRoadW-cameraPosition);float away=distance(vRoadW,cameraPosition);
   vec3 rip=texture2D(uGrain,vRoadW.xz*.37).rgb;
   float fres=pow(1.-clamp(-rV.y,0.,1.),4.);
   float ry=max(-rV.y,.003)*(.72+rip.r*.62)+.004,rx=dot(rV.xz,vec2(-vTan.y,vTan.x))+(rip.g-.5)*.022,rz=dot(rV.xz,vTan),sg=rx<0.?-1.:1.;
   float D=clamp((sg*17.-lat)/(abs(rx)<.004?sg*.004:rx),0.,190.),hh=ry*D,ss=run+rz*D;
   float cell=floor(ss/9.),r1=rh(vec2(cell,sg)),in9=fract(ss/9.);
   vec3 warm=vec3(1.,.56,.20),tone=r1<.36?refLeft:r1<.66?refRight:warm;
   float shop=smoothstep(7.5,1.2,hh)*smoothstep(0.,.30,in9)*smoothstep(1.,.70,in9)*(.35+.65*rh(vec2(cell,sg+5.)));
   float win=smoothstep(.45,.75,texture2D(uGrain,vec2(ss*.021+sg*.3,hh*.013)).b)*smoothstep(4.,8.,hh)*smoothstep(34.,12.,hh)*smoothstep(9.,34.,away);
   vec3 mirror=(tone*shop*1.25+mix(warm,tone,.35)*win*.42)*smoothstep(190.,70.,D);
   outgoingLight+=wetLight*town*mirror*(.13+.87*pool)*(.05+.95*fres);
  }`;

// ---------- things that grow, fly, glow and roll ----------
const GROW = { // rows from the kerb outwards, blades, flowers, stones, chance of a patch, sides
  highway: { rows: [18.5, 24, 30, 37], blade: [0xb99a5a, 0x9c8a55, 0xcdb273], bloom: [], stone: 0xb27a52, chance: .62, tall: .62 },
  hills: { rows: [17.6, 22, 27], blade: [0x6f8f3e, 0x8fa94c, 0x5b7a38], bloom: [0xf5c13c, 0xe8597a, 0xfff0c9, 0xb07ae0], stone: 0x93806a, chance: .85, tall: .78 },
  spillway: { rows: [17.4, 22, 27], blade: [0x7fa347, 0x9dbd59, 0x64893c], bloom: [0xfff3d0, 0xf5c13c, 0xe8597a], stone: 0x9b8a70, chance: .85, tall: .74, dune: [0xb7b878, 0x9aa565] },
  port: { rows: [17.2], blade: [0x6d7446, 0x848553], bloom: [], stone: 0x6f6a66, chance: .3, tall: .5 },
};
function patchGeometry(spec, blades, seed) {
  const pos = [], col = [], c = new T.Color(), tri = (a, b, d, ca, cb, cd) => { pos.push(...a, ...b, ...d); for (const q of [ca, cb, cd]) col.push(q.r, q.g, q.b); };
  for (let t = 0; t < 26; t++) {
    const cx = (rnd(seed + t) - .5) * 6.4, cz = (rnd(seed + t * 3 + 1) - .5) * 6.4, big = .55 + rnd(seed + t * 7) * .75, root = new T.Color(blades[t % blades.length]).multiplyScalar(.42), tip = new T.Color(blades[(t + 1) % blades.length]).multiplyScalar(1.12), mid = root.clone().lerp(tip, .5);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + rnd(seed + t + k) * .8, h = spec.tall * big * (.7 + .5 * rnd(seed + k * 9 + t)), lean = .16 + .34 * rnd(seed + k * 5 + t), w = .055 + .03 * big, dx = Math.cos(a), dz = Math.sin(a);
      const l = [cx - dz * w, 0, cz + dx * w], r = [cx + dz * w, 0, cz - dx * w], m1 = [cx + dx * lean * h * .4 - dz * w * .7, h * .58, cz + dz * lean * h * .4 + dx * w * .7], m2 = [cx + dx * lean * h * .4 + dz * w * .7, h * .58, cz + dz * lean * h * .4 - dx * w * .7], e = [cx + dx * lean * h * 1.3, h, cz + dz * lean * h * 1.3];
      tri(l, r, m2, root, root, mid); tri(l, m2, m1, root, mid, mid); tri(m1, m2, e, mid, mid, tip);
    }
    if (spec.bloom.length && t % 3 === 0) for (let k = 0; k < 3; k++) {
      const x = cx + (rnd(seed + t + k * 11) - .5) * .9, z = cz + (rnd(seed + t * 5 + k) - .5) * .9, y = spec.tall * (.55 + .4 * rnd(seed + k + t * 2)), s = .085 + .05 * rnd(t + k); c.set(spec.bloom[(t / 3 + k) % spec.bloom.length | 0]); const d = c.clone().multiplyScalar(.7);
      tri([x - s, y, z - s], [x + s, y, z - s], [x, y + s * .8, z], d, c, c); tri([x + s, y, z - s], [x, y, z + s], [x, y + s * .8, z], c, d, c); tri([x, y, z + s], [x - s, y, z - s], [x, y + s * .8, z], d, d, c);
    }
  }
  for (let t = 0; t < 7; t++) { const g = new T.TetrahedronGeometry(.12 + .2 * rnd(seed + t * 13), 0).rotateX(t).rotateZ(t * 2), p = g.attributes.position, x = (rnd(seed + t * 17) - .5) * 6.6, z = (rnd(seed + t * 19) - .5) * 6.6; c.set(spec.stone); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + x, p.getY(i) * .7 + .05, p.getZ(i) + z); const k = .7 + .5 * rnd(t + Math.floor(i / 3)); col.push(c.r * k, c.g * k, c.b * k); } g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new T.BufferAttribute(nor, 3)); // lit like the ground it stands on
  return g;
}

export function createNature({ scene, n, seg, trackPoint, headingAt, zone, roadsDist, distLoop, COLL, waterside, bridge, inTunnel, mobile, regions }) {
  const M = T.Matrix4, V = T.Vector3, at = (i, x) => trackPoint(((i % n) + n) % n, -x), tmp = new M(), ids = new Set(regions), has = (id) => ids.has(id);
  const clearOf = (p, r) => !COLL.some((c) => (c[0] - p.x) ** 2 + (c[1] - p.z) ** 2 < (r + Math.max(c[3], c[4])) ** 2);
  const ticks = [];
  const billboard = (body) => `${body} vec4 mvPosition=modelViewMatrix*vec4(spot,1.);mvPosition.xy+=position.xy*size;gl_Position=projectionMatrix*mvPosition;`;

  // ----- grass, flowers and stones along the open verges -----
  const near = { value: new V() }, reach = { value: 100 };
  const turf = quiet(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  turf.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uClock: CLOCK, uNear: near, uReach: reach });
    sh.vertexShader = 'uniform float uClock,uReach;uniform vec3 uNear;\n' + WIND + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <project_vertex>', `vec4 site=instanceMatrix*vec4(transformed,1.);
        float rise=max(site.y,0.),keep=1.-smoothstep(uReach*.72,uReach,distance(site.xz,uNear.xz));
        site.xyz+=breeze(site.xyz*2.2,.26*rise*rise);site.y=mix(-.3,site.y,keep);
        vec4 mvPosition=modelViewMatrix*site;gl_Position=projectionMatrix*mvPosition;`);
  };
  const cells = new Map(), kinds = new Map(), step = Math.max(1, Math.round((mobile ? 8 : 5.6) / seg));
  for (let i = 0; i < n; i += step) {
    const id = zone(i), spec = GROW[id]; if (!spec || bridge(i)) continue;
    for (const s of [-1, 1]) {
      const sea = waterside(id, -s, i), rows = sea ? (spec.dune ? [16.9] : []) : mobile ? spec.rows.slice(0, 2) : spec.rows;
      rows.forEach((x, row) => {
        const j = i * 7 + row * 131 + (s > 0 ? 53 : 0); if (rnd(j) > spec.chance * (1 - row * .12)) return;
        const p = at(i + (rnd(j + 1) - .5) * step, s * (x + (rnd(j + 2) - .5) * (sea ? .6 : 3)));
        if (roadsDist(p.x, p.z) < 19.5 || distLoop(p.x, p.z) < (sea ? 15.5 : 16.4) || inTunnel(p.x, p.z) || !clearOf(p, 1.2)) return;
        const dune = sea ? 'd' : '', kind = id + dune + (j % 3), key = Math.floor(i * seg / 64) + ':' + s + ':' + kind;
        if (!kinds.has(kind)) kinds.set(kind, patchGeometry(sea ? { ...spec, bloom: [], tall: .8 } : spec, sea ? spec.dune : spec.blade, j % 3 * 100 + id.length));
        if (!cells.has(key)) cells.set(key, { kind, items: [] });
        const k = .8 + .45 * rnd(j + 4), w = sea ? .42 : 1; cells.get(key).items.push(new M().makeRotationY(sea ? headingAt(i) : rnd(j + 3) * 6.28).scale(new V(k * w, k, k)).setPosition(p.x, 0, p.z));
      });
    }
  }
  const meadow = [], shade = new T.Color();
  for (const { kind, items } of cells.values()) {
    const m = new T.InstancedMesh(kinds.get(kind), turf, items.length); items.forEach((q, k) => { m.setMatrixAt(k, q); m.setColorAt(k, shade.setScalar(.82 + .36 * rnd(k * 3 + items.length))); });
    m.computeBoundingSphere(); m.receiveShadow = true; m.visible = false; scene.add(m); meadow.push(m);
  }

  // ----- far blocks with lit windows: no bare field behind the first row of houses -----
  const TOWNS = { downtown: { x: [74, 330], h: [34, 150], tone: 0x1c2644, lit: .46, every: 13 }, vista: { x: [70, 260], h: [14, 52], tone: 0xa8705f, lit: .22, every: 18 }, pier: { x: [66, 230], h: [9, 34], tone: 0x3a2458, lit: .42, every: 20 }, railyard: { x: [62, 210], h: [9, 24], tone: 0xc08a62, lit: .16, every: 20 } };
  const blocks = [];
  for (const [id, q] of Object.entries(TOWNS)) if (has(id)) for (let i = 0; i < n; i += Math.max(1, Math.round(q.every / seg))) {
    if (zone(i) !== id) continue;
    for (const s of [-1, 1]) for (let row = 0; row < (mobile ? 2 : 4); row++) {
      if (waterside(id, -s, i)) continue; const j = i * 11 + row * 7 + (s > 0 ? 3 : 0), f = (row + rnd(j)) / 4, x = q.x[0] + (q.x[1] - q.x[0]) * f, p = at(i, s * x), w = 15 + 13 * rnd(j + 1), d = 14 + 12 * rnd(j + 2);
      if (distLoop(p.x, p.z) < 54 || roadsDist(p.x, p.z) < 34 || !clearOf(p, 15) || blocks.some((b) => (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < 26 ** 2)) continue;
      const h = q.h[0] + (q.h[1] - q.h[0]) * (.35 + .65 * f) * rnd(j + 3) ** 1.4; blocks.push({ x: p.x, z: p.z, w, d, h, a: headingAt(i), q, j });
    }
  }
  if (blocks.length) {
    const day = { value: 0 }, mat = quiet(new T.ShaderMaterial({ fog: true, toneMapped: false, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), day },
      vertexShader: `#include <fog_pars_vertex>
       attribute vec3 tone;attribute vec2 lit;varying vec3 vP,vTone;varying vec2 vLit;varying vec3 vNo;
       void main(){vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
       vP=vec3(position.x*sc.x,(position.y+.5)*sc.y,position.z*sc.z);vNo=normal;vTone=tone;vLit=lit;
       vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
       #include <fog_vertex>
       }`,
      fragmentShader: `#include <common>
       #include <fog_pars_fragment>
       uniform float day;varying vec3 vP,vTone,vNo;varying vec2 vLit;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
       void main(){
        vec2 q=vec2(abs(vNo.x)>.5?vP.z:vP.x,vP.y)/vec2(3.1,3.7);vec2 id=floor(q),f=fract(q);
        float shape=smoothstep(.16,.24,f.x)*smoothstep(.86,.78,f.x)*smoothstep(.20,.28,f.y)*smoothstep(.84,.76,f.y),fine=1.-smoothstep(.35,1.1,max(fwidth(q.x),fwidth(q.y)));
        float r=h2(id+vLit.y*17.+abs(vNo.x)*31.),on=step(1.-vLit.x,r);
        vec3 wall=vTone*(.72+.34*abs(vNo.z)+.10*sin(vP.y*.9)),glass=wall*.45,glow=mix(vec3(1.,.62,.26),vec3(.52,.78,1.),step(.93,fract(r*37.)))*(.55+.6*fract(r*91.));
        vec3 c=mix(wall,mix(glass,glow,on),shape*fine);c=mix(c,mix(wall,mix(glass,vec3(1.,.66,.32)*.8,vLit.x),.42),1.-fine);
        if(vNo.y>.5)c=vTone*.5;
        float dark=1.-smoothstep(.03,.22,dot(vTone,vec3(.33)));vec3 lightWall=vec3(.44,.36,.35)*(.70+.36*abs(vNo.z));
        c=mix(c,mix(lightWall,lightWall*.55,shape*fine),day*dark); // the lap through the whole city passes night blocks in daylight
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
       }` }));
    const all = blocks.flatMap((b) => (b.h > 46 && rnd(b.j + 6) > .35 ? [b, { ...b, w: b.w * .62, d: b.d * .62, h: b.h * 1.24, j: b.j + 1 }] : [b])), geo = new T.BoxGeometry(), tone = new Float32Array(all.length * 3), lit = new Float32Array(all.length * 2), mesh = new T.InstancedMesh(geo, mat, all.length);
    all.forEach((b, k) => { mesh.setMatrixAt(k, tmp.makeRotationY(b.a).scale(new V(b.w, b.h, b.d)).setPosition(b.x, b.h / 2 - .2, b.z)); shade.set(b.q.tone).multiplyScalar(.7 + .6 * rnd(b.j + 9)).toArray(tone, k * 3); lit[k * 2] = b.q.lit * (.6 + .7 * rnd(b.j + 5)); lit[k * 2 + 1] = rnd(b.j); });
    geo.setAttribute('tone', new T.InstancedBufferAttribute(tone, 3)); geo.setAttribute('lit', new T.InstancedBufferAttribute(lit, 2)); mesh.frustumCulled = false; scene.add(mesh);
    ticks.push((t, x, z, idx, lite, dt) => { const to = ['downtown', 'pier'].includes(zone(idx)) || regions.length < 2 ? 0 : .9; day.value += (to - day.value) * Math.min(1, dt * 1.7); });
  }

  // ----- birds: gulls by the water, pigeons over the old town, slow vultures over the desert -----
  const BIRDS = { port: [0xf2f1ec, 26, 13, .5], vista: [0xf4efe6, 24, 11, .5], spillway: [0xffffff, 28, 12, .5], pier: [0xb9a6d8, 22, 10, .45], hills: [0x2b2430, 34, 17, .4], railyard: [0x5a5560, 17, 13, .8], highway: [0x2a211d, 46, 5, .16] };
  if (regions.some((id) => BIRDS[id])) {
    const w = [0, 0, -.32, 0, 0, .32, .62, .04, .05, .62, .04, .05, 0, 0, .32, 0, 0, -.32, .62, .04, -.16, .62, .04, .16, 1.5, 0, .3], pos = [];
    for (const s of [1, -1]) for (const tri of [[0, 1, 2], [6, 7, 8], [0, 7, 6], [0, 1, 7]]) for (const k of tri) pos.push(w[k * 3] * s, w[k * 3 + 1], w[k * 3 + 2]);
    pos.push(-.1, .02, -.5, .1, .02, -.5, 0, .02, .55); const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const count = 17, ph = new Float32Array(count * 4); for (let k = 0; k < count; k++) ph.set([rnd(k), rnd(k + 31), rnd(k + 63), rnd(k + 95)], k * 4); g.setAttribute('ph', new T.InstancedBufferAttribute(ph, 4)); g.instanceCount = count;
    const u = { uClock: CLOCK, hub: { value: new V() }, ink: { value: new T.Color() }, pace: { value: .5 } };
    const flock = new T.Mesh(g, quiet(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, vertexShader: `uniform float uClock,pace;uniform vec3 hub;attribute vec4 ph;varying float vL;
      void main(){float a=ph.x*6.283+uClock*pace*(.34+.2*ph.y),R=16.+30.*ph.z;vec3 dir=vec3(-sin(a),0.,cos(a)),out1=vec3(cos(a),0.,sin(a));
      float beat=sin(uClock*(6.+4.*ph.w)*(.4+pace)+ph.y*20.)*smoothstep(-.3,.5,sin(uClock*.6+ph.x*30.));
      vec3 p=position*(1.05+.4*ph.w);p.y+=abs(p.x)*beat*.55+abs(p.x)*.12;
      vec3 c=hub+out1*R+vec3(0.,(ph.w-.5)*9.+sin(uClock*.5+ph.y*9.)*1.4,0.);
      vL=.62+.38*smoothstep(-.4,.6,beat);gl_Position=projectionMatrix*modelViewMatrix*vec4(c+out1*(p.x-.25*p.y)+dir*p.z+vec3(0.,p.y+p.x*.18,0.),1.);}`,
      fragmentShader: 'uniform vec3 ink;varying float vL;void main(){gl_FragColor=vec4(ink*vL,1.);\n#include <colorspace_fragment>\n}' }))); flock.frustumCulled = false; scene.add(flock);
    ticks.push((t, x, z, idx) => { const b = BIRDS[zone(idx)], h = u.hub.value; flock.visible = !!b; if (!b) return; if ((h.x - x) ** 2 + (h.z - z) ** 2 > 190 ** 2) { const p = at(idx + Math.round(125 / seg), (Math.floor(t) % 2 ? 1 : -1) * 34); h.set(p.x, b[1], p.z); u.ink.value.set(b[0]); u.pace.value = b[3]; g.instanceCount = b[2]; } });
  }

  // ----- steam from the street vents downtown -----
  const vents = []; if (has('downtown')) for (let i = 20; i < n; i += Math.round(95 / seg)) if (zone(i) === 'downtown') { const p = at(i, (i % 2 ? 1 : -1) * 9.9); if (roadsDist(p.x, p.z) > 14 && !inTunnel(p.x, p.z)) vents.push(p); }
  if (vents.length) {
    const each = 6, spot = new Float32Array(vents.length * each * 4), g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)); vents.forEach((p, k) => { for (let q = 0; q < each; q++) spot.set([p.x, p.z, q / each + rnd(k) * .1, rnd(k * 9 + q)], (k * each + q) * 4); });
    g.setAttribute('base', new T.InstancedBufferAttribute(spot, 4)); g.instanceCount = vents.length * each;
    const m = new T.Mesh(g, quiet(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uClock: CLOCK, uGrain: GRAIN }, vertexShader: `uniform float uClock;attribute vec4 base;varying vec2 vU;varying float vA,vS;
      void main(){float life=fract(uClock*.21+base.z);vec3 spot=vec3(base.x+life*life*1.6*sin(base.w*9.),.1+life*4.6,base.y+life*life*1.5);float size=.8+life*3.2;vU=uv;vS=base.w;vA=smoothstep(0.,.12,life)*(1.-life)*(1.-life);${billboard('')}}`,
      fragmentShader: `uniform sampler2D uGrain;uniform float uClock;varying vec2 vU;varying float vA,vS;void main(){float d=length(vU-.5)*2.,k=texture2D(uGrain,vU*.45+vec2(vS,vS*3.-uClock*.05)).r;float a=smoothstep(1.,.2,d+(.5-k)*.9)*vA*.34;if(a<.004)discard;gl_FragColor=vec4(vec3(.74,.76,.86),a);}` })));
    m.frustumCulled = false; scene.add(m); ticks.push((t, x, z, idx) => { m.visible = zone(idx) === 'downtown'; });
  }

  // ----- petals, leaves and sand carried past the car -----
  const AIR = { railyard: [0xff5f9a, .55, .10], hills: [0xffa0a8, .5, .09], highway: [0xf0cf9c, 2.6, .05], spillway: [0xfff2c4, .45, .05] };
  if (regions.some((id) => AIR[id])) {
    const count = mobile ? 30 : 64, seedA = new Float32Array(count * 4), g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)); for (let k = 0; k < count; k++) seedA.set([rnd(k), rnd(k + 200), rnd(k + 400), rnd(k + 600)], k * 4); g.setAttribute('sd', new T.InstancedBufferAttribute(seedA, 4)); g.instanceCount = count;
    const u = { uClock: CLOCK, eye: { value: new V() }, ink: { value: new T.Color() }, gale: { value: 1 }, big: { value: .1 } };
    const m = new T.Mesh(g, quiet(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: `uniform float uClock,gale,big;uniform vec3 eye;attribute vec4 sd;varying float vA;varying vec2 vU;
      void main(){vec3 box=vec3(46.,3.4,46.),p=sd.xyz*box+vec3(uClock*gale*(1.4+sd.w),-uClock*(.35+.3*sd.w),uClock*gale*.7)+vec3(sin(uClock*1.3+sd.w*20.),sin(uClock*1.9+sd.x*20.)*.5,cos(uClock*1.1+sd.y*20.))*.6;
      vec3 r=mod(p-eye*vec3(1.,0.,1.),box);vec3 spot=vec3(eye.x+r.x-23.,.15+r.y,eye.z+r.z-23.);float d=length(spot.xz-eye.xz);vA=smoothstep(23.,15.,d)*smoothstep(3.,7.,d)*smoothstep(3.4,2.4,r.y)*smoothstep(0.,.3,r.y);
      float a=uClock*(1.5+2.*sd.w)+sd.x*30.;vec2 q=position.xy*vec2(1.,.35+.65*abs(sin(a)));q=mat2(cos(a*.6),-sin(a*.6),sin(a*.6),cos(a*.6))*q;vU=uv;
      vec4 mvPosition=modelViewMatrix*vec4(spot,1.);mvPosition.xy+=q*big*(.8+sd.w);gl_Position=projectionMatrix*mvPosition;}`,
      fragmentShader: 'uniform vec3 ink;varying float vA;varying vec2 vU;void main(){float d=length((vU-.5)*vec2(2.,2.6));if(d>1.)discard;gl_FragColor=vec4(ink*(.8+.3*vU.y),vA*.7);\n#include <colorspace_fragment>\n}' }))); m.frustumCulled = false; scene.add(m);
    ticks.push((t, x, z, idx, lite) => { const a = AIR[zone(idx)]; m.visible = !!a && !lite; if (!a) return; u.eye.value.set(x, 0, z); u.ink.value.set(a[0]); u.gale.value = a[1]; u.big.value = a[2] * 1.7; });
  }

  // ----- searchlights over the towers -----
  if (has('downtown')) {
    const g = new T.CylinderGeometry(17, 1.2, 260, 14, 1, true).translate(0, 130, 0), mat = quiet(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float vH;varying float vE;void main(){vH=uv.y;vec3 no=normalize(normalMatrix*normal);vec4 mvPosition=modelViewMatrix*vec4(position,1.);vE=abs(dot(no,normalize(-mvPosition.xyz)));gl_Position=projectionMatrix*mvPosition;}', fragmentShader: 'varying float vH,vE;void main(){gl_FragColor=vec4(vec3(.62,.72,1.)*pow(1.-vH,1.6)*vE*vE*.34,1.);}' }));
    const list = []; for (let k = 0; k < 5; k++) { let i = -1; for (let q = 0; q < 60; q++) { const w = Math.round((k * .2 + q * .013 + .07) * n) % n; if (zone(w) === 'downtown') { i = w; break; } } if (i < 0) continue; const p = at(i, (k % 2 ? 1 : -1) * 150), m = new T.Mesh(g, mat); m.position.set(p.x, 0, p.z); scene.add(m); list.push(m); }
    ticks.push((t, x, z, idx) => { const on = zone(idx) === 'downtown'; list.forEach((m, k) => { m.visible = on; m.rotation.set(.42 * Math.sin(t * .19 + k * 2), 0, .42 * Math.cos(t * .23 + k * 1.3)); }); });
  }

  // ----- fireworks over the pier -----
  if (has('pier')) {
    const shells = 3, each = mobile ? 46 : 84, g = new T.BufferGeometry(), dir = [], sh = []; for (let s = 0; s < shells; s++) for (let k = 0; k < each; k++) { const y = 1 - 2 * (k + .5) / each, a = k * 2.39996, r = Math.sqrt(1 - y * y), v = .82 + .3 * rnd(k + s * 100); dir.push(Math.cos(a) * r * v, y * v, Math.sin(a) * r * v); sh.push(s, rnd(k * 3 + s)); }
    g.setAttribute('position', new T.Float32BufferAttribute(dir, 3)); g.setAttribute('sh', new T.Float32BufferAttribute(sh, 2));
    const u = { life: { value: [9, 9, 9] }, hub: { value: [new V(), new V(), new V()] }, hue: { value: [new T.Color(), new T.Color(), new T.Color()] }, dpr: { value: 1 } }, hues = [0xff4f8f, 0x4fe6ff, 0xffc24a, 0xa77bff, 0x7dffb0];
    const m = new T.Points(g, quiet(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: `uniform float life[3];uniform vec3 hub[3];uniform vec3 hue[3];attribute vec2 sh;varying vec4 vC;
      void main(){int s=int(sh.x+.5);float t=life[0];vec3 h=hub[0],c=hue[0];if(s==1){t=life[1];h=hub[1];c=hue[1];}if(s==2){t=life[2];h=hub[2];c=hue[2];}
      float k=1.-exp(-t*1.9);vec3 p=h+position*30.*k-vec3(0.,t*t*2.6,0.);float fade=smoothstep(2.9,.9,t)*step(0.,t);float glit=.55+.45*sin(t*38.+sh.y*60.);
      vC=vec4(mix(c,vec3(1.,.96,.86),smoothstep(.5,0.,t))*mix(1.,glit,smoothstep(.9,1.8,t)),fade);vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=fade>0.?clamp(1050./-mvPosition.z,2.,12.):0.;}`,
      fragmentShader: 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC.rgb*vC.a*smoothstep(1.,.1,d)*1.4,1.);}' }))); m.frustumCulled = false; scene.add(m);
    const next = [1, 2.1, 3.6]; let last = 0;
    ticks.push((t, x, z, idx) => { m.visible = zone(idx) === 'pier'; const dt = Math.max(0, Math.min(.1, t - last)); if (t < last) next.fill(1); last = t; if (!m.visible) return; for (let s = 0; s < shells; s++) { u.life.value[s] += dt; next[s] -= dt; if (next[s] <= 0) { const j = Math.floor(t * 7) + s, p = at(idx + Math.round((130 + 90 * rnd(j)) / seg), 60 + 70 * rnd(j + 2)); u.hub.value[s].set(p.x, 52 + 26 * rnd(j + 5), p.z); u.hue.value[s].set(hues[j % 5]); u.life.value[s] = 0; next[s] = 4.4 + 3.4 * rnd(j + 7); } } });
  }

  // ----- hot-air balloons over the hills and the desert -----
  const airy = regions.filter((id) => id === 'hills' || id === 'highway');
  if (airy.length) {
    const prof = [[.02, 0], [.9, .5], [2.1, 1.7], [4.2, 4.4], [5.4, 7.2], [5.5, 9.2], [4.4, 11.6], [2.4, 13.1], [.01, 13.6]].map(([a, b]) => new T.Vector2(a, b + 2.4)), bag = new T.LatheGeometry(prof, 16).toNonIndexed(), basket = new T.BoxGeometry(1.5, 1.1, 1.5).toNonIndexed();
    const paint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; shade.set(f(Math.atan2(z, x))); for (let k = 0; k < 3; k++) shade.toArray(c, (i + k) * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
    const geo = mergeGeometries([paint(bag, (a) => (Math.floor((a + Math.PI) / (Math.PI / 8) + .01) % 2 ? 0xffffff : 0xf0523c)), paint(basket, () => 0x7a4d2c)]); geo.computeVertexNormals();
    const spots = airy.flatMap((id) => { const list = []; for (let i = 0; i < n; i++) if (zone(i) === id) list.push(i); return [.14, .3, .52, .72, .9].map((f, k) => ({ i: list[Math.floor(list.length * f)], x: (k % 2 ? 1 : -1) * (105 + 40 * rnd(k)), y: 38 + 30 * rnd(k + 3), k })); });
    const m = new T.InstancedMesh(geo, quiet(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x3a1f18 })), spots.length); spots.forEach((s, k) => m.setColorAt(k, shade.set([0xffffff, 0xffe9a8, 0xbfe6ff, 0xffc8d8, 0xd8ffd0][k % 5]))); m.frustumCulled = false; scene.add(m);
    ticks.push((t) => { spots.forEach((s, k) => { const p = at(s.i, s.x); m.setMatrixAt(k, tmp.makeRotationY(t * .05 + k).setPosition(p.x + 9 * Math.sin(t * .04 + k), s.y + 2.4 * Math.sin(t * .23 + k * 2), p.z + 9 * Math.cos(t * .033 + k))); }); m.instanceMatrix.needsUpdate = true; });
  }

  // ----- tumbleweeds crossing the desert road -----
  if (has('highway')) {
    const rings = []; for (let k = 0; k < 9; k++) rings.push(new T.TorusGeometry(.62 - .05 * (k % 4), .022, 3, 11).rotateX(k * .7).rotateY(k * 1.3)); const m = new T.InstancedMesh(mergeGeometries(rings), quiet(new T.MeshLambertMaterial({ color: 0x9a7240 })), 4); m.frustumCulled = false; scene.add(m);
    const weeds = Array.from({ length: 4 }, (_, k) => ({ x: 99, i: 0, k, wait: k * 2.5 })), spin = new M(); let last = 0;
    ticks.push((t, x, z, idx) => { m.visible = zone(idx) === 'highway' && !bridge(idx); const dt = Math.max(0, Math.min(.1, t - last)); last = t; if (!m.visible) return; for (const w of weeds) { w.x += dt * (4.6 + w.k * .7); if (w.x > 27) { w.wait -= dt; if (w.wait < 0) { w.i = idx + Math.round((95 + 45 * w.k) / seg); w.x = -25; w.wait = 1 + 3 * rnd(t + w.k); } } const p = at(w.i + w.x * .25 / seg, w.x), a = headingAt(((w.i % n) + n) % n); m.setMatrixAt(w.k, tmp.makeRotationY(a).multiply(spin.makeRotationZ(-w.x * 1.5)).setPosition(p.x, .62 + .42 * Math.abs(Math.sin(t * 2.7 + w.k * 2)), p.z)); } m.instanceMatrix.needsUpdate = true; });
  }

  const capOf = { highway: 0xdca878, hills: 0x7e9550, spillway: 0x86a455 };
  let count = 0;
  return {
    patches: meadow.length, blocks: blocks.length,
    /** t seconds of driving, x/z of the player, idx track sample */
    tick(t, x, z, idx, dt, lite) {
      CLOCK.value += dt; near.value.set(x, 0, z); reach.value = lite || mobile ? 58 : 104;
      const c = capOf[zone(idx)] || 0x8f8a78; CAP.value.set(c);
      if (count++ % 6 === 0) { const r = reach.value; for (const m of meadow) { const s = m.boundingSphere; m.visible = (s.center.x - x) ** 2 + (s.center.z - z) ** 2 < (r + s.radius) ** 2; } }
      for (const f of ticks) f(t, x, z, idx, lite, dt);
    },
  };
}
