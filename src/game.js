import {instrument,createRadar,styleFor,signatures,layouts,colors,routing} from './instruments.js';
import {rebuild,boroughs,zoneAt} from './metro.js';
import {streetscape} from './boulevard.js';
import {atmosphere} from './reborn.js';
import {streetAtlas} from './coast.js';
import { formShell, enamel, fitBody, PAINT, stockWing } from './bodywork.js';
import {makeStudio} from './studio.js';
import { CUPS, CUP_RIVALS, FEATS, cupById, newCup, scoreCup, cupTable, cupPlace, cupPrize, claimFeats } from './cups.js';
import { ROLES, station, chaseSpeed, cornerSpeed, pull, carEdge, heatStep, shift, unitsWanted, escapeTime, sight, BUST_TIME, hitDamage, beacon, afterCrash } from './pursuit.js';
import { createNature, seaMaterial, windy, skyUniforms, SKY_PARS, SKY_BODY, GRAIN, ROAD_PARS, ROAD_BASE, ROAD_LIGHT } from './nature.js';
import { createPhoto } from './photo.js';
import {intro,chapters,writeCampaign,endings} from './sunrise.js';
import {steerResponse,slideState,chassis, handling, draftPower, drivers} from './driving.js';
import * as THREE from 'three';
import { OutlineEffect } from 'three/examples/jsm/effects/OutlineEffect.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createRadio, STATIONS } from './music.js';
import { soundscape } from './soundscape.js';
import { createCarAudio } from './car-audio.js';
import { _L, LANG, setLang, translateDom } from './i18n.js';
import { createRearMirror } from './rear-mirror.js';
import { addTrackDetails } from './track-details.js';
import { addDistrictLandmark } from './district-landmarks.js';
import { planEnvModels, spawnEnvModels, cullEnvModels } from './env-models.js';
import { createDistrictFronts, DISTRICT_SURFACES, streetStyle, addCrossStreetFeatures } from './district-streets.js';
import { createWeather } from './weather.js';
import { CITY_ZONES, expandDistricts, createRoadCurve, roadPreview, drawRoadPreview } from './city-routes.js';
import { createFoliage } from './foliage.js';
import { PAINTS, VINYLS, createVinylSurface, vinylPreview } from './vinyls.js';
import { KIT, KIT_SKIP, KIT_COLORS, RIM_COLORS, measureCar, buildKit } from './bodykit.js';
// player settings (pause → settings)
const OPT = { motion:.75, assist:1, nav:1, intro:true, mph:false, north:false, needle:0, buttonScale:1, buttonOpacity:.85, hand:false, layout:{},  master: .9, sfx: .96, music:.72, fmVolume:.82, fx:.85, ui:.68, city:.74, voice:.76, spoken:false, dispatch:false, adaptive:true, output:0, steer: 1, tilt: 1, dz: 0.14, vib: true, diff: 1, mm: 1, mmA: 0.87, mmTrack: false, keys: {}, pad: {} };
try { Object.assign(OPT, JSON.parse(localStorage.getItem('owd_opt') || '{}')); } catch (e) { }
const saveOpt = () => { try { localStorage.setItem('owd_opt', JSON.stringify(OPT)); } catch (e) { } applyVolume(); };

// ---------- helpers ----------
const $ = (id) => document.getElementById(id);
// language: English by default, Russian by choice (the switch reloads the page)
translateDom();
const titleArt = $('t-art');
titleArt.addEventListener('error', () => { titleArt.hidden = true; });
if (window.ART.title) { titleArt.src = window.ART.title; document.documentElement.style.setProperty('--title-art', `url(${window.ART.title})`); } else titleArt.hidden = true;
// canvases (map, dials) draw with the page's own typefaces, so load them before the first frame needs them
for (const f of ['italic 900 20px "OWE Display"', '850 20px "OWE Display"', '700 20px "OWE Text"']) document.fonts?.load(f, 'Aя').catch(() => {});
// fullscreen (itch.io embeds the game in a frame; phones need landscape fullscreen)
for (const id of ['t-full', 'p-full']) { const b = $(id); if (!b) continue; const can = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); b.hidden = !can;
  b.onclick = () => { const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); } }; }
for (const id of ['t-lang', 'p-lang']) { const b = $(id); if (b) { b.innerHTML = LANG === 'en' ? '<b>EN</b> · RU' : 'EN · <b>RU</b>'; b.title = LANG === 'en' ? 'Русский язык' : 'English'; b.onclick = () => setLang(LANG === 'en' ? 'ru' : 'en'); } }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
let seed = 7;
const srand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const sr = (a, b) => a + srand() * (b - a);
const isTouch = ('ontouchstart' in window) || matchMedia('(pointer:coarse)').matches;

// ---------- visual styles ----------
const STYLES = {
  ps2: {
    label: 'PS2 ARCADE', sky: [0x2f7fe0, 0xd8eeff], fog: [0xd3e8fb, 220, 1100], hemi: [0xffffff, 0x7a9a6a, 1.5], sun: [0xfff2dc, 3.2], amb: [0xffffff, 0.45],
    grad: [140, 255], outline: 0.0052, ground: 0x6fae52, side: 0xd9d2c2, road: '#66708a', roadLine: '#ffffff', centre: '#ffd23f', grain: 'rgba(0,0,0,.18)',
    blds: [0xefe8d8, 0xdce3ee, 0xc4d4e6, 0xf3ead0, 0xd8c8b8, 0xb5c3d3, 0xe9d6c8], winDay: true, signs: ['#e8202a', '#1f5fe0', '#ffb21f', '#16a058', '#ff5a1f', '#7a3ad8'],
    trunk: 0x8a5a3a, leaf: 0x2fae4a, lampHead: 0xfff8e0,
    player: { color: 0x1d4fd8, stripe: 0xffffff, rim: 0xd9a520, num: 7 }, rival: { color: 0x34302c, stripe: 0xff8a00, rim: 0xc8c8c8, num: 10 },
    clouds: true, sunDisc: null, moon: false, post: null, lines: 'rgba(255,255,255,A)', linesBoost: ['rgba(255,178,31,.85)', 'rgba(255,255,255,.85)'],
  },
  manga: {
    label: 'MANGA INK', sky: [0x0d0d0d, 0x3a3a3a], fog: [0x3a3a3a, 160, 700], hemi: [0xffffff, 0x808080, 2.2], sun: [0xffffff, 3.6], amb: [0xffffff, 0.7],
    grad: [40, 140, 255], outline: 0.007, ground: 0xb8b8b8, side: 0xe6e6e6, road: '#8c8c8c', roadLine: '#ffffff', centre: '#ffffff', grain: 'rgba(0,0,0,.25)',
    blds: [0xf2f2f2, 0xdddddd, 0xc9c9c9, 0xe8e8e8, 0xd2d2d2], winManga: true, signs: ['#e3122e', '#ffffff'],
    trunk: 0x555555, leaf: 0x8a8a8a, lampHead: 0xffffff,
    player: { color: 0xf4f4f4, stripe: 0xe3122e, rim: 0x222222, num: 7 }, rival: { color: 0x2a2a2a, stripe: 0xf0f0f0, rim: 0xdddddd, num: 10 },
    clouds: false, sunDisc: 0xe3122e, moon: false, post: 'manga', lines: 'rgba(10,10,10,A)', linesBoost: ['rgba(227,18,46,.7)', 'rgba(10,10,10,.7)'],
  },
  neon: {
    label: 'NEON COMIC', sky: [0x0e0a2a, 0x3a1d5e], fog: [0x1d1245, 90, 520], hemi: [0x9a8cff, 0x2a1440, 1.6], sun: [0xffd8f2, 2.4], amb: [0x6a5aa0, 0.6],
    grad: [70, 160, 255], outline: 0.0042, ground: 0x221a3d, side: 0x6b5a8e, road: '#2b2740', roadLine: '#f4f0ff', centre: '#ffd23f', grain: 'rgba(0,0,0,.25)',
    blds: [0x3b2a6b, 0x23336a, 0x4d2160, 0x1f4b5e, 0x5e2546, 0x2e2a4f], winNeon: true, signs: ['#ff2d95', '#29f0ff', '#ffe14a', '#7cff6b', '#ff6a2a', '#b86bff'],
    trunk: 0x7a4a32, leaf: 0x1fae6a, lampHead: 0xfff0a8,
    player: { color: 0x2b4ee0, stripe: 0x37f3ff, rim: 0x37f3ff, num: 7, glow: true }, rival: { color: 0x3f5b26, stripe: 0xff8a00, rim: 0xff8a00, num: 10 },
    clouds: false, sunDisc: null, moon: true, post: null, lines: 'rgba(255,255,255,A)', linesBoost: ['rgba(79,232,255,.8)', 'rgba(255,45,149,.75)'],
  },
};
const STYLE_ID = 'ps2'; // single visual style for the game
const STY = STYLES[STYLE_ID];
const TOD_EARLY = () => DIST.time !== 'day';
// ---------- districts of San Ardo ----------
const DISTRICTS = {
  downtown: { id: 'downtown', name: _L('Даунтаун'), short: 'DOWNTOWN', seed: 7, time: 'dusk', panorama: 'horizon-downtown.webp', kind: 'city', gap: 0.07, hMul: 1, row2: 0.75, overpass: true, palms: 0.55, act: 0,
    desc: _L('Небоскрёбы, широкие проспекты и плотный трафик. Здесь начинается Чёрный список.'),
    ctrl: [[0, 0], [0, 300], [80, 430], [250, 470], [420, 400], [480, 220], [400, 70], [440, -120], [320, -270], [110, -250], [-20, -140]] },
  port: { id: 'port', name: _L('Порт Ардо'), short: 'PORT ARDO', seed: 21, time: 'night', panorama: 'horizon-port.webp', kind: 'port', gap: 0.2, hMul: 0.32, row2: 0.25, overpass: true, palms: 0, act: 1,
    desc: _L('Контейнеры, краны и туман над доками. Ночь, мокрый асфальт, узкие повороты.'),
    ctrl: [[0, 0], [0, 250], [50, 320], [210, 330], [270, 270], [290, 120], [380, 60], [470, 40], [500, -100], [430, -230], [260, -250], [180, -150], [60, -140]] },
  hills: { id: 'hills', name: _L('Холмы Мирадор'), short: 'MIRADOR HILLS', seed: 33, time: 'dawn', kind: 'villa', gap: 0.45, hMul: 0.22, row2: 0.12, overpass: false, palms: 0.85, ocean: true, act: 2,
    desc: _L('Серпантин между виллами, обрыв к океану и рассвет. Территория тач-ранов.'),
    ctrl: [[0, 0], [-60, 130], [20, 230], [-40, 340], [70, 440], [210, 420], [190, 300], [320, 250], [290, 130], [420, 60], [380, -90], [240, -110], [170, -230], [40, -200]] },
  highway: { id: 'highway', name: _L('Шоссе 101'), short: 'HIGHWAY 101', seed: 44, time: 'noon', kind: 'desert', gap: 0.62, hMul: 0.28, row2: 0.08, overpass: true, palms: 0.3, sand: true, act: 2,
    desc: _L('Промзона и пустыня, длинные прямые. Здесь копы ездят быстрее всех.'),
    ctrl: [[0, 0], [0, 520], [90, 620], [195, 622], [260, 594], [325, 622], [410, 620], [470, 620], [560, 520], [560, 150], [500, 60], [560, -60], [560, -180], [470, -260], [90, -260], [0, -170]] },
  vista: { id: 'vista', name: _L('Виста-бульвар'), short: 'VISTA BLVD', seed: 55, time: 'neon', kind: 'city', gap: 0.03, hMul: 1.25, row2: 0.9, overpass: false, palms: 0.6, act: 3,
    desc: _L('Неон, клубы и студии. Финальные гонки Чёрного списка.'),
    ctrl: [[0, 0], [10, 190], [130, 260], [160, 410], [218, 428], [266, 416], [340, 440], [400, 310], [300, 210], [420, 120], [430, -60], [300, -170], [170, -90], [70, -190], [-40, -110]] },
  railyard: { id: 'railyard', name: _L('Западные депо'), short: 'WEST RAILYARDS', seed: 67, time: 'night', kind: 'port', gap: .34, hMul: .24, row2: .2, overpass: true, palms: 0, act: 0, expansion: true,
    desc: _L('Длинная прямая вдоль путей и тесные связки между грузовыми ангарами.'),
    ctrl: [[0, 0], [0, 185], [0, 345], [0, 420], [40, 510], [255, 530], [470, 500], [515, 390], [485, 275], [375, 260], [345, 195], [445, 145], [485, -80], [390, -205], [175, -245], [38, -175], [0, -105]] },
  spillway: { id: 'spillway', name: _L('Водосброс'), short: 'THE SPILLWAY', seed: 71, time: 'noon', kind: 'desert', gap: .51, hMul: .24, row2: .09, overpass: true, palms: .08, sand: true, act: 0, expansion: true,
    desc: _L('Разгон вдоль водосброса, широкие развороты и быстрая шикана под эстакадой.'),
    ctrl: [[0, 0], [0, 195], [0, 350], [0, 440], [95, 550], [240, 520], [260, 450], [370, 430], [415, 480], [570, 455], [650, 305], [635, 160], [515, 95], [595, -40], [565, -165], [375, -255], [155, -205], [0, -115]] },
  pier: { id: 'pier', name: _L('Набережная Пасифик'), short: 'PACIFIC PIER', seed: 79, time: 'dawn', kind: 'villa', gap: .44, hMul: .25, row2: .19, overpass: false, palms: .78, ocean: true, act: 0, expansion: true,
    desc: _L('Океанская набережная с длинным променадом и узкими поворотами в кварталах у пирса.'),
    ctrl: [[0, 0], [0, 175], [0, 345], [0, 415], [125, 500], [255, 455], [305, 385], [390, 410], [510, 395], [575, 295], [575, 135], [575, -70], [510, -215], [300, -260], [185, -205], [96, -275], [20, -200], [0, -100]] },
};
rebuild(DISTRICTS,LANG==='en');
expandDistricts(DISTRICTS, LANG);
const REGIONS = Object.values(DISTRICTS).filter(district => !district.region);
const sectorsOf = (region) => [DISTRICTS[region], ...Object.values(DISTRICTS).filter(district => district.region === region)];
let DIST_ID = 'downtown';
// what grows and what is built in each district
const BIOME = { downtown: 'city', vista: 'city', port: 'port', railyard: 'city', hills: 'villa', pier: 'beach', highway: 'desert', spillway: 'beach' };
try {
  const requested = new URLSearchParams(location.search).get('d');
  const previous = localStorage.getItem('owd_district');
  DIST_ID = [requested, previous].find((id) => Object.prototype.hasOwnProperty.call(DISTRICTS, id)) || 'downtown';
} catch (error) { }
const DIST = DISTRICTS[DIST_ID];
const REGION_ID = DIST.region || DIST.id;
const METRO=DIST_ID==='sunrise';
const localZone=i=>METRO?zoneAt(i,N):REGION_ID;
const coastZone=id=>['vista','spillway','pier','port'].includes(id);
// the 101 leaves town over the bay bridge; past it the road runs on dry land
const onBridge=i=>{ if(!METRO){const m=wrap(Math.round(i))*SEG;return m<440||m>TRACK_LEN-80;} const m=(wrap(Math.round(i))-Math.round(boroughs.indexOf('highway')*N/8))*SEG;return m>-120&&m<330; };
const waterside=(id,side,i=0)=>id==='highway'?onBridge(i):(id==='port'?side===1:side===-1&&coastZone(id));
// Set lighting before creating the sky, scene materials and weather.
const profileStage=(()=>{try{const slot=+(localStorage.getItem('owd_slot')||1);return JSON.parse(localStorage.getItem(slot===1?'bl_save_v1':'bl_save_v1_s'+slot)||'{}').beaten?.length||0}catch{return 0}})();
const timeForStage=n=>n>=9?'dawn':n>=4?'night':n>=2?'neon':'dusk';
if(METRO) DIST.time=timeForStage(profileStage);
else if(profileStage>0&&profileStage<10)DIST.time=timeForStage(profileStage);
const NIGHT = DIST.time==='night'||DIST.time==='neon';
const pacific=REGION_ID!=='port'||DIST.time!=='night';
if(pacific)DIST.panorama='sa-sky.webp';
const SURFACE = DISTRICT_SURFACES[REGION_ID];
// photo-scanned surfaces per district (Poly Haven CC0, from Belovida/game-textures)
const TEXSET = {
  downtown: { road: 'road_downtown', walk: 'walk_pavers' }, vista: { road: 'road_vista', walk: 'walk_checker' },
  port: { road: 'road_port', walk: 'walk_antiskid', gnd: 'gnd_gravelroad' }, railyard: { road: 'road_railyard', walk: 'walk_antiskid', gnd: 'gnd_gravelroad' },
  hills: { road: 'road_hills', walk: 'walk_cobble', gnd: 'gnd_witheredgrass' }, pier: { road: 'road_pier', walk: 'walk_brick', gnd: 'gnd_sand' },
  highway: { road: 'road_highway', walk: 'walk_concrete', gnd: 'gnd_dry' }, spillway: { road: 'road_spillway', walk: 'walk_concrete', gnd: 'gnd_redsand' },
}[REGION_ID] || { road: 'asphalt', walk: 'concrete' };
const tint = (c, k = 0.55) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k);
seed = DIST.seed;
const ui = document.documentElement.style;
ui.setProperty('--tuner-art', `url(${window.ART.tuner})`);
ui.setProperty('--muscle-art', `url(${window.ART.muscle})`);
ui.setProperty('--tank-art', `url(${window.ART.tank})`);
ui.setProperty('--diablo-art', `url(${window.ART.diablo})`);
const artUrl = (key) => `url("${window.ART[key]}")`;
for (const [property, key] of Object.entries({ 'quick-art': 'launch', 'finish-art': 'finish', 'busted-art': 'roadblock' })) {
  ui.setProperty('--' + property, artUrl(key));
}

// ---------- renderer ----------
const host = $('game');
const renderer = new THREE.WebGLRenderer({ antialias: !isTouch, powerPreference: 'high-performance' });
const PR = Math.min(devicePixelRatio, isTouch ? 1.25 : 1.75, Math.max(.7,Math.sqrt((isTouch?1580000:3500000)/(innerWidth*innerHeight))));
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(STY.sky[0]);
host.appendChild(renderer.domElement);
if (!isTouch) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
const scene = new THREE.Scene();
// Coastal districts climb away from the sea. Keep road markings, scenery,
// traffic, particles and all dynamic shadows on one continuous plane.
const slope = REGION_ID==='spillway'?.041:REGION_ID==='hills'?-.068:REGION_ID==='highway'?.023:0;
const roadAltitude=x=>x*slope;
if(slope){scene.matrixAutoUpdate=false;scene.matrix.elements[1]=slope;scene.matrixWorldNeedsUpdate=true;}
scene.fog = new THREE.Fog(...STY.fog);
const camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.5, 2600);
const REAL = STYLE_ID === 'ps2';
if (REAL) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; }
const effect = new OutlineEffect(renderer, { defaultThickness: REAL ? 0.0032 : STY.outline, defaultColor: [0, 0, 0], defaultAlpha: 1 });
const TL = new THREE.TextureLoader(); const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const asset = (u) => (window.__ASSETS && window.__ASSETS[u]) || u;
const environmentTextures = new Map();
function ptex(name, rx = 1, ry = 1, srgb = true) {
  const key = name + (srgb ? ':color' : ':data');
  let source = environmentTextures.get(key);
  if (!source) {
    source = TL.load(asset('tex/' + name));
    source.wrapS = source.wrapT = THREE.RepeatWrapping;
    source.anisotropy = ANISO;
    if (srgb) source.colorSpace = THREE.SRGBColorSpace;
    environmentTextures.set(key, source);
  }
  // Different tiles share the same image and GPU texture, with their own UV repeat.
  const texture = source.clone();
  texture.repeat.set(rx, ry);
  return texture;
}
function pbr(name, rx, ry, extra = {}) { return new THREE.MeshStandardMaterial({ map: ptex(name + '_c.webp', rx, ry), normalMap: ptex(name + '_n.webp', rx, ry, false), roughness: 0.9, metalness: 0, ...extra }); }

// manga post-process: ink, screentone, red accents only
let rt = null, postScene = null, postCam = null, postMat = null;
if (STY.post === 'manga') {
  rt = new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR);
  postMat = new THREE.ShaderMaterial({
    uniforms: { tD: { value: rt.texture }, sc: { value: Math.max(1, PR) } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tD;uniform float sc;varying vec2 vUv;
      void main(){vec3 c=pow(max(texture2D(tD,vUv).rgb,0.),vec3(1./2.2));
        float l=dot(c,vec3(.299,.587,.114));vec2 p=gl_FragCoord.xy/sc;
        float hatch=step(.5,fract((p.x+p.y)/5.));float dots=step(length(fract(p/4.)-.5),.24);
        vec3 ink=vec3(.05),paper=vec3(.97,.96,.93),o;
        if(l<.1)o=ink;else if(l<.24)o=mix(paper,ink,hatch);else if(l<.45)o=mix(paper,ink,dots);else o=paper;
        bool red=c.r>.3&&c.r>c.g*1.8&&c.r>c.b*1.5;
        if(red)o=l<.12?ink:vec3(.89,.07,.18);
        gl_FragColor=vec4(o,1.);}`,
    depthTest: false, depthWrite: false,
  });
  postScene = new THREE.Scene(); postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  if (rt) rt.setSize(innerWidth * PR, innerHeight * PR);
  sizeLines(); weather.resize(innerWidth, innerHeight); rearMirror.invalidate();
});

// toon gradient
const gArr = []; STY.grad.forEach((v) => gArr.push(v, v, v, 255));
const grad = new THREE.DataTexture(new Uint8Array(gArr), STY.grad.length, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const toon = (color, extra = {}) => REAL ? new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...extra }) : new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
const noOutline = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
const thick = (m, t) => { m.userData.outlineParameters = { thickness: t }; return m; };

const hemiL = new THREE.HemisphereLight(STY.hemi[0], STY.hemi[1], REAL ? 0.35 : STY.hemi[2]); scene.add(hemiL);
const sun = new THREE.DirectionalLight(STY.sun[0], STY.sun[1]); sun.position.set(120, 200, 60); scene.add(sun); scene.add(sun.target);
if (!isTouch) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 10; sc.far = 500; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; }
if (!REAL) scene.add(new THREE.AmbientLight(STY.amb[0], STY.amb[1]));
const SUN_DIR = REAL ? new THREE.Vector3(0.554, 0.743, 0.375) : new THREE.Vector3(0.45, 0.85, 0.25);
if (REAL && !TOD_EARLY()) { sun.intensity = 2.6; sun.color.set(0xfff1dc); }

// sky dome (follows camera)
const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 24, 12), noOutline(new THREE.ShaderMaterial({
  uniforms: {
    top: { value: new THREE.Color(STY.sky[0]) }, bot: { value: new THREE.Color(STY.sky[1]) },
    panorama: { value: null }, panoramaWeight: { value: 0 }, panoramaLoaded: { value: 0 },
    sunRay:{value:new THREE.Vector3(0,.1,1)},solar:{value:0},...skyUniforms(),
    panoramaHorizon: { value: pacific?.185:.309 },
    skyCast:{value:new THREE.Vector3(...(DIST.time==='night'?[.17,.24,.42]:DIST.time==='neon'?[.69,.46,.85]:[1,1,1]))},
  },
  vertexShader: `varying vec3 skyRay;
    void main() {
      skyRay = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: `uniform vec3 top, bot, skyCast, sunRay;
    uniform float solar;
    uniform sampler2D panorama;
    uniform float panoramaWeight, panoramaLoaded, panoramaHorizon;
    ${SKY_PARS}
    varying vec3 skyRay;
    void main() {
      vec3 ray = normalize(skyRay);
      vec3 gradient = mix(bot, top, clamp(pow(max(ray.y, 0.), .6) * 1.3, 0., 1.));
      gl_FragColor = vec4(gradient, 1.);
      if (panoramaLoaded > .5 && panoramaWeight > 0.) {
        float heading = fract(atan(ray.x, ray.z) / 6.2831853 + .43);
        float elevation = clamp(panoramaHorizon + ray.y * .93, .002, .998);
        vec3 painted = texture2D(panorama, vec2(heading, elevation)).rgb;
        float seam = min(heading, 1. - heading);
        if (seam < .018) {
          vec3 opposite = texture2D(panorama, vec2(1. - heading, elevation)).rgb;
          painted = mix(opposite, painted, .5 + .5 * smoothstep(0., .018, seam));
        }
        float coverage = smoothstep(-.28, -.07, ray.y) * (1. - smoothstep(.59, .91, ray.y));
        gl_FragColor.rgb = mix(gradient, linearToOutputTexel(vec4(painted, 1.)).rgb*skyCast, coverage * panoramaWeight);
      }
${SKY_BODY}
      float d=distance(ray,normalize(sunRay));
      float disk=1.-smoothstep(.038,.042,d);
      gl_FragColor.rgb+=solar*vec3(1.,.47,.14)*(.64*exp(-d*7.)+.6*exp(-d*27.));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,1.,.84),min(solar*1.65,1.)*disk);
    }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
})));
sky.renderOrder = -10; scene.add(sky);
const TOD = {
  dusk: { top: 0x96402b, bot: 0xffa366, fog: [0xb16c50, 230, 1120], exp: .98, env: .60, hemi: [0xffb389, 0x615564, 1.4], sun: [0xffb979, 2.25], pos: [-230, 115, -95] },
  night: { top: 0x060a16, bot: 0x26344c, fog: [0x1a2538, 50, 600], exp: 1.0, env: 0.28, hemi: [0x7f93c0, 0x1a1f2a, 0.9], sun: [0x9fb6ff, 1.1], pos: [-120, 160, -80] },
  neon: { top: 0x08031a, bot: 0x3a1450, fog: [0x1d0f33, 50, 600], exp: 0.9, env: 0.3, hemi: [0xb48cff, 0x2a1030, 1.0], sun: [0xff9ad8, 1.0], pos: [100, 150, -60] },
  dawn: { top: 0x2f4f95, bot: 0xffb27a, fog: [0xf2c0a0, 220, 1200], exp: 1.0, env: 0.75, hemi: [0xffd6b8, 0x5a6a80, 1.3], sun: [0xffa766, 2.4], pos: [-300, 70, 220] },
  noon: { top: 0x3f8ee8, bot: 0xf2e2c4, fog: [0xeadcc0, 260, 1500], exp: 1.08, env: 1, hemi: [0xffffff, 0xb89a6a, 1.5], sun: [0xfff4dc, 3.0], pos: [60, 260, 40] },
}[DIST.time];
if (TOD) {
  sky.material.uniforms.top.value.set(TOD.top); sky.material.uniforms.bot.value.set(TOD.bot);
  renderer.toneMappingExposure = TOD.exp;
}
if (REAL) {
  sky.visible = false;
  scene.fog.color.set(0xc9d4e3); scene.fog.near = 260; scene.fog.far = 1500;
  if (TOD) { sky.visible = DIST.time !== 'noon'; scene.fog.color.set(TOD.fog[0]); scene.fog.near = TOD.fog[1]; scene.fog.far = TOD.fog[2]; }
}
if (TOD) { hemiL.color.set(TOD.hemi[0]); hemiL.groundColor.set(TOD.hemi[1]); hemiL.intensity = TOD.hemi[2] * (REAL ? (NIGHT ? 0.6 : 0.3) : 1); sun.color.set(TOD.sun[0]); sun.intensity = TOD.sun[1]; sun.position.set(...TOD.pos); }
if (STY.moon || STY.sunDisc) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(STY.moon ? 30 : 120, 40), noOutline(new THREE.MeshBasicMaterial({ color: STY.moon ? 0xfff3c4 : STY.sunDisc, fog: false })));
  m.position.set(-500, STY.moon ? 260 : 70, 700); m.lookAt(0, 0, 0); sky.add(m);
}
if (STY.clouds && !REAL) {
  const ctex = canvasTex(256, 128, (c, w, h) => {
    const blobs = [[60, 80, 40], [110, 60, 52], [165, 72, 44], [205, 88, 30], [90, 96, 34], [140, 96, 38]];
    c.fillStyle = '#fff'; blobs.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(150,175,215,.45)'; c.fillRect(0, 96, w, h);
  });
  const cm = noOutline(new THREE.SpriteMaterial({ map: ctex, fog: false, depthWrite: false }));
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(cm); const a = (i / 16) * Math.PI * 2 + rand(-.2, .2), d = rand(650, 850);
    s.position.set(Math.cos(a) * d, rand(90, 260), Math.sin(a) * d); const k = rand(140, 260); s.scale.set(k, k / 2, 1); sky.add(s);
  }
}

if(REAL){
  sky.visible=true;
  hemiL.intensity=NIGHT?1.26:1.49;
  hemiL.groundColor.set(NIGHT?0x614472:0xb5866c);
  if(!NIGHT)hemiL.color.set(0xffe4dc);
  sun.intensity=NIGHT?1.6:2.85;
}
const beams = new THREE.SpotLight(0xffedc5,0,48,.55,.63,1.4);
if(!isTouch){scene.add(beams,beams.target);}
const weather = createWeather({
  district: REGION_ID, night: NIGHT, scene, sky, sun, hemisphere: hemiL, canvas: $('weather-fx'),
  mobile: isTouch, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
});
weather.resize(innerWidth, innerHeight);
if (DIST.panorama) TL.load(asset('tex/' + DIST.panorama), (texture) => {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  sky.material.uniforms.panorama.value = texture;
  sky.material.uniforms.panoramaLoaded.value = 1;
});
if (REAL) TL.load(asset('tex/sky.webp'), (texture) => {
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!TOD) weather.setClearBackground(texture);
  if (TOD) scene.environmentIntensity = Math.max(.68,TOD.env);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(texture).texture;
  pmrem.dispose();
});

// ---------- track ----------
const curve = createRoadCurve(DIST);
const N = METRO ? 2880 : 1600;
const P = curve.getSpacedPoints(N).slice(0, N);
const TRACK_LEN = curve.getLength();
const SPRINT_FINISH = DIST.sprintFraction ? Math.round(N * DIST.sprintFraction) : null;
const downtownDistance = () => roadPreview(DISTRICTS.downtown).length;
const SEG = TRACK_LEN / N;
const TAN = [], NRM = [], CURV = [];
for (let i = 0; i < N; i++) {
  const a = P[(i - 1 + N) % N], b = P[(i + 1) % N];
  const t = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
  TAN.push(t); NRM.push(new THREE.Vector3(-t.z, 0, t.x));
}
for (let i = 0; i < N; i++) { const t1 = TAN[i], t2 = TAN[(i + 18) % N]; CURV.push(Math.acos(clamp(t1.x * t2.x + t1.z * t2.z, -1, 1))); }
const HW = 11; let LAPS = 2;
const wrap = (i) => ((i % N) + N) % N;
function trackPoint(t, d) {
  const i = Math.floor(t), f = t - i, a = P[wrap(i)], b = P[wrap(i + 1)], n = NRM[wrap(i)];
  return new THREE.Vector3(lerp(a.x, b.x, f) + n.x * d, 0, lerp(a.z, b.z, f) + n.z * d);
}
function headingAt(t) { const tg = TAN[wrap(Math.floor(t))]; return Math.atan2(tg.x, tg.z); }
function nearestIdx(x, z, guess, win = 28) {
  let best = guess, bd = Infinity;
  for (let k = -win; k <= win; k++) { const i = wrap(guess + k), p = P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
function distLoop(x, z) { let bd = Infinity; for (let i = 0; i < N; i += 3) { const p = P[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) bd = d; } return Math.sqrt(bd); }
function distToTrack(x, z) { return Math.min(distLoop(x, z), roadsDist(x, z)); }
// surface height under a car: loop asphalt 0.03, loop sidewalk 0.35, raised cross street 0.37, its sidewalks 0.5 (cars used to sit at y=0 and sank into them)
function groundY(x, z) {
  const dl = distLoop(x, z); if (dl < HW - 0.5) return 0.03;
  let y = dl < HW + 5 ? 0.35 : 0;
  for (const r of ROADS) { const t = (x - r.ax) * r.dx + (z - r.az) * r.dz; if (t < -0.5 || t > r.len + 0.5) continue; const lat = Math.abs((x - r.ax) * -r.dz + (z - r.az) * r.dx); if (lat < HW) y = Math.max(y, 0.37); else if (lat < HW + 5) y = Math.max(y, 0.5); }
  for (const q of PLAZAS) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r) y = Math.max(y, 0.37); else if (d < q.r + 5) y = Math.max(y, 0.5); }
  return y;
}
// ---------- open world: cross streets through the district ----------
const RACE_TYPES_PRE = { circuit: _L('Круг'), sprint: _L('Спринт'), knockout: _L('Нокаут'), drag: _L('Драг'), drift: _L('Дрифт'), speedtrap: _L('Ловушка'), timeattack: _L('На время'), nearmiss: _L('Впритирку'), escape: _L('Погоня') };
const ROADS = [], COLL = [], LAMPS = [], PLAZAS = [];
function segDist(x, z, r) { const t = clamp((x - r.ax) * r.dx + (z - r.az) * r.dz, 0, r.len); const px = r.ax + r.dx * t, pz = r.az + r.dz * t; return Math.hypot(x - px, z - pz); }
function roadsDist(x, z) { let d = Infinity; for (const r of ROADS) d = Math.min(d, segDist(x, z, r)); for (const q of PLAZAS) d = Math.min(d, Math.hypot(x - q.x, z - q.z) - (q.r - HW)); return d; }
{
  const poly = P.filter((_, i) => i % 4 === 0);
  const inside = (x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; };
  const cand = [];
  for (let i = 60; i < N - 60; i += 20) for (let j = i + Math.round(N * 0.18); j < Math.min(N - 60, i + Math.round(N * 0.82)); j += 20) {
    const A = P[i], B = P[j], L = Math.hypot(B.x - A.x, B.z - A.z); if (L < 170 || L > (METRO?2080:1100)) continue;
    const dx = (B.x - A.x) / L, dz = (B.z - A.z) / L; let ok = true;
    // side streets meet the loop close to a right angle, otherwise their pavement would spill onto the racing line
    const sa = Math.abs(dx * TAN[i].z - dz * TAN[i].x), sb = Math.abs(dx * TAN[j].z - dz * TAN[j].x); if (sa < .78 || sb < .78) continue;
    for (let t = HW + 50; t < L - HW - 50 && ok; t += 12) { const x = A.x + dx * t, z = A.z + dz * t; if (distLoop(x, z) < HW + 36 || !inside(x, z)) ok = false; }
    if (ok) cand.push({ i, j, L, A, B, dx, dz });
  }
  cand.sort((a, b) => b.L - a.L);
  for (const c of cand) {
    if (ROADS.length >= (METRO?8:4)) break;
    const far = ROADS.every((r) => { for (let t = 0; t <= c.L; t += 15) if (segDist(c.A.x + c.dx * t, c.A.z + c.dz * t, r) < 62) return false; return Math.min(Math.abs(r.i - c.i), Math.abs(r.i - c.j), Math.abs(r.j - c.i), Math.abs(r.j - c.j)) > 90; });
    if (far) {
      const gap = (i) => { const s = Math.abs(c.dx * TAN[i].z - c.dz * TAN[i].x); return (HW + (HW + 5) * Math.sqrt(1 - s * s)) / s; }, g0 = gap(c.i), g1 = gap(c.j);
      const ax = c.A.x + c.dx * g0, az = c.A.z + c.dz * g0, len = c.L - g0 - g1; ROADS.push({ i: c.i, j: c.j, ax, az, dx: c.dx, dz: c.dz, len, ang: Math.atan2(c.dx, c.dz) }); }
  }
  // outer avenues: from the loop out into the suburbs; each ends in a plaza with a place to find (diner, gas station, lookout, car meet)
  let seaX = Infinity; if (DIST.ocean) { seaX = -Infinity; for (const p of P) seaX = Math.max(seaX, p.x); seaX += 60; }
  const PR = 28, TYPES = ['diner', 'gas', 'lookout', 'meet'];
  for (let tries = 0; PLAZAS.length < 4 && tries < 160; tries++) {
    const i = Math.round(((tries * 0.6180339 + DIST.seed * 0.137) % 1) * N); if (i < 100 || i > N - 100) continue;
    const p = P[i], n = NRM[i];
    for (const side of [1, -1]) {
      if (PLAZAS.length >= 4) break;
      if (inside(p.x + n.x * side * (HW + 50), p.z + n.z * side * (HW + 50))) continue;
      if (waterside(localZone(i),side,i)) continue;
      const dx = n.x * side, dz = n.z * side, len = 230 + ((tries * 7) % 5) * 40, cx = p.x + dx * (HW + len), cz = p.z + dz * (HW + len);
      let ok = Math.hypot(cx-300,cz-150)<1180 && cx < seaX - PR && Math.abs(cx - 300) < 1350 - PR && Math.abs(cz - 150) < 1350 - PR && PLAZAS.every((q) => Math.hypot(q.x - cx, q.z - cz) > 280);
      for (let t = HW + 36; t <= HW + len + PR + 12 && ok; t += 10) { const x = p.x + dx * t, z = p.z + dz * t; if (distLoop(x, z) < Math.min(t, 170) - 22 || inside(x, z) || x > seaX || ROADS.some((r) => segDist(x, z, r) < 70)) ok = false; }
      if (!ok) continue;
      ROADS.push({ i, j: i, ax: p.x + dx * HW, az: p.z + dz * HW, dx, dz, len, ang: Math.atan2(dx, dz), outer: true });
      PLAZAS.push({ id: PLAZAS.length, x: cx, z: cz, r: PR, dx, dz, type: TYPES[(PLAZAS.length + DIST.seed) % 4] });
    }
  }
}
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2;
  const context = c.getContext('2d');
  context.scale(2, 2);
  draw(context, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; return t;
}
function ribbon(o0, o1, y, mat, vScale = 12) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = P[wrap(i)], n = NRM[wrap(i)];
    pos.push(p.x + n.x * o0, y, p.z + n.z * o0, p.x + n.x * o1, y, p.z + n.z * o1);
    const v = i * SEG / vScale; uv.push(0, v, 1, v);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('lane', new THREE.Float32BufferAttribute(Array.from({ length: N + 1 }, (_, i) => { const t = TAN[wrap(i)]; return [t.x, t.z, t.x, t.z]; }).flat(), 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}
const roadTex = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = STY.road; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < .5 ? STY.grain : 'rgba(255,255,255,.06)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  c.fillStyle = STY.roadLine; c.fillRect(6, 0, 7, h); c.fillRect(w - 13, 0, 7, h);
  c.fillStyle = STY.centre; c.fillRect(w / 2 - 5, 0, 4, h); c.fillRect(w / 2 + 1, 0, 4, h);
  c.fillStyle = STY.roadLine; c.fillRect(w / 4 - 3, 0, 5, h / 2); c.fillRect(3 * w / 4 - 2, 0, 5, h / 2);
}, true);
const roadGlow={amount:{value:.16},left:{value:new THREE.Color(0xffb956)},right:{value:new THREE.Color(0xff682f)},town:{value:.3},dust:{value:0},tone:{value:new THREE.Color(0xc79a6c)}};
const districtLight=atmosphere({sky,sun,hemi:hemiL,scene,weather,road:roadGlow,zone:localZone,n:N,headingAt,regions:boroughs,metro:METRO});
if (REAL) {
  const asphalt=weather.addRoad(noOutline(pbr(TEXSET.road,7,4,{color:tint(SURFACE.asphalt),roughness:SURFACE.roughness})));
  asphalt.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{wetLight:roadGlow.amount,refLeft:roadGlow.left,refRight:roadGlow.right,town:roadGlow.town,dust:roadGlow.dust,dustTone:roadGlow.tone,uGrain:GRAIN});
    shader.vertexShader='attribute vec2 lane;varying vec2 vTan;varying vec3 vRoadW;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTan=lane;vRoadW=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=ROAD_PARS+'\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+ROAD_BASE).replace('#include <opaque_fragment>',ROAD_LIGHT+'\n#include <opaque_fragment>');
  };
  ribbon(-HW,HW,.03,asphalt);
  const lineTex = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f4f4'; c.fillRect(6, 0, 7, h); c.fillRect(w - 13, 0, 7, h); c.fillStyle = '#ffcc2a'; c.fillRect(w / 2 - 5, 0, 4, h); c.fillRect(w / 2 + 1, 0, 4, h); c.fillStyle = '#f0f0f0'; c.fillRect(w / 4 - 3, 0, 5, h / 2); c.fillRect(3 * w / 4 - 2, 0, 5, h / 2); }, true);
  ribbon(-HW, HW, 0.035, noOutline(new THREE.MeshStandardMaterial({ map: lineTex, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
} else ribbon(-HW, HW, 0.03, noOutline(toon(0xffffff, { map: roadTex })));
const sideMat = REAL ? noOutline(pbr(TEXSET.walk, 2, 5, { color: tint(SURFACE.sidewalk, 0.6) })) : toon(STY.side);
ribbon(-HW - 5, -HW, 0.35, sideMat);
ribbon(HW, HW + 5, 0.35, sideMat);
const curbTex = canvasTex(32, 64, (c, w, h) => {
  c.fillStyle = '#bcb5aa'; c.fillRect(0,0,w,h);c.fillStyle='#746d64';c.fillRect(0,0,w,2);
}, true);
const curbMat = noOutline(toon(0xffffff, { map: curbTex }));
ribbon(-HW - .58, -HW - .12, .354, curbMat, 4);
ribbon(HW + .12, HW + .58, .354, curbMat, 4);
// The upright side of the kerb. Without it the ground shows through under the raised pavement.
for (const s of [-1, 1]) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const p = P[wrap(i)], n = NRM[wrap(i)]; for (const y of [-.02, .356]) { pos.push(p.x + n.x * s * HW, y, p.z + n.z * s * HW); uv.push(y > 0 ? 1 : 0, i * SEG / 4); } if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, noOutline(new THREE.MeshLambertMaterial({ map: curbTex, color: 0xd8d2c8, emissive: 0x4a4742, side: THREE.DoubleSide }))));
}
// Keep terrain below the road and quay. Smaller triangles prevent depth
// interpolation drift on shallow viewing angles near the suspension bridge.
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 80, 80), noOutline(REAL ? (TEXSET.gnd ? pbr(TEXSET.gnd, 600, 600, { color: 0xf2eee6 }) : DIST.sand ? pbr('gravel', 500, 500, { color: 0xffe6b4 }) : DIST.kind === 'port' ? pbr('gravel', 500, 500, { color: 0x707976 }) : ['downtown', 'vista'].includes(REGION_ID) ? pbr('concrete', 260, 260, { color: REGION_ID === 'downtown' ? 0x4a5060 : 0x9c8f86 }) : pbr('grass', 700, 700, { color: 0xb8d0a0 })) : toon(STY.ground))); g.rotation.x = -Math.PI / 2; g.position.set(300, -.05, 150); g.material.polygonOffset=true; g.material.polygonOffsetFactor=1; g.material.polygonOffsetUnits=4; g.receiveShadow = true; scene.add(g); }
// A painted stop line replaces the festival gantry.
const stopLine=new THREE.Mesh(new THREE.BoxGeometry(21,.012,.38),new THREE.MeshBasicMaterial({color:0xeadfc6}));
stopLine.position.copy(P[0]); stopLine.position.y=.052; stopLine.rotation.y=headingAt(0);scene.add(stopLine);
// ================= detailed world =================
const SHADOWS = !isTouch;
const ps2 = STYLE_ID === 'ps2', manga = STYLE_ID === 'manga', neon = STYLE_ID === 'neon';
const UP = new THREE.Vector3(0, 1, 0);
// geometry buckets: key -> {mat, geos[]}, merged at the end into one mesh each
const BUCKETS = new Map();
function bucket(key, makeMat) { if (!BUCKETS.has(key)) BUCKETS.set(key, { mat: makeMat(), geos: [], cast: true }); return BUCKETS.get(key); }
function put(key, makeMat, geo, m) { const b = bucket(key, makeMat); const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); if (g.attributes.uv === undefined) return; b.geos.push(g); }
const M4 = () => new THREE.Matrix4();
const TRS = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => M4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(sx, sy, sz));
function boxAt(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
function scaleUV(g, w, h, d, tile) { // world-size UVs for box faces (px,nx,py,ny,pz,nz)
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const k = f * 4 + v; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  return g;
}
// --- textures ---
const winTex = canvasTex(128, 128, (c, w, h) => {
  const frame = manga ? '#ffffff' : neon ? '#000000' : '#f4f1ea';
  c.fillStyle = frame; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) {
    if (!neon) { c.fillStyle = manga ? '#cfcfcf' : 'rgba(0,0,0,.10)'; c.fillRect(0, y + 27, w, 3); } // floor ledge
    for (let x = 0; x < w; x += 32) {
      let col;
      if (neon) { const cs = ['#ffd36b', '#6ff3ff', '#ff7ad1', '#ffd36b', '#1a1430', '#1a1430']; col = cs[(Math.random() * cs.length) | 0]; }
      else if (manga) { const r = Math.random(); col = r < .1 ? '#e3122e' : r < .55 ? '#151515' : '#8a8a8a'; }
      else { const r = Math.random(); col = r < .12 ? '#a9cdf2' : r < .2 ? '#e9d9a0' : '#3f6394'; }
      c.fillStyle = neon ? '#0d0a1c' : '#5a5a66'; c.fillRect(x + 5, y + 5, 22, 21);
      c.fillStyle = col; c.fillRect(x + 7, y + 7, 18, 17);
      if (ps2) { const gr = c.createLinearGradient(x, y, x + 20, y + 20); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(x + 7, y + 7, 18, 17); }
      if (!neon && Math.random() < .35) { c.fillStyle = manga ? '#dddddd' : '#efe6d0'; c.fillRect(x + 7, y + 7, 18, 4 + Math.random() * 9); } // blinds
      c.fillStyle = neon ? '#000' : '#6a6a74'; c.fillRect(x + 15, y + 7, 2, 17);
    }
  }
}, true);
const adWords = [['NITRO COLA', '#e8202a', '#fff'], ['SAN ARDO FM 101.7', '#1d4fd8', '#ffd23f'], ['HAYES AUTO SHOP', '#ffb21f', '#10224a'], ['TURBO TIRES', '#111', '#ffb21f'], ['OWEDRIVE', '#080808', '#ff5b16'], ['DRIVE FAST · LIVE FREE', '#c0392b', '#fff']];
const adMats = adWords.map(([t, bg, fg]) => new THREE.MeshBasicMaterial({ map: canvasTex(512, 160, (c, w, h) => {
  c.fillStyle = manga ? (Math.random() < .5 ? '#111' : '#fff') : bg; c.fillRect(0, 0, w, h);
  c.fillStyle = manga ? '#e3122e' : fg; c.font = 'bold 64px Impact, sans-serif'; c.textAlign = 'center'; c.fillText(t, w / 2, 100);
  c.fillRect(30, 124, w - 60, 8);
}) }));
const zebraTex = canvasTex(256, 32, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.fillStyle = '#f6f6f6'; for (let x = 4; x < w; x += 22) c.fillRect(x, 2, 13, h - 4); });

// --- material factories ---
const MAT = {
  trim: () => toon(manga ? 0xffffff : neon ? 0x2a2148 : 0xf6f2ea),
  roof: () => REAL ? new THREE.MeshStandardMaterial({ map: ptex('gravel_c.webp', 4, 4), roughness: 1 }) : toon(manga ? 0xbdbdbd : neon ? 0x1a1430 : 0x9a9aa6),
  ac: () => toon(manga ? 0xdedede : neon ? 0x3a3360 : 0xc8ccd6),
  tank: () => toon(manga ? 0x8a8a8a : 0x8a5a3a),
  metal: () => toon(manga ? 0x555555 : neon ? 0x2a2640 : 0x5a6070),
  concrete: () => REAL ? pbr('concrete', 1, 1, { color: 0xdedad2 }) : toon(manga ? 0xe6e6e6 : neon ? 0x4a3f6a : 0xc9c6bf),
  red: () => toon(0xd8202a), green: () => toon(manga ? 0x999999 : 0x2f9e4a), dark: () => toon(0x1d1d24), wood: () => toon(manga ? 0x777777 : 0x9a6a3a),
  leaf2: () => toon(0x617653),
  glassBlue: () => toon(manga ? 0x333333 : 0x5f86b8),
  lampHead: () => new THREE.MeshBasicMaterial({ color: STY.lampHead }), redL: () => new THREE.MeshBasicMaterial({ color: 0xff2a2a }), yelL: () => new THREE.MeshBasicMaterial({ color: manga ? 0x444444 : 0xffc21a }), grnL: () => new THREE.MeshBasicMaterial({ color: manga ? 0x444444 : 0x22e06a }),
  awn0: () => toon(manga ? 0x222222 : 0xc0392b), awn1: () => toon(manga ? 0xe3122e : 0x1d6a3a), awn2: () => toon(manga ? 0xffffff : 0x1d4fd8), awn3: () => toon(manga ? 0x555555 : 0xe67e22),
  zebra: () => noOutline(new THREE.MeshToonMaterial({ map: zebraTex, transparent: true, gradientMap: grad, depthWrite: false })),
  hydrant: () => toon(manga ? 0xe3122e : 0xd8202a), bin: () => toon(manga ? 0x444444 : 0x2f6f4a),
  far: () => noOutline(new THREE.MeshBasicMaterial({ color: ps2 ? 0xb9cbe0 : manga ? 0x4a4a4a : 0x2a1d50, fog: false })),
  mount: () => noOutline(new THREE.MeshBasicMaterial({ color: ps2 ? 0x9fb6d2 : manga ? 0x2e2e2e : 0x1a1238, fog: false })),
};
const FAC_TILE = [28, 21, 16, 20, 30, 30];
const wallMats = REAL ? FAC_TILE.map((_, k) => () => noOutline(pbr('fac' + k, 1, 1, { roughness: 0.7, envMapIntensity: 0.9 }))) : STY.blds.map((c) => () => neon ? toon(c, { emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.9 }) : toon(c, { map: winTex }));
const wallTile = (k) => (REAL ? FAC_TILE[k] : 8);

// --- buildings ---
// the freeway bridge stands on the straightest piece of road near this point of the lap
const OVERPASS_I = (() => { let best = 560, bv = Infinity; for (let i = 480; i <= 660; i += 4) { const a = headingAt(i - 14), b = headingAt(i + 14), v = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) + Math.abs(i - 560) * .0004; if (v < bv) { bv = v; best = i; } } return best; })();
// tunnels are chosen before the street is furnished, so lamps, planters and people stay out of them
const TUNNELS = (() => {
  const cand = []; for (let i = 120; i < N - 120; i += 5) if (CURV[i] < 0.12 && Math.abs(i - OVERPASS_I) > 80 && (i < 10 || i > 300)) cand.push(i);
  const out = []; for (const q of METRO?[.315,.59]:[0.33, 0.78]) { const want = Math.round(q * N), i0 = cand.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a), cand[0]); if (i0 !== undefined) out.push([i0, i0 + 34]); }
  return out;
})();
const TUNNEL_PTS = TUNNELS.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => P[a + k]));
const inTunnel = (x, z) => { let d = 1e9; for (const p of TUNNEL_PTS) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return d < 330 && d > 118; };
const addDistrictFront = createDistrictFronts(REGION_ID, { night: NIGHT, canvasTex, put });
function placeBuilding(x, z, ang, w, d, h, side, nx, nz) {
  COLL.push([x, z, ang, w / 2 + 0.35, d / 2 + 0.35]);
  if (BIOME[REGION_ID] !== 'city' && h < 30) return placeLowBuilding(x, z, ang, w, d, h, side, nx, nz);
  const R = TRS(x, 0, z, ang), wm = REAL ? (h > 45 ? [0, 2, 4, 5][(srand() * 4) | 0] : [0, 1, 2, 3][(srand() * 4) | 0]) : (srand() * wallMats.length) | 0;
  const SH = 4.6; // storefront height
  const storefrontSeed = Math.floor(srand() * 6);
  put('trim', MAT.trim, boxAt(w + 0.5, 0.4, d + 0.5, 0, SH + 0.2, 0), R);
  put('wall' + wm, wallMats[wm], scaleUV(boxAt(w, h - SH, d, 0, SH + (h - SH) / 2, 0), w, h - SH, d, wallTile(wm)), R);
  put('trim', MAT.trim, boxAt(w + 0.8, 0.6, d + 0.8, 0, h + 0.3, 0), R);
  put('roof', MAT.roof, boxAt(w - 0.4, 0.1, d - 0.4, 0, h + 0.62, 0), R);
  let top = h + 0.6;
  if (h > 38 && srand() < 0.55) { // setback tier
    const w2 = w * sr(0.5, 0.7), d2 = d * sr(0.5, 0.7), h2 = sr(8, 22);
    put('wall' + wm, wallMats[wm], scaleUV(boxAt(w2, h2, d2, 0, top + h2 / 2, 0), w2, h2, d2, wallTile(wm)), R);
    put('trim', MAT.trim, boxAt(w2 + 0.6, 0.5, d2 + 0.6, 0, top + h2 + 0.25, 0), R);
    top += h2 + 0.5;
    if (srand() < 0.6) { put('metal', MAT.metal, new THREE.CylinderGeometry(0.12, 0.2, 9, 5).translate(0, top + 4.5, 0), R); put('redL', MAT.redL, boxAt(0.4, 0.4, 0.4, 0, top + 9.1, 0), R); }
  } else {
    for (let k = 0, n = 1 + ((srand() * 3) | 0); k < n; k++) put('ac', MAT.ac, boxAt(sr(1.6, 2.6), sr(0.9, 1.4), sr(1.2, 2), sr(-w / 3, w / 3), top + 0.6, sr(-d / 3, d / 3)), R);
    if (srand() < 0.25) { // water tower
      const tx = sr(-w / 4, w / 4), tz = sr(-d / 4, d / 4);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put('metal', MAT.metal, boxAt(0.15, 3, 0.15, tx + a * 1, top + 1.5, tz + b * 1), R);
      put('tank', MAT.tank, new THREE.CylinderGeometry(1.5, 1.5, 2.6, 10).translate(tx, top + 4.2, tz), R);
      put('tank', MAT.tank, new THREE.ConeGeometry(1.7, 1.1, 10).translate(tx, top + 6.05, tz), R);
    }
    if (h < 32 && srand() < 0.4) { // rooftop billboard facing road
      const am = adMats[(srand() * adMats.length) | 0];
      const bb = new THREE.Group();
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.8), am); panel.position.set(0, 5.4, 0); bb.add(panel);
      const back = new THREE.Mesh(new THREE.BoxGeometry(12.4, 4.2, 0.3), toon(0x30343e)); back.position.set(0, 5.4, -0.2); bb.add(back);
      for (const sx of [-4, 4]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 0.3), toon(0x50545e)); leg.position.set(sx, 1.7, -0.2); bb.add(leg); }
      bb.position.set(x, top, z); bb.rotation.y = Math.atan2(-nx * side, -nz * side); scene.add(bb);
    }
  }
  const roadSide = Math.sign(-side * (Math.cos(ang) * nx - Math.sin(ang) * nz)) || 1;
  // Keep the layout's random sequence stable as existing street fronts are replaced.
  const frontage = storefrontSeed + Math.floor(srand() * 4);
  const canopy = srand() < .45;
  const variant = canopy ? frontage + Math.floor(srand() * 12) : frontage;
  addDistrictFront(R, w, d, SH, roadSide, { x, z }, variant, canopy);
}

// ---- regional low-rise architecture: villas in the hills, beach houses at the pier, adobe and sheds in the desert, warehouses at the docks ----
const facadeTex = (kind) => canvasTex(128, 128, (c, w, h) => {
  if (kind === 'stucco') { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .04})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    c.fillStyle = '#2d3a2f'; c.fillRect(38, 34, 52, 64); c.fillStyle = '#6a8fa8'; c.beginPath(); c.moveTo(44, 60); c.arc(64, 60, 20, Math.PI, 0); c.lineTo(84, 96); c.lineTo(44, 96); c.fill();
    c.fillStyle = '#3f6b4a'; c.fillRect(26, 40, 12, 56); c.fillRect(90, 40, 12, 56); c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 44; y < 96; y += 6) { c.fillRect(26, y, 12, 2); c.fillRect(90, y, 12, 2); }
    c.fillStyle = '#e8e2d6'; c.fillRect(34, 98, 60, 6); }
  else if (kind === 'wood') { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 2);
    c.fillStyle = '#f7f7f2'; c.fillRect(34, 30, 60, 60); c.fillStyle = '#3c5a73'; c.fillRect(40, 36, 22, 48); c.fillRect(66, 36, 22, 48); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(42, 38, 8, 30); }
  else if (kind === 'adobe') { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(90,50,20,${Math.random() * .06})`; c.fillRect(Math.random() * w, Math.random() * h, 4, 2); }
    c.fillStyle = '#3a2a22'; c.fillRect(46, 40, 36, 44); c.fillStyle = '#5a7f95'; c.fillRect(50, 44, 28, 36); c.fillStyle = '#7a4a2a'; c.fillRect(42, 36, 44, 5); }
  else { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { const g = c.createLinearGradient(x, 0, x + 8, 0); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(x, 0, 8, h); }
    for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(110,55,25,${Math.random() * .25})`; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 6 + Math.random() * 20); } }
}, true);
const FAC = { stucco: facadeTex('stucco'), wood: facadeTex('wood'), adobe: facadeTex('adobe'), metal: facadeTex('metal') };
const FAC_NRM = { stucco: 'bld_plaster', wood: 'bld_planks', adobe: 'bld_beige' };
const facMat = (kind, color) => () => {
  const c = NIGHT ? new THREE.Color(color).multiplyScalar(.7).getHex() : color;
  if (!REAL) return toon(c, { map: FAC[kind] });
  if (kind === 'metal') return pbr(srand() < .5 ? 'bld_corrugated' : 'bld_rustcorr', 1, 1, { color: tint(c, .35), roughness: .7, metalness: .2 });
  return new THREE.MeshStandardMaterial({ map: FAC[kind], normalMap: ptex(FAC_NRM[kind] + '_n.webp'), normalScale: new THREE.Vector2(.8, .8), color: c, roughness: .92 });
};
// roofs: clay tiles in the hills, painted planks at the pier, tin elsewhere
const roofM = (rc, B) => () => !REAL ? toon(rc) : B === 'villa' ? pbr('bld_rooftiles', 3, 3, { color: tint(rc, .45) }) : B === 'beach' ? pbr('bld_planks', .25, .25, { color: tint(rc, .3) }) : pbr(B === 'desert' ? 'bld_rustcorr' : 'bld_corrugated', .2, .2, { color: tint(rc, .35), roughness: .65, metalness: .25 });
const LOW = {
  villa: { walls: [0xf1e6d2, 0xe9d3b4, 0xf4efe6, 0xdcbf9e, 0xeed8c8], roofs: [0xb8562f, 0xa94a2a, 0xc0673a], tex: 'stucco', floor: 4.2 },
  beach: { walls: [0x9ed6d2, 0xf2b8b0, 0xf6e3a1, 0xf4f4ee, 0xa8c8ec], roofs: [0x6b7f8e, 0xf4f4ee, 0x8a5a44], tex: 'wood', floor: 3.8 },
  desert: { walls: [0xd9b48a, 0xc99a6a, 0xe6cfa6, 0xb98a60], roofs: [0x8a7a68, 0x9c3d2a], tex: 'adobe', floor: 4 },
  port: { walls: [0x6f8595, 0x8a4b36, 0x4f7a78, 0x9a9a92, 0xb08a3a], roofs: [0x5d636b, 0x7a7f86], tex: 'metal', floor: 5 },
};
function gableGeo(w, d, rh) { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, rh); sh.lineTo(-w / 2, 0); return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }
function placeLowBuilding(x, z, ang, w, d, h, side, nx, nz) {
  const B = BIOME[REGION_ID], S = LOW[B], R = TRS(x, 0, z, ang), wc = S.walls[(srand() * S.walls.length) | 0], rc = S.roofs[(srand() * S.roofs.length) | 0];
  const floors = B === 'port' ? 1 : clamp(Math.round(h / S.floor), 1, B === 'villa' ? 3 : 2), H = B === 'port' ? clamp(h, 7, 14) : floors * S.floor + .6;
  const wallKey = 'low-' + B + '-' + wc.toString(16), roofKey = 'low-roof-' + rc.toString(16);
  put(wallKey, facMat(S.tex, wc), scaleUV(boxAt(w, H, d, 0, H / 2, 0), w, H, d, B === 'port' ? 6 : S.floor), R);
  put('low-base', () => toon(0x8c8a84), boxAt(w + .3, .5, d + .3, 0, .25, 0), R);
  const roadZ = Math.sign(-side * (Math.cos(ang) * nx - Math.sin(ang) * nz)) || 1; // local axis facing the track
  if (B === 'villa') {
    // hip roof in terracotta, eaves, balcony with railing and a chimney
    const r = Math.SQRT1_2, rh = Math.min(w, d) * .32;
    put(roofKey, roofM(rc, B), new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).scale((w + 1.4) / (2 * r), rh, (d + 1.4) / (2 * r)).translate(0, H + rh / 2, 0), R);
    put('low-trim', () => toon(0xf8f4ec), boxAt(w + 1.2, .3, d + 1.2, 0, H + .05, 0), R);
    if (floors > 1) { const bz = roadZ * (d / 2 + .7); put('low-trim', () => toon(0xf8f4ec), boxAt(w * .5, .25, 1.4, 0, S.floor + .1, bz), R); for (let k = -4; k <= 4; k++) put('metal', MAT.metal, boxAt(.06, 1, .06, k * w * .06, S.floor + .7, bz + roadZ * .62), R); put('metal', MAT.metal, boxAt(w * .5, .08, .08, 0, S.floor + 1.2, bz + roadZ * .62), R); }
    put(roofKey, roofM(rc, B), boxAt(.9, 2.2, .9, w * .28, H + rh * .6 + .6, -d * .2), R);
  } else if (B === 'beach') {
    // pastel clapboard with a white gable roof, porch posts and a porch deck facing the road
    put(roofKey, roofM(rc, B), gableGeo(w + 1, d + 1.2, Math.min(w, 9) * .38).translate(0, H, 0), R);
    const pz = roadZ * (d / 2 + 1.3); put('wood', MAT.wood, boxAt(w * .8, .25, 2.6, 0, .55, pz), R);
    for (const px of [-.38, 0, .38]) put('low-trim', () => toon(0xf8f4ec), boxAt(.18, 2.9, .18, px * w, 2, pz + roadZ * 1.1), R);
    put('low-trim', () => toon(0xf8f4ec), boxAt(w * .82, .25, 2.8, 0, 3.4, pz), R);
  } else if (B === 'desert') {
    if (srand() < .5) { // adobe: flat roof, parapet, poles sticking out
      put(wallKey, facMat(S.tex, wc), boxAt(w + .2, .9, d + .2, 0, H + .45, 0), R);
      for (let k = -2; k <= 2; k++) put('wood', MAT.wood, new THREE.CylinderGeometry(.12, .12, 1.4, 6).rotateX(Math.PI / 2).translate(k * w * .18, H - .6, roadZ * (d / 2 + .3)), R);
    } else { // tin-roof shed with a shallow gable and a water tank
      put(roofKey, roofM(rc, B), gableGeo(w + .8, d + .8, 1.6).translate(0, H, 0), R);
      if (srand() < .5) { const tx = -w * .3; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put('wood', MAT.wood, boxAt(.18, 5, .18, tx + a * .9 + w * 0, 2.5, b * .9 - roadZ * (d / 2 + 3)), R); put('tank', MAT.tank, new THREE.CylinderGeometry(1.4, 1.4, 2.2, 10).translate(tx, 6.1, -roadZ * (d / 2 + 3)), R); }
    }
  } else {
    // dock warehouse: barrel roof or saw-tooth, roller door and a loading ramp
    if (srand() < .55) put(roofKey, roofM(rc, B), new THREE.CylinderGeometry(w / 2, w / 2, d, 14, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, .45, 1).translate(0, H, 0), R);
    else for (let k = 0, n = Math.max(2, Math.round(d / 7)); k < n; k++) put(roofKey, roofM(rc, B), gableGeo(w, d / n, 2.2).rotateY(Math.PI / 2).scale(d / n / w, 1, w / (d / n)).translate(0, H, -d / 2 + (k + .5) * d / n), R);
    const dz = roadZ * (d / 2 + .06); put('low-shutter', () => REAL ? pbr('bld_shutter', 1, 1, { color: 0xd8d8d8, metalness: .3, roughness: .6 }) : MAT.dark(), scaleUV(boxAt(w * .42, H * .55, .12, 0, H * .275, dz), w * .42, H * .55, .12, 4), R);
    for (let y = .4; y < H * .55; y += .35) put('metal', MAT.metal, boxAt(w * .42, .05, .14, 0, y, dz), R);
    put('concrete', MAT.concrete, boxAt(w * .55, 1, 2.4, 0, .5, roadZ * (d / 2 + 1.2)), R);
    put('yelL', MAT.yelL, boxAt(w * .55, .12, .12, 0, 1.02, roadZ * (d / 2 + 2.4)), R);
  }
}
const CONT = [0xb3362a, 0x1f5a9e, 0xd9822b, 0x2e7d4f, 0x8a8f99, 0x6b3fa0];
function portStack(i, side) {
  const p = P[i], n = NRM[i], ang = headingAt(i), off = HW + 9 + sr(0, 6);
  for (let c = 0; c < 2; c++) for (let lv = 0, H = 1 + ((srand() * 3) | 0); lv < H; lv++) {
    const ci = (srand() * CONT.length) | 0, x = p.x + n.x * side * (off + c * 3), z = p.z + n.z * side * (off + c * 3);
    if (distToTrack(x, z) < HW + 6) continue;
    if (lv === 0) COLL.push([x, z, ang, 1.4, 6.2]);
    put('cont' + ci, () => REAL ? new THREE.MeshStandardMaterial({ color: CONT[ci], roughness: 0.55, metalness: 0.35, map: ptex('concrete_c.webp', 2, 1) }) : toon(CONT[ci]), boxAt(2.5, 2.6, 12, 0, 1.3 + lv * 2.65, 0), TRS(x, 0, z, ang + (srand() < 0.2 ? 0.08 : 0)));
  }
}
// Keep the beach, pier and bridge approaches clear of side-street towers.
function onQuay(x,z){
 for(let i=0;i<N;i+=4){
  const dx=x-P[i].x,dz=z-P[i].z;
  if(Math.abs(dx)>140||Math.abs(dz)>140)continue;
  const side=dx*NRM[i].x+dz*NRM[i].z;
  if(Math.abs(side)>130||Math.abs(dx*TAN[i].x+dz*TAN[i].z)>14)continue;
  if(waterside(localZone(i),Math.sign(side),i))return true;
 }
 return false;
}
// --- cross streets (open world) ---
{
  const lineC = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f4f4'; c.fillRect(6, 0, 7, h); c.fillRect(w - 13, 0, 7, h); c.fillStyle = '#ffcc2a'; c.fillRect(w / 2 - 6, 0, 4, h); c.fillRect(w / 2 + 2, 0, 4, h); }, true);
  for (const [index, r] of ROADS.entries()) {
    const district=localZone(r.i),localProfile=DISTRICTS[district];
    const profile = streetStyle(district, index);
    const mid = [r.ax + r.dx * r.len / 2, r.az + r.dz * r.len / 2], R = TRS(mid[0], 0, mid[1], r.ang);
    const asphalt = new THREE.Color(SURFACE.asphalt).lerp(new THREE.Color(profile.sidewalk), .18);
    const asp = REAL ? weather.addRoad(noOutline(pbr(TEXSET.road, 2, r.len / 12, { color: tint(asphalt), roughness: SURFACE.roughness }))) : toon(0x66708a);
    const streetSide = noOutline(pbr(TEXSET.walk, 2, 5, { color: tint(profile.sidewalk, 0.6) }));
    const road = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, r.len).rotateX(-Math.PI / 2), asp); road.applyMatrix4(R); road.position.y = 0.37; road.receiveShadow = true; scene.add(road);
    const lt = lineC.clone(); lt.repeat.set(1, r.len / 12); lt.needsUpdate = true;
    const lines = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, r.len).rotateX(-Math.PI / 2), noOutline(new THREE.MeshStandardMaterial({ map: lt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.6 }))); lines.applyMatrix4(R); lines.position.y = 0.38; scene.add(lines);
    put('dark', MAT.dark, boxAt(HW * 2, 0.36, r.len, 0, 0.18, 0), R);
    for (const sx of [-1, 1]) {
      const slab = boxAt(5, .5, r.len, sx * (HW + 2.5), .25, 0);
      const uv = slab.attributes.uv;
      for (let i = 8; i < 12; i++) uv.setY(i, uv.getY(i) * r.len / 20);
      put('local-street-sidewalk-' + index, () => streetSide, slab, R);
      const curb = boxAt(.46, .02, r.len, sx * (HW + .35), .51, 0);
      put('local-street-curb-' + index, () => toon(profile.accent), curb, R);
    }
    const nx = -r.dz, nz = r.dx;
    for (let t = 34; t < r.len - 34; t += 26) for (const side of [-1, 1]) {
      const px = r.ax + r.dx * t, pz = r.az + r.dz * t;
      if (t % 52 < 26) { const lx = px + nx * side * (HW + 2.6), lz = pz + nz * side * (HW + 2.6), LR = TRS(lx, 0, lz, Math.atan2(-nx * side, -nz * side));
        put('metal', MAT.metal, new THREE.CylinderGeometry(0.14, 0.22, 8.2, 7).translate(0, 4.1, 0), LR); put('metal', MAT.metal, boxAt(0.18, 0.18, 3.2, 0, 8.05, 1.5), LR); put('lampHead', MAT.lampHead, boxAt(0.8, 0.06, 1.1, 0, 7.72, 3.0), LR);
        if (NIGHT) LAMPS.push(new THREE.Vector3(0, 7.6, 3.0).applyMatrix4(LR)); }
      if (srand() < localProfile.gap * 1.5) continue;
      const w = sr(12, 22), d = sr(12, 20), h = Math.max(8, (srand() < 0.2 ? sr(45, 100) : sr(12, 40)) * localProfile.hMul), off = HW + 6.5 + w / 2;
      const x = px + nx * side * off, z = pz + nz * side * off;
      const dOther = Math.min(distLoop(x, z), ...ROADS.filter((o) => o !== r).map((o) => segDist(x, z, o)), ...PLAZAS.map((q) => Math.hypot(x - q.x, z - q.z) - q.r + HW - 6));
      if (dOther >= HW + 5 + Math.max(w, d) * 0.72 && !onQuay(x,z) && !COLL.some((c) => Math.hypot(c[0] - x, c[1] - z) < Math.max(c[3], c[4]) + Math.max(w, d) / 2 - 2)) placeBuilding(x, z, r.ang, w, d, h, side, nx, nz);
    }
    addCrossStreetFeatures({
      road: r, index, profile, night: NIGHT, halfWidth: HW, transform: TRS, put, canvasTex,
      clear: (x, z) => distLoop(x, z) > HW + 5 &&
        ROADS.every((other) => r === other || segDist(x, z, other) > HW + 5) && PLAZAS.every((q) => Math.hypot(x - q.x, z - q.z) > q.r + 6),
    });
  }
}
// --- plazas at the end of the outer avenues: places to discover ---
const PLACE_NAMES = {"diner": ["Rosie's Diner", "Night Owl Diner", "Blue Moon Diner", "Route 9 Diner"], "gas": ["Fuel Stop 24", "Ardo Gas", "Sunset Fuel", "Last Chance Gas"], "lookout": ["Cliff Lookout", "Skyline Point", "Harbor View", "Eagle Point"], "meet": ["Lot 9 Meet", "Neon Lot", "Midnight Meet", "Rooftop Lot"]};
const PLACE_TYPE = { diner: _L('Закусочная'), gas: _L('Заправка'), lookout: _L('Смотровая'), meet: _L('Автосходка') };
for (const q of PLAZAS) {
  q.name = PLACE_NAMES[q.type][Object.keys(DISTRICTS).indexOf(DIST_ID) % 4];
  const ang = Math.atan2(q.dx, q.dz), R = TRS(q.x, 0, q.z, ang);
  const asp = REAL ? weather.addRoad(noOutline(pbr(TEXSET.road, 6, 6, { color: tint(SURFACE.asphalt), roughness: SURFACE.roughness }))) : toon(0x66708a);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(q.r, 48).rotateX(-Math.PI / 2), asp); disc.position.set(q.x, 0.37, q.z); disc.receiveShadow = true; scene.add(disc);
  put('dark', MAT.dark, new THREE.CylinderGeometry(q.r, q.r, 0.36, 48).translate(0, 0.18, 0), R);
  const walk = noOutline(pbr(TEXSET.walk, 4, 4, { color: 0xe8e4dc }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(q.r, q.r + 5, 48).rotateX(-Math.PI / 2), walk); ring.position.set(q.x, 0.5, q.z); scene.add(ring);
  put('dark', MAT.dark, new THREE.CylinderGeometry(q.r + 5, q.r + 5, 0.5, 48, 1, true).translate(0, 0.25, 0), R);
  // the landmark stands across the plaza from the avenue (+z in the plaza frame = away from the loop)
  const far = q.r + 5, L2 = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(R);
  const coll = (lx, lz, w, d) => { const c = L2(lx, 0, lz); COLL.push([c.x, c.z, ang, w / 2, d / 2]); };
  const neon = (text, col, w, h, lx, ly, lz, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (c, W, H) => { c.fillStyle = '#0b0b10'; c.fillRect(0, 0, W, H); c.strokeStyle = col; c.lineWidth = 4; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12; c.font = 'italic 900 34px Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText(text, W / 2, 45, W - 20); }) })));
    m.position.copy(L2(lx, ly, lz)); m.rotation.y = ang + Math.PI + rot; scene.add(m); return m; };
  if (q.type === 'diner') {
    put('stucco', () => toon(0xd9cfc0), boxAt(20, 6.5, 11, 0, 3.25, far + 6.5), R); put('dark', MAT.dark, boxAt(20.4, 0.7, 11.4, 0, 6.85, far + 6.5), R);
    put('glass', () => toon(0x2a3e55), boxAt(17, 2.4, 0.2, 0, 2.6, far + 0.95), R); put('awning', () => toon(0xc8282e), boxAt(19, 0.25, 2.4, 0, 4.6, far), R);
    neon('DINER', '#ff4f9a', 9, 2.2, 0, 8.6, far + 1.2); coll(0, far + 6.5, 20, 11);
  } else if (q.type === 'gas') {
    put('canopy', () => toon(0xf2f2f2), boxAt(16, 0.9, 10, 0, 5.4, 0), R); put('awning', () => toon(0xff5b16), boxAt(16.2, 0.35, 10.2, 0, 4.85, 0), R);
    for (const [px, pz] of [[-6, -3.5], [6, -3.5], [-6, 3.5], [6, 3.5]]) { put('metal', MAT.metal, boxAt(0.5, 5, 0.5, px, 2.5, pz), R); coll(px, pz, 0.8, 0.8); }
    for (const px of [-3, 3]) { put('pump', () => toon(0xd23a2a), boxAt(1.1, 1.8, 0.7, px, 0.9 + 0.37, 0), R); coll(px, 0, 1.3, 0.9); }
    put('stucco', () => toon(0xe8e2d4), boxAt(12, 4.2, 8, 0, 2.1, far + 4.5), R); neon('FUEL 24', '#ffd23f', 7, 1.8, 0, 5.4, far + 0.4); coll(0, far + 4.5, 12, 8);
  } else if (q.type === 'lookout') {
    for (let a = -1.1; a <= 1.1; a += 0.22) { const lx = Math.sin(a) * (q.r + 3.5), lz = Math.cos(a) * (q.r + 3.5); put('metal', MAT.metal, boxAt(0.12, 1.1, 0.12, lx, 1.05, lz), R); }
    put('metal', MAT.metal, new THREE.TorusGeometry(q.r + 3.5, 0.07, 6, 40, 2.2).rotateX(Math.PI / 2).rotateY(Math.PI / 2 - 1.1).translate(0, 1.6, 0), R);
    put('metal', MAT.metal, new THREE.CylinderGeometry(0.12, 0.16, 1.4, 8).translate(2, 1.2, q.r + 1.5), R); put('dark', MAT.dark, new THREE.CylinderGeometry(0.22, 0.16, 1.1, 8).rotateX(Math.PI / 2.4).translate(2, 2.1, q.r + 1.5), R);
    put('bench', () => toon(0x7a5232), boxAt(3, 0.25, 0.8, -3, 0.95, q.r + 1.8), R); neon('LOOKOUT', '#7fd3ff', 7, 1.8, 0, 3.2, q.r + 4.2);
  } else {
    const lines = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#f4f4f4'; c.lineWidth = 4; for (let x = 20; x < w; x += 36) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x, 120); c.moveTo(x, 136); c.lineTo(x, 216); c.stroke(); } });
    const lm = new THREE.Mesh(new THREE.CircleGeometry(q.r - 2, 40).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ map: lines, transparent: true, depthWrite: false }))); lm.position.set(q.x, 0.39, q.z); lm.rotation.y = ang; scene.add(lm);
    for (const [px, pz] of [[-q.r - 2, 0], [q.r + 2, 0], [0, q.r + 2]]) { put('metal', MAT.metal, boxAt(0.45, 11, 0.45, px, 5.5, pz), R); put('lampHead', MAT.lampHead, boxAt(2.4, 0.5, 1, px, 11, pz), R); if (NIGHT) LAMPS.push(L2(px, 10.6, pz)); }
    for (const [px, pz] of [[-8, 9], [-2, 10], [5, 9]]) put('cone', () => toon(0xff6a1a), new THREE.ConeGeometry(0.35, 0.8, 10).translate(px, 0.77, pz), R);
    neon('CAR MEET', '#b06cff', 8, 2, 0, 6, q.r + 3.5);
  }
  // pylon with the place's name, beside the avenue's entry
  const pyl = L2(-q.r - 7, 0, -q.r + 4); put('dark', MAT.dark, boxAt(0.6, 7, 0.6, -q.r - 7, 3.5, -q.r + 4), R); coll(-q.r - 7, -q.r + 4, 1, 1);
  const sign = neon(q.name.toUpperCase(), '#ff5b16', 8, 2, -q.r - 7, 7.8, -q.r + 4.35, Math.PI); void pyl; void sign;
}
// --- street furniture along sidewalks ---
const BIO = BIOME[REGION_ID] || 'city';
const foliage = createFoliage({ put, mobile: isTouch, night: NIGHT, coastal: !!DIST.ocean, biome: BIO });
const CROSS = [];
if(REGION_ID!=='highway')for (const r of ROADS)for(const i of [r.i,r.j]){
 if(localZone(i)==='highway'||CROSS.some(j=>Math.abs(i-j)<55))continue;
 CROSS.push(i);
}
if(!CROSS.length&&REGION_ID!=='highway')CROSS.push(135);
for (let i = 4; i < N; i += 2) {
  const p = P[i], n = NRM[i], ang = headingAt(i);
  for (const side of [-1, 1]) {
    const at = (off) => [p.x + n.x * side * off, p.z + n.z * side * off];
    const face = Math.atan2(-n.x * side, -n.z * side);
    const lampStep = localZone(i)==='highway'?54:localZone(i)==='vista'?10:14;
    const [lampX, lampZ] = at(HW + 2.6);
    if (i % lampStep === 4 && (localZone(i)==='vista' || Math.floor(i / lampStep) % 2 === (side > 0 ? 0 : 1))
        && roadsDist(lampX, lampZ) > HW + 2 && !inTunnel(lampX, lampZ) && (!DIST.overpass || Math.abs(i - OVERPASS_I) > 12)) {
      const lampChoice = (Math.imul(i + DIST.seed+side*3, 2654435761) >>> 0) / 4294967296;
      const x = lampX, z = lampZ;
      if (['vista','pier'].includes(localZone(i)) || (!['downtown','hills','port','highway'].includes(localZone(i)) && lampChoice < DISTRICTS[localZone(i)].palms)) {
        foliage.palm(TRS(x, .35, z, lampChoice * Math.PI * 2), .88 + lampChoice * .38, lampChoice * 4);
      } else { // street lamp
        const R = TRS(x, 0, z, face);
        put('metal', MAT.metal, new THREE.CylinderGeometry(0.14, 0.22, 8.2, 7).translate(0, 4.1, 0), R);
        put('metal', MAT.metal, boxAt(0.18, 0.18, 3.2, 0, 8.05, 1.5), R);
        put('metal', MAT.metal, boxAt(1.0, 0.32, 1.3, 0, 7.9, 3.0), R);
        put('lampHead', MAT.lampHead, boxAt(0.8, 0.06, 1.1, 0, 7.72, 3.0), R); if (NIGHT) LAMPS.push(new THREE.Vector3(0, 7.6, 3.0).applyMatrix4(R));
        if (DIST.kind === 'city' && lampChoice > .67) put('awn2', MAT.awn2, boxAt(.06, 1.6, .7, .2, 5.5, .3), R);
      }
    }

    if (i % 58 === (side > 0 ? 10 : 39)) { const [x, z] = at(HW + 1.2); // hydrant
      put('hydrant', MAT.hydrant, new THREE.CylinderGeometry(0.22, 0.26, 0.75, 8).translate(0, 0.72, 0), TRS(x, 0, z));
      put('hydrant', MAT.hydrant, new THREE.SphereGeometry(0.22, 8, 5).translate(0, 1.1, 0), TRS(x, 0, z));
      put('hydrant', MAT.hydrant, boxAt(0.62, 0.14, 0.14, 0, 0.85, 0), TRS(x, 0, z, ang)); }
    if (i % 46 === (side > 0 ? 20 : 3)) { const [x, z] = at(HW + 4.2); // trash bin
      put('bin', MAT.bin, new THREE.CylinderGeometry(0.34, 0.3, 1.0, 9).translate(0, 0.85, 0), TRS(x, 0, z));
      put('dark', MAT.dark, new THREE.CylinderGeometry(0.37, 0.37, 0.08, 9).translate(0, 1.38, 0), TRS(x, 0, z)); }
    if (i % 94 === (side > 0 ? 30 : 77)) { const [x, z] = at(HW + 4.0); const R = TRS(x, 0, z, ang); // bench
      put('wood', MAT.wood, boxAt(0.5, 0.1, 2.2, 0, 0.82, 0), R); put('wood', MAT.wood, boxAt(0.1, 0.5, 2.2, side * 0.25 * 0 + 0.22, 1.12, 0), R);
      for (const s of [-0.9, 0.9]) put('metal', MAT.metal, boxAt(0.4, 0.45, 0.08, 0, 0.55, s), R); }
    if (i % 300 === (side > 0 ? 150 : 250)) { const [x, z] = at(HW + 3.4); const R = TRS(x, 0, z, ang); // bus stop
      put('metal', MAT.metal, boxAt(0.12, 2.8, 0.12, -0.8, 1.75, -2.2), R); put('metal', MAT.metal, boxAt(0.12, 2.8, 0.12, -0.8, 1.75, 2.2), R);
      put('glassBlue', MAT.glassBlue, boxAt(0.06, 2.2, 4.4, -0.85, 1.55, 0), R); put('awn2', MAT.awn2, boxAt(1.9, 0.14, 4.8, -0.1, 3.2, 0), R);
      put('wood', MAT.wood, boxAt(0.45, 0.1, 3, -0.5, 0.82, 0), R);
      const ad = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), adMats[i % adMats.length]); ad.position.set(x, 1.6, z); ad.rotation.y = ang + Math.PI / 2 * (side > 0 ? 1 : -1); scene.add(ad); }
  }
}
const cityLife=streetscape({scene,sky,trackPoint,headingAt,TRS,put,canvasTex,COLL,roadsDist,distLoop,zone:localZone,n:N,seg:SEG,metro:METRO,regions:boroughs,atlas:window.ART,signals:CROSS,mobile:isTouch,wet:onBridge,night:NIGHT,inTunnel});
// crosswalks + traffic lights + manholes
for (const i of CROSS) {
  const p = P[i], ang = headingAt(i);
  const zb = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 - 1, 3.6), MAT.zebra()); zb.rotation.set(-Math.PI / 2, 0, ang + Math.PI); zb.position.set(p.x, 0.06, p.z); scene.add(zb);
  for (const side of [-1, 1]) {
    const n = NRM[i], x = p.x + n.x * side * (HW + 1.4), z = p.z + n.z * side * (HW + 1.4);
    const rr = Math.atan2(-n.x * side, -n.z * side), R = TRS(x, 0, z, rr);
    const sL = Math.sign(Math.cos(rr) * TAN[i].x - Math.sin(rr) * TAN[i].z) || 1, fr = sL > 0 ? -Math.PI / 2 : Math.PI / 2, fx = -sL * 0.26;
    put('metal', MAT.metal, new THREE.CylinderGeometry(0.16, 0.2, 6.4, 7).translate(0, 3.2, 0), R);
    put('metal', MAT.metal, boxAt(0.16, 0.16, 6.5, 0, 6.2, 3.2), R);
    put('dark', MAT.dark, boxAt(0.5, 1.4, 0.45, 0, 5.4, 5.6), R);
    const j=CROSS.indexOf(i);
    for(let c=0;c<3;c++){
      put('signal-'+j+'-'+c,()=>cityLife.phases[j][c],new THREE.CircleGeometry(.18,12).rotateY(fr).translate(fx,5.85-c*.43,5.6),R);
      put('signal-'+j+'-'+c,()=>cityLife.phases[j][c],new THREE.CircleGeometry(.18,12).rotateY(fr+Math.PI).translate(-fx,5.85-c*.43,5.6),R);
    }
    put('awn1', MAT.awn1, boxAt(0.06, 0.5, 1.6, 0.1, 6.6, 1.2), R); // street name sign
  }
}
for (let k = 0; k < 40; k++) { const i = (srand() * N) | 0, p = trackPoint(i, sr(-8, 8)); put('dark', MAT.dark, new THREE.CircleGeometry(0.45, 12).rotateX(-Math.PI / 2).translate(p.x, 0.045, p.z)); }
// ground cover in the open land between and behind the blocks
{
  const seaLim = DIST.ocean ? Math.max(...P.map((p) => p.x)) + 55 : Infinity, n = isTouch ? 90 : 220, near = (x, z) => COLL.some(([cx, cz, , hw, hd]) => Math.abs(x - cx) < hw + 2 + hd && Math.abs(z - cz) < hd + 2 + hw);
  for (let k = 0; k < n; k++) {
    const i = (srand() * N) | 0, side = srand() < .5 ? -1 : 1, off = HW + 10 + srand() * 90, p = P[i], q = NRM[i], x = p.x + q.x * side * off, z = p.z + q.z * side * off, pick = srand(), b3 = srand() * 3, s = .7 + srand() * .6;
    if (waterside(localZone(i),side,i)) continue;
    if (distToTrack(x, z) < HW + 8 || roadsDist(x, z) < HW + 6 || x > seaLim || near(x, z)) continue;
    const F = TRS(x, 0, z, b3);
    if (BIO === 'desert') { if (pick < .45) foliage.scrub(F, s, b3); else if (pick < .7) foliage.rock(F, s); else if (pick < .85) foliage.cactus(F, s, b3); else foliage.joshua(F, s, b3); }
    else if (BIO === 'villa') { if (pick < .5) foliage.tuft(F, s, b3); else if (pick < .8) foliage.bush(F, s * .8, b3); else foliage.cypress(F, s, b3); }
    else if (BIO === 'beach') { if (pick < .5) foliage.tuft(F, s, b3); else if (pick < .75) foliage.bush(F, s * .8, b3); else foliage.palm(F, .8 + s * .3, b3); }
    else if (BIO === 'port') { if (pick < .5) foliage.tuft(F, s * .8, b3); else if (pick < .75) put('port-pallet', MAT.wood, boxAt(1.2, .3, 1.2, 0, .15, 0), F); else foliage.scrub(F, s, b3); }
    else { if (pick < .6) foliage.tuft(F, s * .8, b3); else foliage.bush(F, s * .8, b3); }
  }
}
// overpass (freeway bridge over the track)
if (DIST.overpass) {
  const i = OVERPASS_I, p = P[i], R = TRS(p.x, 0, p.z, headingAt(i));
  const L = HW * 2 + 60;
  put('concrete', MAT.concrete, boxAt(L, 1.5, 11, 0, 9.6, 0), R);
  put('concrete', MAT.concrete, boxAt(L, 1.0, 0.4, 0, 10.85, 5.3), R); put('concrete', MAT.concrete, boxAt(L, 1.0, 0.4, 0, 10.85, -5.3), R);
  put('awn0', MAT.awn0, boxAt(L, 0.2, 0.45, 0, 11.4, 5.3), R); put('awn0', MAT.awn0, boxAt(L, 0.2, 0.45, 0, 11.4, -5.3), R);
  for (const sx of [-1, 1]) for (const off of [HW + 7, HW + 24]) { put('concrete', MAT.concrete, boxAt(2.2, 9, 3.2, sx * off, 4.5, 0), R); put('concrete', MAT.concrete, boxAt(4.5, 0.8, 9, sx * off, 8.5, 0), R); }
  for (let k = -3; k <= 3; k++) put('metal', MAT.metal, new THREE.CylinderGeometry(0.1, 0.1, 4, 6).translate(k * 9, 12.4, 5.1), R);
  const sgnTex = canvasTex(512, 96, (c, w, h) => { c.fillStyle = manga ? '#111' : '#0f7a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#fff'; c.font = 'bold 44px Arial'; c.textAlign = 'center'; c.fillText('77 FWY  ·  SAN ARDO', w / 2, 63); });
  for (const s of [1, -1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshBasicMaterial({ map: sgnTex })); sg.position.set(0, 9.6, s * 5.62); if (s < 0) sg.rotation.y = Math.PI; const g = new THREE.Group(); g.add(sg); g.applyMatrix4(R); scene.add(g); }
}
// distant skyline (unfogged silhouettes); no mountains or hills on the horizon
{
  const cx = 300, cz = 150;
  const wild = DIST.kind === 'villa' || DIST.kind === 'desert';

  for (let k = 0; k < (wild ? 0 : 70); k++) { const a = k / 70 * Math.PI * 2 + sr(0, .05), d = sr(950, 1150), h = sr(40, 200), w = sr(30, 70);
    if (DIST.panorama) continue;
    if (REAL) { const fk = [0, 4, 5, 2][k % 4]; put('wall' + fk, wallMats[fk], scaleUV(boxAt(w, h, w, 0, h / 2, 0), w, h, w, FAC_TILE[fk]), TRS(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d, a)); }
    else put('far', MAT.far, boxAt(w, h, w, 0, h / 2, 0), TRS(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d, a)); }
}
// tunnels = cover from the police helicopter
const COVERS = [];
const TUNNEL_TONE = { downtown: [0x2a4a6a, 0x5fe0ff], pier: [0x5a2a6e, 0xff5fb8], vista: [0x2f7a78, 0xff9ac0], port: [0x7a4a2a, 0xffb24a], hills: [0x8a5a48, 0xffd28a], highway: [0xb0663c, 0xffe0a0], railyard: [0xa8543a, 0xffcf80], spillway: [0x2a8aa0, 0xbff4ff] }[REGION_ID] || [0x5a4a6a, 0xffc890];
{
  for (const [i0, i1] of TUNNELS) {
    const len = i1 - i0; COVERS.push([i0, i1]);
    for (let i = i0; i <= i0 + len; i += 2) {
      const R = TRS(P[i].x, 0, P[i].z, headingAt(i));
      put('concrete', MAT.concrete, boxAt(HW * 2 + 9, 1.2, SEG * 2.05, 0, 8.2, 0), R);
      for (const sx of [-1, 1]) put('concrete', MAT.concrete, boxAt(1.2, 8, SEG * 2.05, sx * (HW + 4), 4, 0), R);
      if (i % 6 === 0) put('lampHead', MAT.lampHead, boxAt(HW * 1.2, 0.08, 0.5, 0, 7.55, 0), R);
      for (const sx of [-1, 1]) { // tiled dado, a line of light, ribs, exit signs
        const x = sx * (HW + 3.36);
        put('tunnel-tile', () => new THREE.MeshStandardMaterial({ color: TUNNEL_TONE[0], roughness: .35, metalness: .1 }), boxAt(.08, 2.1, SEG * 2.05, x, 1.35, 0), R);
        put('tunnel-line', () => new THREE.MeshBasicMaterial({ color: TUNNEL_TONE[1], toneMapped: false }), boxAt(.1, .16, SEG * 2.05, x, 2.62, 0), R);
        if ((i - i0) % 8 === 0) { put('concrete', MAT.concrete, boxAt(.5, 7.6, .55, sx * (HW + 3.2), 3.8, 0), R); put('concrete', MAT.concrete, boxAt(HW + 3.4, .5, .55, sx * (HW + 3.4) / 2, 7.4, 0), R); }
        if ((i - i0) % 24 === 12) { put('tunnel-exit', () => new THREE.MeshBasicMaterial({ color: 0x3dffa0, toneMapped: false }), boxAt(.1, .55, 1.5, sx * (HW + 3.3), 4.1, 0), R); put('dark', MAT.dark, boxAt(.12, 2.1, 1.1, sx * (HW + 3.3), 1.4, 2.2), R); }
      }
    }
    for (const e of [i0, i0 + len]) { const R = TRS(P[e].x, 0, P[e].z, headingAt(e)); put('awn0', MAT.awn0, boxAt(HW * 2 + 10, 1.3, 0.4, 0, 9.4, e === i0 ? -SEG : SEG), R); }
  }
  if (DIST.overpass) COVERS.push([OVERPASS_I - 4, OVERPASS_I + 4]);
}
// district landmarks
if (DIST.kind === 'port') for (const q of [0.18, 0.47, 0.71, 0.9]) {
  const i = Math.round(q * N), p = P[i], n = NRM[i], side = q < 0.5 ? 1 : -1, x = p.x + n.x * side * (HW + 34), z = p.z + n.z * side * (HW + 34), R = TRS(x, 0, z, headingAt(i));
  if (distToTrack(x, z) < HW + 20) continue;
  for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) put('red', MAT.red, boxAt(1.2, 36, 1.2, a, 18, b), R);
  put('red', MAT.red, boxAt(12, 2.4, 12, 0, 36, 0), R); put('red', MAT.red, boxAt(2.2, 2.2, 70, 0, 40, -18), R); put('dark', MAT.dark, boxAt(5, 4, 5, 0, 39, 4), R);
  put('metal', MAT.metal, boxAt(0.2, 18, 0.2, 0, 30, -40), R);
}
if (DIST.kind === 'desert') for (let k = 0; k < 120; k++) { // cacti and rocks
  const i = (srand() * N) | 0, side = srand() < 0.5 ? 1 : -1, p = P[i], n = NRM[i], off = HW + 12 + sr(0, 60), x = p.x + n.x * side * off, z = p.z + n.z * side * off;
  if (distToTrack(x, z) < HW + 8) continue;
  if (srand() < 0.6) { const s = sr(0.8, 1.5); put('leaf2', MAT.leaf2, new THREE.CylinderGeometry(0.35 * s, 0.4 * s, 4 * s, 7).translate(0, 2 * s, 0), TRS(x, 0, z)); put('leaf2', MAT.leaf2, new THREE.CylinderGeometry(0.22 * s, 0.25 * s, 1.6 * s, 6).rotateZ(1.2).translate(0.7 * s, 2.4 * s, 0), TRS(x, 0, z)); }
  else put('mount', () => toon(0xa77b52), new THREE.DodecahedronGeometry(sr(1, 3.5), 0).translate(0, 0.6, 0), TRS(x, 0, z, sr(0, 3)));
}
if(!['railyard','spillway','pier'].includes(REGION_ID))addDistrictLandmark({
  district: REGION_ID, samples: N, halfWidth: HW, trackPoint, headingAt, transform: TRS, put,
  clear(point, radius) {
    return distToTrack(point.x, point.z) > HW + radius + 5 && !COLL.some(([x, z, , w, d]) =>
      Math.hypot(x - point.x, z - point.z) < radius + Math.hypot(w, d) + 2);
  },
  addCollision(point, angle, width, length) { COLL.push([point.x, point.z, angle, width, length]); },
});
// ready-made 3D buildings, trees and street props beside the track (models stream in after boot)
const ENV_PLAN = planEnvModels({
  biome: BIOME[REGION_ID], samples: N, halfWidth: HW, trackPoint, headingAt, rand: srand,
  clear(point, radius) {
    return !coastZone(REGION_ID)&&!METRO && distToTrack(point.x, point.z) > HW + radius + 2 && !onQuay(point.x, point.z) && roadsDist(point.x, point.z) > HW + radius && !COLL.some(([x, z, , w, d]) =>
      Math.hypot(x - point.x, z - point.z) < radius + Math.hypot(w, d) + 1);
  },
  addCollision(point, angle, width, length) { COLL.push([point.x, point.z, angle, width, length]); },
});
addTrackDetails({
  district: REGION_ID, night: NIGHT, scene, samples: P, curvature: CURV, halfWidth: HW, segmentLength: SEG,
  trackPoint, headingAt, put, transform: TRS, canvasTex, noOutline,
  clearVerge(point, across, along) {
    const pad = Math.hypot(across, along);
    return roadsDist(point.x, point.z) > HW + pad && !COLL.some(([x, z, angle, w, d]) => {
      const dx = point.x - x, dz = point.z - z;
      return Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)) < w + pad
        && Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle)) < d + pad;
    });
  },
});
const nature = createNature({ scene, n: N, seg: SEG, trackPoint, headingAt, zone: localZone, roadsDist, distLoop, COLL, waterside, bridge: (i) => localZone(i) === 'highway' && onBridge(i), inTunnel, mobile: isTouch, regions: METRO ? boroughs : [REGION_ID] });
// merge all buckets
for (const [key, b] of BUCKETS) {
  if (REAL) noOutline(b.mat);
  if (!b.geos.length) continue;
  const mesh = new THREE.Mesh(mergeGeometries(b.geos), b.mat);
  if (SHADOWS && !key.endsWith('-accent') && !['tunnel-line', 'tunnel-exit', 'district-mooring-cap', 'far', 'mount', 'zebra', 'crowd', 'lampHead', 'redL', 'yelL', 'grnL', 'detail-wet', 'detail-white', 'detail-amber'].includes(key)) { mesh.castShadow = true; mesh.receiveShadow = true; }
  scene.add(mesh);
}

// pursuit breakers: scaffolding that can be dropped onto the cops
const BREAKERS = [];
{
  const scafM = REAL ? new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.5, metalness: 0.6 }) : toon(0x9aa0a8);
  const tarpM = noOutline(new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c, w, h) => { for (let k = -h; k < w; k += 16) { c.fillStyle = '#ff5b16'; c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 8, 0); c.lineTo(k + 8 + h, h); c.lineTo(k + h, h); c.fill(); } c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#111'; c.fillRect(0, 0, w, h); }, true), roughness: 0.8, side: THREE.DoubleSide }));
  for (const q of [0.12, 0.42, 0.63, 0.92]) {
    let i = Math.round(q * N); for (let k = 0; k < 60 && (CURV[i] > 0.15 || COVERS.some(([a, b]) => i > a - 30 && i < b + 30)); k++) i = wrap(i + 3);
    const side = q < 0.5 ? 1 : -1, p = P[i], n = NRM[i], x = p.x + n.x * side * (HW + 3.2), z = p.z + n.z * side * (HW + 3.2);
    const pivot = new THREE.Group(); pivot.position.set(x, 0, z); pivot.rotation.y = headingAt(i); scene.add(pivot);
    const tower = new THREE.Group(); pivot.add(tower);
    for (const [a, b] of [[-1.2, -3], [1.2, -3], [-1.2, 3], [1.2, 3]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 13, 0.18), scafM); m.position.set(a + side * 1.2, 6.5, b); tower.add(m); }
    for (let y = 3; y < 13; y += 3.2) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 6.4), scafM); m.position.set(side * 1.2, y, 0); tower.add(m); }
    const tarp = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 12), tarpM); tarp.rotation.y = Math.PI / 2; tarp.position.set(side * -0.1 + side * 0, 6.5, 0); tower.add(tarp);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1), noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(128, 56, (c, w, h) => { c.fillStyle = '#ff5b16'; c.fillRect(0, 0, w, h); c.fillStyle = '#080808'; c.font = 'italic 900 26px Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText('! ! !', w / 2, 38); }), side: THREE.DoubleSide })));
    sign.rotation.y = Math.PI / 2; sign.position.set(-side * 0.2, 2.2, 0); tower.add(sign);
    BREAKERS.push({ i, side, pivot, tower, used: false, fall: 0 });
  }
}
// ---------- open world content ----------
const CGRID = new Map(), cKey = (x, z) => Math.floor(x / 40) + ',' + Math.floor(z / 40);
for (const c of COLL) { const r = Math.max(c[3], c[4]); for (let gx = Math.floor((c[0] - r) / 40); gx <= Math.floor((c[0] + r) / 40); gx++) for (let gz = Math.floor((c[1] - r) / 40); gz <= Math.floor((c[1] + r) / 40); gz++) { const k = gx + ',' + gz; if (!CGRID.has(k)) CGRID.set(k, []); CGRID.get(k).push(c); } }
const blocked = (x, z, pad = 0) => (CGRID.get(cKey(x, z)) || []).some(([cx, cz, a, hw, hd]) => { const dx = x - cx, dz = z - cz, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(lx) < hw + pad && Math.abs(lz) < hd + pad; });
const STASH = [], EVENTS = [];
{
  const beamGeo = new THREE.CylinderGeometry(0.5, 0.5, 46, 10, 1, true).translate(0, 23, 0);
  const beamM = (c) => noOutline(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const boxM = noOutline(new THREE.MeshStandardMaterial({ color: 0xff5b16, emissive: 0xff5b16, emissiveIntensity: 0.9, roughness: 0.4 }));
  const tryAdd = (x, z) => { if (blocked(x, z, 2.5) || STASH.some((o) => Math.hypot(o.x - x, o.z - z) < 90)) return false;
    const g = new THREE.Group(); g.position.set(x, 0, z); const bx = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), boxM); bx.position.y = 1.4; g.add(bx, new THREE.Mesh(beamGeo, beamM(0xff8a40))); scene.add(g);
    STASH.push({ id: STASH.length, x, z, g, bx }); return true; };
  let guard = 0;
  while (STASH.length < 4 && ROADS.length && guard++ < 200) { const r = ROADS[(srand() * ROADS.length) | 0], t = sr(30, r.len - 30), side = srand() < 0.5 ? 1 : -1; tryAdd(r.ax + r.dx * t - r.dz * side * (HW + 3.5), r.az + r.dz * t + r.dx * side * (HW + 3.5)); }
  guard = 0; while (STASH.length < 8 && guard++ < 200) { const i = (srand() * N) | 0, side = srand() < 0.5 ? 1 : -1, p = P[i], n = NRM[i]; if (i < 60 || i > N - 60) continue; tryAdd(p.x + n.x * side * (HW + 3), p.z + n.z * side * (HW + 3)); }
  let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (const p of P) { mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mnz = Math.min(mnz, p.z); mxz = Math.max(mxz, p.z); }
  guard = 0; while (STASH.length < 12 && guard++ < 600) { const x = sr(mnx, mxx), z = sr(mnz, mxz); if (distToTrack(x, z) > 30) tryAdd(x, z); }
  const EV_TYPES = { downtown: ['circuit', 'sprint', 'timeattack'], port: ['drag', 'knockout', 'drift'], hills: ['drift', 'sprint', 'nearmiss'], highway: ['speedtrap', 'drag', 'escape'], vista: ['circuit', 'speedtrap', 'knockout'],
    railyard: ['drag', 'sprint', 'knockout'], spillway: ['speedtrap', 'timeattack', 'drift'],
    pier: ['sprint', 'nearmiss', 'circuit'],
  }[REGION_ID];
  const ringM = noOutline(new THREE.MeshBasicMaterial({ color: 0xff5b16, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  EV_TYPES.forEach((type, k) => {
    let x, z; const r = ROADS[k];
    if (r) { x = r.ax + r.dx * r.len * 0.5; z = r.az + r.dz * r.len * 0.5; } else { const p = P[Math.round(N * (0.2 + k * 0.27))]; x = p.x; z = p.z; }
    const g = new THREE.Group(); g.position.set(x, 0.42, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 6.2, 40).rotateX(-Math.PI / 2), ringM); g.add(ring, new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 30, 32, 1, true).translate(0, 15, 0), beamM(0xff5b16)));
    const t = RACE_TYPES_PRE[type], lab = new THREE.Sprite(noOutline(new THREE.SpriteMaterial({ map: canvasTex(512, 128, (c, w, h) => { c.fillStyle = 'rgba(8,8,8,.9)'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff5b16'; c.fillRect(0, h - 10, w, 10); c.fillStyle = '#f4f2ec'; c.font = 'italic 900 54px Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText(t.toUpperCase(), w / 2, 78); }), depthTest: false })));
    lab.position.y = 9; lab.scale.set(14, 3.5, 1); g.add(lab); scene.add(g); EVENTS.push({ kind: 'race', type, x, z, g, ring, hold: 0 });
  });
  // hub spots between races: Hayes garage, the next Black List boss, highway exits to the other districts
  const spot = (kind, x, z, h, col, extra) => {
    const g = new THREE.Group(); g.position.set(x, 0.42, z);
    const rm = noOutline(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 6.2, 40).rotateX(-Math.PI / 2), rm); g.add(ring, new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 30, 32, 1, true).translate(0, 15, 0), beamM(col)));
    const lab = new THREE.Sprite(noOutline(new THREE.SpriteMaterial({ depthTest: false, transparent: true }))); lab.position.y = 9; lab.scale.set(14, 3.5, 1); g.add(lab); scene.add(g);
    EVENTS.push({ kind, x, z, h, g, ring, lab, col, hold: 0, ...extra });
  };
  const freeP = (f) => { for (let k = 0; k < 60; k++) { const i = wrap(Math.round(N * f) + k * 6), p = P[i]; if (!EVENTS.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 130)) return [p.x, p.z, headingAt(i)]; } const i = wrap(Math.round(N * f)); return [P[i].x, P[i].z, headingAt(i)]; };
  { const r = ROADS[3]; if (r && r.len > 80) spot('garage', r.ax + r.dx * 40, r.az + r.dz * 40, Math.atan2(r.dx, r.dz), 0x7cff6b); else { const [x, z, h] = freeP(0.04); spot('garage', x, z, h, 0x7cff6b); } }
  { const [x, z, h] = freeP(0.5); spot('boss', x, z, h, 0xe8202a, { rank: 0 }); }
  // qualifier rings for the next Black List boss: in the plazas of the outer avenues when there are any
  for (let k = 0; k < 3; k++) { const q = PLAZAS[k]; if (q) spot('qual', q.x - q.dx * 10, q.z - q.dz * 10, Math.atan2(q.dx, q.dz), 0xffb21f, { qi: k }); else { const [x, z, h] = freeP(0.3 + k * 0.17); spot('qual', x, z, h, 0xffb21f, { qi: k }); } }
  const exits = METRO ? boroughs.map(id=>DISTRICTS[id]) : DIST.region ? sectorsOf(REGION_ID) : [...REGIONS, ...sectorsOf(REGION_ID).slice(1)];
  const destinations = exits.filter(district => district.id !== DIST_ID);
  destinations.forEach(({ id }, index) => {
    const [x, z, h] = freeP(METRO?(index+.55)/8:.15 + index * .73 / Math.max(1, destinations.length - 1));
    // Keep sector transfers off the through lanes.
    const verge=METRO?9.6:0;
    spot('exit', x+Math.cos(h)*verge, z-Math.sin(h)*verge, h, 0x3fb0ff, { dest: id });
    if(METRO)EVENTS[EVENTS.length-1].ring.scale.set(.68,1,.68);
  });
}
const SPOT_LOOK = { race: ['#ff5b16', (e) => RACE_TYPES[e.type].icon], garage: ['#7cff6b', () => 'G'], boss: ['#e8202a', (e) => '#' + e.rank], exit: ['#3fb0ff', () => '→'], qual: ['#ffb21f', (e) => RACE_TYPES[e.type]?.icon || 'Q'] };
function setSpotLabel(e, text) {
  if (e.labText === text) return; e.labText = text; e.lab.material.map?.dispose();
  e.lab.material.map = canvasTex(512, 128, (c, w, h) => { c.fillStyle = 'rgba(8,8,8,.9)'; c.fillRect(0, 0, w, h); c.fillStyle = SPOT_LOOK[e.kind][0]; c.fillRect(0, h - 10, w, 10); c.fillStyle = '#f4f2ec'; c.font = 'italic 900 50px Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText(text.toUpperCase(), w / 2, 78, w - 24); });
  e.lab.material.needsUpdate = true;
}
const districtOpen = (id) => id==='sunrise' ? true : DISTRICTS[id]?.region ? districtOpen(DISTRICTS[id].region) : id === 'downtown' || DISTRICTS[id]?.expansion || Object.values(BOSSES).some((b) => b.district === id && (SAVE.beaten.includes(b.rank) || b.rank === nextBossRank()));
function refreshSpots() {
  const nb = nextBossRank(), b = nb ? BOSSES[nb] : null;
  for (const e of EVENTS) {
    if (e.kind === 'garage') setSpotLabel(e, _L('Гараж'));
    else if (e.kind === 'boss') { e.rank = b && b.district === DIST_ID && qualsReady(nb) ? nb : 0; e.g.visible = !!e.rank; if (e.rank) setSpotLabel(e, '#' + nb + ' ' + b.name); }
    else if (e.kind === 'qual') { const on = b && qualDistrict(nb, e.qi) === DIST_ID && !qualsReady(nb) && !(qualMask(nb) & (1 << e.qi)); e.g.visible = !!on; if (on) { e.qrank = nb; e.type = QUALS[nb][e.qi]; setSpotLabel(e, '#' + nb + ' · ' + RACE_TYPES[e.type].name); } }
    else if (e.kind === 'exit') { e.g.visible = districtOpen(e.dest); setSpotLabel(e, '→ ' + DISTRICTS[e.dest].name); }
  }
}
const spotOf = (kind, f = () => true) => EVENTS.find((e) => e.kind === kind && e.g.visible && f(e));
// night lamp glows, ocean
if (NIGHT && LAMPS.length) {
  const gm = noOutline(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,236,200,1)'); g.addColorStop(0.3, 'rgba(255,200,140,.45)'); g.addColorStop(1, 'rgba(255,180,120,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: DIST.time === 'neon' ? 0xffb0f0 : 0xffffff }));
  const pool = new THREE.Mesh(new THREE.CircleGeometry(6, 18).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,214,160,.5)'); g.addColorStop(1, 'rgba(255,214,160,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })));
  // one draw call for all lamp halos and one for all light pools instead of a few hundred
  const halo = noOutline(new THREE.MeshBasicMaterial({ map: gm.map, color: gm.color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); mvPosition.xy += position.xy; gl_Position = projectionMatrix * mvPosition;'); };
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(5, 5), halo, LAMPS.length), low = LAMPS.filter((_, k) => k % 2 === 0), pools = new THREE.InstancedMesh(pool.geometry, pool.material, low.length), mx = new THREE.Matrix4();
  LAMPS.forEach((v, k) => halos.setMatrixAt(k, mx.makeTranslation(v.x, v.y, v.z))); low.forEach((v, k) => pools.setMatrixAt(k, mx.makeTranslation(v.x, 0.07, v.z)));
  halos.frustumCulled = pools.frustumCulled = false; scene.add(halos, pools);
}
if (DIST.ocean) {
  let mx = -1e9; for (const p of P) mx = Math.max(mx, p.x);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 3000), seaMaterial(sky,0x1f5d8c,0x8fc4d8));
  sea.rotation.x = -Math.PI / 2; sea.position.set(mx+790,.05,150);
  if(slope){sea.updateMatrix();sea.matrixAutoUpdate=false;sea.matrix.elements[1]=-slope;sea.matrix.elements[13]=-700*slope-1;}
  scene.add(sea);
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 3000), noOutline(REAL ? pbr('concrete', 1, 60, { color: 0xb59a7a }) : toon(0xb59a7a))); cliff.position.set(mx + 88, -2, 150); scene.add(cliff);
}

// ================= detailed cars =================
const PROFILES = {
  sport: { body: (s) => { s.moveTo(-2.25, 0.3); s.lineTo(-2.36, 0.55); s.quadraticCurveTo(-2.4, 0.84, -2.2, 0.95); s.lineTo(-1.45, 1.0); s.lineTo(1.05, 1.0); s.quadraticCurveTo(1.75, 0.97, 2.14, 0.82); s.quadraticCurveTo(2.38, 0.74, 2.36, 0.52); s.lineTo(2.28, 0.3); },
    cab: [[-1.5, 0.98], [-0.85, 1.42], [0.3, 1.45], [1.1, 0.98]], wb: 1.42, r: 0.43, len: 2.36 },
  muscle: { body: (s) => { s.moveTo(-2.32, 0.32); s.lineTo(-2.42, 0.62); s.lineTo(-2.4, 0.98); s.lineTo(-1.55, 1.04); s.lineTo(1.0, 1.04); s.quadraticCurveTo(1.9, 1.02, 2.36, 0.92); s.lineTo(2.44, 0.62); s.lineTo(2.38, 0.32); },
    cab: [[-1.6, 1.02], [-0.95, 1.45], [0.12, 1.47], [0.95, 1.02]], wb: 1.5, r: 0.46, len: 2.44 },
  sedan: { body: (s) => { s.moveTo(-2.19, 0.31); s.lineTo(-2.31, 0.56); s.lineTo(-2.31,.82);s.lineTo(-2.2,.99); s.lineTo(-1.6, 1.02); s.lineTo(1.15, .99); s.quadraticCurveTo(1.8, 0.98, 2.15, 0.86); s.quadraticCurveTo(2.33, 0.78, 2.3, 0.6); s.lineTo(2.25, 0.34); },
    cab: [[-1.8, 0.98], [-.85, 1.47], [0.45, 1.49], [1.28, 0.98]], wb: 1.45, r: 0.42, len: 2.33 },
  van: { body: (s) => { s.moveTo(-2.2, 0.42); s.lineTo(-2.26, 1.02); s.lineTo(1.3, 1.06); s.quadraticCurveTo(1.95, 1.04, 2.22, 0.92); s.lineTo(2.3, 0.66); s.lineTo(2.24, 0.42); },
    cab: [[-2.18, 1.0], [-2.09, 1.89], [0.73, 1.88], [1.52, 1.0]], wb: 1.42, r: 0.47, len: 2.3 },
};
function shapeGeo(fn, depth, bev = 0.07) {
  const s = new THREE.Shape(); fn(s); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, steps: 1, curveSegments: 8 });
  g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); return g;
}
const polyFn = (pts) => (s) => { s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); };
function strut(a, b, x, th, key, parts) { // box between two (z,y) points at lateral x
  const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy);
  const g = new THREE.BoxGeometry(th, th, L); g.rotateX(-Math.atan2(dy, dz)); g.translate(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2); parts[key].push(g);
}
const numTex = {};
function getNumTex(n) {
  return numTex[n] || (numTex[n] = canvasTex(128, 128, (c) => {
    c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 9; c.strokeStyle = '#111'; c.stroke();
    c.font = 'bold 74px Impact, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#111'; c.fillText(String(n), 64, 91);
  }));
}
const plateTex = canvasTex(128, 40, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d3a8a'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#c0392b'; c.font = 'bold 9px Arial'; c.textAlign = 'center'; c.fillText('California', w / 2, 12); c.fillStyle = '#1d3a8a'; c.font = 'bold 20px Arial'; c.fillText('7BLK' + ((Math.random() * 900 + 100) | 0), w / 2, 33); });
const blobTex = canvasTex(64, 128, (c, w, h) => { const g = c.createRadialGradient(32, 64, 4, 32, 64, 60); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.scale(1, 2); c.fillStyle = g; c.fillRect(0, 0, 64, 64); c.restore(); c.fillStyle = 'rgba(0,0,0,0)'; });
const blobMat = noOutline(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6 }));
const tireTex = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#1b1b1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c0c0e'; for (let x = -20; x < w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 10, h / 2); c.lineTo(x, h); c.lineTo(x + 5, h); c.lineTo(x + 15, h / 2); c.lineTo(x + 5, 0); c.fill(); } c.fillRect(0, h / 2 - 2, w, 4); }, true);
tireTex.repeat.set(4, 1);
const wallTex = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#18181b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2a2e'; c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.stroke();
  c.fillStyle = '#e8e8e8'; c.font = 'bold 22px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const txt = 'STREET KING  R-SPEC  ·  STREET KING  R-SPEC  ·  '; for (let i = 0; i < txt.length; i++) { const a = i / txt.length * Math.PI * 2; c.save(); c.translate(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); c.rotate(a + Math.PI / 2); c.fillText(txt[i], 0, 0); c.restore(); }
});
const carbonTex = canvasTex(64, 64, (c) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const g = c.createLinearGradient(x * 8, y * 8, x * 8 + 8, y * 8 + 8); const o = (x + y) % 2; g.addColorStop(0, o ? '#2c2f36' : '#15161a'); g.addColorStop(1, o ? '#15161a' : '#2c2f36'); c.fillStyle = g; c.fillRect(x * 8, y * 8, 8, 8); } }, true);
carbonTex.repeat.set(6, 6);
const grilleTex = canvasTex(64, 64, (c) => { c.fillStyle = '#050506'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#3a3c44'; c.lineWidth = 2; for (let y = 0; y < 72; y += 10) for (let x = 0; x < 72; x += 12) { const ox = (y / 10) % 2 ? 6 : 0; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.lineTo(x + ox + Math.cos(a) * 5, y + Math.sin(a) * 5); } c.closePath(); c.stroke(); } }, true);
grilleTex.repeat.set(6, 2);
const tailTex = canvasTex(128, 32, (c, w, h) => { c.fillStyle = '#5a0010'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff6a7a'); g.addColorStop(.5, '#ff1030'); g.addColorStop(1, '#9a0018'); c.fillStyle = g; c.fillRect(4, 4, w - 8, h - 8); c.fillStyle = 'rgba(255,220,220,.9)'; for (let x = 10; x < w - 8; x += 12) { c.beginPath(); c.arc(x, h / 2, 3, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(4, 4, w - 8, 5); });
const headTex = canvasTex(128, 48, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4f6fa'); g.addColorStop(1, '#9aa2b2'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (const x of [32, 84]) { const r = c.createRadialGradient(x, h / 2, 2, x, h / 2, 18); r.addColorStop(0, '#ffffff'); r.addColorStop(.35, '#fff3c0'); r.addColorStop(.7, '#5a6070'); r.addColorStop(1, '#c8ccd6'); c.fillStyle = r; c.beginPath(); c.arc(x, h / 2, 17, 0, 7); c.fill(); } c.fillStyle = '#ffffff'; c.fillRect(8, h - 8, w - 16, 3); });
const DECALS = [['NITRO COLA', '#e8202a', '#ffffff'], ['TURBO TIRES', '#111111', '#ffb21f'], ['SAN ARDO FM', '#1d4fd8', '#ffffff'], ['BELOVIDA', '#ffffff', '#111111'], ['HAYES AUTO', '#ffb21f', '#111111']].map(([t, bg, fg]) => noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = bg; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 10); c.fill(); c.strokeStyle = fg; c.lineWidth = 3; c.beginPath(); c.roundRect(7, 7, w - 14, h - 14, 7); c.stroke(); c.fillStyle = fg; c.font = 'italic bold 34px Arial'; c.textAlign = 'center'; c.fillText(t, w / 2, 44); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })));
const bannerMat = noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(512, 48, (c, w, h) => { c.fillStyle = '#0e0e10'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = 'italic bold 36px Arial'; c.textAlign = 'center'; c.fillText('OWEDRIVE · SAN ARDO', w / 2, 36); }), polygonOffset: true, polygonOffsetFactor: -2 }));
const paint = (c) => REAL ? new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7 }) : toon(c);
const CM = { dark: REAL ? new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.75 }) : toon(0x17161d), glass: REAL ? new THREE.MeshPhysicalMaterial({ color: 0x0b111c, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.8 }) : toon(manga ? 0x2a2a2a : ps2 ? 0x2a3e5e : 0x1b2333), chrome: REAL ? new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.14 }) : toon(manga ? 0xcfcfcf : 0xdfe3ec), light: noOutline(new THREE.MeshBasicMaterial({ map: headTex })), tail: noOutline(new THREE.MeshBasicMaterial({ map: tailTex })), tire: REAL ? new THREE.MeshStandardMaterial({ map: tireTex, roughness: 0.92 }) : toon(0x17161d, { map: tireTex }), sidewall: REAL ? new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 }) : toon(0xffffff, { map: wallTex }), carbon: REAL ? new THREE.MeshPhysicalMaterial({ map: carbonTex, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 }) : toon(0x333333, { map: carbonTex }), grille: REAL ? new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.6, metalness: 0.3 }) : toon(0xffffff, { map: grilleTex }), tailHouse: toon(0x6a0a18), caliper: toon(manga ? 0xe3122e : 0xd8202a), plate: noOutline(toon(0xffffff, { map: plateTex })) };
const FLAME_U = { uTime: { value: 0 } };
function flameMat(core, mid, edge, alpha) {
  return noOutline(new THREE.ShaderMaterial({
    uniforms: { uTime: FLAME_U.uTime, uCore: { value: new THREE.Color(core) }, uMid: { value: new THREE.Color(mid) }, uEdge: { value: new THREE.Color(edge) }, uA: { value: alpha } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uA; uniform vec3 uCore, uMid, uEdge; varying vec2 vUv; varying vec3 vN, vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float t = 1. - vUv.y;                       // 0 = nozzle, 1 = tip
        float flick = n(vec2(vUv.x * 6., vUv.y * 5. + uTime * 22.)) * .6 + n(vec2(vUv.x * 13., uTime * 35.)) * .4;
        float len = .62 + .38 * n(vec2(uTime * 9., 3.7));
        float body = smoothstep(len, len * .35, t) * (.55 + .45 * flick);
        float rim = pow(abs(dot(vN, vV)), .8);       // softer at the silhouette
        vec3 c = mix(uCore, uMid, smoothstep(.0, .35, t)); c = mix(c, uEdge, smoothstep(.35, .9, t));
        float a = body * rim * uA;
        gl_FragColor = vec4(c * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
}
const FLAME_GEO_O = new THREE.ConeGeometry(0.2, 1.9, 16, 1, true), FLAME_GEO_I = new THREE.ConeGeometry(0.11, 1.1, 16, 1, true);
const FLAME_MAT_O = flameMat(0x9fe6ff, 0x2f7dff, 0xff7a1a, 1.1), FLAME_MAT_I = flameMat(0xffffff, 0xbff0ff, 0x4fa8ff, 1.4);
const FLAME_GLOW = noOutline(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(210,240,255,1)'); g.addColorStop(.25, 'rgba(90,170,255,.55)'); g.addColorStop(.6, 'rgba(255,140,40,.15)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
function makeCar(o) {
  const pr = PROFILES[o.type || 'sport'], W = o.wide ? 2.08 : o.type === 'van' ? 2.0 : 1.88, half = W / 2, bev = 0.07;
  const mats = { body: paint(o.color), stripe: paint(o.stripe ?? o.color), rim: REAL ? new THREE.MeshStandardMaterial({ color: o.rim ?? 0xa8acb8, metalness: 0.85, roughness: 0.25 }) : toon(o.rim ?? 0xa8acb8), ...CM };
  const parts = {}; Object.keys(mats).forEach((k) => (parts[k] = []));
  parts.body.push(shapeGeo(pr.body, W, bev));
  const [a, b, c, d] = pr.cab, GW = W - 0.36;
  parts.glass.push(shapeGeo(polyFn(pr.cab), GW, 0.05));
  parts.body.push(shapeGeo(polyFn([[b[0] + 0.05, b[1] - 0.09], [b[0], b[1] + 0.025], [c[0], c[1] + 0.025], [c[0] - 0.05, c[1] - 0.09]]), GW + 0.06, 0.05));
  for (const sx of [-1, 1]) { strut(c, d, sx * (GW / 2 + 0.03), 0.1, 'body', parts); strut(a, b, sx * (GW / 2 + 0.03), 0.12, 'body', parts); if (o.type !== 'van') strut([(a[0] + d[0]) / 2 - 0.1, a[1] + 0.02], [(b[0] + c[0]) / 2 - 0.1, b[1] + 0.04], sx * (GW / 2 + 0.03), 0.08, 'body', parts); }
  if (o.stripe !== undefined && o.type !== 'van') for (const sx of [-0.22, 0.22]) {
    const st = shapeGeo(pr.body, 0.16, bev); st.scale(1, 1.014, 1.006); st.translate(sx, 0, 0); parts.stripe.push(st);
    const rs = new THREE.BoxGeometry(0.28, 0.03, Math.abs(c[0] - b[0])); rs.translate(sx, Math.max(b[1], c[1]) + 0.06, (b[0] + c[0]) / 2); parts.stripe.push(rs);
  }
  // arches / flares
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const f = new THREE.CylinderGeometry(pr.r + 0.12, pr.r + 0.12, o.wide ? 0.3 : 0.2, 14, 1, false, 0, Math.PI); f.rotateZ(Math.PI / 2); f.rotateX(Math.PI / 2 * 0);
    f.translate(sx * (half + bev - 0.04), pr.r + 0.02, sz * pr.wb); parts.body.push(f);
    const inner = new THREE.CylinderGeometry(pr.r + 0.06, pr.r + 0.06, 0.24, 14, 1, false, 0, Math.PI); inner.rotateZ(Math.PI / 2); inner.translate(sx * (half + bev - 0.03), pr.r + 0.02, sz * pr.wb); parts.dark.push(inner);
  }
  // side skirts, door seams, handles, mirrors
  for (const sx of [-1, 1]) {
    parts.dark.push(boxAt(0.08, 0.14, pr.wb * 2 - 1.1, sx * (half + bev + 0.01), 0.36, 0));
    parts.dark.push(boxAt(0.02, 0.5, 0.025, sx * (half + bev + 0.005), 0.66, 0.62)); parts.dark.push(boxAt(0.02, 0.5, 0.025, sx * (half + bev + 0.005), 0.66, -0.78));
    parts.chrome.push(boxAt(0.04, 0.05, 0.2, sx * (half + bev + 0.02), 0.84, -0.45));
    parts.body.push(boxAt(0.22, 0.14, 0.13, sx * (half + 0.14), d[1] + 0.12, d[0] - 0.12)); parts.glass.push(boxAt(0.02, 0.1, 0.1, sx * (half + 0.26), d[1] + 0.12, d[0] - 0.12));
  }
  const L = pr.len;
  // front: grille, intake, headlights, fog lights
  parts.grille.push(boxAt(W - 0.5, 0.22, 0.12, 0, 0.42, L - 0.04)); parts.grille.push(boxAt(0.9, 0.13, 0.08, 0, 0.66, L)); parts.carbon.push(boxAt(W - 0.2, 0.05, 0.3, 0, 0.3, L - 0.05));
  for (const sx of [-1, 1]) { const h = boxAt(0.5, 0.15, 0.12, 0, 0, 0); h.rotateX(-0.45); h.translate(sx * 0.6, 0.76, L - 0.1); parts.light.push(h); parts.chrome.push(boxAt(0.56, 0.04, 0.14, sx * 0.6, 0.68, L - 0.06)); parts.light.push(boxAt(0.14, 0.08, 0.06, sx * 0.62, 0.44, L + 0.01)); }
  // rear: lights, garnish, plate, diffuser, exhausts, third brake light
  const ry = o.type === 'van' ? 0.95 : 0.84;
  parts.dark.push(boxAt(W - 0.55, 0.13, 0.05, 0, ry, -L - 0.02));
  for (const sx of [-1, 1]) { parts.tailHouse.push(boxAt(0.6, 0.22, 0.06, sx * 0.6, ry, -L - 0.01)); parts.tail.push(boxAt(0.46, 0.12, 0.05, sx * 0.62, ry, -L - 0.045)); parts.tail.push(boxAt(0.1, 0.12, 0.05, sx * 0.28, ry, -L - 0.045)); }
  const pl = new THREE.PlaneGeometry(0.52, 0.16); pl.rotateY(Math.PI); pl.translate(0, 0.58, -L - 0.06); parts.plate.push(pl);
  parts.carbon.push(boxAt(W - 0.3, 0.16, 0.3, 0, 0.3, -L + 0.08));
  for (let k = -2; k <= 2; k++) parts.carbon.push(boxAt(0.04, 0.2, 0.3, k * 0.28, 0.3, -L - 0.02));
  for (const sx of (o.type === 'muscle' ? [-0.7, -0.5, 0.5, 0.7] : [-0.52, 0.52])) { const ex = new THREE.CylinderGeometry(0.075, 0.075, 0.3, 10); ex.rotateX(Math.PI / 2); ex.translate(sx, 0.34, -L - 0.06); parts.chrome.push(ex); const ei = new THREE.CircleGeometry(0.05, 10); ei.rotateY(Math.PI); ei.translate(sx, 0.34, -L - 0.215); parts.dark.push(ei); }
  parts.tail.push(boxAt(0.42, 0.05, 0.05, 0, a[1] + (b[1] - a[1]) * 0.85, a[0] + (b[0] - a[0]) * 0.85 - 0.02));
  // hood details / spoilers
  if (o.type === 'sport') { parts.grille.push(boxAt(0.5, 0.03, 0.24, 0.0, 1.0, 1.32)); parts.grille.push(boxAt(0.5, 0.03, 0.24, 0.0, 0.99, 1.6)); }
  if (o.type === 'muscle') { parts.grille.push(boxAt(0.7, 0.18, 0.9, 0, 1.1, 1.1)); parts.body.push(boxAt(W - 0.1, 0.08, 0.3, 0, 1.03, -2.22)); }
  if (o.wing) {
    parts.carbon.push(boxAt(W + 0.14, 0.07, 0.48, 0, 1.47, -2.02));
    for (const sx of [-1, 1]) { parts.dark.push(boxAt(0.08, 0.46, 0.16, sx * 0.62, 1.22, -2.02)); parts.stripe.push(boxAt(0.05, 0.32, 0.6, sx * (half + 0.08), 1.48, -2.02)); }
  }
  if(o.type==='van'||o.type==='sedan'||o.type==='sport'||o.type==='muscle'){
    // The procedural traffic cars share the production cars' light signature.
    const low=o.type==='van'?.44:.31;
    for(const s of [-1,1]){
     parts.carbon.push(boxAt(.093,.108,pr.wb*2-1.06,s*(half+.041),low,0));
     parts.chrome.push(boxAt(.025,.021,pr.wb*2-1.09,s*(half+.09),low+.022,0));
     for(let j=0;j<3;j++)parts.tail.push(boxAt(.092,.18,.028,s*(.48+j*.137),ry,-L-.068));
     parts.light.push(boxAt(.42,.03,.052,s*.6,.827,L-.027));
     if(o.roofSign)for(let j=0;j<10;j++)parts.dark.push(boxAt(.018,.092,.091,s*(half+.083),.75+(j%2)*.091,-.45+j*.091));
    }
    parts.dark.push(boxAt(W*.88,.085,.13,0,low,L-.024));
    parts.tail.push(boxAt(.78,.028,.025,0,ry+.012,-L-.059));
  }
  if (o.roofSign) { parts.chrome.push(boxAt(0.9, 0.3, 0.4, 0, Math.max(b[1], c[1]) + 0.2, (b[0] + c[0]) / 2)); }
  if (o.type !== 'van') { const ant = new THREE.CylinderGeometry(0.01, 0.01, 0.32, 4); ant.translate(-0.45, b[1] + 0.18, b[0] + 0.15); parts.dark.push(ant); }
  // merge body parts into one multi-material mesh
  const keys = Object.keys(parts).filter((k) => parts[k].length), geos = keys.map((k) => mergeGeometries(parts[k].map((g) => (g.index ? g.toNonIndexed() : g))));
  const bodyMesh = new THREE.Mesh(mergeGeometries(geos, true), keys.map((k) => mats[k]));
  const g = new THREE.Group(); g.add(bodyMesh);
  if (SHADOWS) bodyMesh.castShadow = true;
  // wheels (spinning)
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wp = { tire: [], wall: [], rim: [], cal: [] };
    const t = new THREE.CylinderGeometry(pr.r, pr.r, 0.3, 18); t.rotateZ(Math.PI / 2); wp.tire.push(t);
    const sw = new THREE.CircleGeometry(pr.r - 0.005, 24); sw.rotateY(sx * Math.PI / 2); sw.translate(sx * 0.152, 0, 0); wp.wall.push(sw);
    const rimG = new THREE.CylinderGeometry(pr.r * 0.72, pr.r * 0.72, 0.06, 18); rimG.rotateZ(Math.PI / 2); rimG.translate(sx * 0.14, 0, 0); wp.rim.push(rimG);
    for (let k = 0; k < (o.type === 'van' ? 6 : 5); k++) { const sp = new THREE.BoxGeometry(0.05, pr.r * 0.62, 0.08); sp.translate(0, pr.r * 0.3, 0); sp.rotateX(k * Math.PI * 2 / (o.type === 'van' ? 6 : 5)); sp.translate(sx * 0.165, 0, 0); wp.rim.push(sp); }
    const cap = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8); cap.rotateZ(Math.PI / 2); cap.translate(sx * 0.18, 0, 0); wp.rim.push(cap);
    const ring = new THREE.TorusGeometry(pr.r * 0.72, 0.03, 4, 18); ring.rotateY(Math.PI / 2); ring.translate(sx * 0.155, 0, 0); wp.rim.push(ring);
    const wk = Object.keys(wp).filter((k) => wp[k].length);
    const wm = new THREE.Mesh(mergeGeometries(wk.map((k) => mergeGeometries(wp[k].map((q) => (q.index ? q.toNonIndexed() : q)))), true), wk.map((k) => (k === 'tire' ? CM.tire : k === 'wall' ? CM.sidewall : k === 'rim' ? mats.rim : CM.caliper)));
    wm.position.set(sx * (half - 0.04), pr.r, sz * pr.wb); if (SHADOWS) wm.castShadow = true; g.add(wm); wheels.push(wm);
    const cal = new THREE.Mesh(boxAt(0.08, 0.22, 0.3, sx * 0.08, 0.06, 0.12), CM.caliper); cal.position.copy(wm.position); g.add(cal);
  }
  if (false && o.num !== undefined) {
    const nm = noOutline(new THREE.MeshBasicMaterial({ map: getNumTex(o.num), transparent: true }));
    for (const sx of [-1, 1]) { const dd = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), nm); dd.position.set(sx * (half + bev + 0.02), 0.68, 0.05); dd.rotation.y = sx * Math.PI / 2; g.add(dd); }
    const hd = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), nm); hd.position.set(o.stripe !== undefined ? 0.58 : 0, o.type === 'muscle' ? 1.16 : 1.08, 1.5); hd.rotation.x = -Math.PI / 2 + 0.12; g.add(hd);
  }
  if (o.num !== undefined) {
    const sideX = half + bev + 0.022;
    for (const sx of [-1, 1]) {
      const place = (mat, wdt, hgt, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(wdt, hgt), mat); m.position.set(sx * sideX, y, z); m.rotation.y = sx * Math.PI / 2; g.add(m); };
      place(DECALS[0], 0.78, 0.2, 0.86, -1.02); place(DECALS[1], 0.62, 0.16, 0.58, -1.02); place(DECALS[2], 0.56, 0.15, 0.74, 1.12); place(DECALS[3], 0.5, 0.13, 0.42, 0.05);
    }
    const t = 0.1, wz = c[0] + (d[0] - c[0]) * t, wy = c[1] + (d[1] - c[1]) * t, ban = new THREE.Mesh(new THREE.PlaneGeometry(GW - 0.05, 0.13), bannerMat);
    ban.position.set(0, wy + 0.012, wz + 0.035); ban.rotation.x = -(Math.PI / 2 - Math.atan2(c[1] - d[1], d[0] - c[0])); g.add(ban);
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.18), DECALS[4]); rd.position.set(0, (o.type === 'muscle' ? 1.08 : 1.02), -2.2); rd.rotation.x = -Math.PI / 2 + 0.05; rd.rotation.z = Math.PI; if (o.type !== 'muscle') g.add(rd);
  }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.0, L * 2 + 1.0), blobMat); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.05; blob.userData.keep = true; g.add(blob);
  if (o.glow) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.8, 5.2), noOutline(new THREE.MeshBasicMaterial({ color: o.stripe, transparent: true, opacity: 0.45, depthWrite: false }))); gl.rotation.x = -Math.PI / 2; gl.position.y = 0.06; g.add(gl); }
  const flame = new THREE.Group();
  for (const sx of (o.type === 'muscle' ? [-0.6, 0.6] : [-0.5, 0.5])) {
    const outer = new THREE.Mesh(FLAME_GEO_O, FLAME_MAT_O), inner = new THREE.Mesh(FLAME_GEO_I, FLAME_MAT_I), glow = new THREE.Sprite(FLAME_GLOW);
    for (const m of [outer, inner]) { m.rotation.x = -Math.PI / 2; m.position.set(sx, 0.34, -L - 0.05); m.renderOrder = 5; }
    outer.position.setZ(-L - 0.95); inner.position.setZ(-L - 0.55);
    glow.position.set(sx, 0.34, -L - 0.1); glow.scale.set(1.1, 1.1, 1); glow.renderOrder = 6;
    flame.add(outer, inner, glow);
  }
  flame.userData.keep = true; flame.visible = false; g.add(flame);
  const car = { g, flame, wheels, r: pr.r };
  if (o.custom) {
    const body = mats.body;
    body.userData.orig = o.color;
    mats.rim.userData.orig = o.rim ?? 0xa8acb8;
    car.paint = { p1: [body], p2: [mats.stripe], rim: [mats.rim] };
    car.vinyl = createVinylSurface();
    g.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(bodyMesh);
    car.vinyl.attach(g, [{ mesh: bodyMesh, material: body }], bounds, false);
  }
  scene.add(g); return car;
}
function spinWheels(car, v, dt) { for (const w of car.wheels) w.rotation.x += v * dt / car.r; for (const k of car.kitSpin || []) k.g.rotation.z -= k.s * v * dt / 0.34; }

// ---- high-detail glTF car model for the racers (PS2 / realistic style) ----
function prepTemplate(tpl) {
  tpl.updateMatrixWorld(true);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b111c, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.8, transparent: true, opacity: 0.82 });
  const spin = [];
  tpl.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = SHADOWS;
    const mn = (o.material && o.material.name) || '';
    if (/glass/i.test(mn) || (o.material.transmission > 0)) o.material = glass;
    if (/license/i.test(mn)) o.material = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5 });
    if (/^(Rim|Tire|Disc)/i.test(mn)) spin.push(o);
  });
  // group spinning parts per wheel into pivots
  const groups = {};
  for (const o of spin) {
    const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    const k = (c.x > 0 ? 'R' : 'L') + (c.z > 0 ? 'F' : 'B'); (groups[k] = groups[k] || []).push(o);
  }
  let radius = 0.35;
  for (const k in groups) {
    const box = new THREE.Box3(); groups[k].forEach((o) => box.expandByObject(o));
    const c = box.getCenter(new THREE.Vector3()); radius = Math.max(0.2, (box.max.y - box.min.y) / 2);
    const piv = new THREE.Group(); piv.position.copy(c); piv.userData.isWheel = true; tpl.add(piv); piv.updateMatrixWorld(true);
    groups[k].forEach((o) => piv.attach(o));
    if (k.endsWith('F')) { // model ships with steered front wheels: straighten them so the axle is along x
      let best = 0, bw = Infinity;
      for (let a = -0.6; a <= 0.6; a += 0.01) { piv.rotation.y = a; piv.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(piv); const w = bb.max.x - bb.min.x; if (w < bw) { bw = w; best = a; } }
      piv.rotation.y = best; piv.updateMatrixWorld(true);
    }
  }
  tpl.userData.wheelR = radius;
}
function decalOn(model, car, mat, from, dir, w, h, any = false) {
  const rc = new THREE.Raycaster(from, dir.clone().normalize(), 0, 6);
  const hits = rc.intersectObject(model, true).filter((x) => any || /paint/i.test(x.object.material.name || ''));
  if (!hits.length) return;
  const hit = hits[0], n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
  const p = car.g.worldToLocal(hit.point.clone().addScaledVector(n, 0.012));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.copy(p);
  const nl = n.clone().transformDirection(new THREE.Matrix4().copy(car.g.matrixWorld).invert()).normalize();
  m.lookAt(p.clone().add(nl)); car.g.add(m); return m;
}
function applyModel(obj, tpl, o) {
  const car = obj.car, m = tpl.clone(true), paint = { p1: [], p2: [], rim: [] }, cache = new Map();
  const own = (x, list) => { const src = x.material; if (!cache.has(src)) { const c = src.clone(); c.userData.orig = src.color.getHex(); c.envMapIntensity = 1.5; cache.set(src, c); list.push(c); } x.material = cache.get(src); };
  m.traverse((x) => {
    if (!x.isMesh) return;
    const mn = x.material.name || '';
    if (/^Paint 1/i.test(mn)) { own(x, paint.p1); x.material.color.set(o.p1); }
    else if (/^Paint 2/i.test(mn)) { own(x, paint.p2); x.material.color.set(o.p2); }
    else if (/^Rim/i.test(mn)) { own(x, paint.rim); if (o.rim !== undefined && o.rim !== null) x.material.color.set(o.rim); }
  });
  car.paint = paint;
  m.scale.setScalar(1.06);
  for (const ch of car.g.children) if (!ch.userData.keep) ch.visible = false;
  car.g.add(m);
  const saved = car.g.matrix.clone(), pos = car.g.position.clone(), rot = car.g.rotation.y;
  car.g.position.set(0, 0, 0); car.g.rotation.set(0, 0, 0); car.g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m);
  car.wheels = []; m.traverse((x) => { if (x.userData.isWheel) car.wheels.push(x); }); car.r = tpl.userData.wheelR * 1.06;
  car.flame.children.forEach((f) => { f.position.z += (box.min.z + 0.1) - (-L_REAR); f.position.y = 0.32; });
  if (o.num !== undefined) {
    const nm = noOutline(new THREE.MeshBasicMaterial({ map: getNumTex(o.num), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    for (const sx of [-1, 1]) {
      void nm; // decalOn(m, car, nm, new THREE.Vector3(sx * 3, 0.62, 0.15), new THREE.Vector3(-sx, 0, 0), 0.62, 0.62);
      decalOn(m, car, DECALS[0], new THREE.Vector3(sx * 3, 0.55, -1.05), new THREE.Vector3(-sx, 0, 0), 0.7, 0.18);
      decalOn(m, car, DECALS[2], new THREE.Vector3(sx * 3, 0.55, 1.2), new THREE.Vector3(-sx, 0, 0), 0.5, 0.14);
    }
    decalOn(m, car, nm, new THREE.Vector3(0.42, 3, 1.45), new THREE.Vector3(0, -1, 0), 0.5, 0.5);
    decalOn(m, car, DECALS[1], new THREE.Vector3(0, 3, -1.55), new THREE.Vector3(0, -1, 0), 0.6, 0.16);
  }
  car.g.position.copy(pos); car.g.rotation.y = rot; car.g.updateMatrixWorld(true);
}
const L_REAR = PROFILES.sport.len;
// ---------- save / progress ----------
// three save profiles; profile 1 keeps the original key so old saves carry over
const SLOT = (() => { try { return Math.min(3, Math.max(1, +(localStorage.getItem('owd_slot') || 1))); } catch (e) { return 1; } })();
const slotKey = (n) => (n === 1 ? 'bl_save_v1' : 'bl_save_v1_s' + n);
const SAVE_KEY = slotKey(SLOT);
const DEFAULT_P1 = 0x1d4fd8;
const SAVE = { cash: 2000, debt: 300000, beaten: [], up: { engine: 0, nitro: 0, tires: 0 }, paint: { p1: 0x1d4fd8, p2: 0xf2f2f2, rim: null } };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const d = JSON.parse(raw); Object.assign(SAVE, d, { up: { ...SAVE.up, ...(d.up || {}) }, paint: { ...SAVE.paint, ...(d.paint || {}) } }); } else if (localStorage.getItem('bl_tank') === '1') { SAVE.beaten = [10]; SAVE.debt = 270000; } } catch (e) { }
// player cars: Oliver's tuner + pink slips won from Black List bosses. hue = body hue in the baked texture, white = white body
const CARS = {
  tuner: { name: _L('Тюнер Оливера'), need: 0, mod: {}, hue: 0.6, note: _L('Баланс') },
  muscle: { name: _L('Маслкар Tank\u2019а'), need: 10, mod: { engine: 1, tires: -1 }, hue: 0.0, note: _L('Скорость +1, управление −1 · перекрашиваются только полосы') },
  lilvee: { name: _L('Хэтч Lil\u2019 Vee'), need: 9, mod: { tires: 1 }, hue: 0.9, note: _L('Управление +1') },
  doc: { name: _L('Седан Doc\u2019а'), need: 8, mod: { nitro: 1 }, white: true, note: _L('Нитро +1') },
  twins: { name: _L('Купе Близнецов'), need: 7, mod: { engine: 1 }, hue: 0.11, note: _L('Скорость +1') },
  ghost: { name: _L('Призрак Ghost\u2019а'), need: 6, mod: { tires: 1, nitro: 1 }, white: true, note: _L('Управление +1, нитро +1') },
  viper: { name: _L('Родстер Viper'), need: 5, mod: { tires: 2 }, hue: 0.36, note: _L('Управление +2 · дрифт-машина') },
  senator: { name: _L('Лимузин Senator\u2019а'), need: 4, mod: { engine: 2, tires: -1 }, hue: 0.6, note: _L('Скорость +2, управление −1 · заводская окраска') },
  jackal: { name: _L('Бронекупе Jackal\u2019а'), need: 3, mod: { engine: 1, nitro: 1 }, hue: 0.6, note: _L('Скорость +1, нитро +1 · заводская окраска') },
  hollywood: { name: _L('Каскадёр Hollywood'), need: 2, mod: { engine: 2, nitro: 1 }, hue: 0.0, note: _L('Скорость +2, нитро +1') },
  // dealer cars: bought with cash; req = Black List rank that must be beaten before the car goes on sale
  hatch90: { name: _L('Хэтч 90-х'), shop: { price: 4000, req: 0 }, mod: { engine: -1, tires: 1 }, hue: 0.0, note: _L('Класс D · скорость −1, управление +1') },
  wedge80: { name: _L('Клин 80-х'), shop: { price: 9000, req: 9 }, mod: { nitro: 1 }, white: true, note: _L('Класс C · нитро +1') },
  rally: { name: _L('Раллийный седан'), shop: { price: 16000, req: 7 }, mod: { tires: 2 }, hue: 0.6, note: _L('Класс B · управление +2') },
  pickup: { name: _L('Спорт-пикап'), shop: { price: 20000, req: 6 }, mod: { engine: 1, nitro: 1, tires: -1 }, hue: 0.08, note: _L('Класс B · скорость +1, нитро +1, управление −1 · перекрашиваются только полосы') },
  hotrod: { name: _L('Тюнер-хэтч 2000-х'), shop: { price: 12000, req: 8 }, mod: { tires: 1, nitro: 1 }, hue: 0.25, note: _L('Класс C · управление +1, нитро +1') },
  widebody: { name: _L('Широкое купе 90-х'), shop: { price: 26000, req: 6 }, mod: { engine: 1, tires: 1 }, hue: 0.07, note: _L('Класс B · скорость +1, управление +1') },
  gt2k: { name: _L('GT-купе 2000-х'), shop: { price: 36000, req: 4 }, mod: { engine: 2, tires: 1 }, white: true, note: _L('Класс A · скорость +2, управление +1 · серебристый кузов перекрашивается') },
  neon: { name: _L('Неоновый седан'), shop: { price: 15000, req: 8 }, mod: { nitro: 2 }, hue: 0.8, note: _L('Класс C · нитро +2') },
  touge: { name: _L('Родстер для тача'), shop: { price: 18000, req: 7 }, mod: { tires: 2 }, hue: 0.62, note: _L('Класс C · управление +2') },
  stripe: { name: _L('Маслкар с полосами'), shop: { price: 22000, req: 7 }, mod: { engine: 2, tires: -1 }, hue: 0.6, note: _L('Класс B · скорость +2, управление −1 · чёрный кузов не перекрашивается') },
  drifter: { name: _L('Дрифт-купе'), shop: { price: 24000, req: 6 }, mod: { tires: 2, nitro: 1 }, white: true, note: _L('Класс B · управление +2, нитро +1') },
  graphite: { name: _L('Спорт-седан «Графит»'), shop: { price: 30000, req: 5 }, mod: { engine: 1, tires: 1, nitro: 1 }, hue: 0.07, note: _L('Класс A · скорость +1, управление +1, нитро +1') },
  exotic: { name: _L('Экзотический суперкар'), shop: { price: 50000, req: 2 }, mod: { engine: 2, nitro: 1, tires: 1 }, hue: 0.14, note: _L('Класс S · скорость +2, нитро +1, управление +1') },
  gangvan: { name: _L('Фургон банды'), shop: { price: 9000, req: 9 }, mod: { nitro: 1 }, hue: 0.78, note: _L('Класс D · нитро +1 · красятся языки пламени') },
  nightsedan: { name: _L('Ночной седан'), shop: { price: 20000, req: 7 }, mod: { tires: 1, nitro: 1 }, hue: 0.48, note: _L('Класс C · управление +1, нитро +1') },
  dragtruck: { name: _L('Дрэг-пикап'), shop: { price: 21000, req: 6 }, mod: { engine: 2, tires: -1 }, hue: 0.0, note: _L('Класс B · скорость +2, управление −1') },
  jade: { name: _L('Изумрудное GT-купе'), shop: { price: 28000, req: 5 }, mod: { engine: 1, tires: 2 }, hue: 0.38, note: _L('Класс A · скорость +1, управление +2') },
  steelgt: { name: _L('Гоночное купе «Сталь»'), shop: { price: 60000, req: 1 }, mod: { engine: 2, nitro: 2, tires: 1 }, hue: 0.0, note: _L('Класс S+ · после победы над El Diablo · скорость +2, нитро +2, управление +1') },
  bronzefast: { name: _L('Бронзовый фастбек 70-х'), shop: { price: 17000, req: 7 }, mod: { engine: 2, tires: -1 }, hue: 0.08, note: _L('Класс C · скорость +2, управление −1') },
  timeattack: { name: _L('Купе для тайм-атак'), shop: { price: 42000, req: 3 }, mod: { engine: 1, tires: 2, nitro: 1 }, hue: 0.07, note: _L('Класс S · скорость +1, управление +2, нитро +1 · красятся оранжевые акценты') },
  hyper: { name: _L('Гиперкар'), shop: { price: 45000, req: 3 }, mod: { engine: 2, nitro: 1, tires: 1 }, hue: 0.75, note: _L('Класс S · скорость +2, нитро +1, управление +1') },
};
const carOpen = (id) => !!CARS[id] && (CARS[id].shop ? (SAVE.owned || []).includes(id) : !CARS[id].need || SAVE.beaten.includes(CARS[id].need));
const shopReady = (c) => !c.shop.req || SAVE.beaten.includes(c.shop.req);
const PCAR = carOpen(SAVE.car) ? SAVE.car : 'tuner';
const chassisNow = chassis[PCAR];
const setupNow = () => SAVE.setups?.[PCAR] || 'street';
const part = key => SAVE.parts?.[PCAR]?.[key] || 0;
const MUSCLE = () => PCAR === 'muscle';
function carU() { const u = SAVE.up, m = CARS[PCAR].mod; return { engine: u.engine + (m.engine || 0), nitro: u.nitro + (m.nitro || 0), tires: u.tires + (m.tires || 0) }; }
// body colour: the tuner keeps the old SAVE.paint.p1, every other car remembers its own (null = factory)
const curP1 = () => (PCAR === 'tuner' ? SAVE.paint.p1 : (SAVE.cpaint || {})[PCAR] ?? null);
const curVinyl = () => VINYLS.find(({ id }) => id === SAVE.vinyls?.[PCAR]);
const p1Str = () => { const c = curP1(); return c === null || (PCAR === 'tuner' && c === DEFAULT_P1) ? 0 : 1; };
function setP1(c) { if (PCAR === 'tuner') SAVE.paint.p1 = c === null ? DEFAULT_P1 : c; else (SAVE.cpaint ||= {})[PCAR] = c; saveGame(); applyPaint(); renderGarage(); }
function updateNitro(dt, canBoost, rate, upgrade) {
  if (!keys.nitro) player.nitroLock = false;
  player.boosting = keys.nitro && !player.nitroLock && player.nitro > 0 && canBoost;
  if (player.boosting) player.nitro = Math.max(0, player.nitro - rate * (1 - 0.15 * clamp(upgrade, 0, 4)) * dt);
  if (keys.nitro && player.nitro === 0) {
    player.nitroLock = true;
    if (touchNitro) setTouchNitro(false);
  }
}
function earnNitro(amount) {
  if (!player.boosting) player.nitro = Math.min(100, player.nitro + amount);
}
function saveGame() { SAVE.version=3; try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { } }
function applyVinyl() {
  const vinyl = curVinyl(), factory = SAVE.vinyls?.[PCAR] === 'factory';
  player.car.vinyl.set(vinyl);
  if(player.car.design){player.car.design.factory.value=factory?1:0;player.car.design.clean.value=factory?0:1;}
  for (const decal of player.car.stockDecals || []) decal.visible = !vinyl && factory;
}
// body kit / wheels for the player's car (garage → body kit)
let KIT_PREVIEW = null; // { slot, id, price } — tried on, not bought yet
const kitSaved = () => Object.assign({ spoiler: 'stock', hood: 'stock', front: 'stock', skirts: 'stock', rear: 'stock', wheels: 'stock', color: 'carbon', rim: 0xd9dde2 }, (SAVE.kit || {})[PCAR]);
const kitCfg = () => { const c = kitSaved(); if (KIT_PREVIEW) c[KIT_PREVIEW.slot] = KIT_PREVIEW.id; if (KIT_SKIP[PCAR]?.includes(c.spoiler)) c.spoiler = 'stock'; return c; };
function kitBodyColor() { const c = curP1(); if (c !== null && p1Str()) return c; if (player.car?.kitM?.paint != null) return player.car.kitM.paint; const pc = CARS[PCAR]; return pc.white ? 0xf2f2f2 : new THREE.Color().setHSL(pc.hue ?? 0.6, 0.7, 0.42).getHex(); }
// body kits only on the cars whose bodies take them cleanly (checked one by one in the garage)
const KIT_CARS = new Set(['tuner', 'lilvee', 'twins', 'viper', 'doc', 'rally', 'hatch90', 'touge', 'widebody', 'gt2k', 'neon', 'drifter', 'graphite', 'nightsedan', 'jade', 'steelgt']);
function applyKit(car = player.car) {
  if (!car || !car.kitM) return;
  if (!KIT_CARS.has(PCAR)) { const old = car.g.getObjectByName('owd-kit'); if (old) car.g.remove(old); car.kitSpin = []; return; }
  stockWing(car.bakedModel, kitCfg().spoiler === 'stock');
  const root = buildKit(car.g, car.kitM, kitCfg(), kitBodyColor(), (o) => noOutline(new THREE.MeshStandardMaterial(o)));
  car.kitSpin = root.userData.spin;
}
function applyPaint() {
  const rc = player.car.recolor; if (rc) { const c = curP1(); if (c !== null) rc.uTarget.value.copy(hexVec(c)); rc.uStr.value = p1Str(); }
  const c = player.car.paint; if (!c) return;
  c.p1.forEach((m) => m.color.set(p1Str() ? curP1() : m.userData.orig)); c.p2.forEach((m) => m.color.set(SAVE.paint.p2));
  c.rim.forEach((m) => m.color.set(SAVE.paint.rim === null ? m.userData.orig : SAVE.paint.rim));
  if (kitCfg().color === 'body') applyKit();
}
// street racers drive cars of the player's league: cheap ones at first, exotics near the top of the list
const LEAGUES = [['hatch90', 'hotrod', 'neon', 'wedge80', 'touge', 'bronzefast'], ['rally', 'stripe', 'nightsedan', 'drifter', 'pickup', 'widebody'], ['jade', 'graphite', 'gt2k', 'timeattack', 'exotic', 'steelgt']];
const RIVAL_TINT = { hatch90: 0xe0645e, hotrod: 0x8fd61c, neon: 0x9a45c4, wedge80: 0xf0ece6, touge: 0x3d55c8, bronzefast: 0xc98246, rally: 0x3f7bd0, stripe: 0xd8d8d8, nightsedan: 0x2ec4b6, drifter: 0xe23b3b, pickup: 0xff9a2e, widebody: 0xff6a1a, jade: 0x18a070, graphite: 0xf58a1f, gt2k: 0x4d7cff, timeattack: 0xff7a2a, exotic: 0xf6c919, steelgt: 0xb9bec4 };
const RIVAL_SET = (() => { const n = SAVE.beaten.length, pool = LEAGUES[n < 3 ? 0 : n < 7 ? 1 : 2].filter((id) => id !== PCAR); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } return pool.slice(0, 3); })();
let loadCarModel; const BOOT_MODELS = []; let MODELS_OK = !REAL;
if (REAL) {
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  // decode embedded WebP textures straight from the GLB bytes: no blob: URLs (some hosts block them by CSP)
  gl.register((parser) => ({ name: 'EXT_texture_webp', loadTexture(ti) {
    const json = parser.json, td = json.textures[ti], src = td.extensions && td.extensions.EXT_texture_webp ? td.extensions.EXT_texture_webp.source : td.source, img = json.images[src];
    if (!img || img.bufferView === undefined) return null;
    return parser.getDependency('bufferView', img.bufferView)
      .then((buf) => createImageBitmap(new Blob([buf], { type: img.mimeType || 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then((bmp) => {
        const t = new THREE.Texture(bmp), smp = (json.samplers || [])[td.sampler] || {}, wrap = (w) => (w === 33071 ? THREE.ClampToEdgeWrapping : w === 33648 ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping);
        t.flipY = false; t.wrapS = wrap(smp.wrapS); t.wrapT = wrap(smp.wrapT); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ANISO; t.needsUpdate = true;
        parser.associations.set(t, { textures: ti }); return t;
      });
  } }));
  const models = new Map();
  loadCarModel = (name) => {
    if (!models.has(name)) BOOT_MODELS.push(name);
    if (models.has(name)) return models.get(name);
    const url = `cars/${name}.glb.b64.txt`;
    const embedded = window.__ASSETS?.[url];
    const response = embedded ? Promise.resolve(embedded) : fetch(url).then((result) => {
      if (!result.ok) throw Error(`Could not load ${url}: ${result.status}`);
      return result.text();
    });
    const model = response.then((text) => {
      const decoded = atob(text.trim()), bytes = new Uint8Array(decoded.length);
      for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
      return new Promise((resolve, reject) => gl.parse(bytes.buffer, '', ({ scene }) => { const id = name.replace('traffic-', ''); scene.userData.carId = id; formShell(scene,id); resolve(scene); }, reject));
    }).catch((error) => { models.delete(name); throw error; });
    models.set(name, model);
    return model;
  };
  if (PCAR === 'tuner') loadCarModel('tuner').then((model) => applyBaked(player, model.clone(true), { num: 7, recolor: true })).catch((e) => { player.car.g.visible = true; console.warn('player model failed', e); });
  // three street racers, three different cars in their own liveries
  RIVAL_SET.forEach((id, i) => loadCarModel(id).then((model) => { applyBaked(extras[i], model.clone(true), {}); showRivalBody(extras[i].car); }).catch((e) => console.warn('rival model failed', id, e)));
  loadCarModel('muscle').then((model) => {
    if (MUSCLE()) applyBaked(player, model.clone(true), { num: 7, muscle: true, recolor: true });
    applyBaked(rival, model.clone(true), { num: 10, muscle: true });
  }).catch((e) => console.warn('rival model failed', e));
  // ordinary traffic: light versions of the city's own cars in everyday colours
  setTimeout(() => traffic.forEach((c, i) => { const [id, color] = c.look; loadCarModel('traffic-' + id).then((model) => {
    applyBaked(c, model.clone(true), color === null ? {} : { color, hue: id === 'pickup' ? .078 : .6 });
    if (c.taxi) { const s = new THREE.Mesh(TAXI_GEO, TAXI_MAT); s.position.set(0, c.car.bodyTop + .06, -.1); c.car.g.add(s); }
  }).catch((e) => console.warn('traffic model failed', id, e)); }), 0);
  // police interceptor model for all cop cars (procedural light bar and POLICE plates are hidden by applyBaked)
  for (const [name, own] of [['police', (k) => k < 5], ['police-heavy', (k) => k >= 5]]) loadCarModel(name).then((model) => cops.forEach((c, k) => { if (!own(k)) return; applyBaked(c, model.clone(true), {}); dressCop(c, k); })).catch((e) => console.warn('police model failed', name, e));
  if (PCAR !== 'tuner' && PCAR !== 'muscle') loadCarModel(PCAR).then((model) => applyBaked(player, model.clone(true), { num: 7, recolor: true })).catch((e) => { player.car.g.visible = true; console.warn('player model failed', e); });
}
// AI-generated cars (Tencent HY 3D) come as one mesh with a baked texture: body colour is changed in the shader by hue
const hexVec = (h) => new THREE.Vector3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
// cel look for the AI-baked cars: smoothed normals (no faceting), 3-band toon light, soft rim, thicker ink outline
const carGrad = new THREE.DataTexture(new Uint8Array([78, 78, 94, 255, 122, 122, 137, 255, 164, 164, 173, 255, 211, 211, 219, 255, 255, 255, 255, 255]), 5, 1, THREE.RGBAFormat);
carGrad.minFilter = carGrad.magFilter = THREE.NearestFilter; carGrad.needsUpdate = true;
function smoothGeo(g) {
  if (g.userData.smooth) return g.userData.smooth;
  let s = g.clone(); s.deleteAttribute('normal'); if (s.attributes.tangent) s.deleteAttribute('tangent');
  try { s = mergeVertices(s, 1e-4); } catch (e) { }
  s.computeVertexNormals(); g.userData.smooth = s; return s;
}
function celCar(x) {
  const src = x.material; x.geometry = smoothGeo(x.geometry);
  const m = new THREE.MeshToonMaterial({ map: src.map || null, color: src.color ? src.color.clone() : 0xffffff, gradientMap: carGrad, transparent: src.transparent, opacity: src.opacity, side: src.side });
  m.userData.outlineParameters = { thickness: 0.0065, color: [0.02, 0.02, 0.03], alpha: 1 };
  // panel gaps, vents and seams come from the model's own normal map; roughness separates glass, paint and rubber
  if (src.normalMap && !isTouch) { m.normalMap = src.normalMap; m.normalScale.set(.8, .8); }
  m.userData.mr = src.roughnessMap || null;
  m.userData.cel = true; return m;
}
// Reflected skyline stripes are procedural, anchored to the view and street position.
const paintSky={vista:0xff8b47,downtown:0x41d7ff,railyard:0xffb56a,hills:0xf875b5,highway:0xffad6a,spillway:0x9aeaff,pier:0xff379f,port:0xfb9045};
const clearCoat={shade:{value:new THREE.Color(0xff9c66)},phase:{value:0}};
const CEL_RIM = `
  { // bright light washes saturated paint out in the film curve (red turns coral, green turns mint): hold it back
    float pMax=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)), pMin=min(outgoingLight.r,min(outgoingLight.g,outgoingLight.b));
    outgoingLight*=mix(1.,1./(1.+.7*pMax),smoothstep(.25,.75,1.-pMin/max(pMax,1e-4))); }
  { vec3 vd=normalize(vViewPosition),nCar=normalize(normal);
    float mrG=texture2D(saMR,vMapUv).g, wheelZone=step(.24,abs(saCoord.x))*(1.-smoothstep(1.,1.03,saAxle()));
    float shine=1.-smoothstep(.34,.80,mrG);
    float lumC=dot(diffuseColor.rgb,vec3(.3,.59,.11));
    float glass=(1.-smoothstep(.16,.30,mrG))*(1.-smoothstep(.03,.12,lumC));
    float facing=clamp(dot(nCar,vd),0.,1.), fres=pow(1.-facing,4.);
    vec3 rd=reflect(-vd,nCar);
    // a small street around the car: dark ground, lit horizon, coloured sky and passing lamps
    float up=smoothstep(-.06,.10,rd.y);
    vec3 skyC=mix(uTint*.42+vec3(.07,.08,.11),vec3(.17,.24,.40),smoothstep(.05,.75,rd.y));
    vec3 envC=mix(vec3(.018,.02,.03),skyC,up);
    envC+=uTint*.55*exp(-abs(rd.y-.07)*30.);
    envC+=vec3(1.,.93,.82)*pow(max(0.,sin(9.*rd.x+uStreet)),22.)*smoothstep(.10,.32,rd.y)*(1.-smoothstep(.55,.85,rd.y))*.75;
    float amount=shine*mix(.075+.46*fres,.17+.62*fres,glass)*(1.-.75*wheelZone);
    outgoingLight=mix(outgoingLight,envC,clamp(amount,0.,.8));
    float key=pow(max(0.,dot(nCar,normalize(vec3(-.5,.68,.5)))),mix(18.,70.,shine));
    outgoingLight+=vec3(1.,.95,.88)*key*(.04+.30*shine);
    outgoingLight+=smoothstep(.55,.95,1.-facing)*uTint*.06*shine; }
  #include <opaque_fragment>`;
function applyBaked(obj, m, o) {
  const car = obj.car, vinylMeshes = [],controls={factory:{value:0},clean:{value:0},brake:{value:0}};
  if (obj === player) car.g.visible = true;
  m.traverse((x) => {
    if (!x.isMesh) return;
    x.castShadow = SHADOWS; x.material = celCar(x);
    if (o.recolor) vinylMeshes.push({ mesh: x });
    if (o.recolor || o.color !== undefined) {
      const pc = CARS[PCAR], mine = o.color === undefined, col = mine ? (curP1() ?? DEFAULT_P1) : o.color, str = mine ? p1Str() : 1;
      const U = { uTarget: { value: hexVec(col) }, uStr: { value: str }, uSrcHue: { value: mine ? pc.hue ?? 0 : o.hue??0.6 }, uWhite: { value: mine && pc.white ? 1 : 0 }, uRef: { value: mine && pc.white ? .88 : .45 } };
      const stock = PAINT[m.userData.carId]; if (stock && !(mine && pc.white)) { if (typeof stock[0] === 'number') U.uSrcHue.value = stock[0]; else U.uWhite.value = stock[0] === 'grey' ? 2 : 1; U.uRef.value = stock[1]; }
      if (o.recolor) car.recolor = U; car.recolorU = U;
      x.material.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.fragmentShader = 'uniform vec3 uTarget; uniform float uStr; uniform float uSrcHue; uniform float uWhite; uniform float uRef;\nvec3 rgb2hsvB(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);float e=1.0e-10;return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}\n' +
          sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  vec3 sc = pow(max(sampledDiffuseColor.rgb, vec3(0.)), vec3(1. / 2.2));
  vec3 hsv = rgb2hsvB(sc);
  float hd = abs(fract(hsv.x - uSrcHue + 0.5) - 0.5);
  float mkH = (1. - smoothstep(0.06, 0.1, hd)) * smoothstep(0.22, 0.38, hsv.y);
  float mkW = smoothstep(0.5, 0.72, hsv.z) * (1. - smoothstep(0.1, 0.22, hsv.y));
  float mkG = (1. - smoothstep(.12, .22, hsv.y)) * smoothstep(uRef * .55, uRef * .8, hsv.z) * (1. - smoothstep(uRef * 1.5, uRef * 1.9, hsv.z));
  float mk = uStr * (uWhite > 1.5 ? mkG : mix(mkH, mkW, uWhite)) * (1. - saWheel());
  vec3 tgt = uTarget * clamp(hsv.z / uRef, 0., 1.35);
  sc = mix(sc, tgt, mk);
  diffuseColor *= vec4(pow(sc, vec3(2.2)), sampledDiffuseColor.a);
#endif`);
      };
      x.material.customProgramCacheKey = () => 'cel-recolor';
    }
    { const prev = x.material.onBeforeCompile, rc = !!(o.recolor || o.color !== undefined);
      x.material.onBeforeCompile = (sh, r) => { prev.call(x.material, sh, r); sh.uniforms.uTint=clearCoat.shade;sh.uniforms.uStreet=clearCoat.phase;
        sh.fragmentShader = 'uniform vec3 uTint; uniform float uStreet;\n'+sh.fragmentShader.replace('#include <opaque_fragment>', CEL_RIM);
        enamel(sh,m.userData.carId,controls,x.material.userData.mr); };
      if (!rc) x.material.customProgramCacheKey = () => 'cel'; }
  });
  for (const ch of car.g.children) if (!ch.userData.keep) ch.visible = false;
  m.userData.bakedBody = true;
  car.g.add(m); car.baked = true;
  const pos = car.g.position.clone(), rot = car.g.rotation.y;
  car.g.position.set(0, 0, 0); car.g.rotation.set(0, 0, 0); car.g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m);
  if (o.recolor) car.vinyl.attach(car.g, vinylMeshes, box, true);
  if (o.recolor) { car.bakedModel = m; if (KIT_CARS.has(PCAR)) stockWing(m, false); car.kitM = measureCar(m, box); stockWing(m, true); applyKit(car); applyVinyl(); }
  car.wheels = []; car.r = 0.4;
  car.flame.children.forEach((f) => { f.position.z += (box.min.z + 0.1) - (-L_REAR); f.position.y = 0.36; });
  if (o.num !== undefined) {
    const nm = noOutline(new THREE.MeshBasicMaterial({ map: getNumTex(o.num), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    const decals = []; void nm; // no race numbers on the doors
    if (o.recolor) {
      car.stockDecals = decals;
      applyVinyl();
    }
    addRearTrim(car, m, box, o.muscle);
  }
  car.bodyTop = box.max.y;
  addPlates(car, m, box); // blank plate panel: covers the model's baked plate text, no numbers
  fitBody(car,m,box,controls);
  if (o.recolor) applyVinyl(); // the clean / factory switch lives in car.design, set just above
  car.g.position.copy(pos); car.g.rotation.y = rot; car.g.updateMatrixWorld(true);
}

// licence plates: the AI-baked textures carry a mirrored fake plate; cover it with a clean plate with random digits
const texPix = new WeakMap();
function texData(t) {
  if (!t || !t.image || !t.image.width) return null; let d = texPix.get(t); if (d) return d;
  const im = t.image, w = Math.min(im.width, 1024), h = Math.round(im.height * w / im.width), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); d = { w, h, px: x.getImageData(0, 0, w, h).data, flip: t.flipY }; texPix.set(t, d); return d;
}
function plateTexRandom() {
  const n = String(1000000 + Math.floor(Math.random() * 9000000)), txt = n.slice(0, 1) + ' ' + n.slice(1, 4) + ' ' + n.slice(4);
  return canvasTex(128, 40, (c, w, h) => { c.fillStyle = '#1b1b20'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c2c33'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); void txt; });
}
// project the rear (or front) face onto a 2 cm grid (nearest surface wins), read the baked texture colour per cell,
// then slide a plate-sized window: a plate is a light patch with dark characters inside it
function findPlate(m, box, rear) {
  const cx = (box.min.x + box.max.x) / 2, H = box.max.y - box.min.y, CS = 0.02, X0 = cx - 0.7, Y0 = box.min.y + H * 0.08, NX = 70, NY = Math.ceil((H * 0.62) / CS);
  const zb = new Float32Array(NX * NY).fill(rear ? Infinity : -Infinity), cell = new Int8Array(NX * NY), lum = new Float32Array(NX * NY).fill(-1), cu = new Float32Array(NX * NY), cv = new Float32Array(NX * NY), ctx = []; let tex0 = null; // 0 empty, 1 light, 2 dark, 3 other
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  m.traverse((x) => {
    if (!x.isMesh) return; const g = x.geometry, pos = g.attributes.position, uv = g.attributes.uv, td = texData(x.material.map); if (!uv || !td) return;
    const idx = g.index, n = idx ? idx.count : pos.count, mw = x.matrixWorld;
    for (let i = 0; i < n; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      A.fromBufferAttribute(pos, a).applyMatrix4(mw); B.fromBufferAttribute(pos, b).applyMatrix4(mw); C.fromBufferAttribute(pos, c).applyMatrix4(mw);
      e1.subVectors(B, A); e2.subVectors(C, A); e1.cross(e2).normalize(); if (rear ? e1.z > -0.35 : e1.z < 0.35) continue;
      // rasterise the triangle onto the grid (barycentric in the x/y plane)
      const den = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y); if (Math.abs(den) < 1e-9) continue;
      const gx0 = Math.max(0, Math.floor((Math.min(A.x, B.x, C.x) - X0) / CS)), gx1 = Math.min(NX - 1, Math.floor((Math.max(A.x, B.x, C.x) - X0) / CS));
      const gy0 = Math.max(0, Math.floor((Math.min(A.y, B.y, C.y) - Y0) / CS)), gy1 = Math.min(NY - 1, Math.floor((Math.max(A.y, B.y, C.y) - Y0) / CS));
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const qx = X0 + (gx + 0.5) * CS, qy = Y0 + (gy + 0.5) * CS;
      const wa = ((B.y - C.y) * (qx - C.x) + (C.x - B.x) * (qy - C.y)) / den, wb = ((C.y - A.y) * (qx - C.x) + (A.x - C.x) * (qy - C.y)) / den, wc = 1 - wa - wb;
      if (wa < -0.01 || wb < -0.01 || wc < -0.01) continue;
      const mz = wa * A.z + wb * B.z + wc * C.z;
      const k = gy * NX + gx; if (rear ? mz >= zb[k] : mz <= zb[k]) continue; zb[k] = mz;
      const u = wa * uv.getX(a) + wb * uv.getX(b) + wc * uv.getX(c), v = wa * uv.getY(a) + wb * uv.getY(b) + wc * uv.getY(c), vy = v - Math.floor(v);
      const px = clamp(Math.floor((u - Math.floor(u)) * td.w), 0, td.w - 1), py = clamp(Math.floor((td.flip ? 1 - vy : vy) * td.h), 0, td.h - 1), o = (py * td.w + px) * 4;
      const r = td.px[o] / 255, gg = td.px[o + 1] / 255, bb = td.px[o + 2] / 255, mxc = Math.max(r, gg, bb), sat = (mxc - Math.min(r, gg, bb)) / (mxc + 1e-5);
      cell[k] = mxc > 0.55 && sat < 0.3 ? 1 : mxc < 0.3 ? 2 : 3; lum[k] = 0.3 * r + 0.59 * gg + 0.11 * bb; cu[k] = u - Math.floor(u); cv[k] = vy; ctx[k] = x.material.map;
      }
    }
  });
  // a plate: a lighter-than-paint background with dark characters (many light/dark switches along its rows), framed by different rows above/below
  let best = null, bs = 0; const tmp = [];
  for (const [ww, wh] of [[22, 5], [25, 6], [27, 7], [20, 6], [25, 4]]) for (let y = 0; y + wh <= NY; y++) for (let x = 0; x + ww <= NX; x++) {
    tmp.length = 0; let ne = 0;
    for (let j = y; j < y + wh; j++) for (let i = x; i < x + ww; i++) { const v = lum[j * NX + i]; if (v < 0) ne++; else tmp.push(v); }
    const N = ww * wh; if (ne > N * 0.15) continue;
    tmp.sort((a, b) => a - b); const bg = tmp[Math.floor(tmp.length * 0.75)]; if (bg < 0.32) continue;
    let nl = 0, nt = 0, tr = 0;
    for (let j = y; j < y + wh; j++) { let prev = -1; for (let i = x; i < x + ww; i++) { const v = lum[j * NX + i]; if (v < 0) continue; const L = v > bg - 0.12 ? 1 : v < bg - 0.22 ? 0 : prev; if (L === 1) nl++; else if (L === 0) nt++; if (prev >= 0 && L !== prev) tr++; prev = L; } }
    if (nl < N * 0.4 || nt < N * 0.08 || nt > N * 0.5 || tr < N * 0.12) continue;
    let fr = 0, fn = 0; for (const j of [y - 1, y + wh]) if (j >= 0 && j < NY) for (let i = x; i < x + ww; i++) { const v = lum[j * NX + i]; if (v >= 0) { fn++; if (Math.abs(v - bg) > 0.1) fr++; } }
    const off = Math.abs((x + ww / 2) * CS + X0 - cx); if (off > 0.16) continue;
    const sc = tr / N * 3 + (fn ? fr / fn : 0) * 0.6 + bg * 0.3 - off * 1.5;
    if (sc > bs) { bs = sc; best = { x: X0 + (x + ww / 2) * CS, y: Y0 + (y + wh / 2) * CS, w: ww * CS, h: wh * CS, x0: x, y0: y, ww, wh, bg }; }
  }
  if (best) { // grow sideways while the columns still look like plate background, then re-centre
    const colOk = (i) => { if (i < 0 || i >= NX) return false; let n = 0; for (let j = best.y0; j < best.y0 + best.wh; j++) { const v = lum[j * NX + i]; if (v > best.bg - 0.12) n++; } return n >= best.wh * 0.45; };
    // step over up to two "dark" columns (characters, the plate's own frame) as long as plate background continues behind them
    const reach = (i, d) => colOk(i + d) ? 1 : colOk(i + 2 * d) ? 2 : colOk(i + 3 * d) ? 3 : 0;
    let l = best.x0, r = best.x0 + best.ww - 1, st;
    while (r - l < 32 && (st = reach(l, -1))) l -= st; while (r - l < 32 && (st = reach(r, 1))) r += st;
    best.x0 = l; best.ww = r - l + 1; best.x = X0 + (l + best.ww / 2) * CS; best.w = best.ww * CS;
    const rowOk = (j) => { if (j < 0 || j >= NY) return false; let n = 0; for (let i = best.x0; i < best.x0 + best.ww; i++) { const v = lum[j * NX + i]; if (v > best.bg - 0.12) n++; } return n >= best.ww * 0.6; };
    let b = best.y0, t = best.y0 + best.wh - 1; while (t - b < 9 && rowOk(b - 1)) b--; while (t - b < 9 && rowOk(t + 1)) t++;
    best.y0 = b; best.wh = t - b + 1; best.y = Y0 + (b + best.wh / 2) * CS; best.h = best.wh * CS;
    // texture-space frame of the plate: uv at the corner cells (for repainting the plate inside the car texture)
    const at = (i, j) => { for (let rr = 0; rr <= 2; rr++) for (let dj = -rr; dj <= rr; dj++) for (let di = -rr; di <= rr; di++) { const ii = i + di, jj = j + dj; if (ii < best.x0 || ii >= best.x0 + best.ww || jj < best.y0 || jj >= best.y0 + best.wh) continue; const k = jj * NX + ii; if (lum[k] >= 0) return { i: ii, j: jj, u: cu[k], v: cv[k], t: ctx[k] }; } return null; };
    const L0 = best.x0, R0 = best.x0 + best.ww - 1, B0 = best.y0, T0 = best.y0 + best.wh - 1;
    best.uv = { lb: at(L0, B0), rb: at(R0, B0), lt: at(L0, T0), rt: at(R0, T0), c: at(Math.round((L0 + R0) / 2), Math.round((B0 + T0) / 2)), cells: [] };
    for (let j = Math.max(0, B0 - 1); j <= Math.min(NY - 1, T0 + 1); j++) for (let i = Math.max(0, L0 - 5); i <= Math.min(NX - 1, R0 + 5); i++) { const k = j * NX + i; if (lum[k] >= 0) best.uv.cells.push([i - L0, T0 - j, cu[k], cv[k], ctx[k]]); } // includes the margin the repaint covers
  }
  if (!best) return null;
  let z = rear ? Infinity : -Infinity; for (let j = best.y0; j < best.y0 + best.wh; j++) for (let i = best.x0; i < best.x0 + best.ww; i++) { const v = zb[j * NX + i]; if (Number.isFinite(v)) z = rear ? Math.min(z, v) : Math.max(z, v); }
  return Number.isFinite(z) ? { x: best.x, y: best.y, z, w: best.w, h: best.h, uv: best.uv, ncol: best.ww, nrow: best.wh, rear } : null;
}
const PLATE_CACHE = new Map();
// repaint the plate inside the car texture: an affine frame from three corner texels keeps it exactly on the old plate,
// whatever the UV rotation or mirroring; per model one number (all copies of a model share the texture)
function paintPlate(p) {
  const q = p.uv; if (!q || !q.lb || !q.rb || !q.lt || !q.c) return false;
  const tex = q.c.t; if (!tex || [q.lb, q.rb, q.lt].some((o) => o.t !== tex) || !tex.image || !tex.image.width) return false;
  const W = tex.image.width, H = tex.image.height, T = (o) => [o.u * W, o.v * H];
  // viewer's left: +x on the rear face, -x on the front face
  const tl = T(p.rear ? (q.rt || q.rb) : q.lt), tr = T(p.rear ? q.lt : (q.rt || q.rb)), bl = T(p.rear ? q.rb : q.lb);
  const nc = Math.max(2, p.ncol), nr = Math.max(2, p.nrow);
  const ax = [(tr[0] - tl[0]) / (nc - 1), (tr[1] - tl[1]) / (nc - 1)], ay = [(bl[0] - tl[0]) / (nr - 1), (bl[1] - tl[1]) / (nr - 1)];
  const o = [tl[0] - 0.5 * ax[0] - 0.5 * ay[0], tl[1] - 0.5 * ax[1] - 0.5 * ay[1]];
  // sanity: the centre cell must land where the frame predicts (a plate split across UV islands fails this)
  const cc = T(q.c), lx = nc / 2, ly = nr / 2, px = o[0] + ax[0] * lx + ay[0] * ly, py = o[1] + ax[1] * lx + ay[1] * ly;
  if (Math.hypot(px - cc[0], py - cc[1]) > Math.max(6, Math.hypot(...ax) * 3) || Math.hypot(...ax) < 0.5 || Math.hypot(...ay) < 0.5) return false;
  // every cell of the plate must sit where the frame says (otherwise the plate is split across UV islands: use a decal instead)
  { const tol = Math.max(5, Math.hypot(...ax) * 1.6, Math.hypot(...ay) * 1.6); let bad = 0;
    for (const [li, lj, u, v, t] of q.cells) { const lx2 = (p.rear ? nc - 1 - li : li) + 0.5, ly2 = lj + 0.5, ex = o[0] + ax[0] * lx2 + ay[0] * ly2, ey = o[1] + ax[1] * lx2 + ay[1] * ly2; if (t !== tex || Math.hypot(ex - u * W, ey - v * H) > tol) bad++; }
    if (bad > q.cells.length * 0.015) return false; }
  let cv = tex.userData.plateCanvas;
  if (!cv) { cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(tex.image, 0, 0); tex.userData.plateCanvas = cv; }
  const c = cv.getContext('2d'), S = 20; c.save(); c.setTransform(ax[0] / S, ax[1] / S, ay[0] / S, ay[1] / S, o[0], o[1]);
  const w = nc * S, h = nr * S, n = String(1000000 + Math.floor(Math.random() * 9000000)), txt = n.slice(0, 1) + ' ' + n.slice(1, 4) + ' ' + n.slice(4);
  const mx = S * 4.2, my = S * 1.0, X = -mx, Y = -my, PW = w + mx * 2, PH = h + my * 2;
  c.fillStyle = '#1b1b20'; c.fillRect(X, Y, PW, PH); void txt; // blank plate panel, no numbers
  c.strokeStyle = '#2c2c33'; c.lineWidth = Math.max(2, PH * 0.07); c.strokeRect(X + PH * 0.06, Y + PH * 0.06, PW - PH * 0.12, PH - PH * 0.12); c.restore();
  tex.image = cv; tex.needsUpdate = true; return true;
}
// rear plate heights (fraction of the model's height, from the ground) checked model by model;
// these replace the automatic detection where it landed on lights, stripes or nowhere
const PLATE_FIX = { police: 0.561, 'police-heavy': 0.3, tuner: 0.5, stripe: 0.27, wedge80: 0.2, drifter: 0.371, nightsedan: 0.3, jade: 0.355, doc: 0.561, hyper: 0.27, exotic: 0.27, dragtruck: 0.33, graphite: 0.3, ghost: 0.391, hatch90: 0.505, hollywood: 0.381, jackal: 0.33, lilvee: 0.304, rally: 0.494, senator: 0.515, twins: 0.443 };
function addPlates(car, m, box) {
  m.updateMatrixWorld(true); const mat = noOutline(new THREE.MeshBasicMaterial({ map: plateTexRandom(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false }));
  for (const rear of [true, false]) {
    const key = (m.userData.carId || m.uuid) + rear; if (!PLATE_CACHE.has(key)) PLATE_CACHE.set(key, findPlate(m, box, rear));
    let p = PLATE_CACHE.get(key);
    const H = box.max.y - box.min.y, cx = (box.min.x + box.max.x) / 2, fix = rear && PLATE_FIX[m.userData.carId];
    // detection sanity: a plate is centred, plate-sized and sits in the lower half of the nose or tail (a hit on the bonnet is a false plate)
    if (p && (Math.abs(p.x - cx) > 0.09 || p.w < 0.25 || p.w > 0.65 || p.y < box.min.y + H * .12 || p.y > box.min.y + H * .58)) p = null;
    if (fix) { const y = box.min.y + H * fix, hit = new THREE.Raycaster(new THREE.Vector3(cx, y, box.min.z - 1), new THREE.Vector3(0, 0, 1), 0, 4).intersectObject(m, true)[0]; p = hit ? { x: cx, y, z: hit.point.z, w: .44, h: .12 } : null; }
    if (p) p.painted = false; // always a separate decal: painting into the texture bled into nearby panels
    if (p && p.painted) { (car.plates ||= []).push({ rear, painted: true, x: p.x, y: p.y }); const mk = car.rearMarker; if (rear && mk && Math.abs(mk.position.y - p.y) < p.h / 2 + 0.08) mk.position.y = p.y - p.h / 2 - 0.09; continue; }
    if (!p && rear && car.rearMarker) { const mk = car.rearMarker.position; p = { x: mk.x, y: mk.y + 0.02, z: mk.z + 0.02, w: 0.44, h: 0.1 }; } // no plate in the texture: put one where the bumper is
    if (!p) continue;
    // projected decal: wraps the curved bumper instead of a flat card that pokes out or sinks in
    const cxm = (box.min.x + box.max.x) / 2, px0 = Math.abs(p.x - cxm) < 0.15 ? cxm : p.x; // plates sit on the centre line; small offsets are detector noise
    const pw = clamp(p.w + 0.12 + Math.abs(p.x - px0), 0.52, 0.58), ph = Math.max(0.15, p.h + 0.06), at = new THREE.Vector3(px0, p.y, p.z);
    const ray = new THREE.Raycaster(new THREE.Vector3(px0, p.y, rear ? p.z - 1 : p.z + 1), new THREE.Vector3(0, 0, rear ? 1 : -1), 0, 3);
    const hit = ray.intersectObject(m, true)[0];
    let pl = null;
    if (hit && hit.object.isMesh) { try { const g = new DecalGeometry(hit.object, hit.point, new THREE.Euler(0, rear ? Math.PI : 0, 0), new THREE.Vector3(pw, ph, 0.7)); let ar = 0; const P3 = g.attributes.position, a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3();
        for (let i = 0; i < P3.count; i += 3) { a3.fromBufferAttribute(P3, i); b3.fromBufferAttribute(P3, i + 1); c3.fromBufferAttribute(P3, i + 2); ar += b3.sub(a3).cross(c3.sub(a3)).length() / 2; }
        if (ar > pw * ph * 0.8 && ar < pw * ph * 1.6) pl = new THREE.Mesh(g, mat); } catch (e) { } } // a torn decal (grille, fins) falls back to a flat plate
    if (!pl) { pl = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat); if (rear) pl.rotation.y = Math.PI; pl.position.set(at.x, at.y, at.z + (rear ? -0.012 : 0.012)); }
    pl.userData.bakedBody=true; car.g.add(pl);
    const mk = car.rearMarker; if (rear && mk && Math.abs(mk.position.y - p.y) < p.h / 2 + 0.08) mk.position.y = p.y - p.h / 2 - 0.09;
    (car.plates ||= []).push({ rear, ...p });
  }
}
const exhaustRim = noOutline(new THREE.MeshStandardMaterial({ color: 0x9da4ab, metalness: .82, roughness: .34 }));
const exhaustInner = noOutline(new THREE.MeshStandardMaterial({ color: 0x121419, roughness: .71 }));
const exhaustPipe = new THREE.CylinderGeometry(.05, .046, .16, 18, 1, true).rotateX(Math.PI / 2);
const exhaustOpening = new THREE.CircleGeometry(.045, 18).rotateY(Math.PI);
const OWN_PIPES = new Set(['hollywood', 'graphite', 'police-heavy', 'nightsedan', 'hyper', 'exotic', 'viper', 'steelgt', 'timeattack', 'twins', 'rally', 'neon', 'jade', 'gangvan', 'senator']);
const rearRaceLight = new THREE.BoxGeometry(.26, .035, .028); // slim brake LED under the plate
function addRearTrim(car, model, box, muscle) {
  const width = box.max.x - box.min.x, height = box.max.y - box.min.y;
  const center = (box.min.x + box.max.x) / 2;
  const trim = new THREE.Group();
  const alongRear = (x, y) => {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y, box.min.z - 1), new THREE.Vector3(0, 0, 1));
    return ray.intersectObject(model, true)[0]?.point.z;
  };
  // real pipes: low on the bumper, let into the body; models with their own tips keep them
  if (!OWN_PIPES.has(model.userData.carId)) for (const side of [-1, 1]) {
    const x = center + side * width * (muscle ? .27 : .24); let y = 0, z;
    for (let f = .15; f < .34; f += .02) { const hit = alongRear(x, box.min.y + height * f); if (hit !== undefined && hit < box.min.z + .34) { y = box.min.y + height * f; z = hit; break; } }
    if (z === undefined) continue;
    const pipe = new THREE.Mesh(exhaustPipe, exhaustRim), opening = new THREE.Mesh(exhaustOpening, exhaustInner);
    pipe.position.set(x, y, z + .035); opening.position.set(x, y, z - .034);
    trim.add(pipe, opening);
  }
  const y = box.min.y + height * .40, z = alongRear(center, y);
  if (z !== undefined) {
    car.rearLight = noOutline(new THREE.MeshStandardMaterial({ color: 0x981b20, emissive: 0xff252d, emissiveIntensity: .42, roughness: .46 }));
    const marker = new THREE.Mesh(rearRaceLight, car.rearLight);
    marker.position.set(center, y, z - .021);
    trim.add(marker); car.rearMarker = marker;
  }
  trim.userData.bakedBody=true;car.g.add(trim);
}

const player = { car: makeCar({ ...STY.player, type: 'sport', wing: true, custom: true }), x: 0, z: 0, h: 0, vx: 0, vz: 0, idx: 0, lap: 0, nitro: 30, nitroLock: false, boosting: false, speed: 0 };
// the player's car stays hidden until its real model is in (no flash of the simple placeholder car)
if (REAL && !player.car.baked) player.car.g.visible = false;
applyPaint();
applyVinyl();
const rival = { car: makeCar({ ...STY.rival, type: 'muscle', wide: true }), t: 0, d: 0, td: 0, speed: 0, lap: 0, nextLane: 0, boost: false, x: 0, z: 0, h: 0 };
const TRAFFIC = manga
  ? [[0x9a9a9a, 'sedan'], [0x6a6a6a, 'van'], [0xdadada, 'sedan'], [0x4a4a4a, 'sedan', true], [0xbdbdbd, 'sport'], [0x7a7a7a, 'van']]
  : [[0x285f72, 'sedan'], [0x884841, 'van'], [0xf2c230, 'sedan', true], [0xb8533c, 'sedan'], [0xe5c9aa, 'van'], [0x278879, 'sport'], [0xf2c230, 'sedan', true], [0x6a4a8a, 'sedan']];
const TRAFFIC_LOOK = [['doc', 0x2f7286], ['pickup', 0xb23f36], ['doc', 0xf2c230], ['hatch90', 0xd8693f], ['senator', null], ['wedge80', 0x2c8f7e], ['doc', 0xf2c230], ['hatch90', 0x5f6fb0], ['pickup', 0xd9cbb0], ['doc', 0x8d95a0], ['wedge80', 0xb9a27c]];
const TAXI_GEO = new THREE.BoxGeometry(.72, .2, .3), TAXI_MAT = noOutline(new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
const traffic = [];
for (let i = 0; i < (METRO?22:REGION_ID==='downtown'?17:12); i++) { const [c, type, taxi] = TRAFFIC[i % TRAFFIC.length], look = TRAFFIC_LOOK[i % TRAFFIC_LOOK.length]; traffic.push({ look, taxi: look[1] === 0xf2c230, car: makeCar({ color: c, type, roofSign: taxi }), t: 0, d: 0, speed: 0, base: 0, near: false, prevZ: 0, stun: 0 }); }

// ---------- police ----------
rival.name = 'TANK'; rival.num = 10; rival.skill = 1; rival.color = 0xff8a00;
const extras = [['RICO', 24, 0xd81d2a, 1.0], ['NOVA', 31, 0x16a058, 0.975], ['JUNE', 45, 0xffb21f, 0.95]].map(([name, num, paint, skill], i) => {
  const color = REAL ? RIVAL_TINT[RIVAL_SET[i]] ?? paint : paint;
  const r = { car: makeCar({ ...STY.rival, color, stripe: 0xffffff, type: 'sport' }), name, num, color, skill, t: 0, d: 0, td: 0, speed: 0, lap: 0, nextLane: 0, boost: false, x: 0, z: 0, h: 0, out: false };
  r.car.g.visible = false; return r;
});
const allRivals = [rival, ...extras];
let field = [rival];
const RIVAL_MODELS = {
  downtown: { 9: 'lilvee' },
  port: { 8: 'doc', 7: 'twins' },
  hills: { 6: 'ghost' },
  highway: { 4: 'senator', 3: 'jackal' },
  sunrise:{1:'hyper'},
};
for (const model of Object.values(RIVAL_MODELS[DIST.id] || {})) {
  loadCarModel?.(model).catch((e) => console.warn('Rival model unavailable:', model, e));
}
// every model asked for at boot (player, rivals, police) must be ready before a race starts
function whenModelsReady() { if (MODELS_OK || !loadCarModel) return Promise.resolve(); return Promise.race([Promise.allSettled(BOOT_MODELS.map((n) => loadCarModel(n))), new Promise((r) => setTimeout(r, 12000))]).then(() => { MODELS_OK = true; player.car.g.visible = true; }); }
whenModelsReady().then(() => {
  if (!loadCarModel) return;
  // buildings the district layout asked for by name
  for (const q of cityLife.tour.models) { const p = trackPoint(q.i, -q.x), h = headingAt(q.i); ENV_PLAN.push({ name: q.name, x: p.x + Math.sin(h) * q.z, z: p.z + Math.cos(h) * q.z, rot: h - q.s * Math.PI / 2, scale: q.scale, street: REGION_ID !== 'highway' }); }
  spawnEnvModels(ENV_PLAN, loadCarModel, scene, SHADOWS);
});

function showRivalBody(car) {
  for (const child of car.g.children) {
    if (!child.userData.keep) child.visible = car.alternateBody ? child === car.alternateBody : !car.baked || child.userData.bakedBody === true;
  }
}

function selectRivalBody(racer, name) {
  const car = racer.car;
  if (car.requestedBody === name) return;
  car.requestedBody = name;
  car.alternateBody?.removeFromParent();
  car.alternateBody = null;
  showRivalBody(car);
  if (!name || !loadCarModel) return;
  loadCarModel(name).then((model) => {
    if (car.requestedBody !== name || car.alternateBody) return;
    // Build the full design in local coordinates, independent of the car's race pose.
    const stand={g:new THREE.Group(),flame:new THREE.Group()};
    applyBaked({car:stand},model.clone(true),name==='hyper'?{color:0xe32016,hue:.75}:{});
    car.alternateBody=stand.g;
    car.g.add(car.alternateBody);
    showRivalBody(car);
  }).catch((e) => {
    if (car.requestedBody === name) car.requestedBody = null;
    console.warn('Using default rival model:', name, e);
  });
}
const RACE_TYPES = {
  outrun:{id:'outrun',name:'OUTRUN',icon:'⇆',laps:2,rivals:1,desc:_L('Оторвись на 180 м или выиграй два круга. Если соперник уйдёт на 180 м, ты проиграл.')},
  marathon:{id:'marathon',name:_L('Марафон'),icon:'∞',laps:5,rivals:3,desc:_L('Пять кругов и три соперника. На последнем круге решает запас нитро.')},
  delivery:{id:'delivery',name:_L('Курьер'),icon:'▰',laps:1,rivals:0,solo:true,challenge:true,metric:'delivery',stars:[70,60,52],desc:_L('Доставь посылку за круг. Каждая авария прибавляет пять секунд.')},
  circuit: { id: 'circuit', name: _L('Круг'), icon: '⟳', laps: 2, rivals: 3, desc: _L('2 круга, 3 соперника. Первым пересеки финиш.') },
  sprint: { id: 'sprint', name: _L('Спринт'), icon: '➜', laps: 1, rivals: 3, desc: _L('Один быстрый круг, 3 соперника. Без права на ошибку.') },
  knockout: { id: 'knockout', name: _L('Нокаут'), icon: '✕', laps: 3, rivals: 3, desc: _L('3 круга. Последний на каждом круге выбывает.') },
  drift: { id: 'drift', name: _L('Дрифт-зачёт'), icon: '∿', laps: 2, rivals: 0, solo: true, targets: [800, 1800, 3000], desc: _L('2 круга без соперников. Очки за заносы; удар о машину обнуляет текущий занос.') },
  drag: { id: 'drag', name: _L('Драг'), icon: '⇉', laps: 0, rivals: 1, drag: true, desc: _L('402 метра против RICO. Жми газ ровно на GO — раньше будет фальстарт. Дальше машина разгоняется сама: переключай передачи в зелёной зоне (E, пробел или кнопка «Передача»).') },
  timeattack: { id: 'timeattack', name: _L('Круг на время'), icon: '⏱', laps: 1, rivals: 0, solo: true, challenge: true, metric: 'time', stars: [55, 47, 42], desc: _L('Один круг без соперников. Звёзды за время: 55, 47 и 42 секунды.') },
  nearmiss: { id: 'nearmiss', name: _L('Впритирку'), icon: '⇄', laps: 1, rivals: 0, solo: true, challenge: true, metric: 'near', stars: [4, 8, 12], desc: _L('Один круг в трафике. Звёзды за обгоны впритирку: 4, 8 и 12.') },
  escape: { id: 'escape', name: _L('Уйти от погони'), icon: '★', laps: 99, rivals: 0, solo: true, challenge: true, metric: 'escape', stars: [150, 100, 60], desc: _L('Погоня 3-го уровня с первой секунды. Оторвись быстрее: 150, 100 и 60 секунд.') },
  speedtrap: { id: 'speedtrap', name: _L('Скоростная ловушка'), icon: '⚡', laps: 1, rivals: 0, solo: true, targets: [430, 510, 575], desc: _L('4 камеры на круге. Сумма скоростей на камерах решает медаль.') },
};
const BOSS_RT = { id: 'tank', laps: 2, rivals: 1 };
let BOSS = null, bossScore = 0;
const RULE = (r) => !!(BOSS && BOSS.rule === r);
const BOSSES = {
  10: { rank: 10, name: 'TANK', role: _L('Маслкар-таран'), district: 'downtown', type: 'circuit', laps: 2, rule: 'ram', field: [{ tank: true }],
    pre: [{ img: 'meet-tank', cap: _L('Даунтаун. Два круга, движение никто не перекрывал.'), lines: [['EMMA', _L('Номер десять — Tank. Он не обгоняет, он таранит.')], ['OLIVER', _L('Значит, не дам ему подойти сбоку.')]] }],
    post: _L('Ты видел его лицо?! Крейн будет в бешенстве. Следующий — Lil’ Vee.') },
  9: { rank: 9, name: "LIL' VEE", role: _L('Стример'), district: 'downtown', type: 'sprint', rule: 'fans', field: [{ name: "LIL' VEE", color: 0x8a3ad8, skill: 1.0 }],
    pre: [{ img: 'rival9', cap: _L('Даунтаун. Прямой эфир на сорок тысяч зрителей.'), lines: [['EMMA', _L('Vee гоняет ради лайков. Толпа заводит его — и тебя тоже.')], ['EMMA', _L('Сегодня нитро заряжается только от обгонов впритирку. Проходи трафик в сантиметрах.')]] }],
    post: _L('Его чат сейчас взорвётся. Дальше порт — там нас ждёт Doc.') },
  8: { rank: 8, name: 'DOC', role: _L('Хирург'), district: 'port', type: 'drag', rule: 'doc', field: [{ name: 'DOC', color: 0xf2f2f2, skill: 1.0 }],
    pre: [{ img: 'rival8', cap: _L('Порт Ардо. Пирс №4, 1:30 ночи.'), lines: [['DOC', _L('Механик, значит? Тогда честно: у тебя в машине стоит моя коробка. Четверть мили.')], ['EMMA', _L('Его коробка капризная — зелёная зона уже обычной. Не мажь.')]] }],
    post: _L('Doc жмёт тебе руку. Такое бывает раз в год.') },
  7: { rank: 7, name: 'THE TWINS', role: _L('Брат и сестра'), district: 'port', type: 'circuit', laps: 2, rule: 'twins', field: [{ name: 'MARCO', color: 0xe0b020, skill: 1.0 }, { name: 'MIA', color: 0xe0b020, skill: 0.97, blocker: true }],
    pre: [{ img: 'rival7', cap: _L('Порт Ардо. Кольцо между кранами.'), lines: [['EMMA', _L('Близнецы ездят вдвоём. Mia закрывает полосу, Marco уходит вперёд.')], ['OLIVER', _L('Значит, обгонять Mia нужно резко и сразу.')]] }],
    post: _L('Первый акт позади. Но кто-то всё это время за нами следил…'),
    after: [{ img: 'morgan-port', cap: _L('Порт Ардо. Через десять минут после финиша.'), lines: [[_L('ДЕТЕКТИВ МОРГАН'), _L('Не дёргайся, Хейз. Я мог бы забрать тебя прямо сейчас.')], [_L('ДЕТЕКТИВ МОРГАН'), _L('Но мне нужен не ты, а тот, кто на вершине списка. Доедешь до El Diablo — поговорим.')]] }] },
  6: { rank: 6, name: 'GHOST', role: _L('Король дрифта'), district: 'hills', type: 'sprint', rule: 'touge', field: [{ name: 'GHOST', color: 0xdedede, skill: 1.03 }],
    pre: [{ img: 'rival6', cap: _L('Холмы Мирадор. Рассвет.'), lines: [['EMMA', _L('Ghost ездит тач-ран: один на один по серпантину.')], ['EMMA', _L('Оторвёшься на 250 метров — победа сразу. Отстанешь на столько же — всё кончено.')]] }],
    post: _L('Ghost исчез в тумане так же, как появился. Но список стал короче.') },
  5: { rank: 5, name: 'VIPER', role: _L('Бывшая подруга Эммы'), district: 'hills', type: 'drift', rule: 'viper', field: [],
    pre: [{ img: 'rival5', cap: _L('Холмы Мирадор. Смотровая площадка.'), lines: [['VIPER', _L('Эмма прислала тебя? Мило. Дрифт-дуэль: два круга, у кого больше очков.')], ['VIPER', _L('И спроси её как-нибудь, зачем она вообще тебя нашла.')]] }],
    post: _L('Роза уезжает молча. Её слова про Эмму не выходят из головы.'),
    after: [{ img: 'garage', cap: _L('Мастерская Хейзов. Поздний вечер.'), lines: [['OLIVER', _L('Viper сказала, что ты нашла меня не случайно.')], ['EMMA', _L('…Поначалу — да. Мне нужен был гонщик. Потом всё стало по-настоящему. Прости.')]] }] },
  4: { rank: 4, name: 'SENATOR', role: _L('Неприкасаемый'), district: 'highway', type: 'sprint', rule: 'senator', field: [{ name: 'SENATOR', color: 0x101012, skill: 1.0 }],
    pre: [{ img: 'rival4', cap: _L('Шоссе 101. Полдень.'), lines: [['SENATOR', _L('Меня копы не трогают, сынок. А вот тебя — с первой секунды.')], ['EMMA', _L('Он навёл на тебя полицию. Гони и не попадись.')]] }],
    post: _L('У Сенатора в бардачке — бумаги Крейна. Эмму подставили с самого начала.') },
  3: { rank: 3, name: 'JACKAL', role: _L('Человек Крейна'), district: 'highway', type: 'circuit', laps: 2, rule: 'jackal', field: [{ name: 'JACKAL', color: 0x6a5a3a, skill: 1.05 }],
    pre: [{ img: 'rival3', cap: _L('Шоссе 101. Промзона.'), lines: [['JACKAL', _L('Крейн просил передать: долг можно закрыть и по-другому. Проиграй.')], ['OLIVER', _L('Передай Крейну, что я плачу только победами.')]] }],
    post: _L('С человеком Крейна покончено. Остались двое.') },
  2: { rank: 2, name: 'HOLLYWOOD', role: _L('Каскадёр'), district: 'vista', type: 'speedtrap', rule: 'hollywood', target: 560, field: [],
    pre: [{ img: 'rival2', cap: _L('Виста-бульвар. Съёмочная площадка под открытым небом.'), lines: [['HOLLYWOOD', _L('Четыре камеры, считается сумма. Мой рекорд — 901 км/ч.')], ['EMMA', _L('Дрифт или нитро прямо на камере — это стиль. Он умножает скорость на 1,2.')]] }],
    post: _L('Камеры сняли всё. Впереди только El Diablo.') },
  1: { rank: 1, name: 'EL DIABLO', role: '???', district: 'sunrise', type: 'circuit', laps: 1, rule: 'diablo', field: [{ name: 'EL DIABLO', color: 0xb0101a, skill: 1.04 }],
    pre: [{ img: 'diablo', cap: _L('Виста-бульвар. Три часа ночи.'), lines: [['EL DIABLO', '…'], ['EMMA', _L('Три круга. Со второго за вами поедет вся полиция города.')], ['OLIVER', _L('Пусть едут. Это последний.')]] }],
    post: _L('Он снимает шлем…'),
    after: [
      { img: 'vista-reveal', cap: _L('Виста-бульвар. Финиш.'), lines: [['EMMA', _L('Итан?.. Тебя же похоронили три года назад.')], ['EL DIABLO', _L('Крейн сказал, что ты погибнешь, если я не стану его гонщиком. Я поверил.')]] },
      { img: 'crane-arrest', cap: _L('Пентхаус Сайласа Крейна. Рассвет.'), lines: [[_L('ДЕТЕКТИВ МОРГАН'), _L('Сайлас Крейн, вы арестованы. Бумаги Сенатора и показания Итана — этого хватит.')], ['SILAS CRANE', _L('Хейз… Долг закрыт. Можешь гордиться.')]] },
      { img: 'ride-home', cap: _L('Сан-Ардо. Утро.'), lines: [['EMMA', _L('Ты мог уйти в любой момент.')], ['OLIVER', _L('Мог. Но я ничего не бросаю на полпути. Поехали домой.')]] },
      { img: 'finish', cap: _L('OWEDRIVE · КОНЕЦ'), lines: [['BELOVIDA GAMES', _L('Спасибо за игру. Чёрный список пройден, но город не спит: быстрая гонка, испытания и свободная езда ждут.')]] }] },
};
const EXTRA_DEF = extras.map((r) => ({ name: r.name, num: r.num, color: r.color, skill: r.skill }));
function bossRT(b) { const base = RACE_TYPES[b.type]; return { ...base, laps: b.laps || base.laps, rivals: b.field.length, challenge: false, solo: b.field.length === 0 }; }
function bossField(b) {
  if (b.field[0] && b.field[0].tank) return [rival];
  return b.field.map((f, i) => {
    const r = extras[i];
    Object.assign(r, { name: f.name, num: b.rank, color: f.color, skill: f.skill, blocker: !!f.blocker });
    if (r.car.recolorU) r.car.recolorU.uTarget.value.copy(hexVec(f.color));
    selectRivalBody(r, RIVAL_MODELS[DIST.id]?.[b.rank] ?? null);
    return r;
  });
}
function restoreExtras() {
  extras.forEach((r, i) => {
    const d = EXTRA_DEF[i];
    Object.assign(r, d, { blocker: false });
    if (r.car.recolorU) r.car.recolorU.uTarget.value.copy(hexVec(d.color));
    selectRivalBody(r, null);
  });
}
const nextBossRank = () => { for (let r = 10; r >= 1; r--) if (!SAVE.beaten.includes(r)) return r; return 0; };
let RT = BOSS_RT, koDone = 0, driftTotal = 0, trapTotal = 0, trapHits = 0, lastIdx = 0;
let raceMode = 'race'; // 'race' (vs Tank) | 'free' (free roam with police)
const lightRed = noOutline(new THREE.MeshBasicMaterial({ color: 0xff1a2a })), lightBlue = noOutline(new THREE.MeshBasicMaterial({ color: 0x2a6bff }));
const polMat = noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#0b1f4a'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillText('POLICE', w / 2, 46); }), polygonOffset: true, polygonOffsetFactor: -2 }));
function makeCop() {
  const car = makeCar({ color: 0x14161c, type: 'sedan', rim: 0xb0b0b0 }), half = 0.94;
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), polMat); p.position.set(sx * (half + 0.092), 0.72, 0.1); p.rotation.y = sx * Math.PI / 2; car.g.add(p); }
  const bar = new THREE.Group(); bar.position.set(0, 1.66, -0.3);
  bar.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.3), toon(0x1a1a1f)));
  const r = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.26), lightRed); r.position.set(-0.33, 0.1, 0); bar.add(r);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.26), lightBlue); b.position.set(0.33, 0.1, 0); bar.add(b);
  car.g.add(bar); car.g.visible = false;
  return { car, t: 0, d: 0, td: 0, speed: 0, lap: 0, mode: 'off', ang: 0, bumpT: 0, side: 1, x: 0, z: 0 };
}
const cops = Array.from({ length: 7 }, makeCop);
cops.forEach((c, k) => { c.heavy = k >= 5; c.phase = k * .37 % 1; c.hp = 100; });
// light bar and push bar for the finished models; the glow of all units is two draw calls
const copBlack = REAL ? new THREE.MeshStandardMaterial({ color: 0x0d0f14, roughness: .45, metalness: .4 }) : toon(0x14161c);
function dressCop(c) {
  const add = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); c.car.g.add(b); return b; };
  const top = c.car.bodyTop, z = -.12;
  add(1.24, .05, .3, 0, top + .035, z, copBlack); add(.12, .12, .27, 0, top + .115, z, copBlack);
  c.red = new THREE.MeshBasicMaterial({ color: 0x5a0a12 }); c.blue = new THREE.MeshBasicMaterial({ color: 0x0a1a5a });
  add(.52, .12, .26, .33, top + .115, z, c.red); add(.52, .12, .26, -.33, top + .115, z, c.blue);
  const nose = c.heavy ? 2.46 : 2.5; for (const x of [-.36, .36]) add(.09, .52, .1, x, .52, nose, copBlack); for (const y of [.42, .68]) add(1.02, .07, .09, 0, y, nose + .02, copBlack);
}
const glowTex = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const glowMat = () => noOutline(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
const copHaloMat = glowMat(); copHaloMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); mvPosition.xy += position.xy; gl_Position = projectionMatrix * mvPosition;'); };
const copHalos = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6), copHaloMat, cops.length * 2), copPools = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), glowMat(), cops.length * 2);
copHalos.frustumCulled = copPools.frustumCulled = false; scene.add(copHalos, copPools);
const GLOW = { m: new THREE.Matrix4(), v: new THREE.Vector3(), c: new THREE.Color(), off: new THREE.Matrix4().makeTranslation(0, -900, 0) };
function copLights() {
  let any = false;
  cops.forEach((c, k) => {
    const live = c.car.g.visible && (c.mode === 'chase' || c.mode === 'block'), on = live ? beacon(POL.clock, c.phase) : [false, false], soft = clamp((camera.position.distanceTo(c.car.g.position) - 7) / 22, .12, 1), // no full-screen flashes from a car next to the camera
      h = c.car.g.rotation.y, y = (c.car.bodyTop || 1.4) + .14; any ||= live;
    if (c.red) { c.red.color.setHex(on[0] ? 0xff3a42 : 0x4a0a12); c.blue.color.setHex(on[1] ? 0x4a86ff : 0x0a184a); }
    on.forEach((lit, n) => { const i = k * 2 + n, sx = n ? -.33 : .33, x = c.car.g.position.x + Math.cos(h) * sx, z = c.car.g.position.z - Math.sin(h) * sx;
      copHalos.setMatrixAt(i, lit ? GLOW.m.makeTranslation(x, y, z) : GLOW.off); copPools.setMatrixAt(i, lit ? GLOW.m.makeTranslation(x + Math.cos(h) * sx * 7, .09, z - Math.sin(h) * sx * 7) : GLOW.off);
      GLOW.c.setHex(n ? 0x2a62ff : 0xff1c2a).multiplyScalar(Math.max(.4, soft)); copHalos.setColorAt(i, GLOW.c); copPools.setColorAt(i, GLOW.c.multiplyScalar((NIGHT ? .5 : .22) * soft)); });
  });
  copHalos.visible = copPools.visible = any; if (!any) return;
  copHalos.instanceMatrix.needsUpdate = copPools.instanceMatrix.needsUpdate = true; if (copHalos.instanceColor) copHalos.instanceColor.needsUpdate = copPools.instanceColor.needsUpdate = true;
}
const spike = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.9), noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(256, 48, (c, w, h) => { c.fillStyle = '#1c1c22'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8dde6'; for (let x = 4; x < w; x += 12) { c.beginPath(); c.moveTo(x, h - 6); c.lineTo(x + 5, 6); c.lineTo(x + 10, h - 6); c.fill(); } }), transparent: true })));
spike.rotation.x = -Math.PI / 2; spike.visible = false; scene.add(spike);
const POL = { pursuit: false, heat: 0, heatT: 0, bustT: 0, escT: 0, cool: 0, blockT: 0, spawnT: 0, spikeT: 0, spikeQ: null, escapes: 0, earned: 0, busted: false, clock: 0 };
const progOf = (o) => o.lap * N + o.t;
const playerQ = () => player.lap * N + player.idx;
function playerD() { const p = P[player.idx], n = NRM[player.idx]; return (player.x - p.x) * n.x + (player.z - p.z) * n.z; }
function placeCop(c) {
  const p = trackPoint(c.t, c.d); c.x = p.x; c.z = p.z; c.car.g.position.set(p.x, 0, p.z);
  c.car.g.rotation.y = c.mode === 'block' ? c.ang : headingAt(c.t) + clamp((c.td - c.d) * 0.05, -.16, .16) + (c.yaw || 0);
}
function spawnCop(c, mode, q, d, speed) {
  c.mode = mode; c.lap = Math.floor(q / N); c.t = q - c.lap * N; c.d = d; c.td = d; c.speed = speed; c.side = d >= 0 ? 1 : -1;
  c.ang = headingAt(c.t) + Math.PI / 2; c.hp = 100; c.yaw = 0; c.lunge = 0; c.ram = rand(3, 6); c.role = null; c.car.g.visible = true; placeCop(c);
}
function offCop(c) { c.mode = 'off'; c.car.g.visible = false; }
let radioTimer = 0;
function radio(who,text){
 if(!OPT.dispatch||!text||state!=='race')return;
 $('radio').replaceChildren(dialogueLine(who,text));$('radio').hidden=false;
 radioTimer=clamp(text.length*.056,2.6,6);
 studio?.cue('radio');speak(who,text,true);
}
function spawnPatrols() {
  const n = (raceMode === 'free' ? 3 : 2) + ((SAVE.heat || 0) >= 3 ? 1 : 0), q0 = playerQ();
  let k = 0; for (const c of cops) if (c.mode === 'off' && !c.heavy && k < n) { spawnCop(c, 'patrol', q0 + (420 + k * 700) / SEG, k % 2 ? 2.6 : -2.6, 20); k++; }
}
function resetPolice() {
  Object.assign(POL, { pursuit: false, heat: 0, heatT: 0, bustT: 0, escT: 0, cool: 3, blockT: 0, spawnT: 0, spikeT: 0, spikeQ: null, escapes: 0, earned: 0, busted: false });
  cops.forEach(offCop); spike.visible = false; $('radio').hidden = true; spawnPatrols();
}
function startPursuit(c) {
  POL.pursuit = true; POL.watch = POL.swap = 0; POL.edge = carEdge(carU(), chassisNow.torque); POL.heat = clamp(SAVE.heat || 0, 1, 4); POL.heatT = 0; POL.blockT = 12; POL.spawnT = 3; POL.down = 0; c.mode = 'chase'; c.role = 'tail'; c.hp = 100;
  radio(_L('ДИСПЕТЧЕР'), DISTRICTS[localZone(player.idx)].name+' · '+(LANG==='en'?'All units, pursuit in progress!':'Всем патрулям, начато преследование!'));
}
/** A chase the story starts by itself: the first unit is right behind you, the second a little further back. */
function joinPursuit(c) {
  const v = Math.max(20, player.speed + 8); spawnCop(c, 'chase', playerQ() - 32 / SEG, playerD(), v); startPursuit(c); POL.spawnT = 1;
  const b = cops.find((o) => o.mode === 'off'); if (b) { spawnCop(b, 'chase', playerQ() - 50 / SEG, -playerD(), v); b.role = 'left'; }
}
function escaped() {
  studio?.cue('escape');
  SAVE.heat = Math.max(0, Math.max(SAVE.heat || 0, POL.heat) - 1);
  const reward = 500 * POL.heat; SAVE.cash += reward; POL.earned += reward; POL.escapes++; saveGame(); dailyAdd('escape', 1);
  pop(_L('ОТОРВАЛСЯ! +$') + reward, 'near'); radio(_L('ДИСПЕТЧЕР'), _L('Потеряли его… Всем патрулям — отбой.'));
  cops.forEach(offCop); spike.visible = false; POL.spikeQ = null;
  Object.assign(POL, { pursuit: false, heat: 0, bustT: 0, escT: 0, cool: 15 }); spawnPatrols();
}
function bustedNow() {
  SAVE.heat = 0;
  POL.busted = true; const fine = Math.min(SAVE.cash, 1000); SAVE.cash -= fine; POL.fine = fine; saveGame();
  radio(_L('МОРГАН'), _L('Попался, Хейз. Добро пожаловать в участок.'));
  if (raceMode === 'free') finishFree(); else finish(false, 'busted');
}
const heli = new THREE.Group(); heli.visible = false; scene.add(heli);
const rotor = new THREE.Group(), heliBeam = new THREE.Mesh(new THREE.ConeGeometry(9, 40, 20, 1, true), noOutline(new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
{
  const hm = REAL ? new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.4, metalness: 0.5 }) : toon(0x14161c), wm = REAL ? new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.5 }) : toon(0xf4f2ec);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), hm); body.scale.set(1, 0.9, 1.8); heli.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.5, 3), wm); stripe.position.set(0, -0.2, 0.3); heli.add(stripe);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 5.5), hm); tail.position.set(0, 0.4, -4.8); heli.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.4, 0.8), hm); fin.position.set(0, 1, -7.3); heli.add(fin);
  for (const sx of [-1, 1]) { const sk = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 3.6), hm); sk.position.set(sx * 1.1, -1.7, 0); heli.add(sk); }
  for (let k = 0; k < 2; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 11), hm); bl.rotation.y = k * Math.PI / 2; rotor.add(bl); }
  rotor.position.y = 1.7; heli.add(rotor);
  heliBeam.position.y = -20; heli.add(heliBeam);
}
function updateHeli(dt) {
  const on = POL.pursuit && POL.heat >= 4;
  if (on && !heli.visible) { heli.visible = true; heli.position.set(player.x - Math.sin(player.h) * 80, 55, player.z - Math.cos(player.h) * 80); radio(_L('ВЕРТОЛЁТ'), _L('Воздушная поддержка на месте. Веду его сверху.')); }
  if (!on) { heli.visible = false; return; }
  const cover = COVERS.some(([a, b]) => player.idx >= a && player.idx <= b);
  const tx = player.x - Math.sin(player.h) * 14, tz = player.z - Math.cos(player.h) * 14, k = 1 - Math.exp(-dt * (cover ? 0.4 : 1.3));
  heli.position.x += (tx - heli.position.x) * k; heli.position.z += (tz - heli.position.z) * k; heli.position.y = 38 + Math.sin(POL.clock * 0.8) * 1.5;
  heli.rotation.y = Math.atan2(tx - heli.position.x, tz - heli.position.z) || heli.rotation.y; rotor.rotation.y += dt * 40;
  heliBeam.visible = !cover; heliBeam.rotation.x = 0.15;
}
const freeRole = () => { const used = cops.filter((c) => c.mode === 'chase').map((c) => c.role); return ROLES.find((r) => !used.includes(r)) || 'tail'; };
/** One unit out of the chase: it spins off, smokes and stays behind. */
function wreckCop(c, side, paid) {
  c.mode = 'wreck'; c.spin = side * rand(2.6, 4.4); c.slideOut = side * rand(1.5, 4); c.smoke = 0; c.role = null; POL.down = (POL.down || 0) + 1;
  if (!paid) return; const bonus = c.heavy ? 500 : 250; SAVE.cash += bonus; POL.earned += bonus; POL.spawnT = Math.max(POL.spawnT, 5); dailyAdd('takedown', 1); studio?.cue('near', side * .6);
}
function driveCop(c, g, pd, spd, dt) {
  c.role ||= freeRole();
  c.ram -= dt; c.lunge = Math.max(0, (c.lunge || 0) - dt);
  if (c.ram <= 0 && POL.heat >= 2 && Math.abs(g) < 11 && spd > 20) { c.lunge = .9; c.ram = rand(7, 11) - POL.heat; }
  let [want, off] = station(c.role, POL.heat, spd, c.lunge > 0);
  if (Math.abs(pd + off) > 8.9) { off = -off * .3; want = Math.max(want, 6.5); } // no room between you and the wall
  const bends = []; for (let m = 6; m < 96; m += 9) bends.push([m, CURV[wrap(Math.floor(c.t + m / SEG))] / (18 * SEG)]);
  let aim = chaseSpeed({ behind: g, want, playerSpeed: spd, heat: POL.heat, corner: cornerSpeed(bends, POL.heat, c.heavy, POL.edge), heavy: c.heavy, edge: POL.edge });
  c.td = Math.abs(g) < 48 ? pd + off : c.side * 3;
  if (POL.swap > 0) { aim = Math.min(aim, Math.max(12, spd * .55)); c.lunge = 0; }
  if (c.role === 'front' && POL.swap <= 0) { if (spd >= 9) aim = Math.max(aim, POL.heat >= 4 ? 9 : 14); } // it slows you down, it does not park on you
  else if (g < 3 && g > -40 && spd >= 9) { // still ahead of you: clear your lane and drop back beside you, never brake in front of you
    const way = Math.abs(c.d - pd) > .4 ? Math.sign(c.d - pd) : c.side; c.td = Math.abs(pd + way * 3.8) > 8.9 ? pd - way * 3.8 : pd + way * 3.8;
    if (Math.abs(c.d - pd) < 2.6) aim = Math.max(aim, spd + 2, 16);
  }
  for (const o of cops) { // units keep apart
    if (o === c || o.mode !== 'chase') continue; const ahead = (progOf(o) - progOf(c)) * SEG;
    if (Math.abs(ahead) < 5.6 && Math.abs(o.d - c.d) < 2.5) { c.td += (c.d - o.d || c.side) > 0 ? 1.7 : -1.7; if (ahead > 0) aim = Math.min(aim, o.speed - 2.5); }
  }
  for (const t of traffic) { // and steer round traffic
    let ahead = t.t - c.t; if (ahead < -N / 2) ahead += N; if (ahead > N / 2) ahead -= N; ahead *= SEG; const td = t.d + (t.shift || 0);
    if (ahead > 1 && ahead < 10 + c.speed * .8 && Math.abs(td - c.td) < 2.8) c.td = td + (c.d >= td ? 3.5 : -3.5);
  }
  c.td = clamp(c.td, -8.9, 8.9); c.d = lerp(c.d, c.td, 1 - Math.exp(-dt * (c.lunge > 0 ? 4.6 : 2.5)));
  c.speed += clamp(aim - c.speed, -24 * dt, pull(Math.abs(c.speed), POL.heat, POL.edge) * dt); c.t += c.speed * dt / SEG;
  if (c.t >= N) { c.t -= N; c.lap++; } else if (c.t < 0) { c.t += N; c.lap--; }
}
/** Two cars never share the same place: part them, trade speed, and return how hard they met. */
function shove(o, hb, kick) {
  const fx = Math.sin(player.h), fz = Math.cos(player.h), rx = -fz, rz = fx, i = player.idx, side = Math.sign(hb.lx) || 1, mass = Math.sqrt(1350 / chassisNow.mass);
  const across = NRM[i].x * rx + NRM[i].z * rz; hb.side = side * Math.sign(across);
  if (Math.abs(hb.lx) / 2.2 > Math.abs(hb.lz) / 4.4) {
    const pen = 2.2 - Math.abs(hb.lx), lat = player.vx * rx + player.vz * rz, slip = clamp((o.td - o.d) * across * 2.5, -7, 7), closing = Math.max(0, (lat - slip) * side);
    player.x -= rx * side * pen * .4; player.z -= rz * side * pen * .4; o.d = clamp(o.d + side * pen * .6 * across, -9.4, 9.4); o.td = clamp(o.d + side * across * 1.6, -9, 9);
    const j = side * (closing * 1.1 + kick * (o.bumpT > 0 ? 0 : 1)) * mass; player.vx -= rx * j; player.vz -= rz * j; return closing + kick * .5;
  }
  const pen = 4.4 - Math.abs(hb.lz), ahead = hb.lz > 0, v = player.vx * fx + player.vz * fz, rel = ahead ? v - o.speed : o.speed - v;
  o.t += (ahead ? 1 : -1) * pen * .6 / SEG; const back = (ahead ? -1 : 1) * pen * .4; player.x += fx * back; player.z += fz * back;
  if (o.t >= N) { o.t -= N; o.lap++; } else if (o.t < 0) { o.t += N; o.lap--; }
  if (rel > 0) { const dv = rel * .45 * mass * (ahead ? -1 : .6); player.vx += fx * dv; player.vz += fz * dv; o.speed = Math.max(0, o.speed + rel * .5 * (ahead ? 1 : -1)); }
  return Math.max(0, rel);
}
function updatePolice(dt) {
  POL.clock += dt;
  copLights();
  if (radioTimer > 0 && (radioTimer -= dt) <= 0) $('radio').hidden = true;
  POL.cool -= dt; if (POL.spikeT > 0) POL.spikeT -= dt;
  const pq = playerQ(), pd = playerD(), spd = Math.abs(player.speed);
  let near = Infinity, chasers = 0;
  for (const c of cops) {
    if (c.mode === 'off') continue;
    const dist = Math.hypot(c.x - player.x, c.z - player.z), g = (pq - progOf(c)) * SEG; // metres; positive = the unit is behind you
    if (c.mode === 'wreck') {
      c.speed *= Math.exp(-dt * 1.7); c.t += c.speed * dt / SEG; if (c.t >= N) { c.t -= N; c.lap++; }
      c.yaw += c.spin * dt; c.spin *= Math.exp(-dt * 1.5); c.d = clamp(c.d + c.slideOut * dt, -9.4, 9.4); c.slideOut *= Math.exp(-dt * 1.4); placeCop(c);
      if ((c.smoke = (c.smoke || 0) + dt) > .16) { c.smoke = 0; puff(c.x, c.z, 1.5); }
      if (g > 170 || g < -400) offCop(c); continue;
    }
    if (c.mode === 'patrol') {
      c.speed = lerp(c.speed, 20, 1 - Math.exp(-dt * 3)); c.t += c.speed * dt / SEG; if (c.t >= N) { c.t -= N; c.lap++; }
      if (!(RULE('diablo')&&!escStarted) && !POL.pursuit && POL.cool <= 0 && dist < 60 + (SAVE.heat || 0) * 8 && spd > (raceMode === 'free' ? 30 : 36) - (SAVE.heat || 0) * 3) startPursuit(c);
      else if (POL.pursuit && dist < 60) { c.mode = 'chase'; c.role = freeRole(); radio(_L('ПАТРУЛЬ'), _L('Вижу его, присоединяюсь!')); }
      else if (POL.pursuit && dist > 320) { offCop(c); continue; }
      else if (g > 560) spawnCop(c, 'patrol', pq + (650 + rand(0, 380)) / SEG, c.d, 20);
    } else if (c.mode === 'chase') {
      chasers++; if (dist < near) near = dist;
      if (g > 300 || g < -420) { offCop(c); continue; } // lost track of the player
      driveCop(c, g, pd, spd, dt);
    }
    if (c.mode !== 'block') placeCop(c);
    if (c.mode === 'block' && g > 130) { offCop(c); continue; }
    c.bumpT -= dt;
    const r = collideBox(player.x, player.z, player.h, c.x, c.z, 2.2, 4.4);
    if (!r.hit) continue;
    if (c.mode === 'block') {
      if (c.bumpT > 0) continue;
      carContact(c, r, true); c.bumpT = .8; shake = .7; player.vx *= .42; player.vz *= .42; crashes++; for (let i = 0; i < 7; i++) spark((player.x + c.x) / 2, (player.z + c.z) / 2);
      wreckCop(c, Math.sign(r.lx) || 1); continue;
    }
    if (!POL.pursuit && POL.cool <= 0) { startPursuit(c); c.bumpT = 0; }
    const fresh = c.bumpT <= 0; if (fresh) carContact(c, r);
    const closing = shove(c, r, c.lunge > 0 ? 3.4 : 1.6);
    if (fresh && closing > 1) {
      c.bumpT = .55; shake = Math.max(shake, clamp(closing * .06, .18, .7)); for (let i = 0; i < 5; i++) spark((player.x + c.x) / 2, (player.z + c.z) / 2);
      if (c.lunge > 0 && r.lz < -.8 && Math.abs(r.lx) > .7) player.h += Math.sign(r.lx) * -.055; // a tap on the rear quarter turns you round
      c.lunge = 0; POL.heatT += 1.5; c.hp -= hitDamage(closing, Math.abs(c.d) > 8.1 && Math.sign(r.side) === Math.sign(c.d), c.heavy);
      if (c.hp <= 0) wreckCop(c, Math.sign(r.lx) || 1, true);
    }
  }
  // spike strip
  if (POL.spikeQ !== null) {
    const dq = (pq - POL.spikeQ) * SEG;
    if (Math.abs(dq) < Math.max(1.6, spd * dt) && Math.abs(pd) < 2.5) { POL.spikeT = 5; POL.spikeQ = null; studio?.cue('bad');spike.visible = false; pop(_L('ШИПЫ!'), 'crash'); shake = 0.5; }
    else if (dq > 60) { POL.spikeQ = null; spike.visible = false; }
  }
  for (const b of BREAKERS) {
    if (b.fall > 0 && b.fall < 1) { b.fall = Math.min(1, b.fall + dt * 1.8); b.tower.rotation.z = -b.side * 1.45 * b.fall * b.fall; }
    if (!POL.pursuit || b.used) continue;
    let di = player.idx - b.i; if (di > N / 2) di -= N; if (di < -N / 2) di += N;
    if (di >= 0 && di < 4 && pd * b.side > HW - 4.5 && spd > 25) {
      impact(player.speed,'glass');b.used = true; b.fall = 0.01; shake = 0.9; let n = 0;
      for (const c of cops) if (c.mode === 'chase' || c.mode === 'patrol') { const g = (pq - progOf(c)) * SEG; if (g > 0 && g < 190) { wreckCop(c, b.side); n++; } }
      const bonus = 300 * n; SAVE.cash += bonus; POL.earned += bonus; POL.heatT = 0;
      pop(n ? _L('ЛОВУШКА! −') + n + _L(' коп') + (n === 1 ? '' : n < 5 ? _L('а') : _L('ов')) : _L('ЛОВУШКА!'), 'near'); if (n) radio(_L('ДИСПЕТЧЕР'), _L('Леса рухнули на дорогу! ') + n + _L(' машин') + (n === 1 ? _L('а') : '') + _L(' выбыло!'));
    }
  }
  updateHeli(dt);
  if (!POL.pursuit) {  return; }

  const SIGHT = sight(POL.heat);
  if (near < 75) POL.heatT += dt; // the level grows only while they are on your tail
  if (POL.heatT > heatStep(POL.heat) && POL.heat < 5) {
    POL.heat++; POL.heatT = 0;
    radio(POL.heat >= 4 ? _L('МОРГАН') : _L('ДИСПЕТЧЕР'), POL.heat >= 4 ? _L('Этот парень мой. Перекрыть всё!') : _L('Уровень розыска повышен. Нужны ещё машины!'));
  }
  // nobody keeps this up for ever: crews change now and then, and that is the moment to slip away
  if (POL.swap > 0) { POL.swap -= dt; POL.spawnT = Math.max(POL.spawnT, .5); POL.blockT = Math.max(POL.blockT, 4); }
  else if ((POL.watch += dt) > shift(POL.heat)) { POL.watch = 0; POL.swap = 15; radio(_L('ДИСПЕТЧЕР'), _L('Меняем экипажи! Не дайте ему уйти, пока едут новые.')); }
  // reinforcements from behind
  POL.spawnT -= dt;
  const want = unitsWanted(POL.heat, raceMode === 'free');
  if (chasers < want && POL.spawnT <= 0 && (near < 60 || !chasers && POL.escT < .5)) {
    const role = freeRole(), spare = cops.filter((x) => x.mode === 'off'), c = (POL.heat >= 3 && Math.random() < .6 && spare.find((x) => x.heavy)) || spare.find((x) => !x.heavy) || (POL.heat >= 3 && spare[0]);
    // the unit that blocks your way comes from a side street ahead, the others from behind
    if (c) { const front = role === 'front'; spawnCop(c, 'chase', pq + (front ? 150 : -rand(85, 120)) / SEG, rand(-6, 6), front ? Math.max(15, spd * .7) : spd + 6); c.role = role; POL.spawnT = 8 - POL.heat * .6; }
  }
  // roadblocks (and spikes from heat 4)
  if (POL.heat >= 3) {
    POL.blockT -= dt;
    const free = cops.filter((x) => x.mode === 'off').sort((a, b) => a.heavy - b.heavy);
    if (POL.blockT <= 0 && free.length >= 2) {
      const q = pq + 330 / SEG; spawnCop(free.at(0), 'block', q, -6.3, 0); spawnCop(free.at(1), 'block', q + 2 / SEG, 6.3, 0);
      if (POL.heat >= 4) { POL.spikeQ = q; const t = q - Math.floor(q / N) * N, p = trackPoint(t, 0); spike.position.set(p.x, 0.07, p.z); spike.rotation.z = headingAt(t) + Math.PI; spike.visible = true; }
      POL.blockT = 22; radio(_L('ДИСПЕТЧЕР'), POL.heat >= 4 ? _L('Блокпост и шипы впереди!') : _L('Блокпост впереди, проезжай в просвет!'));
    }
  }
  if (near < 9.5 && spd < 10) POL.bustT += dt; else POL.bustT = Math.max(0, POL.bustT - dt * 1.5);
  if (POL.bustT > BUST_TIME) { bustedNow(); return; }
  const cover = COVERS.some(([a, b]) => player.idx >= a && player.idx <= b), heli = POL.heat >= 4;
  const offRoad = Math.abs(pd) > 24 && near > 40;
  const free = near > SIGHT || (cover && near > 65) || offRoad; // out of sight, in a tunnel, or off the road where they cannot follow
  POL.escT = free ? POL.escT + dt * (cover ? 2.5 : heli ? 0.4 : near < SIGHT ? 0.5 : 1) : Math.max(0, POL.escT - dt * 2);
  if (cover && !POL.coverMsg) { POL.coverMsg = true; if (heli) radio(_L('ВЕРТОЛЁТ'), _L('Потерял его в тоннеле! Кто-нибудь видит?')); } else if (!cover) POL.coverMsg = false;
  if (POL.escT > escapeTime(POL.heat)) escaped();
}
function finishFree() {
  carryHeat();
  state = 'done'; showHud(false); $('wrong').hidden = true; POL.pursuit = false; 
  $('r-title').textContent = _L('ПОЙМАН!'); $('r-panel').dataset.outcome = 'busted';
  $('radio').hidden = true; $('r-quote').replaceChildren(dialogueLine(_L('ДЕТЕКТИВ МОРГАН'), _L('Я знаю, на кого ты работаешь, Хейз. Ещё увидимся.')));
  $('r-stats').innerHTML = [[_L('Время'), fmt(raceTime)], [_L('Ушёл от погони'), POL.escapes + _L(' раз')], [_L('Заработано на погонях'), '<em>+' + usd(POL.earned) + '</em>'], [_L('Штраф'), usd(POL.fine || 0)], [_L('Деньги'), usd(SAVE.cash)]]
    .map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  $('r-next').hidden = true; show('s-result');
}

// ---------- fx ----------
const smokeTex = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(235,235,232,1)'); g.addColorStop(0.5, 'rgba(225,225,222,.45)'); g.addColorStop(1, 'rgba(220,220,220,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const smoke = Array.from({ length: isTouch ? 48 : 90 }, () => { const m = new THREE.Sprite(noOutline(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }))); m.visible = false; scene.add(m); return { m, life: 0, max: 1 }; });
let smokeI = 0;
function puff(x, z, big = 1, vx = 0, vz = 0) { const s = smoke[smokeI++ % smoke.length]; s.m.position.set(x + rand(-.3, .3), 0.35, z + rand(-.3, .3)); s.life = 0; s.max = rand(0.9, 1.6) * (0.7 + big * 0.4); s.big = big; s.vx = vx * 0.25 + rand(-.6, .6); s.vz = vz * 0.25 + rand(-.6, .6); s.m.visible = true; s.m.material.rotation = rand(0, 6.3); }
// tyre smoke from both rear wheels: drifting, handbrake, hard braking and burnouts on the start line
let smokeAcc = 0;
function tyreSmoke(dt, slip, burnout) {
  const amt = Math.max(slip, burnout); if (amt < 0.08 || !player.car) return;
  smokeAcc += dt * (3 + amt * 13); if (smokeAcc < 1) return;
  const h = player.h, fx = Math.sin(h), fz = Math.cos(h), rx = -Math.cos(h), rz = Math.sin(h);
  while (smokeAcc >= 1) { smokeAcc -= 1; for (const sd of [-0.85, 0.85]) puff(player.x - fx * 1.45 + rx * sd, player.z - fz * 1.45 + rz * sd, 0.6 + amt, player.vx || 0, player.vz || 0); }
}
const sparkMat = noOutline(new THREE.MeshBasicMaterial({ color: STYLE_ID === 'manga' ? 0xe3122e : 0xffe14a }));
const sparks = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.6), sparkMat); m.visible = false; scene.add(m); return { m, life: 0, v: new THREE.Vector3() }; });
let sparkI = 0;
function spark(x, z) { const s = sparks[sparkI++ % sparks.length]; s.m.position.set(x, 0.7, z); s.v.set(rand(-6, 6), rand(3, 7), rand(-6, 6)); s.life = 0.4; s.m.visible = true; }
function updateFx(dt) {
  for (const s of smoke) if (s.m.visible) { s.life += dt; const k = s.life / s.max; if (k >= 1) { s.m.visible = false; continue; } s.m.scale.setScalar(lerp(0.8, 2.2 + (s.big || 1) * 1.1, Math.sqrt(k))); s.m.material.opacity = (NIGHT ? 0.13 : 0.22) * (1 - k) * Math.min(1, k * 8); s.m.position.y += dt * (0.6 + k * 0.9); s.m.position.x += (s.vx || 0) * dt; s.m.position.z += (s.vz || 0) * dt; s.vx *= 0.97; s.vz *= 0.97; }
  for (const s of sparks) if (s.m.visible) { s.life -= dt; if (s.life <= 0) { s.m.visible = false; continue; } s.v.y -= 20 * dt; s.m.position.addScaledVector(s.v, dt); }
}
const lines = $('lines'); const lctx = lines.getContext('2d');
function sizeLines() { lines.width = innerWidth / 2; lines.height = innerHeight / 2; }
sizeLines();
// The glow has its own layer: a variable on <body> made the browser restyle the whole document on every frame.
const veil = $('veil'); let veilK = -1, linesOn = true;
let nitroK = 0, lastLines = performance.now();
const streaks = Array.from({ length: 70 }, () => ({ a: Math.random() * 6.283, r: Math.random(), v: rand(1.4, 2.4), w: rand(0.8, 2.2), c: Math.random() < 0.3 }));
function drawLines(intensity, nitro) {
  intensity*=OPT.motion;
  const now = performance.now(), dt = Math.min(0.05, (now - lastLines) / 1000); lastLines = now;
  FLAME_U.uTime.value = now / 1000;
  if (linesOn) lctx.clearRect(0, 0, lines.width, lines.height);
  linesOn = intensity > 0.01;
  const glow = Math.round(OPT.motion * nitroK * 40) / 40; if (glow !== veilK) { veilK = glow; veil.style.opacity = glow; }
  if (intensity <= 0.01) return;
  const W = lines.width, H = lines.height, cx = W / 2, cy = H * 0.42, R = Math.hypot(W, H) / 2;
  const n = Math.floor(14 + 56 * Math.min(1, intensity));
  for (let i = 0; i < n; i++) {
    const s = streaks[i];
    s.r += s.v * dt * (0.6 + intensity);
    if (s.r > 1) { s.r = 0; s.a = Math.random() * 6.283; s.v = rand(1.4, 2.4); }
    const r0 = R * (0.42 + 0.6 * s.r), r1 = r0 + R * (0.08 + 0.22 * s.r) * (nitro ? 1.6 : 1);
    const x0 = cx + Math.cos(s.a) * r0, y0 = cy + Math.sin(s.a) * r0 * 0.8, x1 = cx + Math.cos(s.a) * r1, y1 = cy + Math.sin(s.a) * r1 * 0.8;
    const al = Math.sin(s.r * Math.PI) * (0.18 + 0.5 * Math.min(1, intensity));
    const g = lctx.createLinearGradient(x0, y0, x1, y1);
    const col = nitro && s.c ? '140,210,255' : '255,255,255';
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${al.toFixed(3)})`);
    lctx.strokeStyle = g; lctx.lineWidth = s.w * (nitro ? 1.3 : 1); lctx.lineCap = 'round';
    lctx.beginPath(); lctx.moveTo(x0, y0); lctx.lineTo(x1, y1); lctx.stroke();
  }
}
const pops = $('pops');
// Contacts, near misses and drift points are already felt, heard and counted; no shouting across the road.
const HUSH = new Set(['BANG!', 'CRASH!', 'NEAR MISS!', _L('ДРИФТ СГОРЕЛ')]);
function pop(text, cls = '') {
  if (cls === 'drift' || HUSH.has(text)) return;
  const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text;
  pops.replaceChildren(d); setTimeout(() => d.remove(), 1100);
}
let shake = 0;

// minimap
const mm = $('minimap');
const radar=createRadar(mm,P,ROADS),guidePath=routing(P,ROADS);
const dial=$('dial');
let route=[],lastShift=0,priorGear=1;
function applyMinimapOpts(){
 mm.style.setProperty('--mm',[.8,1,1.23][OPT.mm??1]);mm.style.opacity=OPT.mmA;
}
applyMinimapOpts();
function drawMinimap(){
 if(RT.drag)return;
 const free=raceMode==='free',got=SAVE.found?.[DIST_ID]||[];
 route=free?guidePath(player,WP):[];
 radar({player,field,cops,traffic,free,events:EVENTS,stash:free?STASH.filter(o=>!got.includes(o.id)):[],finish:RT.pointToPoint?SPRINT_FINISH:0,route,opts:OPT,heat:POL.pursuit})
}
function drawTacho(speed,boost,ov=null){
 const v=Math.abs(speed),gear=ov?.gear??(speed< -1?'R':clamp(Math.floor(v/14)+1,1,6));
 if(gear!==priorGear){lastShift=performance.now();priorGear=gear}
 const rpm=ov?1+ov.rpm*7.4:v<1?(keys.up?2.7:.98):2+clamp((v-(Math.max(0,(+gear||1)-1)*14))/14,0,1)*6.2+(boost?.6:0);
 const style=styleFor(PCAR,SAVE.cockpits?.[PCAR]);
 instrument(dial,{...style,speed,rpm,gear,nitro:player.nitro,boost,mph:OPT.mph,zone:ov?.zone,hot:ov?.hot,needle:OPT.needle});
}
// ---------- audio ----------
let studio=null,currentScreen='s-title',storyTone='debt',speaker=null,radioPanel=false;
let ac = null, master = null, carSnd = null, muted = false, fm = null;
function applyVolume() { if (!ac) return; master.gain.setTargetAtTime(muted ? 0 : OPT.master, ac.currentTime, 0.05); studio?.mix(); if(muted||!OPT.spoken||!OPT.voice||!OPT.master) stopSpeech(); }
const AU = { gas: false, slip: 0 };

let radioEnabled = true, radioStation = 0;
try {
  const saved = localStorage.getItem('owd_radio');
  const frequency=localStorage.getItem('owd_frequency');
  // "4" was the disabled setting in the original four-station radio.
  radioEnabled = saved !== 'off' && saved !== '4';
  radioStation = Math.max(0, STATIONS.findIndex((st) => st.id === (frequency||saved)));
} catch (e) { }

let stationT = null;
function showStation() {
  paintDeck();
  const el = $('station');
  el.textContent = radioEnabled && fm ? `♪ ${fm.station} · ${fm.track}` : _L('♪ Радио выключено');
  el.hidden = false;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(stationT);
  stationT = setTimeout(() => { el.hidden = true; }, 2600);
  $('p-radio').textContent = radioEnabled ? _L('Радио: ') + STATIONS[radioStation].name : _L('Радио: выкл');
  $('p-radio').setAttribute('aria-pressed', String(radioEnabled));
  $('b-radio').setAttribute('aria-pressed', String(radioEnabled));
}

// Radio selection and audio preferences.
const dual=(ru,en)=>LANG==='en'?en:ru;
const deck=$('deck');
let deckFrom='',deckFocus=null;
const fmDial=$('fm-dial');
const dialButtons=STATIONS.map((s,i)=>{
 const b=document.createElement('button'),a=(i-1)*Math.PI/4;
 b.id='preset-'+i;
 b.style.left=(50+Math.sin(a)*36)+'%';b.style.top=(50-Math.cos(a)*39)+'%';
 b.style.setProperty('--station',s.tint);b.textContent=s.name.split(' ')[0].toUpperCase();
 b.title=s.name;b.setAttribute('aria-label',s.name);
 b.onclick=()=>{fm?.setStation(i);tune(true);studio?.cue('radio')};fmDial.append(b);return b;
});
function tune(on){
 radioEnabled=on;radioStation=fm?.selected??radioStation;
 try{localStorage.setItem('owd_radio',on?STATIONS[radioStation].id:'off');localStorage.setItem('owd_frequency',STATIONS[radioStation].id)}catch{}
 fm?.setOn(on&&!muted);musicState();showStation();paintDeck();
}
function paintDeck(){
 if(!radioPanel||!fm)return;
 const s=STATIONS[fm.selected];
 deck.style.setProperty('--band',s.tint);
 $('fm-station').textContent=s.name;
 $('fm-freq').textContent=s.name.split(' ').at(-1);
 $('fm-genre').textContent=s.tag+'   /   '+s.tracks.length+' '+dual('тр.','cuts');
 $('fm-title').textContent=radioEnabled?fm.track||'…':dual('Эфир выключен','Radio off');
 $('fm-power').textContent=radioEnabled?dual('Выкл','Off'):dual('Вкл','On');
 $('fm-star').textContent=fm.starred?'★':'☆';$('fm-star').disabled=!fm.file;
 $('fm-star').setAttribute('aria-label',dual('Избранное','Favorite'));
 $('fm-next').setAttribute('aria-label',dual('Следующий','Next'));$('fm-prev').setAttribute('aria-label',dual('Предыдущий','Previous'));
 $('fm-note').textContent=muted||OPT.master===0||OPT.fmVolume===0?dual('Звук отключён','Sound muted'):dual('R · радио    /    ★ · избранное','R · radio    /    ★ · favorites');
 dialButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(fm.selected===i)));
 $('fm-favorites').replaceChildren(...fm.favorites.map(t=>{const b=document.createElement('button');b.textContent='★  '+t.title;b.onclick=()=>{fm.choose(t);tune(true)};return b}));
}
function toggleRadio(){
 if(radioPanel){deck.close();return}
 unlockAudio();if(!fm)return;
 deckFocus=document.activeElement;deckFrom=state;stopSpeech();
 if(state==='race'||state==='count'){state='paused';for(const k of Object.keys(keys))keys[k]=false;}
 radioPanel=true;deck.showModal();musicState();paintDeck();
}
deck.onclose=()=>{
 radioPanel=false;if(deckFrom==='race'||deckFrom==='count')state=deckFrom;
 fm?.save();musicState();deckFocus?.focus?.({preventScroll:true});
};
$('t-fm').onclick=toggleRadio;
$('fm-close').onclick=()=>deck.close();
$('fm-power').onclick=()=>tune(!radioEnabled);
$('fm-next').onclick=()=>{fm.next();tune(true)};
$('fm-prev').onclick=()=>{fm.previous();tune(true)};
$('fm-star').onclick=()=>{fm.star();paintDeck()};
for(let i=0;i<46;i++){const bar=document.createElement('i');bar.style.height=(8+Math.abs(Math.cos(i*1.7)*Math.sin(i/5))*85)+'%';$('fm-wave').append(bar)}
const mixPanel=$('mix-settings');
for(const [key,label] of [['fmVolume',dual('Радио','Radio')],['music',dual('Саундтрек','Score')],['city',dual('Город и трафик','City and traffic')],['fx',dual('Эффекты','Effects')],['ui',dual('Интерфейс','Interface')],['voice',dual('Голоса','Voices')]]){
 const row=document.createElement('label');row.className='opt';
 const name=document.createElement('span');name.textContent=label;
 const input=document.createElement('input');input.type='range';input.id='mix-'+key;input.min=0;input.max=1;input.step=.05;input.value=OPT[key];
 const value=document.createElement('b');
 const render=()=>{value.textContent=Math.round(100*OPT[key])+'%'};
 input.oninput=()=>{OPT[key]=+input.value;saveOpt();render()};render();
 row.append(name,input,value);mixPanel.append(row);
}
const mixButtons=document.createElement('div');mixButtons.className='row-btn two';mixPanel.append(mixButtons);
for(const [key,name] of [['adaptive',dual('Дуэли без радио','Score when FM is off')],['dispatch',dual('Рация','Dispatch')],['spoken',dual('Озвучка','Narration')],['output','']]){
 const b=document.createElement('button');b.className='btn alt sm';b.id='mix-'+key;
 const render=()=>{b.textContent=key==='output'?[dual('Динамики','Speakers'),dual('Телефон','Phone'),dual('Наушники','Headphones')][OPT.output]:name+' · '+(OPT[key]?dual('вкл','on'):dual('выкл','off'))};
 b.onclick=()=>{OPT[key]=key==='output'?(OPT[key]+1)%3:!OPT[key];saveOpt();render();
   if(key==='spoken'&&OPT.spoken)speak('EMMA',dual('Оливер, ты на связи?','Oliver, can you hear me?'));
   if(key==='dispatch'&&!OPT.dispatch){$('radio').hidden=true;stopSpeech()}
 };render();mixButtons.append(b);
}
const voiceNote=document.createElement('p');voiceNote.className='keys-help';mixPanel.append(voiceNote);
function voicesReady(){const ready=window.speechSynthesis?.getVoices().some(v=>v.localService&&v.lang.toLowerCase().startsWith(LANG));
 voiceNote.textContent=ready?dual('Включённое радио заменяет саундтрек. Озвучка использует голоса устройства.','Radio replaces the score. Narration uses device voices.'):dual('Включённое радио заменяет саундтрек. Для диалогов доступны субтитры.','Radio replaces the score. Dialogue uses subtitles.')}
window.speechSynthesis?.addEventListener?.('voiceschanged',voicesReady);voicesReady();
function initAudio() {
  if(ac){if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});return}
  try{
    ac=new (window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();master.connect(ac.destination);
    studio=soundscape(ac,master,OPT,isTouch);
    carSnd=createCarAudio(ac,studio.engine,PCAR,studio.effects);applyVolume();
    fm=createRadio(ac,studio.radio,showStation,radioStation);
    fm.setOn(radioEnabled&&!muted);musicState();
  }catch(e){console.warn('Sound init',e);ac?.close().catch(()=>{});ac=studio=carSnd=fm=null}
}
function stopSpeech(){
 if(speaker){window.speechSynthesis?.cancel();speaker=null}
}
function speak(who,line,dispatch=false){
 if(muted||!OPT.spoken||!OPT.voice||!OPT.master||!window.speechSynthesis||!line||document.hidden)return;
 const voices=speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith(LANG));
 if(!voices.length)return;
 if(dispatch&&speaker)return;
 stopSpeech();
 const u=new SpeechSynthesisUtterance(line),female=/EMMA|ЭММА|VIPER|VEE/i.test(who),bass=/CRANE|КРЕЙН|TANK|DIABLO/.test(who);
 const seed=Array.from(who).reduce((sum,c)=>sum+c.charCodeAt(0),0);
 u.voice=voices.find(v=>(female?/female|anna|katya|zira|samantha|irina/i:/\bmale\b|david|alex|pavel/i).test(v.name))||voices[seed%voices.length];
 u.lang=u.voice.lang;u.volume=clamp(OPT.voice*OPT.master,0,1);u.pitch=female?1.1:bass?.81:.96;u.rate=dispatch?1.12:bass?.93:1;
 u.onend=u.onerror=()=>{if(speaker===u)speaker=null};
 speaker=u;studio?.dim(Math.min(6,.5+line.length*.05));speechSynthesis.speak(u);
}
function musicState(){
 if(!studio)return;
 const drivingNow=state==='race'||state==='count';
 let key='',heat=.38,rank=0,listen=false;
 // Keep the selected station across the garage, countdown, pursuit and finale.
 if(radioEnabled&&fm)listen=true;
 else if(!radioPanel&&drivingNow){
   const p=RT.drag?DG.dist/402:RT.pointToPoint?(player.lap-1+player.idx/N)/(SPRINT_FINISH/N):(player.lap-1+player.idx/N)/Math.max(1,LAPS);
   if(OPT.adaptive&&BOSS){rank=BOSS.rank;key=rank===1?'final':'rival'+rank}
   else if(OPT.adaptive&&POL.pursuit)key='escape';
   heat=state==='count'?.13:POL.pursuit?Math.min(1,.68+POL.heat*.09):p>=.8?.98:p>.4?.71:.48;
 }else if(currentScreen==='s-story')key=storyTone;
 else if(currentScreen==='s-title')key='title';
 else if(currentScreen==='s-garage')key='garage';
 else if(['s-list','s-quick','s-map'].includes(currentScreen))key='list';
 else if(currentScreen==='s-result')key=$('r-panel').dataset.outcome==='win'?'home':'deal';
 if(document.hidden||muted){listen=false;key=''}
 studio.director(key,heat,rank,listen);
 fm?.listen(listen&&!muted&&!document.hidden);
}
const quips=[
 [],['Не теряй меня до моста.','Stay with me until the bridge.'],['Вот это кадр!','Now that’s a shot!'],
 ['Крейн тебя предупредил.','Crane warned you.'],['Дальше дорога моя.','I own this road.'],
 ['Эмма прошла бы чище.','Emma would have taken it cleaner.'],['Посмотрим на следующем повороте.','Let’s see you take the next turn.'],
 ['Второй ещё рядом.','The other one is still here.'],['Почти безупречно.','Almost perfect.'],
 ['Чат, вы это видели?','Chat, did you see that?'],['Зря ты так близко.','Too close, kid.']
];
let lastNews=0,saidLine=false;
let lastImpact=-1,lastScrape=-1,oldRank=null,lastPass=-1,lastForce=0;
function impact(relative,kind='metal',side=0,slideSpeed=0){
 if(!ac||!carSnd||state!=='race'||muted)return;
 const time=ac.currentTime,speed=Math.abs(relative),mass=clamp(chassisNow.mass/1350,.65,1.65);
 const p=clamp((speed-.85)*Math.sqrt(mass)/37,0,1);
 if(slideSpeed>3&&speed<slideSpeed*.48&&time-lastScrape>.04){
  lastScrape=time;carSnd.scrape(clamp(slideSpeed/49,.12,1),side);
 }
 if(p<.028||time-lastImpact<.17&&p<lastForce+.29)return;
 lastImpact=time;lastForce=p;
 carSnd.crash(p,kind,side,mass);
 if(OPT.vib&&navigator.vibrate&&p>.19)try{navigator.vibrate(Math.round(16+p*82))}catch{}
}
function carContact(target,hb,stationary=false){
 const speed=stationary?0:target.speed,angle=target.car.g.rotation.y;
 const vx=player.vx-Math.sin(angle)*speed,vz=player.vz-Math.cos(angle)*speed;
 const across=vz*Math.sin(player.h)-vx*Math.cos(player.h),forward=vx*Math.sin(player.h)+vz*Math.cos(player.h);
 const flank=Math.abs(hb.lx)*2>Math.abs(hb.lz);
 const normal=flank?across*Math.sign(hb.lx):forward*Math.sign(hb.lz);
 impact(Math.max(0,normal),'metal',clamp(hb.lx*.49,-.91,.91),flank?Math.abs(forward):0);
}
function updateAudio(speed,active,boost,dt=.016,extra={}){
 if(!ac||!carSnd)return;
 const zone=localZone(player.idx),rain=weather.kind==='rain',covered=COVERS.some(([a,b])=>player.idx>=a&&player.idx<=b);
 const surface=offRoad&&raceMode==='free'?(coastZone(zone)?'dirt':'grass'):zone==='railyard'?'stone':zone==='port'||zone==='highway'&&covered?'steel':'road';
 carSnd.update(dt,{speed,rain,tow:player.draft||0,gas:active&&(extra.gas??AU.gas),boost,slip:active?AU.slip:0,active:active&&!muted,view:viewIndex,surface,power:carU().engine,tuning:part('turbo'),...extra});
 const on=active&&!muted;
 studio.city({on,zone,player,vehicles:on?[...field.filter(c=>!c.out),...(RT.drag?[]:traffic)]:[],police:cops,heat:POL.pursuit?POL.heat:0,heli:heli.visible,covered,rain,surface,speed,view:viewIndex});
 if(on&&state==='race'&&field.length){
   const ahead=RT.drag?Number(DR.dist>DG.dist):field.filter(r=>!r.out&&progressOf(r.lap,r.t)>progressOf(player.lap,player.idx)).length;
   if(oldRank!==null&&ahead<oldRank&&raceTime>1.5&&raceTime-lastPass>2){studio.cue('pass');lastPass=raceTime}
   oldRank=ahead;
 }
 if(on&&state==='race'&&OPT.dispatch&&radioTimer<=0&&!POL.pursuit){
   if(BOSS&&!saidLine&&raceTime>(RT.drag?3:9)){
     saidLine=true;radio(BOSS.name,dual(...quips[BOSS.rank]));
   }else if(raceMode==='free'&&radioEnabled&&raceTime-lastNews>67){
     lastNews=raceTime;
     const last=SAVE.beaten.at(-1),area=DISTRICTS[zone].name;
     radio('SAN ARDO FM',last&&BOSSES[last]?dual('Хейз обошёл '+BOSSES[last].name+'. Весь город обсуждает этот заезд.','Hayes took down '+BOSSES[last].name+'. The whole town is talking.'):
       area+dual(rain?' · Ливень над заливом. На дорогах вода.':' · В эфире '+STATIONS[radioStation].name+'.',rain?' · Heavy rain over the bay. Watch for standing water.':' · You’re tuned to '+STATIONS[radioStation].name+'.'));
   }
 }
 musicState();
}
function unlockAudio(){
 initAudio();if(!ac)return;
 if(ac.state==='suspended')ac.resume().catch(()=>{});
 fm?.retry();
}
addEventListener('pointerdown',unlockAudio,{capture:true,passive:true});
addEventListener('keydown',e=>{if(!e.repeat)unlockAudio()},true);
document.addEventListener('click',e=>{if(e.target.closest?.('button'))studio?.cue('click')},true);
document.addEventListener('visibilitychange',()=>{
 if(!ac)return;
 if(document.hidden){fm?.save();stopSpeech();musicState();ac.suspend().catch(()=>{})}
 else{ac.resume().catch(()=>{});musicState()}
});
window.addEventListener('pagehide',()=>stopSpeech());
// ---------- input ----------
const keys = { up: false, down: false, left: false, right: false, drift: false, nitro: false };
let rearKey = false, rearPad = false, rearToggle = false;
function resetRearView() { rearKey = false; rearToggle = false; }
addEventListener('blur', resetRearView);
document.addEventListener('visibilitychange', () => { if (document.hidden) resetRearView(); });
// keyboard: arrows always work; the main key of every action can be rebound in Settings
const KEY_DEF = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', drift: 'Space', nitro: 'ShiftLeft', shift: 'KeyE', rear: 'KeyB', horn: 'KeyH', view: 'KeyC' };
const KEY_FIXED = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ShiftRight: 'nitro', KeyN: 'nitro' };
const keyOf = (a) => OPT.keys[a] || KEY_DEF[a];
let keymap = {};
function buildKeymap() { keymap = { ...KEY_FIXED }; for (const a of ['up', 'down', 'left', 'right', 'drift', 'nitro', 'shift']) keymap[keyOf(a)] = a; }
buildKeymap();
// gamepad: buttons for the main actions, rebindable too
const PAD_DEF = { up: 7, down: 6, drift: 0, nitro: 2, rear: 3, horn: 10, view: 11 };
const padOf = (a) => (OPT.pad[a] ?? PAD_DEF[a]);
addEventListener('keydown', (e) => {
  if(radioPanel){if(e.code==='KeyR'&&!e.repeat)deck.close();return}
  const k = keymap[e.code]; if (k && (e.code !== 'Space' || !e.target.closest?.('button')) && (state === 'race' || state === 'count')) { keys[k] = true; e.preventDefault(); }
  if (BIND) { e.preventDefault(); if (e.code !== 'Escape') { OPT.keys[BIND] = e.code; buildKeymap(); saveOpt(); } BIND = null; renderBinds(); return; }
  if (e.code === keyOf('rear') && (state === 'race' || state === 'count')) { rearKey = true; e.preventDefault(); }
  if (e.code === keyOf('horn') && state === 'race') carSnd?.horn(true);
  if (e.code === 'Enter' && state === 'done' && !$('s-result').hidden && !e.repeat) { e.preventDefault(); $(CUP ? 'r-cupgo' : 'r-retry').click(); return; }
  if (e.code === 'KeyR' && !e.repeat) { initAudio(); toggleRadio(); }
  if ((e.code === 'KeyM' || e.code === 'Tab') && !e.repeat && raceMode === 'free' && (state === 'race' || (state === 'paused' && !$('s-worldmap').hidden))) { e.preventDefault(); state === 'paused' ? closeWorldMap() : openWorldMap(); return; }
  if ((e.code === 'Escape' || e.code === 'KeyP') && (state === 'race' || state === 'count' || state === 'paused')) togglePause();
});
addEventListener('keydown', (e) => { if (!radioPanel && state === 'garage' && !$('g-cars').hidden && CAR_FLIP && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); CAR_FLIP(e.code === 'ArrowLeft' ? -1 : 1); } });
addEventListener('keyup', (e) => { const k = keymap[e.code]; if (k) keys[k] = false; if (e.code === keyOf('rear')) rearKey = false; if (e.code === keyOf('horn')) carSnd?.horn(false); });
// ---------- touch steering like CarX Street: arrows / steering wheel / tilt; analog value -1..1 (right = +) ----------
const CTRL_MODES = ['arrows', 'wheel', 'tilt','easy'], CTRL_NAMES = { easy:dual('помощь','assist'), arrows: _L('стрелки'), wheel: _L('руль'), tilt: _L('наклон') };
let ctrlMode = 'arrows'; try { ctrlMode = CTRL_MODES.includes(localStorage.getItem('owd_ctrl')) ? localStorage.getItem('owd_ctrl') : 'arrows'; } catch (e) { }
let touchSteer = null, padSteer = 0; const WHEEL = { on: false, a0: 0, rot0: 0, rot: 0 }, TILT = { v: 0, raw: 0, zero: 0, got: false };
function steerIn() {
  const raw = Math.abs(padSteer) > 0.01 ? padSteer : !keys.left&&!keys.right&&['wheel','tilt'].includes(ctrlMode)&&isTouch&&touchSteer!==null ? touchSteer : (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  return clamp(raw * OPT.steer, -1, 1);
}
function setCtrl(m) {
  ctrlMode = m; try { localStorage.setItem('owd_ctrl', m); } catch (e) { } if (m === 'tilt') TILT.zero = TILT.raw;
  keys.left=keys.right=false;WHEEL.on=false;WHEEL.rot=0;$('touch').dataset.ctrl = m;touchLayout(); $('p-ctrl').textContent = _L('Руление: ') + CTRL_NAMES[m]; touchSteer = m === 'arrows' ? null : 0;
  if (m === 'tilt') enableTilt();
  if (state === 'race' || state === 'count') pop(_L('РУЛЕНИЕ: ') + CTRL_NAMES[m].toUpperCase(), 'lap');
}
const nextCtrl = () => setCtrl(CTRL_MODES[(CTRL_MODES.indexOf(ctrlMode) + 1) % CTRL_MODES.length]);
{
  const w = $('t-wheel'), ang = (e) => { const r = w.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))); };
  w.addEventListener('pointerdown', (e) => { e.preventDefault(); WHEEL.on = true; WHEEL.a0 = ang(e); WHEEL.rot0 = WHEEL.rot; try { w.setPointerCapture(e.pointerId); } catch (_) { } });
  w.addEventListener('pointermove', (e) => { if (!WHEEL.on) return; let d = ang(e) - WHEEL.a0; d = Math.atan2(Math.sin(d), Math.cos(d)); WHEEL.rot = clamp(WHEEL.rot0 + d, -2.1, 2.1); });
  const up = () => { WHEEL.on = false; }; w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); w.addEventListener('lostpointercapture', up);
  const orient = () => { const a = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0; return a === 270 ? -90 : a; };
  // main source: the gravity vector (like racing games do); iOS reports it with the opposite sign to Android
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), sg = IOS ? -1 : 1;
  const feed = (raw, src) => { if (!Number.isFinite(raw)) return; if (!TILT.got) { TILT.got = true; TILT.zero = 0; } if (src === 'm' || !TILT.mot) { TILT.raw = raw; TILT.v = clamp((raw - TILT.zero) / (28 / OPT.tilt), -1, 1); } if (src === 'm') TILT.mot = true; };
  addEventListener('devicemotion', (e) => { const g = e.accelerationIncludingGravity; if (!g || g.x === null || g.y === null) return; const o = orient(), deg = (v) => Math.asin(clamp(v / 9.81, -1, 1)) * 180 / Math.PI;
    feed(o === 90 ? sg * deg(g.y) : o === -90 ? -sg * deg(g.y) : -sg * deg(g.x), 'm'); });
  // fallback when a browser gives only orientation angles
  addEventListener('deviceorientation', (e) => { if (e.beta === null || e.gamma === null) return; const o = orient(); feed(o === 90 ? e.beta : o === -90 ? -e.beta : e.gamma, 'o'); });
  $('t-tilt').addEventListener('pointerdown', (e) => { e.preventDefault(); if (!TILT.got && $('t-tilt').dataset.link) return void window.open(GAME_URL, '_blank'); if (!TILT.got) return enableTilt(); TILT.zero = TILT.raw; pop(_L('НАКЛОН: ЦЕНТР ЗАДАН'), 'lap'); });
  $('t-ctrl').onclick = nextCtrl;
}
// iOS asks for motion access only from a tap; a page inside a frame (the Claude window) may get no sensor data at all
function enableTilt() {
  TILT.asked = true; TILT.fail = '';
  const req = (C) => (typeof C !== 'undefined' && typeof C.requestPermission === 'function' ? C.requestPermission() : Promise.resolve('granted'));
  Promise.all([req(window.DeviceOrientationEvent), req(window.DeviceMotionEvent)]).then((r) => { if (r.includes('denied')) TILT.fail = 'denied'; }).catch(() => { TILT.fail = 'gesture'; });
  setTimeout(() => { if (TILT.got || TILT.fail) return; TILT.fail = window.top !== window ? 'frame' : !window.isSecureContext ? 'http' : 'none'; }, 1800);
}
const TILT_MSG = { denied: _L('Доступ к датчику запрещён — разреши «Движение и ориентация» в настройках браузера'), gesture: _L('Нажми сюда, чтобы включить наклон'), frame: _L('В этом окне датчик недоступен — открой игру в браузере ↗'), http: _L('Датчику нужен https — открой игру на belovida.github.io ↗'), none: _L('Датчик не отвечает — тапни ещё раз или выбери руль (⇄)') };
const GAME_URL = 'https://belovida.github.io/blacklist/';
function updateTouchSteer(dt) {
  if (!isTouch || ['arrows','easy'].includes(ctrlMode)) return;
  if (ctrlMode === 'wheel') { if (!WHEEL.on) WHEEL.rot = lerp(WHEEL.rot, 0, 1 - Math.exp(-dt * 9)); touchSteer = clamp(WHEEL.rot / 1.8, -1, 1); $('t-wheel').firstElementChild.style.transform = `rotate(${WHEEL.rot}rad)`; }
  else { const v = Math.abs(TILT.v) < 0.06 ? 0 : TILT.v; touchSteer=lerp(touchSteer||0,Math.sign(v)*Math.pow(Math.abs(v),1.3),1-Math.exp(-dt*12)); const el = $('t-tilt'), txt = TILT.got ? _L('НАКЛОН ') + (touchSteer > 0.1 ? '▶' : touchSteer < -0.1 ? '◀' : '●') + _L(' · тап — центр') : TILT.fail ? TILT_MSG[TILT.fail] : TILT.asked ? _L('Подключаю датчик…') : _L('Тапни, чтобы включить наклон');
    if (el.dataset.t !== txt) { el.dataset.t = txt; el.textContent = txt; el.classList.toggle('warn', !!TILT.fail && !TILT.got); }
    el.dataset.link = !TILT.got && (TILT.fail === 'frame' || TILT.fail === 'http') ? '1' : ''; }
}
// ---------- gamepad (Xbox / DualShock / DualSense, standard mapping) ----------
// left stick or d-pad = steer, RT/R2 = gas, LT/L2 = brake, A/✕ = handbrake (gear in drag), X/□ or RB/R1 = nitro, View/Share = map, Menu/Options = pause
const PAD = { held: {}, prev: [] };
function pollPad() {
  if(editing||clusterDialog.open)return;
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
  if (!gp) { rearPad = false; if (padSteer) padSteer = 0; for (const k in PAD.held) if (PAD.held[k]) { keys[k] = false; PAD.held[k] = false; } return; }
  const bt = (i, t = 0.25) => !!gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > t);
  if (PADBIND) { const i = gp.buttons.findIndex((b, j) => b.pressed && !PAD.prev[j]); PAD.prev = gp.buttons.map((b) => b.pressed); if (i >= 0) { OPT.pad[PADBIND] = i; PADBIND = null; saveOpt(); renderBinds(); } return; }
  rearPad = bt(padOf('rear'));
  const viewPressed=bt(padOf('view'));
  if(viewPressed&&!PAD.view&&driving())cycleView(); PAD.view=viewPressed;
  if (bt(padOf('horn')) !== !!PAD.horn) { PAD.horn = bt(padOf('horn')); carSnd?.horn(PAD.horn && state === 'race'); }
  const ax = gp.axes[0] || 0, dz = OPT.dz; padSteer = Math.abs(ax) < dz ? 0 : Math.sign(ax) * Math.pow((Math.abs(ax) - dz) / (1 - dz), 1.25);
  if (bt(14)) padSteer = -1; if (bt(15)) padSteer = 1;
  const want = { up: bt(padOf('up'), 0.15), down: bt(padOf('down'), 0.15), drift: bt(padOf('drift')), nitro: bt(padOf('nitro')) || (OPT.pad.nitro == null && bt(5)) };
  for (const k in want) { if (want[k]) { keys[k] = true; PAD.held[k] = true; } else if (PAD.held[k]) { keys[k] = false; PAD.held[k] = false; } }
  const edge = (i) => bt(i) && !PAD.prev[i];
  if (edge(9) && (state === 'race' || state === 'count' || state === 'paused')) togglePause();
  if (edge(8) && raceMode === 'free') (state === 'paused' ? closeWorldMap() : openWorldMap());
  if (edge(0) && state !== 'race' && state !== 'count') { const q = (x) => document.querySelector('.screen:not([hidden]) ' + x + ':not([hidden]):not(:disabled)'); (q('.btn:not(.alt)') || q('.btn'))?.click(); }
  PAD.prev = gp.buttons.map((b) => b.pressed);
}
addEventListener('gamepadconnected', () => pop(_L('ГЕЙМПАД ПОДКЛЮЧЁН'), 'lap'));
// ---------- phone pedals: one zone for the right thumb (keyboard and gamepad keep classic hold controls) ----------
// the thumb can roll between GAS, NITRO, HANDBRAKE and BRAKE without lifting; sliding from GAS onto NITRO keeps the gas on;
// NITRO is a tap toggle; double tap on GAS = cruise control; in races the gas can be automatic (pause menu)
const PEDALS = ['up', 'down', 'drift', 'nitro'], PZ = new Map(); let touchNitro = false, cruise = 0, gasTapAt = 0;
let gasMode = 'auto'; try { gasMode = localStorage.getItem('owd_gas') === 'manual' ? 'manual' : 'auto'; } catch (e) { }
const autoGasNow = () => isTouch && (gasMode === 'auto'||ctrlMode==='easy') && raceMode !== 'free' && !RT.drag;
function pedalAt(x, y) { const el = document.elementFromPoint(x, y)?.closest?.('#touch [data-key]'); const k = el && el.dataset.key; return PEDALS.includes(k) ? k : null; }
function setTouchNitro(on) { touchNitro = on; keys.nitro = on; $('touch').querySelector('.tn').classList.toggle('on', on); }
function syncPedals() {
  const held = { up: false, down: false, drift: false };
  for (const p of PZ.values()) { if (p.key && p.key !== 'nitro') held[p.key] = true; if (p.gas && (p.key === 'nitro' || p.key === 'up')) held.up = true; }
  for (const k in held) { keys[k] = held[k]; $('touch').querySelector('[data-key="' + k + '"]').classList.toggle('on', held[k]); }
  if (held.down) cruise = 0;
}
function pedalEnter(p, k) {
  if (k === p.key) return; if (k && k !== 'up' && k !== 'nitro') p.gas = false;
  if (k === 'nitro') setTouchNitro(!touchNitro);
  p.key = k; syncPedals();
}
function setGasMode(m) { gasMode = m; try { localStorage.setItem('owd_gas', m); } catch (e) { } $('p-gas').textContent = _L('Газ в гонках: ') + (m === 'auto' ? _L('авто') : _L('вручную')); touchLayout(); }
function touchLayout() { $('touch').dataset.gas = autoGasNow() ? 'auto' : 'manual'; }
document.querySelectorAll('#touch [data-key]').forEach((b) => {
  const k = b.dataset.key; if (!PEDALS.includes(k)) return;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { }
    const p = { key: null, gas: k === 'up' }; PZ.set(e.pointerId, p);
    if (k === 'up') { const now = performance.now(); if (cruise) cruise = 0; else if (now - gasTapAt < 320 && Math.abs(player.speed) > 8) { cruise = Math.abs(player.speed); pop(_L('КРУИЗ ') + speedLabel(cruise), 'lap'); } }
    pedalEnter(p, k);
  });
  b.addEventListener('pointermove', (e) => { const p = PZ.get(e.pointerId); if (p) pedalEnter(p, pedalAt(e.clientX, e.clientY)); });
  const end = (e) => { const p = PZ.get(e.pointerId); if (!p) return; if (p.key === 'up') gasTapAt = performance.now(); PZ.delete(e.pointerId); syncPedals(); };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('lostpointercapture', end);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});
document.querySelectorAll('#touch [data-key]').forEach((b) => {
  const k = b.dataset.key; if (PEDALS.includes(k)) return;
  const on = (e) => { e.preventDefault(); keys[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { } };
  const off = () => { keys[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});

// ---------- race ----------
let state = 'menu';
let fastStart = false;
let raceTime = 0, lapStart = 0, countT = 0, nearMisses = 0, bestDrift = 0, crashes = 0, driftRun = 0;
const DEBT = 300000, PRIZE = 30000;
let control={},bestSpeed=0,personalTime=0,debtBefore=0,gridTime=0,gridElapsed=0,finishCut=0;
function resetRace() {
  control={value:0,gas:false,active:false,slip:0,lift:0,angle:0,chain:1,duration:0,pause:0,side:0};
  lastImpact=lastScrape=-1;lastForce=0;
  bestSpeed=0;debtBefore=SAVE.debt;personalTime=0;gridTime=gridElapsed=finishCut=0;
  $('drift-read').hidden=true;$('grid-shot').hidden=true;$('hud').classList.remove('pre-roll');
  $('hud').style.setProperty('--rival',signatures[BOSS?.rank]||colors[0]);
  oldRank=null;lastPass=-1;saidLine=false;lastNews=0;
  if (touchNitro) setTouchNitro(false);
  nitroK = 0; player.draft=0; player.roll=0;
  player.car.flame.visible = false;
  const st = N - 14, sp = trackPoint(st, -4.5), h = headingAt(st);
  Object.assign(player, { x: sp.x, z: sp.z, h, vx: 0, vz: 0, idx: st, lap: 0, nitro: 30, nitroLock: false, boosting: false, speed: 0 });
  const slots = [[st, 4.5], [st, -4.5], [st - 10, 4.5], [st - 10, -4.5]], me = field.length > 1 ? slots[field.length] : [st, -4.5];
  { const mp = trackPoint(me[0], me[1]); Object.assign(player, { x: mp.x, z: mp.z, h: headingAt(me[0]), idx: me[0] }); }
  field.forEach((r,i)=>{r.enginePitch=(BOSS?[0,88,62,58,49,78,107,81,75,96,52][BOSS.rank]:67)+i*9});
  allRivals.forEach((r) => { r.car.g.visible = field.includes(r); r.out = false; });
  field.forEach((r, i) => { const [t, d] = field.length > 1 ? slots[i] : [st, 4.5]; Object.assign(r, { t, d, td: d, speed: 0, lap: 0, nextLane: 3 + i, boost: false, tankLeft: 3.8, burst: 0, wait: 4+i, persona: i }); });
  koDone = 0; driftTotal = 0; trapTotal = 0; trapHits = 0; lastIdx = player.idx; trapGroup.visible = RT.id === 'speedtrap';
  traffic.forEach((c, i) => { c.t = 140 + i * (N - 240) / traffic.length + rand(-20, 20); c.d = [-7.5, -2.6, 2.6, 7.5][i % 4]; c.base = rand(15, 23); c.speed = c.base; c.near = false; c.stun = c.shift = c.shove = c.kick = 0; c.prevZ = 99; });
  raceTime = 0; lapStart = 0; nearMisses = 0; bestDrift = 0; crashes = 0; driftRun = 0;
  field.forEach((r) => placeRival(r)); placeTraffic(0); placePlayer();
  $('hud').classList.toggle('mobile', isTouch);
  $('hud').classList.toggle('free', raceMode === 'free');
  $('hud').classList.toggle('tour',METRO); $('hud').classList.toggle('solo', !!RT.solo);
  $('hud').classList.toggle('drag', !!RT.drag);
  $('touch').classList.toggle('drag',!!RT.drag);
  resetPolice();
  traffic.forEach((c) => { c.car.g.visible = !RT.drag; });
  if (RT.drag) { cops.forEach(offCop); dragReset(); }
  dragGroup.visible = !!RT.drag; sprintGroup.visible = !!RT.pointToPoint; escStarted = false; heli.visible = false;
  const ow = raceMode === 'free'; STASH.forEach((o) => { o.g.visible = ow; }); EVENTS.forEach((e) => { e.g.visible = ow; }); $('wp').hidden = true;
  if (ow) {
    refreshSpots(); const gs = spotOf('garage');
    if (gs&&!METRO) { Object.assign(player, { x: gs.x + Math.sin(gs.h) * 16, z: gs.z + Math.cos(gs.h) * 16, h: gs.h }); let bd = Infinity; for (let i = 0; i < N; i += 2) { const d = (P[i].x - player.x) ** 2 + (P[i].z - player.z) ** 2; if (d < bd) { bd = d; player.idx = i; } } lastIdx = player.idx; placePlayer(); }
  }
  BREAKERS.forEach((b) => { b.used = false; b.fall = 0; b.tower.rotation.z = 0; });
  $('touch').querySelector('.td').textContent = RT.drag ? _L('ПЕРЕДАЧА') : _L('РУЧНИК'); setTouchNitro(false); cruise = 0; touchLayout();
}
function placePlayer() {
  const gy = raceMode !== 'free' ? .03 : groundY(player.x, player.z), cy = player.car.g.position.y; player.gy = Math.abs(gy - cy) > 0.8 ? gy : cy + (gy - cy) * 0.35;
  player.car.g.position.set(player.x, player.gy, player.z); player.car.g.rotation.y = player.h;
}
function placeRival(r = rival) {
  const p = trackPoint(r.t, r.d); r.x = p.x; r.z = p.z; r.h = headingAt(r.t) + (r.td - r.d) * 0.03;
  r.car.g.position.set(p.x, 0, p.z); r.car.g.rotation.y = r.h; r.car.flame.visible = r.boost;
}
function placeTraffic(dt) {
  for (const c of traffic) {
    const sign=c.d<0?-1:1;
    let goal=c.base;
    for(const [j,i] of CROSS.entries()){
      const gap=wrap((i-c.t)*sign)*SEG;
      if(gap<58&&gap>2&&cityLife.phaseAt(j,raceTime)!==2)goal=Math.min(goal,Math.max(0,(gap-5)*.7));
    }
    for(const other of traffic)if(other!==c&&other.d===c.d){
      const gap=wrap((other.t-c.t)*sign)*SEG;
      if(gap<36)goal=Math.min(goal,Math.max(0,(gap-6)*.85));
    }
    if(c.stun>0){c.stun-=dt;goal=0}
    c.speed=lerp(c.speed,goal,1-Math.exp(-dt*(goal<c.speed?5:1.4)));
    c.t=wrap(c.t+sign*c.speed*dt/SEG);
    // sirens close by: move to the kerb if the kerb lane is clear
    const yieldNow=POL.pursuit&&Math.abs(c.d)<7&&Math.hypot(c.car.g.position.x-player.x,c.car.g.position.z-player.z)<95&&!traffic.some(o=>o!==c&&o.d*sign>7&&Math.abs(wrap(o.t-c.t+N/2)-N/2)*SEG<13);
    c.shove=(c.shove||0)*Math.exp(-dt*3);c.shift=clamp(lerp(c.shift||0,yieldNow?sign*7.5-c.d:0,1-Math.exp(-dt*.9))+c.shove*dt,-9.2-c.d,9.2-c.d);c.kick=(c.kick||0)*Math.exp(-dt*1.6);
    const p=trackPoint(c.t,c.d+c.shift);c.car.g.position.set(p.x,.03,p.z);c.car.g.rotation.y=headingAt(c.t)+(sign<0?Math.PI:0)+c.kick;spinWheels(c.car,c.speed,dt);
    if(!RT.drag)c.car.g.visible=(p.x-player.x)**2+(p.z-player.z)**2<(isTouch?48400:115600);
  }
}
const progressOf = (lap, t) => lap * N + t;
let offRoad = false, WP = null, owMsgT = 0;
function openWorldPhysics(dt, d) {
  offRoad = Math.abs(d) > HW + 5 && roadsDist(player.x, player.z) > HW + 5.5;
  const sp = Math.hypot(player.vx, player.vz);
  if (offRoad && sp > 24) { const k = Math.exp(-dt * 1.3); player.vx *= k; player.vz *= k; shake = Math.max(shake, 0.06); }
  // buildings
  for (const [cx, cz, a, hw, hd] of CGRID.get(cKey(player.x, player.z)) || []) {
    const ca = Math.cos(a), sa = Math.sin(a), dx = player.x - cx, dz = player.z - cz, lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, ex = hw + 1.1, ez = hd + 1.1;
    if (Math.abs(lx) >= ex || Math.abs(lz) >= ez) continue;
    let nx, nz, pen; if (ex - Math.abs(lx) < ez - Math.abs(lz)) { const s = Math.sign(lx) || 1; pen = ex - Math.abs(lx); nx = s * ca; nz = -s * sa; } else { const s = Math.sign(lz) || 1; pen = ez - Math.abs(lz); nx = s * sa; nz = s * ca; }
    player.x += nx * pen; player.z += nz * pen;
    const vn = player.vx * nx + player.vz * nz; if (vn < 0) { player.vx -= nx * vn * 1.5; player.vz -= nz * vn * 1.5; impact(vn,'wall',clamp(nx*Math.cos(player.h)-nz*Math.sin(player.h),-.93,.93),Math.abs(player.vx*nz-player.vz*nx)); if (-vn > 12) { shake = 0.6; for (let i = 0; i < 5; i++) spark(player.x - nx * 1.2, player.z - nz * 1.2); if (-vn > 20) { crashes++; pop('CRASH!', 'crash'); } } }
    { const k = Math.exp(-dt * 1.8); player.vx *= k; player.vz *= k; }
  }
  // stay inside the world
  const cx = 300, cz = 150, rr = Math.hypot(player.x - cx, player.z - cz); if (rr > 1250) { player.x = cx + (player.x - cx) * 1250 / rr; player.z = cz + (player.z - cz) * 1250 / rr; player.vx *= -0.3; player.vz *= -0.3; }
}
function leaveCity() { state = 'menu'; showHud(false); $('wp').hidden = true; POL.pursuit = false;  }
function useSpot(e) {
  if (e.kind === 'race') return startRace('quick', e.type);
  if (e.kind === 'boss') return startBoss(e.rank);
  if (e.kind === 'qual') return startQual(e.qrank, e.qi);
  if (e.kind === 'garage') { leaveCity(); return openGarage(); }
  if (e.kind === 'exit') { leaveCity(); saveGame(); return travel(e.dest, 'free'); }
}
function updateOpenWorld(dt) {
  SAVE.found = SAVE.found || {}; const got = SAVE.found[DIST_ID] = SAVE.found[DIST_ID] || [];
  for (const o of STASH) {
    if (got.includes(o.id)) { o.g.visible = false; continue; }
    o.bx.rotation.y += dt * 2; o.bx.position.y = 1.4 + Math.sin(POL.clock * 3 + o.id) * 0.25;
    if (Math.hypot(player.x - o.x, player.z - o.z) < 4.5) {
      got.push(o.id); o.g.visible = false; let bonus = 250; SAVE.cash += bonus;
      if (got.length === STASH.length) { SAVE.cash += 2000; bonus += 2000; radio('EMMA', _L('Все тайники района твои! Крейн бы удавился от зависти.')); }
      saveGame(); pop(_L('ТАЙНИК +$') + bonus + ' · ' + got.length + '/' + STASH.length, 'near');
    }
  }
  const spd = Math.abs(player.speed);
  for (const q of PLAZAS) {
    const seen = ((SAVE.places ||= {})[DIST_ID] ||= []);
    if (!seen.includes(q.id) && Math.hypot(player.x - q.x, player.z - q.z) < q.r) { seen.push(q.id); SAVE.cash += 500; saveGame(); pop(_L('НОВОЕ МЕСТО: ') + q.name.toUpperCase() + ' +$500', 'lap'); owMsgT = 3;
      if (seen.length === PLAZAS.length) radio('EMMA', _L('Ты объездил все окраины района. Теперь ты знаешь его лучше копов.')); }
  }
  for (const e of EVENTS) {
    if (!e.g.visible) continue;
    e.ring.rotation.y += dt * 0.6;
    if(e.lab)e.lab.visible=Math.hypot(player.x-e.x,player.z-e.z)<160;
    const inn = Math.hypot(player.x - e.x, player.z - e.z) < (METRO&&e.kind==='exit'?4:6);
    const what = e.kind === 'race' ? RACE_TYPES[e.type].name : e.kind === 'qual' ? _L('отборочный: ') + RACE_TYPES[e.type].name : e.kind === 'garage' ? _L('гараж Hayes Auto') : e.kind === 'boss' ? _L('вызов #') + e.rank + ' ' + BOSSES[e.rank].name : _L('выезд: ') + DISTRICTS[e.dest].name;
    if (inn && e.kind !== 'race' && POL.pursuit) { if (owMsgT <= 0) { pop(_L('Сначала оторвись от копов'), 'lap'); owMsgT = 2.5; } e.hold = 0; continue; }
    // the ring catches the car: entering it below ~80 km/h brakes it to a stop by itself
    if (inn && spd < (METRO&&e.kind==='exit'?9:22)) { const k = Math.exp(-dt * 2.6); player.vx *= k; player.vz *= k; cruise = 0; }
    if (inn && spd < 9) {
      e.hold += dt; if (e.hold > 0.4 && owMsgT <= 0) { pop((e.kind === 'race' ? _L('СТАРТ: ') : '') + what.toUpperCase(), 'lap'); owMsgT = 3; }
      if (e.hold > 1.2) { e.hold = 0; WP = null; useSpot(e); return; }
    }
    else { e.hold = 0; if (inn && owMsgT <= 0) { pop(_L('Сбрось скорость в круге — ') + what, 'lap'); owMsgT = 2.5; } }
  }
  owMsgT -= dt;
  const wp = $('wp');
  if (WP) {
    const dx = WP.x - player.x, dz = WP.z - player.z, dist = Math.hypot(dx, dz);
    if (dist < 18) { WP = null; pop(_L('ТЫ НА МЕСТЕ'), 'lap'); }
    else { const a = Math.atan2(dx, dz) - player.h; wp.hidden = false; wp.querySelector('i').style.transform = `rotate(${-a}rad)`; wp.querySelector('b').textContent = dist > 999 ? (dist / 1000).toFixed(1) + _L(' км') : Math.round(dist) + _L(' м'); }
  }
  if (!WP) wp.hidden = true;
}
function updatePlayer(dt) {
  const fx = Math.sin(player.h), fz = Math.cos(player.h), rx = -Math.cos(player.h), rz = Math.sin(player.h);
  let vF = player.vx * fx + player.vz * fz, vL = player.vx * rx + player.vz * rz;
  if (cruise && (keys.down || state !== 'race')) cruise = 0;
  const gas = !keys.down&&(keys.up||autoGasNow()||cruise>0&&vF<cruise);
  const U = carU();
  updateNitro(dt, vF > 5 && (gas || !touchNitro), 28, U.nitro);
  const dynamics=handling(chassisNow,weather.kind==='rain',setupNow(),U.tires,vF,gas);
  const tow=draftPower(player,field,fx,fz);
  player.draft=lerp(player.draft||0,tow,1-Math.exp(-dt*4));
  const vmax = player.draft*4 + (player.boosting ? 82 + 3 * U.nitro : 62) + 4 * U.engine;
  if (gas) vF += (player.boosting ? 30 : 17 * dynamics.pull * (1 + 0.12 * U.engine + .04*part('turbo'))) * (1 - clamp(vF / vmax, 0, 1.2)) * dt;
  else if (!keys.down) vF -= (vF * 0.22 + Math.sign(vF) * 1.5) * dt;
  if(gas) vF+=player.draft*2.6*dt;
  if(gas||Math.abs(vF)>1) vF-=9.81*slope*fx*dt;
  if (keys.down) vF -= (vF > 0 ? dynamics.brake*(1+.07*part('brakes')) : 8) * dt;
  vF = clamp(vF, -12, 90); if (vF > vmax) vF = lerp(vF, vmax, 1-Math.exp(-dt*1.83));
  if (POL.spikeT > 0 && vF > 36) vF = lerp(vF, 36, 1 - Math.exp(-dt * 3.7));
  const assisted=isTouch&&ctrlMode==='easy';
  let target=-steerIn();
  if(assisted&&raceMode!=='free'&&Math.abs(target)<.06&&vF>8){
    const ahead=trackPoint(player.idx+Math.round((18+vF*.48)/SEG),0),dx=ahead.x-player.x,dz=ahead.z-player.z;
    target=clamp(Math.atan2(dx*fz-dz*fx,dx*fx+dz*fz)*1.65,-.46,.46);
  }
  control.value=steerResponse(control.value,target,vF,dt,chassisNow,Math.abs(padSteer)>.01||isTouch&&['wheel','tilt'].includes(ctrlMode));
  const steer=control.value;
  const road=slideState(control,dt,chassisNow,dynamics,{forward:vF,lateral:vL,steer,gas,brake:keys.down,hand:keys.drift,setup:setupNow(),help:assisted?2:OPT.assist});
  const drifting=road.slide;
  vL=road.lateral;control.angle=road.angle;
  if(drifting)vF*=Math.exp(-dt*(.115+(gas?0:.19)+Math.max(0,road.angle-35)*.013));
  player.vx = fx * vF + rx * vL; player.vz = fz * vF + rz * vL;
  player.roll=lerp(player.roll||0,steer*Math.min(1,Math.abs(vF)/45)*(drifting?.046:.025),1-Math.exp(-dt*7));
  player.h+=road.turn;
  for(const w of player.car.wheels)if(w.position.z>0){w.rotation.order='YXZ';w.rotation.y=steer*.37}
  player.x += player.vx * dt; player.z += player.vz * dt; player.speed = vF;
  tyreSmoke(dt, vF > 6 ? clamp((Math.abs(vL) - 3.5) / 7, 0, 1) + (keys.drift && vF > 10 ? 0.4 : 0) + (keys.down && vF > 25 ? 0.25 : 0) : 0, vF < 7 && keys.up && raceTime < 1.2 ? 0.35 : 0);
  AU.gas = gas; AU.slip = vF > 8 ? clamp((Math.abs(vL) - 3) / 10, 0, 1) + (keys.down && vF > 20 ? 0.35 : 0) : 0;
  if (drifting&&road.angle>9&&vF>13) {
    const side=Math.sign(vL);
    if(control.side&&control.side!==side)control.chain=Math.min(4,control.chain+.5);
    control.side=side;control.duration+=dt;control.pause=.61;
    control.chain=Math.max(control.chain,Math.min(3,1+.25*Math.floor(control.duration/1.4)));
    const quality=road.angle>48?.36:road.angle>=18&&road.angle<=34?1.24:1;
    driftRun+=Math.abs(vL)*dt*9*quality*control.chain;
    if(!RULE('fans'))earnNitro(dt*12*quality);
  }else if((control.pause-=dt)<=0||!driftRun){
    if(driftRun>60)pop('+'+Math.round(driftRun)+' DRIFT','drift');
    if(driftRun>0){bestDrift=Math.max(bestDrift,Math.round(driftRun));driftTotal+=Math.round(driftRun);dailyAdd('drift',Math.round(driftRun))}
    driftRun=0;control.chain=1;control.duration=control.side=0;
  }
  const OPEN = raceMode === 'free', prev = player.idx, pp0 = P[player.idx];
  let jumped = false;
  if (OPEN && (player.x - pp0.x) ** 2 + (player.z - pp0.z) ** 2 > 45 * 45) { let bd = Infinity, bi = player.idx; for (let i = 0; i < N; i += 4) { const q = P[i], dd = (q.x - player.x) ** 2 + (q.z - player.z) ** 2; if (dd < bd) { bd = dd; bi = i; } } player.idx = nearestIdx(player.x, player.z, bi, 6); jumped = Math.abs(player.idx - prev) > 40; }
  else player.idx = nearestIdx(player.x, player.z, player.idx);
  if (jumped) { /* teleport across the district: keep lap */ }
  else if (prev > N * 0.8 && player.idx < N * 0.2) { player.lap++; if (player.lap >= 2) lapStart = raceTime; if (player.lap >= 2 && player.lap <= LAPS) pop('LAP ' + player.lap + '/' + LAPS, 'lap'); }
  else if (prev < N * 0.2 && player.idx > N * 0.8) player.lap--;
  const p = P[player.idx], n = NRM[player.idx], d = (player.x - p.x) * n.x + (player.z - p.z) * n.z, lim = HW - 1.15;
  if (OPEN) openWorldPhysics(dt, d);
  else if (Math.abs(d) > lim) {
    const s = Math.sign(d); player.x -= n.x * (d - s * lim); player.z -= n.z * (d - s * lim);
    const vn = player.vx * n.x + player.vz * n.z; if (Math.sign(vn) === s) { player.vx -= n.x * vn * 1.4; player.vz -= n.z * vn * 1.4; }
    { const k = Math.exp(-dt * .9); player.vx *= k; player.vz *= k; }
    if (Math.abs(vF) > 15 && Math.random() < 0.7) spark(player.x + n.x * s * 1.1, player.z + n.z * s * 1.1);
    if(s*vn>0)impact(vn,['highway','hills','port'].includes(localZone(player.idx))?'rail':'wall',s*.88,Math.abs(vF)); shake = Math.max(shake, 0.15);
  }
  const tg = TAN[player.idx]; $('wrong').hidden = OPEN || !((player.vx * tg.x + player.vz * tg.z) < -6);
  player.car.flame.visible = nitroK > 0.02; player.car.flame.scale.set(1, 1, 0.25 + 0.75 * nitroK); nitroK = lerp(nitroK, player.boosting ? 1 : 0, 1 - Math.exp(-dt * (player.boosting ? 10 : 5)));
  spinWheels(player.car, player.speed, dt);
  placePlayer();
}
function collideBox(ax, az, ah, bx, bz, w = 2.1, l = 4.4) {
  const dx = bx - ax, dz = bz - az, fx = Math.sin(ah), fz = Math.cos(ah);
  const lz = dx * fx + dz * fz, lx = dx * -fz + dz * fx; return { lx, lz, hit: Math.abs(lx) < w && Math.abs(lz) < l };
}
function updateTraffic(dt) {
  placeTraffic(dt);
  for (const c of traffic) {
    const cp = c.car.g.position, r = collideBox(player.x, player.z, player.h, cp.x, cp.z);
    if (r.hit && c.stun <= 0) {
      carContact(c,r);
      const side = Math.sign(r.lx) || 1, fx = Math.sin(player.h), fz = Math.cos(player.h), v = player.vx * fx + player.vz * fz, along = c.speed * Math.cos(c.car.g.rotation.y - player.h);
      if (Math.abs(r.lx) / 2.1 > Math.abs(r.lz) / 4.4) { // a scrape: you both move over and drive on
        const k = Math.exp(-.12), j = side * 3.2; player.vx = player.vx * k + fz * j; player.vz = player.vz * k - fx * j; player.x += fz * side * .5; player.z -= fx * side * .5;
        c.stun = .7; c.shove = side * (NRM[player.idx].x * -fz + NRM[player.idx].z * fx) * 5; c.kick = side * .12;
      } else { // square on: speed is shared, so a slow car ahead costs less than an oncoming one
        const nv = afterCrash(v, along, chassisNow.mass), dv = nv - v; player.vx += fx * dv; player.vz += fz * dv; const back = r.lz > 0 ? -1.1 : 1.1; player.x += fx * back; player.z += fz * back;
        c.stun = 1.7; c.kick = side * .5; c.shove = side * (NRM[player.idx].x * -fz + NRM[player.idx].z * fx) * 3; if (Math.abs(v - along) > 9) crashes++;
      }
      driftRun = 0; shake = clamp(Math.abs(v - along) * .025, .25, .85); for (let i = 0; i < 8; i++) spark(cp.x, cp.z); c.near = true;
    }
    if (c.prevZ > 0 && r.lz <= 0 && Math.abs(r.lx) < 5.2 && !c.near && player.speed > 30) { studio?.cue('near',r.lx<0?-.9:.9);nearMisses++; earnNitro(RULE('fans') ? 28 : 18); pop('NEAR MISS!', 'near'); dailyAdd('near', 1); }
    if (r.lz > 12 || r.lz < -12) c.near = false;
    c.prevZ = r.lz;
    for (const rv of field) if (!rv.out && Math.abs(rv.x - cp.x) < 3 && Math.abs(rv.z - cp.z) < 3.5 && c.stun <= 0) { rv.speed *= 0.55; c.stun = 1.2; }
  }
}
const personalities=[[.26,1,.48],[.7,.96,.72],[.15,1.06,.83]];
const leagueStage = () => clamp(BOSS ? 10 - BOSS.rank : QUAL ? 10 - QUAL.rank : SAVE.beaten.length, 0, 9);
function updateRival(r, dt) {
  if (r.blocker) { let ah = r.t - player.idx; if (ah < -N / 2) ah += N; if (ah > N / 2) ah -= N; if (ah > 2 && ah < 22) { const pd = clamp((player.x - P[wrap(player.idx)].x) * NRM[wrap(player.idx)].x + (player.z - P[wrap(player.idx)].z) * NRM[wrap(player.idx)].z, -7, 7); r.td = pd; r.nextLane = 0.8; } }
  const ti = Math.floor(r.t), perStep = 1.94 / SEG; let curv = 0; for (let k = 6; k < 60; k += 6) curv = Math.max(curv, CURV[wrap(ti + Math.round(k * perStep))] * perStep); // bends are measured in metres, so a long lap does not slow them down more than a short one
  const gap = progressOf(player.lap, player.idx) - progressOf(r.lap, r.t);
  const [pressure,corner,attack]=drivers[BOSS?.rule] || personalities[r.persona%3];
  const difficulty=OPT.diff??1, metres=gap*SEG;
  // the field gets faster along the Black List, and a little with the player's own engine, so tuning keeps its worth but never decides the race alone
  const pace=(leagueStage()*.9+Math.max(0,carU().engine-1)*.55)*[.5,1,1.25][difficulty];
  // behind you they push harder the further up the list you are; ahead of you they wait a little (less on hard)
  const chase=metres>0?(Math.min(metres*.034,5+leagueStage()*.55)+clamp((metres-160)*.03,0,5))*[.45,.9,1][difficulty]:Math.max(metres*.018,-6)*[1,.62,.15][difficulty];
  const base=(54+pace+chase)*r.skill*[.93,1,1.06][difficulty];
  // a rival who has lost touch with you also brakes later in the second half of the list
  let target=base*(1-clamp(curv*.9/corner,0,.32-leagueStage()*.014*clamp(metres/150,0,1)))*(weather.kind==='rain'?.96:1);
  r.wait-=dt; r.burst-=dt; r.bumpT=(r.bumpT||0)-dt;
  const finishPush=r.lap>=LAPS && r.t>N*attack;
  if(r.wait<=0&&r.tankLeft>0&&curv<.095&&(finishPush||metres>12||Math.abs(metres)<10&&pressure>.8)){
    r.burst=finishPush?2:1.05; r.wait=6+attack*3;
  }
  r.boost=r.burst>0&&r.tankLeft>0&&curv<.14;
  if(r.boost){target+=8;r.tankLeft-=dt;}
  if(RULE('diablo')&&player.lap+player.idx/N>=1.78)target+=2;
  if(RULE('jackal')&&r.lap===2&&curv<.1&&metres>0)target+=2;
  r.speed += clamp(target - r.speed, -26 * dt, (r.boost ? 22 : 14) * (1 + leagueStage() * .025) * dt);
  r.speed=Math.max(0,r.speed-9.81*slope*TAN[wrap(ti)].x*dt);
  r.t += r.speed * dt / SEG; if (r.t >= N) { r.t -= N; r.lap++; }
  r.nextLane -= dt;
  for (const c of traffic) {
    let ahead = c.t - r.t; if (ahead < -N / 2) ahead += N; if (ahead > N / 2) ahead -= N;
    if (ahead > 0 && ahead < 26 && Math.abs(c.d - r.td) < 3.2) { r.td = c.d > 0 ? c.d - 5.2 : c.d + 5.2; r.nextLane = 2; }
  }
  for (const o of field) {
    if (o === r || o.out) continue;
    let ahead = o.t - r.t; if (ahead < -N / 2) ahead += N; if (ahead > N / 2) ahead -= N;
    if (ahead > 0 && ahead < 14 && Math.abs(o.d - r.td) < 3) { r.td = o.d > 0 ? o.d - 4.8 : o.d + 4.8; r.nextLane = 1.5; if (ahead < 6) r.speed = Math.min(r.speed, o.speed + 2); }
  }
  if (!r.blocker && Math.abs(metres) < 17 && Math.random() < dt * pressure) {
    r.td = (player.x - P[player.idx].x) * NRM[player.idx].x + (player.z - P[player.idx].z) * NRM[player.idx].z; r.nextLane = 1.2;
  } else if (r.nextLane <= 0) { const bend=Math.sin(headingAt(ti+32)-headingAt(ti));
    r.td=Math.abs(bend)>.07?clamp(-bend*16,-6,6):rand(-5,5); r.nextLane=rand(1,2.5); }
  spinWheels(r.car, r.speed, dt);
  r.td = clamp(r.td, -8.5, 8.5); r.d = lerp(r.d, r.td, 1 - Math.exp(-dt * 1.6));
  placeRival(r);
  const hb = collideBox(player.x, player.z, player.h, r.x, r.z, 2.3, 4.5);
  if (hb.hit) {
    const fresh = !(r.bumpT > 0); if (fresh) carContact(r, hb);
    const closing = shove(r, hb, RULE('ram') ? 4.2 : 2.6); placeRival(r);
    if (fresh) { r.bumpT = .4; if (closing > 1.5) { shake = Math.max(shake, clamp(closing * .05, .15, .55)); for (let i = 0; i < 5; i++) spark((player.x + r.x) / 2, (player.z + r.z) / 2); } }
  }
}

// ---------- camera ----------
const rearButton = $('b-rear');
const rearMirror = createRearMirror({ renderer, scene, sky, button: rearButton, mobile: isTouch });
let mirrorEnabled = true;
try { mirrorEnabled = localStorage.getItem('owd_rear_mirror') !== 'off'; } catch (error) {}
const driving = () => state === 'race' || state === 'count';
const lookingBack = () => driving() && (rearKey || rearPad || rearToggle);
rearButton.title = _L(isTouch ? _L('Нажми, чтобы повернуть камеру') : _L('Нажми или удерживай B, чтобы посмотреть назад'));
rearButton.onclick = (event) => {
  if (!driving()) return;
  rearToggle = !rearToggle;
  if (event.detail > 0) rearButton.blur();
};
function showMirrorSetting() {
  $('p-mirror').textContent = _L(mirrorEnabled && !OPT.lite ? _L('Зеркало: вкл') : _L('Зеркало: выкл'));
  $('p-mirror').setAttribute('aria-pressed', String(mirrorEnabled));
}
$('p-mirror').onclick = () => {
  mirrorEnabled = !mirrorEnabled;
  try { localStorage.setItem('owd_rear_mirror', mirrorEnabled ? 'on' : 'off'); } catch (error) {}
  showMirrorSetting();
};
showMirrorSetting();

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let menuAng = 0.6, camH = null;
const views=[_L('Близко'),_L('Далеко'),_L('Бампер'),dual('Динамическая','Dynamic'),dual('Капот','Hood')];
let viewIndex=Number.isInteger(SAVE.view)&&views[SAVE.view]?SAVE.view:0;
function syncView(){ $('p-view').textContent=_L('Камера')+' · '+views[viewIndex]; }
function cycleView(){viewIndex=(viewIndex+1)%views.length;camH=null; SAVE.view=viewIndex; saveGame(); syncView();}
$('p-view').onclick=cycleView; syncView();
addEventListener('keydown',e=>{if(!e.repeat&&driving()&&e.code===keyOf('view')&&!e.altKey&&!e.ctrlKey&&!e.metaKey)cycleView();});
// Graphics: auto watches the real frame rate while driving and steps down (sharpness, shadows, then the light preset);
// it steps down only, so the picture never flickers between levels during a race.
const qualityMode=()=>OPT.quality||(OPT.lite?'low':'auto');
let autoLevel=OPT.quality==='auto'?clamp(OPT.autoLevel|0,0,3):0, slowT=0, frames=0, frameSum=0;
function watchFrames(ms){
  if(state!=='race'||raceTime<3||document.hidden||qualityMode()!=='auto'||autoLevel>=3||ms>400){frames=frameSum=0;return;}
  frames++;frameSum+=ms;if(frameSum<1500)return;
  const fps=frames*1000/frameSum;frames=frameSum=0;
  slowT=fps<38?slowT+1:0;
  if(slowT>=2){slowT=0;autoLevel++;OPT.quality='auto';OPT.autoLevel=autoLevel;saveOpt();applyQuality();}
}
function applyQuality(){
  const q=qualityMode(), lite=OPT.lite=q==='low'||q==='auto'&&autoLevel>=3;
  renderer.setPixelRatio(lite?Math.min(q==='auto'?.7:.82,PR):PR*[1,.84,.70,.70][q==='auto'?autoLevel:0]);
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=!lite&&!isTouch&&!(q==='auto'&&autoLevel>=2);
  effect.enabled=!lite;
  camera.far=lite?550:2600;
  camera.updateProjectionMatrix();
  // Keep the skydome visible even when distance culling is enabled.
  sky.scale.setScalar(lite?.225:1);
  rearMirror.invalidate();
  $('p-mirror').disabled=lite;
  showMirrorSetting();
  $('p-mirror').setAttribute('aria-pressed',String(mirrorEnabled&&!lite));
  for(const id of ['p-quality']){
    const b=$(id); b.textContent=q==='auto'?_L('Графика: авто'):q==='low'?_L('Графика: низкая'):_L('Графика: высокая');
    b.onclick=()=>{OPT.quality={auto:'low',low:'high',high:'auto'}[q];autoLevel=0;saveOpt();applyQuality();};
  }
}
// share of the screen left of the garage panel: the car is centred there, so nothing hides behind the panel on a phone
let freeW=0, freeAt=0;
function garageFree(){
  const now=performance.now();if(freeW&&now-freeAt<250)return freeW;freeAt=now;
  const box=document.querySelector('#s-garage .gpanel')?.getBoundingClientRect();
  return freeW=clamp(box&&box.width?box.left/innerWidth:.6,.3,.72);
}
function updateCamera(dt, rearView) {
  if (state === 'menu' || state === 'garage') {
    const gar = state === 'garage', home=!$('s-title').hidden, R = innerWidth<innerHeight?Math.max(9.8,5.85*innerHeight/innerWidth):Math.max(5.5,8.85*innerHeight/innerWidth,gar?4.7*innerHeight/innerWidth/garageFree():0);
    menuAng += dt * (gar ? (orbitPaused?0:.14) : .055);
    if(home)menuAng=player.h+.85+Math.sin(performance.now()*.00027)*.29;
    if (window.__freezeCam != null) menuAng = player.h + window.__freezeCam;
    camera.position.set(player.x + Math.sin(menuAng) * R, gar ? 1.9 : 2.6, player.z + Math.cos(menuAng) * R);
    const portrait = innerHeight > innerWidth;
    const off = 0;
    camera.lookAt(player.x + Math.cos(menuAng) * off, gar && portrait ? -1.2 : 0.8, player.z - Math.sin(menuAng) * off);
    camera.fov = 50;
    if(home||gar){
      camera.position.y=gar?1.75:1.47;
      camera.lookAt(player.x,.78,player.z);
      const w=innerWidth,h=innerHeight;
      camera.setViewOffset(w,h,portrait?0:gar?w*(.5-garageFree()/2):-w*.185,portrait?h*.224:gar?-h*(h<460?.02:.095):-h*.135,w,h);
      garageScene.userData.fitPlate(w,h);
    } else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateProjectionMatrix(); sky.position.copy(camera.position); sun.position.set(player.x + SUN_DIR.x * 200, SUN_DIR.y * 200, player.z + SUN_DIR.z * 200); sun.target.position.set(player.x, 0, player.z); return;
  }
  if(camera.view?.enabled)camera.clearViewOffset();
  if (camH === null) camH = player.h;
  let dh = player.h - camH; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
  const sp=Math.abs(player.speed),dynamic=viewIndex===3,hood=viewIndex===4,bumper=viewIndex===2,amount=OPT.motion;
  camH+=dh*(1-Math.exp(-dt*(dynamic?5.4:9)));
  if(hood||bumper)camH=player.h;
  const fx=Math.sin(camH),fz=Math.cos(camH),direction=rearView?-1:1;
  const boost=player.boosting?1:0,roll=player.roll||0,clock=performance.now()/1000;
  const drift=control.active?clamp(control.angle/38,0,1):0;
  const lean=dynamic?amount*roll*(24+drift*18):0;
  const kick=Math.max(0,1-(performance.now()-lastShift)/170)*.18;
  let back=[5.65,8.65,-3.1,6.85,-.74][viewIndex];
  const mobileChase=isTouch&&!hood&&!bumper&&!rearView;
  if(mobileChase){
    back+=viewIndex===0?2.6:2.1;
    if(innerWidth<innerHeight)back+=clamp((innerHeight/innerWidth-1)*2.1,1.2,5.5);
  }
  if(!hood&&!bumper)back+=sp*.014+amount*(boost*.5-kick-(keys.down?.48:0));
  if(rearView&&(hood||bumper))back=-3.1;
  let height=[2.18,3.25,.86,2.56,1.39][viewIndex]+(hood||bumper?0:sp*.004);
  height+=amount*(.014*Math.sin(clock*42)*Math.min(1,sp/72)+shake*rand(-.38,.38));
  const noise=shake*amount*rand(-.51,.51);shake=Math.max(0,shake-dt*1.8);
  camera.position.set(player.x-fx*back*direction+fz*lean+noise,height,player.z-fz*back*direction-fx*lean);
  camLook.set(player.x+fx*16*direction,mobileChase?-.45:.79,player.z+fz*16*direction);
  if(gridTime>0&&state==='count'){
    const t=clamp(gridElapsed/4.2,0,1),side=t<.35?1:-1,dist=t<.35?10-t*10:t<.72?5.8:5.85;
    const a=player.h+(t<.35?.48+.72*t:t<.72?2.63-(t-.35)*1.6:Math.PI+(1-t)*2.6);
    camera.position.set(player.x+Math.sin(a)*dist,t<.35?3.4-t*4:t<.72?1.05:2.12,player.z+Math.cos(a)*dist);
    camLook.set(player.x+side*.12,.84,player.z);
  }
  if(OPT.motion>0&&raceMode!=='free'&&currentScreen==='s-result'&&state==='done'){
    // Roll the model forward in slow motion without changing the recorded finish.
    const a=player.h+1.21+finishCut*.63,delta=Math.min(dt,finishCut)*.11;
    const offset=(.8-finishCut)*.11*Math.max(0,player.speed);
    const x=player.x+Math.sin(player.h)*offset,z=player.z+Math.cos(player.h)*offset;
    player.car.g.position.set(x,player.gy||.03,z);
    if(delta>0)spinWheels(player.car,player.speed,delta);
    camera.position.set(x+Math.sin(a)*6.6,1.42,z+Math.cos(a)*6.6);
    camLook.set(x,.88,z);finishCut=Math.max(0,finishCut-dt)
  }
  camera.position.y+=roadAltitude(camera.position.x);camLook.y+=roadAltitude(camLook.x)*.84+roadAltitude(player.x)*.16;
  camera.lookAt(camLook);camera.rotateZ(roll*(dynamic?1.13:.5)*direction*amount);
  camera.fov=lerp(camera.fov,(hood||bumper?68:55)+(sp*.164+boost*7)*amount,1-Math.exp(-dt*5));camera.updateProjectionMatrix();
  sun.position.set(player.x + SUN_DIR.x * 200, SUN_DIR.y * 200, player.z + SUN_DIR.z * 200); sun.target.position.set(player.x, 0, player.z);
  sky.position.copy(camera.position); sky.position.y-=roadAltitude(camera.position.x);
}

// ---------- HUD ----------
const hud = { pos: $('h-pos'), lap: $('h-lap'), time: $('h-time'), spd: $('h-spd'), nitro: $('h-nitro'), gap: $('h-gap'), tag: $('rivaltag'), rnum: $('h-rnum'), rname: $('h-rname'), rival: $('h-rival') };
// Race read-outs touch the page only when the text really changes.
const TEXT = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
function quiet(el) { let last = null; Object.defineProperty(el, 'textContent', { configurable: true, get() { return TEXT.get.call(this); }, set(v) { v = String(v); if (v !== last) { last = v; TEXT.set.call(this, v); } } }); return el; }
for (const id of ['h-pos', 'h-lap', 'h-time', 'h-spd', 'h-gap', 'h-rnum', 'h-rname', 'h-stars', 'h-plab', 'race-clock', 'turnhint', 'drift-read', 'shift-cue']) quiet($(id));
quiet(hud.spd.nextElementSibling);
const kmh = (metersPerSecond) => Math.round(Math.abs(metersPerSecond) * 3.6);
// Speed-trap scoring keeps the existing thresholds and rounding.
const trapKmh = score => OPT.mph?score:Math.round(score * 1.609344);
const speedLabel = v => (OPT.mph?Math.round(Math.abs(v)*2.236936):kmh(v))+' '+units();
const scoreText = (score, speedTrap) => (speedTrap ? trapKmh(score) : score).toLocaleString('ru-RU');
const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + s.toFixed(2).padStart(5, '0'); };
const tagV = new THREE.Vector3();
function updateHeatHud() {
  const box = $('heat'); box.hidden = !POL.pursuit; if (!POL.pursuit) return;
  $('h-stars').textContent = '★'.repeat(POL.heat) + '☆'.repeat(5 - POL.heat);
  const busting = POL.bustT > 0.05;
  $('h-pbar').style.width = Math.round((busting ? POL.bustT / BUST_TIME : POL.escT / escapeTime(POL.heat)) * 100) + '%';
  $('h-pbar').className = busting ? 'bust' : 'esc'; $('h-plab').textContent = busting ? _L('АРЕСТ') : _L('ОТРЫВ');
}
function updateHud() {
  updateHeatHud();
  const pp = progressOf(player.lap, player.idx), act = field.filter((r) => !r.out);
  hud.pos.hidden=!!RT.challenge;
  hud.lap.textContent = RT.pointToPoint
    ? Math.max(0, Math.round((N + SPRINT_FINISH - pp) * SEG)) + _L(' м до финиша')
    : _L('Круг ') + clamp(player.lap, 1, LAPS) + '/' + LAPS;
  hud.time.textContent = fmt(raceTime);
  hud.spd.nextElementSibling.textContent=units();hud.spd.textContent=OPT.mph?Math.round(Math.abs(player.speed)*2.236936):kmh(player.speed);
  hud.rival.hidden = !(RT.drag || RT.challenge || RT.solo || act.length);
  hud.nitro.style.width = player.nitro.toFixed(1) + '%'; hud.nitro.parentElement.classList.toggle('full', player.nitro > 95); hud.nitro.parentElement.classList.toggle('empty', !!player.nitroLock);
  hud.tag.style.opacity = 0;
  if(RT.id==='outrun') hud.lap.textContent='OUTRUN / 180 '+_L(' м');
  if (RT.drag) {
    hud.lap.textContent = _L('1/4 МИЛИ'); hud.rnum.textContent = _L('ДРАГ'); hud.rname.textContent = Math.max(0, Math.round(DRAG_M - DG.dist)) + _L(' м');
    const lead = DG.dist - DR.dist; hud.gap.textContent = (lead >= 0 ? '+' : '−') + Math.abs(lead).toFixed(1) + _L(' м'); hud.gap.dataset.ok = lead >= 0 ? '1' : '0';
    hud.pos.textContent = (lead >= 0 ? 1 : 2) + '/2'; hud.pos.dataset.ok = lead >= 0 ? '1' : '0';
  } else if (RT.challenge) {
    const v = challengeValue(), st = starsFor(v), next = st < 3 ? RT.stars[st] : null;
    if (RT.metric === 'escape') hud.lap.textContent = _L('ПОГОНЯ');
    hud.rnum.textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
    hud.rname.textContent = RT.metric === 'near' ? v + _L(' обгонов') : fmt(v);
    if (RT.metric === 'near') { hud.gap.textContent = next === null ? _L('МАКСИМУМ') : _L('цель ') + next; hud.gap.dataset.ok = next === null ? '1' : '0'; }
    else { hud.gap.textContent = st ? _L('до ') + RT.stars[st - 1] + _L(' с') : _L('без звёзд'); hud.gap.dataset.ok = st ? '1' : '0'; }
  } else if (BOSS && RT.solo) {
    const me = RT.id === 'drift' ? driftTotal + Math.round(driftRun) : trapTotal, them = RULE('viper') ? bossScore : BOSS.target;
    const speedTrap = RT.id === 'speedtrap';
    hud.rnum.textContent = speedTrap ? _L('КАМЕРЫ') : _L('ДРИФТ'); hud.rname.textContent = scoreText(me, speedTrap) + ' / ' + scoreText(them, speedTrap) + (speedTrap ? ' '+units() : '');
    hud.gap.textContent = '';
  } else if (RT.solo) {
    const score = RT.id === 'drift' ? driftTotal + Math.round(driftRun) : trapTotal, next = RT.targets.find((t) => score < t);
    const speedTrap = RT.id === 'speedtrap';
    hud.rnum.textContent = speedTrap ? _L('КАМЕРЫ') : _L('ДРИФТ'); hud.rname.textContent = scoreText(score, speedTrap) + (speedTrap ? ' '+units() : '');
    hud.gap.textContent = next ? [_L('бронза'), _L('серебро'), _L('золото')][RT.targets.indexOf(next)] + ' ' + scoreText(next, speedTrap) : _L('ЗОЛОТО'); hud.gap.dataset.ok = next ? '0' : '1';
  } else if (act.length) {
    const ranked = act.map((r) => ({ r, p: progressOf(r.lap, r.t) })).sort((x, y) => y.p - x.p), ahead = ranked.filter((o) => o.p > pp), pos = ahead.length + 1, total = act.length + 1;
    hud.pos.textContent = pos + '/' + total;
    hud.pos.dataset.ok = pos === 1 ? '1' : '0';
    const tg = ahead.length ? ahead[ahead.length - 1] : ranked[0], tr = tg.r;
    hud.rnum.textContent = '#' + tr.num; hud.rname.textContent = tr.name;
    const gapM = Math.round((pp - tg.p) * SEG); hud.gap.textContent = (gapM >= 0 ? '+' : '−') + Math.abs(gapM) + _L(' м'); hud.gap.dataset.ok = gapM >= 0 ? '1' : '0';
    const tt = '#' + tr.num + ' ' + tr.name; if (hud.tag.textContent !== tt) hud.tag.textContent = tt;
    if (!isTouch) {
      tagV.set(tr.x, 3.4+roadAltitude(tr.x), tr.z).project(camera);
      const dist = Math.hypot(tr.x - player.x, tr.z - player.z), vis = tagV.z < 1 && dist < 220 && Math.abs(tagV.x) < 1.1 && Math.abs(tagV.y) < 1.1;
      hud.tag.style.opacity = vis ? 1 : 0;
      if (vis) hud.tag.style.transform = `translate(${(tagV.x + 1) / 2 * innerWidth}px, ${(1 - tagV.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
    }
  }
  if(METRO){
    const id=localZone(player.idx),name=DISTRICTS[id].short;
    if(raceMode==='free'){
      hud.lap.textContent=name;
      hud.time.textContent=chapters[Math.min(10,SAVE.beaten.length)][0];
      hud.pos.textContent='SA';
    }else if(BOSS?.rank===1)hud.lap.textContent=name+' · '+Math.max(0,Math.round((2*N-pp)*SEG))+' m';
  }
  updateInstruments();drawMinimap(); drawTacho(player.speed, player.boosting, RT.drag && raceMode === 'quick' ? DG.ov() : null);
}

// ---------- screens ----------
const screens = ['s-title', 's-story', 's-list', 's-result', 's-pause', 's-garage', 's-quick', 's-map', 's-worldmap', 's-settings', 's-profiles', 's-cups'];

const garageScene = new THREE.Scene();
garageScene.background = new THREE.Color(0x111111);
garageScene.fog = new THREE.Fog(0x111111, 9, 24);
garageScene.add(new THREE.HemisphereLight(0xf4f2ec, 0x595959, 1.75));
const garageKey = new THREE.DirectionalLight(0xffffff, 3.1);
garageKey.position.set(-4, 8, 5);
garageScene.add(garageKey);
const garageFloor = new THREE.Group();
garageScene.add(garageFloor);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({color:0x222c3b,metalness:.28,roughness:.42}));
floor.rotation.x = -Math.PI / 2;
floor.visible=false;garageFloor.add(floor);
const stripes = new THREE.MeshBasicMaterial({ color: 0xff5b16, toneMapped: false });
for (const x of [-4.2, 4.2]) {
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 80), stripes);
  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(x, 0.006, 0);
  stripe.visible=false;garageFloor.add(stripe);
}

const nightPad=makeStudio(THREE,garageScene,garageFloor);
const sunriseBlue=new THREE.Color(0x445995),sunriseGold=new THREE.Color(0xffac63),sunriseHaze=new THREE.Color(0x9f6270);
let titleFrame=0,orbitPaused=false;
$('orbit-car').onclick=()=>{menuAng+=Math.PI/4;orbitPaused=true;};
$('orbit-car').ondblclick=()=>{orbitPaused=false;};
function show(id) {
  if(id!=='s-story'&&speaker)stopSpeech();
  if(id)$('radio').hidden=true;
  currentScreen=id;
  if (id && !['s-pause', 's-worldmap', 's-settings'].includes(id)) showFeats(id);
  if(id==='s-result'){$('r-retry').hidden=!!CUP;$('r-cupgo').hidden=!CUP;if(!CUP)$('r-cup').hidden=true;driverSummary();studio?.cue($('r-panel').dataset.outcome)}
  if(id==='s-map'||id==='s-worldmap')studio?.cue('map');
  if(id==='s-garage'){
    studio?.cue('launch',PCAR);
    try{if(sessionStorage.getItem('owd_bought')){studio?.cue('cash');sessionStorage.removeItem('owd_bought')}}catch{}
  }
  if(id==='s-title'||id==='s-list')nightStatus();
  if (id) resetRearView();
  if (id==='s-pause'||id==='s-result'||id==='s-worldmap')resetDrivingInputs();
  if (id !== 's-garage' && KIT_PREVIEW) { KIT_PREVIEW = null; applyKit(); }
  if (id !== 's-garage' && CAR_PREVIEW) endCarPreview();
  const carScene = id === 's-garage'||id==='s-title' ? garageScene : scene;
  if(carScene===garageScene){
    garageScene.userData.setPlate(id==='s-garage');
    garageScene.environment=scene.environment;garageFloor.position.set(player.x,-.03,player.z);nightPad.rotation.z=player.h;
    player.car.g.position.y=.01;
    if(id==='s-title'){menuAng=player.h+.85;titleFrame=0;}
  }
  if(id==='s-title'||id==='s-garage'){player.car.g.position.x=player.x;player.car.g.position.z=player.z}
  if (player.car.g.parent !== carScene) carScene.add(player.car.g);
  screens.forEach((s) => { $(s).hidden = s !== id; });
  if(id==='s-result')$('r-garage').textContent=(BOSS?.rank===1&&$('r-panel').dataset.outcome==='win'?_L('Завершить ночь'):_L('В гараж'))+' →';
  if (id === 's-result') $('r-route').textContent =
    raceMode === 'free' ? DIST.name : DIST.name + ' / ' + (BOSS?.name || RT.name || _L('Гонка'));
  if (id) {
    const screen = $(id);
    screen.tabIndex = -1;
    screen.focus({ preventScroll: true });
  }
}
function showHud(on) { $('hud').hidden = !on; $('touch').hidden = !(on && isTouch); $('rivaltag').hidden = !on; }
const PORTRAIT = { EMMA: 'p_emma', 'SILAS CRANE': 'p_crane', [_L('ДЕТЕКТИВ МОРГАН')]: 'p_morgan', [_L('МОРГАН')]: 'p_morgan', TANK: 'p_tank', OLIVER: 'oliver', 'EL DIABLO': 'diablo' };
function dialogueLine(who, text) {
  const line = document.createElement('div'); line.className = 'bubble ' + (who === 'OLIVER' ? 'right' : 'left'); line.dataset.speaker = PORTRAIT[who] || '';
  if (PORTRAIT[who] && window.ART[PORTRAIT[who]]) { const im = document.createElement('img'); im.className = 'dialogue-portrait'; im.src = window.ART[PORTRAIT[who]]; im.alt = ''; line.append(im); }
  const copy = document.createElement('div'), nm = document.createElement('b'), sp = document.createElement('span'); nm.textContent = who; sp.textContent = text; copy.append(nm, sp); line.append(copy); return line;
}
const STORY = intro;
writeCampaign(BOSSES);
function nightStatus(){
  const n=Math.min(10,SAVE.beaten.length),[time,title]=chapters[n];
  $('sun-rank').textContent=_L('Место')+'  #'+Math.max(1,10-n);
  $('night-clock').textContent=time;
  $('night-phase').textContent=title;
  $('night-debt').textContent=usd(SAVE.debt);
  $('night-track').replaceChildren(...Array.from({length:10},(_,i)=>{
    const dot=document.createElement('i'); dot.className=i<n?'lit':i===n?'now':'';return dot;
  }));
  $('night-log').textContent=SAVE.beaten.includes(1)?_L('Пересмотреть финал'):_L('Хроника');
  $('night-start').textContent=SAVE.introSeen||n?_L('Продолжить'):_L('Новая игра');
  $('night-car').textContent=CARS[PCAR].name+'  /  '+chassisNow.drive;
  $('bl-title').textContent=_L('ЧЁРНЫЙ СПИСОК')+'  /  '+time;
}
function backToList(){state='menu';renderList();show('s-list');}
function finale(){
  state='menu';showHud(false);
  playStory(BOSSES[1].after,()=>{
    const el=$('st-choice');el.hidden=false;
    $('st-cap').textContent=_L('Выбор Оливера');
    $('st-lines').replaceChildren();
    $('s-story').querySelector('.st-foot').hidden=true;
    el.replaceChildren(...endings.map((path,i)=>{
      const b=document.createElement('button');b.className='btn alt';
      b.textContent=(SAVE.finals?.includes(i)?'✓  ':'')+path.label;
      b.onclick=()=>{
        SAVE.ending=i; SAVE.finals=[...new Set([...(SAVE.finals||[]),i])];saveGame();
        playStory(path.pages,backToList);
      };return b;
    }));
    el.firstChild.focus();
  });
}
$('night-start').onclick=startCampaign;
$('night-log').onclick=()=>{
 if(SAVE.beaten.includes(1))return finale();
 const seq=[...STORY];
 for(let r=10;r>0;r--)if(SAVE.beaten.includes(r))seq.push(...BOSSES[r].pre,...(BOSSES[r].after||[]));
 playStory(seq,()=>show('s-title'));
};
let storyI = 0, storySeq = STORY, storyDone = () => { renderList(); show('s-list'); };
function playStory(seq, done) {
  $('st-choice').hidden=true; $('s-story').querySelector('.st-foot').hidden=false;
  storySeq = seq.flatMap(page=>page.lines.map(line=>({...page,lines:[line]})));
  storyDone = done;
  storyI = 0;
  renderStory();
  show('s-story');
}
function renderStory() {
  const scene = storySeq[storyI];
  storyTone=({'ride-home':'home','crane-arrest':'home','finish':'air','garage':'air','hayes-night':'deal','crane':'crane','envelope':'debt','last-duel':'final'})[scene.img]||(/EMMA|ЭММА/.test(scene.lines[0][0])?'emma':'debt');
  studio?.cue('page');speak(...scene.lines[0]);
  const image = $('st-image');
  $('s-story').classList.toggle('tall-shot',/^rival[2-9]$/.test(scene.img));
  const source = window.ART[scene.img];
  image.hidden = !source;
  if (source) {if(image.dataset.scene!==scene.img){image.src=source;image.dataset.scene=scene.img;}}
  else image.removeAttribute('src');
  $('st-cap').textContent = scene.cap;
  $('st-lines').replaceChildren(...scene.lines.map(([who, text]) => dialogueLine(who, text)));
  if (storyI === 0 && document.activeElement === $('st-prev')) $('st-next').focus();
  $('st-prev').disabled = storyI === 0;
  $('st-next').textContent = storyI === storySeq.length - 1 ? (storySeq === STORY ? _L('К Чёрному Списку ►') : _L('Дальше ►')) : _L('Далее ►');
  $('st-count').textContent = `${storyI + 1} / ${storySeq.length}`;
  $('s-story').scrollTop = 0;
}
$('st-image').addEventListener('error', (event) => { event.currentTarget.hidden = true; });
const BL = [[10, 'TANK', _L('Маслкар-таран')], [9, "LIL' VEE", _L('Стример')], [8, 'DOC', _L('Хирург')], [7, 'THE TWINS', _L('Брат и сестра')], [6, 'GHOST', _L('Король дрифта')], [5, 'VIPER', _L('Бывшая подруга Эммы')], [4, 'SENATOR', _L('Неприкасаемый')], [3, 'JACKAL', _L('Человек Крейна')], [2, 'HOLLYWOOD', _L('Каскадёр')], [1, 'EL DIABLO', '???']];

const rankButtons = BL.map(([rank, name], index) => {
  const button = document.createElement('button');
  button.className = 'track-node';
  button.type = 'button';
  { const b = BOSSES[rank]; button.innerHTML = `<b class="tn-rank">${rank}</b><span class="tn-name">${name}</span><small class="tn-meta">${DISTRICTS[b.district].name} · ${RACE_TYPES[b.type].name}</small><i class="tn-state"></i>`; }
  button.style.setProperty('--step', index);
  button.setAttribute('aria-label', `#${rank} ${name}${rank === 10 ? '' : _L(', закрыт')}`);
  if (rank !== 10) {
    const lock = document.createElement('span');
    lock.className = 'locked';
    lock.setAttribute('aria-hidden', 'true');
    button.append(lock);
  }
  button.onclick = () => selectRival(index);
  $('bl-rows').append(button);
  return button;
});
const usd = (value) => '$' + value.toLocaleString('en-US').replaceAll(',', '\u202f');

let selRank = 10;
function selectRival(index) {
  const [rank, name, role] = BL[index]; selRank = rank;
  const b = BOSSES[rank], available = rank === nextBossRank() || SAVE.beaten.includes(rank), here = b.district === DIST_ID;
  const beaten = SAVE.beaten.includes(rank);
  const rankArt = $('bl-rank');
  rankArt.dataset.rank = rank;
  const artKey = rank === 10 ? 'tank' : rank === 1 ? 'diablo' : 'rival' + rank;
  const accent=['','#fa3649','#ff71bf','#d0c27e','#ffe092','#c780fb','#9cd2ef','#ff7065','#81fae4','#a7eb4c','#ff7428'][rank];
  const profile=[[0,0,0],[10,9,10],[9,7,9],[9,10,8],[9,6,8],[8,6,10],[8,5,10],[7,8,8],[8,4,9],[7,6,7],[7,9,6]][rank];
  $('bl-featured').style.setProperty('--ink-rank',accent);
  $('bl-featured').classList.toggle('wide-shot',rank===1||rank===10);
  $('bl-featured').classList.toggle('stamped',beaten);
  $('sun-stats').replaceChildren(...[_L('Скорость'),_L('Агрессия'),_L('Контроль')].map((name,j)=>{
     const el=document.createElement('div');el.textContent=name;
     const bar=document.createElement('i');bar.style.setProperty('--pct',profile[j]*10+'%');el.appendChild(bar);return el;
  }));
  $('bl-featured').style.setProperty('--rival-art', artUrl(artKey));
  rankArt.innerHTML = `<small>#</small>${rank}`;
  $('bl-name').textContent = name;
  $('bl-role').textContent = role + ' · ' + DISTRICTS[b.district].name + ' · ' + RACE_TYPES[b.type].name;
  $('bl-status').textContent = beaten ? _L('Побеждён') : available ? _L('Доступен') : _L('Закрыт');
  const ready = qualsReady(rank);
  $('bl-go').disabled = !available || !ready;
  $('bl-go').textContent = !available ? _L('Гонка') : !ready ? _L('Сначала 3 отборочных') : here ? (beaten ? _L('Реванш') : _L('Гонка')) : _L('Ехать: ') + DISTRICTS[b.district].name;
  renderQuals(rank, available, beaten);
  rankButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  try { rankButtons[index].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
}
// three qualifier races (different types) must be won before every Black List boss
const QUALS = { 10: ['sprint', 'timeattack', 'nearmiss'], 9: ['circuit', 'knockout', 'speedtrap'], 8: ['drag', 'knockout', 'drift'], 7: ['sprint', 'timeattack', 'escape'], 6: ['drift', 'nearmiss', 'timeattack'],
  5: ['sprint', 'knockout', 'drift'], 4: ['escape', 'speedtrap', 'drag'], 3: ['knockout', 'timeattack', 'speedtrap'], 2: ['circuit', 'nearmiss', 'drift'], 1: ['knockout', 'escape', 'sprint'] };
const qualMask = (r) => ((SAVE.quals || {})[r] || 0);
const qualCount = (r) => [0, 1, 2].filter((i) => qualMask(r) & (1 << i)).length;
const qualsReady = (r) => SAVE.beaten.includes(r) || qualCount(r) >= 3;
let QUAL = null, pendingQual = null, CUP = null, pendingCup = false;
function qualDistrict(rank, index) {
  const region = rank===1?'vista':BOSSES[rank].district;
  const sectors = sectorsOf(region).filter(d=>d.id!=='sunrise');
  return sectors[(index + (rank % 2 ? 2 : 1)) % sectors.length].id;
}
function startQual(rank, i) {
  const district = qualDistrict(rank, i);
  if (district !== DIST_ID) {
    if (raceMode === 'free') leaveCity();
    return travel(district, 'qual', rank * 10 + i);
  }
  pendingQual = { rank, i }; startRace('quick', QUALS[rank][i]);
}
function renderQuals(rank, available, beaten) {
  const el = $('bl-quals'); if (!el) return;
  el.innerHTML = '<h4>' + _L('Отборочные') + ' <span>' + (beaten ? '3' : qualCount(rank)) + ' / 3</span></h4>' + QUALS[rank].map((t, i) => {
    const done = beaten || (qualMask(rank) >> i) & 1, T = RACE_TYPES[t], goal = T.challenge || T.solo ? _L('нужна звезда или бронза') : _L('нужна победа');
    return `<button class="qual${done ? ' done' : ''}" data-i="${i}" ${available && !done ? '' : 'disabled'}><i>${T.icon}</i><b>${T.name}</b><small>${DISTRICTS[qualDistrict(rank, i)].name} · ${done ? '✓ ' + _L('пройден') : goal}</small></button>`;
  }).join('');
  el.querySelectorAll('button[data-i]').forEach((b) => { b.onclick = () => startQual(rank, +b.dataset.i); });
}
function renderList() {
  renderDaily('bl-daily');
  $('bl-debt').textContent = usd(SAVE.debt);
  $('bl-cash').textContent = usd(SAVE.cash);
  rankButtons.forEach((btn, i) => { const r = BL[i][0], open = r === nextBossRank() || SAVE.beaten.includes(r); btn.querySelector('.locked')?.remove(); if (!open) { const l = document.createElement('span'); l.className = 'locked'; l.setAttribute('aria-hidden', 'true'); btn.append(l); } btn.classList.toggle('beaten', SAVE.beaten.includes(r)); });
  $('bl-dist').textContent = DIST.name; $('bl-heat').textContent = (SAVE.heat || 0) ? '★'.repeat(SAVE.heat) + '☆'.repeat(5 - SAVE.heat) : _L('нет');
  const want = pendingSel || nextBossRank() || 1; pendingSel = 0; selectRival(BL.findIndex((x) => x[0] === want));
}
let pendingSel = 0;
function travel(id, after, sel) {
  try { localStorage.setItem('owd_district', id); sessionStorage.setItem('owd_after', after || 'list'); if (sel) sessionStorage.setItem('owd_sel', String(sel)); } catch (e) { }
  const url = new URL(location.href);
  url.search = new URLSearchParams(after === 'quick' ? { d: id, quick: sel } : after==='free'?{d:id,drive:'1'}:{ d: id }).toString();
  if(new URL(location.href).searchParams.has('lang'))url.searchParams.set('lang',LANG);
  location.replace(url.href);
}
$('bl-go').onclick = () => {
  const b = BOSSES[selRank];
  if (b.district !== DIST_ID) return travel(b.district, 'list', b.rank);
  startBoss(b.rank);
};
function startBoss(rank) {
  if (!qualsReady(rank)) { renderList(); show('s-list'); return; }
  const b = BOSSES[rank], go = () => startRace('boss', b.rank);
  if(b.district!==DIST_ID)return travel(b.district,'list',rank);
  SAVE.seen = SAVE.seen || {};
  if (!SAVE.seen[b.rank] && b.pre) { SAVE.seen[b.rank] = 1; saveGame(); leaveCity(); playStory(b.pre, go); } else go();
}
// ---------- district map (open world) ----------
const WM = { s: 1, ox: 0, oz: 0, drag: null };
function wmFit() { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of [...P, ...PLAZAS.map((q) => ({ x: q.x, z: q.z }))]) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.z); d = Math.max(d, p.z); } const cv = $('wm-canvas'); const gutter=METRO?Math.min(260,cv.width*.45):36;
 WM.s=Math.max(.035,Math.min((cv.width-gutter)/(b-a+140),(cv.height-36)/(d-c+100)));
 WM.ox=(a+b)/2; WM.oz=(c+d)/2; }
const wmTo = (x, z) => { const cv = $('wm-canvas'); return [cv.width / 2 - (x - WM.ox) * WM.s, cv.height / 2 - (z - WM.oz) * WM.s]; };
const wmFrom = (u, v) => { const cv = $('wm-canvas'); return [WM.ox - (u - cv.width / 2) / WM.s, WM.oz - (v - cv.height / 2) / WM.s]; };
function drawWorldMap() {
  const cv = $('wm-canvas'), c = cv.getContext('2d'), W = cv.width, H = cv.height; const compactMap=METRO&&(H<560||W<760); c.fillStyle = DIST.sand ? '#2a2418' : '#141a14'; c.fillRect(0, 0, W, H);
  c.fillStyle='#0d1523';c.fillRect(0,0,W,H);c.strokeStyle='#162233';c.lineWidth=1;
  for(let i=0;i<W+H;i+=30){c.beginPath();c.moveTo(i,0);c.lineTo(i-H,H);c.stroke()}
  c.fillStyle = '#38445a'; for (const [x, z, a, hw, hd] of COLL) { c.save(); const [u, v] = wmTo(x, z); c.translate(u, v); c.rotate(a); c.fillRect(-hw * WM.s, -hd * WM.s, hw * 2 * WM.s, hd * 2 * WM.s); c.restore(); }
  const road = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); P.forEach((p, i) => { const [u, v] = wmTo(p.x, p.z); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); c.stroke();
    for (const r of ROADS) { const [u1, v1] = wmTo(r.ax, r.az), [u2, v2] = wmTo(r.ax + r.dx * r.len, r.az + r.dz * r.len); c.beginPath(); c.moveTo(u1, v1); c.lineTo(u2, v2); c.stroke(); } };
  road(Math.max(6, (HW * 2 + 10) * WM.s), '#0a0a0a'); road(Math.max(3, HW * 2 * WM.s), '#8a8a8a');
  c.strokeStyle = '#3fb0ff'; c.lineWidth = Math.max(4, HW * 2 * WM.s); for (const [a0, a1] of COVERS) { c.beginPath(); for (let i = a0; i <= a1; i++) { const [u, v] = wmTo(P[wrap(i)].x, P[wrap(i)].z); i === a0 ? c.moveTo(u, v) : c.lineTo(u, v); } c.stroke(); }
  c.font = 'bold 15px "OWE Display",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
  { const seenP = ((SAVE.places || {})[DIST_ID]) || [];
    for (const q of PLAZAS) { const [u, v] = wmTo(q.x, q.z), rr = Math.max(8, q.r * WM.s); c.fillStyle = '#8a8a8a'; c.beginPath(); c.arc(u, v, rr, 0, 7); c.fill();
      if(compactMap)continue; const f = seenP.includes(q.id); c.fillStyle = f ? '#f4f2ec' : '#9a9a9a'; c.font = 'italic bold 13px "OWE Display",Arial'; c.fillText(f ? q.name + ' · ' + PLACE_TYPE[q.type] : '? ' + PLACE_TYPE[q.type], u, v + rr + 12); c.font = 'bold 15px "OWE Display",Arial'; } }
  const got = (SAVE.found && SAVE.found[DIST_ID]) || [];
  for (const o of STASH) { const [u, v] = wmTo(o.x, o.z), f = got.includes(o.id); c.fillStyle = f ? '#555' : '#ffb21f'; c.fillRect(u - 7, v - 7, 14, 14); c.fillStyle = '#080808'; c.fillText('$', u, v + 1); }
  for (const e of EVENTS) { if (!e.g.visible) continue; const [u, v] = wmTo(e.x, e.z), [col, ic] = SPOT_LOOK[e.kind], big = e.kind !== 'race';
    c.fillStyle = col; c.beginPath(); c.arc(u, v, compactMap?8:big ? 15 : 12, 0, 7); c.fill(); c.strokeStyle = '#080808'; c.lineWidth = 3; c.stroke();
    c.fillStyle = e.kind === 'garage' ? '#080808' : '#f4f2ec'; c.fillText(ic(e), u, v + 1);
    if(METRO&&e.kind==='exit'||compactMap)continue;
    c.font = 'italic bold 13px "OWE Display",Arial'; c.fillStyle = '#f4f2ec'; c.fillText(e.kind === 'race' ? RACE_TYPES[e.type].name : e.labText || '', u, v - (big ? 26 : 22)); c.font = 'bold 15px "OWE Display",Arial'; }
  for (const b of BREAKERS) { const p = P[b.i]; const [u, v] = wmTo(p.x, p.z); c.fillStyle = '#f4f2ec'; c.fillText('⚠', u, v); }
  if(METRO){
    // Arrange labels along the margins so the toolbar and the street icons stay clear.
    c.save();const inset=Math.min(122,W*.217),height=compactMap?18:24;
    const pins=boroughs.map((id,k)=>{
      const p=P[Math.round((k+.12)*N/8)],[x,y]=wmTo(p.x,p.z);
      return {x,y,title:DISTRICTS[id].short};
    }).filter(p=>p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H);
    for(const right of [false,true]){
      const list=pins.filter(p=>(p.x>=W/2)===right).sort((a,b)=>a.y-b.y);
      const edge=right?W-inset:inset;
      list.forEach(({x,y,title},i)=>{
        const ty=12+(H-24)*(i+.5)/list.length;
        c.strokeStyle='#efac72a6';c.lineWidth=1.2;c.beginPath();c.moveTo(edge,ty);
        c.lineTo(edge+(right?-12:12),ty);c.lineTo(x,y);c.stroke();
        c.fillStyle='#ffb271';c.beginPath();c.arc(x,y,2.3,0,Math.PI*2);c.fill();
        c.fillStyle='#192539';c.fillRect(right?edge:5,ty-height/2,inset-5,height);
        c.fillStyle='#ffc182';c.font=compactMap?'bold 12px "OWE Display",Arial':'bold 14px "OWE Display",Arial';
        c.fillText(title,right?W-(inset+5)/2:(inset+5)/2,ty,inset-13);
      });
    }
    c.restore();
  }
  if (WP) { const [u, v] = wmTo(WP.x, WP.z); c.strokeStyle = '#7cff6b'; c.lineWidth = 3; c.beginPath(); c.arc(u, v, 11, 0, 7); c.stroke(); c.beginPath(); c.moveTo(u - 15, v); c.lineTo(u + 15, v); c.moveTo(u, v - 15); c.lineTo(u, v + 15); c.stroke(); }
  { const [u, v] = wmTo(player.x, player.z); c.save(); c.translate(u, v); c.rotate(Math.PI - player.h); c.fillStyle = '#ff5b16'; c.strokeStyle = '#080808'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -14); c.lineTo(10, 10); c.lineTo(0, 5); c.lineTo(-10, 10); c.closePath(); c.stroke(); c.fill(); c.restore(); }

}
function openWorldMap() {
  if (!(raceMode === 'free' && (state === 'race' || state === 'paused'))) return;
  pausedFrom='race'; state='paused';
  const got=(SAVE.found&&SAVE.found[DIST_ID])||[];
  $('wm-info').textContent = DIST.name + _L(' · тайники ') + got.length + '/' + STASH.length + _L(' · G гараж · # босс · → выезд в район · нажми на карту — поставить метку');
  show('s-worldmap'); sizeWorldMap();
}
function sizeWorldMap(){
 const panel=$('s-worldmap'),cv=$('wm-canvas');
 if(panel.hidden||!panel.clientWidth)return;
 cv.width=panel.clientWidth;cv.height=Math.max(96,panel.clientHeight-panel.querySelector('.wm-bar').offsetHeight);
 cv.style.height=cv.height+'px';wmFit();drawWorldMap();
}
window.addEventListener('resize',sizeWorldMap);
if(window.ResizeObserver)new ResizeObserver(sizeWorldMap).observe(document.querySelector('#s-worldmap .wm-bar'));
function closeWorldMap() { if (state === 'paused') { state = 'race'; show(null); } }
{
  const cv = $('wm-canvas');
  cv.addEventListener('pointerdown', (e) => { WM.drag = { x: e.clientX, y: e.clientY, ox: WM.ox, oz: WM.oz, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { const g = WM.drag; if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.abs(dx) + Math.abs(dy) > 6) g.moved = true; WM.ox = g.ox + dx / WM.s; WM.oz = g.oz + dy / WM.s; drawWorldMap(); });
  cv.addEventListener('pointerup', (e) => { const g = WM.drag; WM.drag = null; if (g && !g.moved) { const r = cv.getBoundingClientRect(), [x, z] = wmFrom((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height); WP = { x, z }; drawWorldMap(); } });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); WM.s = clamp(WM.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 0.08, 6); drawWorldMap(); }, { passive: false });
  $('wm-in').onclick = () => { WM.s = clamp(WM.s * 1.3, 0.08, 6); drawWorldMap(); };
  $('wm-out').onclick = () => { WM.s = clamp(WM.s / 1.3, 0.08, 6); drawWorldMap(); };
  $('wm-me').onclick = () => { WM.ox = player.x; WM.oz = player.z; drawWorldMap(); };
  $('wm-clear').onclick = () => { WP = null; drawWorldMap(); };
  $('wm-close').onclick = closeWorldMap;
  $('wm-city').onclick = () => { renderMap('world'); show('s-map'); };
  $('b-map').onclick = () => (state === 'paused' ? closeWorldMap() : openWorldMap());
}
// ---------- city map ----------
let mapOrigin = 'list';
function regionArt(id) {
  return window.ART[DISTRICTS[id].region || id];
}

function districtRouteSummary(district) {
  const length = (roadPreview(district).length / 1000).toLocaleString(LANG === 'en' ? 'en-US' : 'ru-RU', {
    minimumFractionDigits: 1, maximumFractionDigits: 1,
  });
  return length + ' ' + _L('км');
}

function renderMap(origin = 'list') {
  mapOrigin = origin;
  const atlas = $('m-atlas');
  const canvas = $('m-grid');
  const details = $('m-rows');
  let selected = REGION_ID;
  $('m-count').textContent = REGIONS.length + ' ' + _L('районов') + ' / ' + Object.keys(DISTRICTS).length + ' ' + _L('трасс');
  atlas.querySelectorAll('button').forEach(button => button.remove());

  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#101923';
  context.beginPath();
  context.moveTo(0, 0);
  for (const [x, z] of [[.17, .1], [.04, .23], [.22, .34], [.13, .48], [.29, .64], [.35, .82], [.29, 1]]) {
    context.lineTo(x * width, z * height);
  }
  context.lineTo(width, height);
  context.lineTo(width, 0);
  context.closePath();
  context.fill();
  context.save();
  context.clip();
  streetAtlas(context,width,height,CITY_ZONES,DISTRICTS,roadPreview);
  context.strokeStyle = '#88756616';
  context.lineWidth = 1;
  for (let x = 0; x <= width; x += 30) {
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke();
  }
  for (let y = 0; y <= height; y += 30) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke();
  }
  context.restore();

  const links = [
    ['pier','spillway'], ['railyard','hills'], ['vista','port'], ['pier', 'hills'], ['pier', 'port'], ['pier', 'downtown'], ['hills', 'vista'], ['hills', 'downtown'],
    ['downtown', 'port'], ['downtown', 'vista'], ['downtown', 'railyard'], ['port', 'railyard'],
    ['vista', 'highway'], ['vista', 'spillway'], ['railyard', 'spillway'], ['spillway', 'highway'],
  ];
  context.lineJoin = 'round';
  context.lineCap = 'round';
  for (const [from, to] of links) {
    const [x, y] = CITY_ZONES[from], [endX, endY] = CITY_ZONES[to];
    context.beginPath();
    context.moveTo(x / 100 * width, y / 100 * height);
    context.lineTo((x + (endX - x) * .68) / 100 * width, y / 100 * height);
    context.lineTo(endX / 100 * width, endY / 100 * height);
    context.lineWidth = 9; context.strokeStyle = '#0e1013'; context.stroke();
    context.lineWidth = 2; context.strokeStyle = '#ff853e'; context.stroke();
  }

  const update = () => {
    const region = DISTRICTS[selected];
    const [, , accent] = CITY_ZONES[selected];
    atlas.querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.region === selected)));
    details.style.setProperty('--district-accent', accent);
    details.style.setProperty('--district-image', `url("${regionArt(selected)}")`);
    const cards = sectorsOf(selected).map(district => {
      const open = districtOpen(district.id), current = district.id === DIST_ID;
      const button = current
        ? `<span class="sector-current">${_L('Ты здесь')}</span>`
        : `<button class="btn sm" type="button" data-d="${district.id}" ${open ? '' : 'disabled'}>${open ? _L('Поехать') : _L('Закрыто')}</button>`;
      return `<article class="sector-row"><canvas width="144" height="92" aria-hidden="true"></canvas><div><h4>${district.name}</h4><span>${districtRouteSummary(district)}</span></div>${button}</article>`;
    }).join('');
    details.innerHTML = `<header><h3>${region.name}</h3><p>${region.desc}</p></header>${cards}`;
    details.querySelectorAll('canvas').forEach((preview, index) =>
      drawRoadPreview(preview, sectorsOf(selected)[index], accent));
    details.querySelectorAll('button[data-d]').forEach(button => {
      button.onclick = () => {
        if (mapOrigin === 'world') leaveCity();
        travel(button.dataset.d, 'free');
      };
    });
  };

  for (const region of REGIONS) {
    const [x, y, accent] = CITY_ZONES[region.id];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'atlas-pin';
    button.dataset.region = region.id;
    button.textContent = region.name;
    button.style.left = x + '%';
    button.style.top = y + '%';
    button.style.setProperty('--district-accent', accent);
    button.onclick = () => { selected = region.id; update(); };
    atlas.append(button);
  }
  update();
}
$('t-city').onclick = () => { renderMap('title'); show('s-map'); };
$('bl-map').onclick = () => { renderMap(); show('s-map'); };
$('m-back').onclick = () => {
  if (mapOrigin === 'world' && raceMode === 'free' && state === 'paused') {
    show('s-worldmap'); drawWorldMap(); return;
  }
  if (mapOrigin === 'title') { show('s-title'); return; }
  renderList(); show('s-list');
};
function startRace(mode, typeId) {
  if (!MODELS_OK) { const keep = pendingQual, keepCup = pendingCup; const el = $('loadmsg'); el.hidden = false; whenModelsReady().then(() => { el.hidden = true; pendingQual = keep; pendingCup = keepCup; startRace(mode, typeId); }); return; }
  BOSS = null; bossScore = 0; QUAL = mode === 'quick' ? pendingQual : null; pendingQual = null; CUP = mode === 'quick' && pendingCup && SAVE.cup ? SAVE.cup : null; pendingCup = false;
  if (mode === 'boss') { BOSS = BOSSES[typeId]; raceMode = 'quick'; RT = bossRT(BOSS); LAPS = RT.laps; field = bossField(BOSS); }
  else {
    restoreExtras();
    raceMode = mode === 'free' ? 'free' : mode === 'quick' ? 'quick' : 'race';
    RT = raceMode === 'quick' ? RACE_TYPES[typeId] : BOSS_RT;
    if (RT.metric==='delivery')RT={...RT,stars:RT.stars.map(t=>Math.round(t*TRACK_LEN/downtownDistance()))};
    if (RT.metric === 'time' && DIST.expansion) {
      RT = { ...RT, stars: RT.stars.map((seconds) => Math.round(seconds * TRACK_LEN / downtownDistance())) };
    }
    if (SPRINT_FINISH !== null && RT.id === 'sprint') RT = { ...RT, pointToPoint: true };
    LAPS = RT.laps;
    field = raceMode === 'race' ? [rival] : raceMode === 'quick' ? extras.slice(0, RT.rivals) : [];
  }
  initAudio(); if (ac && ac.state === 'suspended') ac.resume();
  if(TOD&&!slope){sky.material.uniforms.top.value.set(TOD.top);sky.material.uniforms.bot.value.set(TOD.bot);}
  weather.nextDrive(); showWeatherSetting();
  sky.material.uniforms.skyCast.value.set(...(DIST.time==='night'?[.17,.24,.42]:DIST.time==='neon'?[.69,.46,.85]:[1,1,1]));
  if(!NIGHT&&REAL)hemiL.color.set(0xffe4dc);
  if(METRO&&raceMode==='free')WP=null;
  resetRace(); camH = null; camPos.set(0, 0, 0); camLook.set(player.x, 1, player.z);
  $('count').textContent = ''; $('count').className = '';
  show(null); showHud(true); state = 'count';studio?.cue('launch',PCAR); countT = raceMode === 'free' ? 0.9 : fastStart && !RT.drag ? 1.6 : 3.6; beginGrid();fastStart = false; ghostStart(); rememberRace(); showLastRace(); $('turnhint').hidden = true;
  if (raceMode === 'free') setTimeout(cityHint, 1200);
}
function cityHint() {
  if (raceMode !== 'free') return; if (state === 'count') return void setTimeout(cityHint, 500); if (state !== 'race') return;
  const nb = nextBossRank(), b = nb ? BOSSES[nb] : null;
  const bs = spotOf('boss'), qs = spotOf('qual');
  const next = b && (!qualsReady(nb)
    ? qualDistrict(nb, [0, 1, 2].find(index => !(qualMask(nb) & (1 << index))))
    : b.district);
  const nextRegion = DISTRICTS[next]?.region || next;
  const destination = METRO?nextRegion:nextRegion && nextRegion !== REGION_ID ? (DIST.region ? REGION_ID : nextRegion) : next;
  const exit = destination && spotOf('exit', event => event.dest === destination);
  const target = bs || qs || exit;
  if (target && !WP) WP = { x: target.x, z: target.z };
  if (qs) return radio('EMMA', _L('Чтобы выйти на #') + nb + ' ' + b.name + _L(', выиграй три отборочных. Метка уже на карте (M).'));
  if (bs) return radio('EMMA', _L('Город твой. #') + nb + ' ' + b.name + _L(' ждёт в красном круге — метка уже на карте (M).'));
  if (exit) return radio('EMMA', _L('Следующая точка — ') + DISTRICTS[destination].name + _L('. Синий круг — выезд туда, метка на карте (M).'));
  radio('EMMA', _L('Катайся, ищи тайники и уличные заезды. Карта — M, гараж — зелёный круг.'));
}
function finish(win, reason) {
  if (raceMode === 'quick') return finishQuick(0, reason);
  state = 'done'; showHud(false); $('wrong').hidden = true; POL.pursuit = false; 
  const first = win && !SAVE.beaten.includes(10), debtBefore = SAVE.debt;
  const earned = reason === 'busted' ? 0 : (win ? (first ? 5000 : 2500) : 600) + nearMisses * 150 + Math.round(bestDrift / 2) + POL.earned;
  SAVE.cash += earned; if (first) { SAVE.beaten.push(10); SAVE.debt = Math.max(0, SAVE.debt - PRIZE); }
  saveGame(); if (win && reason !== 'busted') dailyAdd('wins', 1); $('turnhint').hidden = true;
  $('r-title').textContent = reason === 'busted' ? _L('ПОЙМАН!') : win ? _L('TANK ПОВЕРЖЕН!') : _L('TANK ПОБЕДИЛ'); $('r-panel').dataset.outcome = reason === 'busted' ? 'busted' : win ? 'win' : 'loss';
  $('radio').hidden = true; $('r-quote').replaceChildren(dialogueLine('EMMA', reason === 'busted' ? _L('Тебя взяли копы, а Tank уехал. Не тормози рядом с ними — уходи на нитро.') : win ? _L('Ты видел его лицо?! Крейн будет в бешенстве. Следующая — Lil\' Vee.') : _L('Ничего. Он тяжёлый в поворотах — дави там. Ещё раз.')));
  $('r-stats').innerHTML = [[_L('Время'), fmt(raceTime)], [_L('Обгоны впритирку'), nearMisses], [_L('Лучший дрифт'), bestDrift], [_L('Аварии'), crashes], [_L('Заработано'), '<em>+' + usd(earned) + '</em>'], ...(reason === 'busted' ? [[_L('Штраф'), usd(POL.fine || 0)]] : POL.escapes ? [[_L('Ушёл от копов'), POL.escapes + _L(' раз')]] : []), [_L('Деньги'), usd(SAVE.cash)], [_L('Долг Эммы'), first ? '<s>' + usd(debtBefore) + '</s> → <em>' + usd(SAVE.debt) + '</em>' : usd(SAVE.debt)]]
    .map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  const next = nextBossRank();
  $('r-next').hidden = !win || !next;
  if (next) $('r-next').textContent = _L('Следующий: #') + next + ' ' + BOSSES[next].name + ' · ' + DISTRICTS[BOSSES[next].district].name;
  show('s-result');
}
let pausedFrom = 'race';
function togglePause() { if(radioPanel)return; if (photo.on) return photo.close(); $('p-restart').hidden = raceMode === 'free'; if (state === 'paused' && !$('s-settings').hidden) { show('s-pause'); return; } if (state === 'race' || state === 'count') { pausedFrom = state; state = 'paused'; show('s-pause'); } else if (state === 'paused') { state = pausedFrom; show(null); } }
function startCampaign() {
  initAudio();
  const begun = SAVE.introSeen || SAVE.beaten.length || Object.keys(SAVE.quals || {}).length;
  if(SAVE.beaten.includes(1)&&!SAVE.finals?.length)return finale();
  if (begun) { renderList(); show('s-list'); return; }
  playStory(STORY, () => { SAVE.introSeen = 1; saveGame(); renderList(); show('s-list'); });
}
$('t-play').onclick = () => { renderProfiles(); show('s-profiles'); };
// profile picker
function profileSummary(n) { try { const raw = localStorage.getItem(slotKey(n)); if (!raw) return null; return JSON.parse(raw); } catch (e) { return null; } }
function renderProfiles() {
  const el = $('pf-list'); el.replaceChildren();
  for (const n of [1, 2, 3]) {
    const d = profileSummary(n), card = document.createElement('div'); card.className = 'pf-card' + (n === SLOT ? ' on' : '');
    const beaten = d ? (d.beaten || []).length : 0, car = d && CARS[d.car || 'tuner'] ? CARS[d.car || 'tuner'].name : '';
    card.innerHTML = `<h3>${_L('Профиль')} ${n}${n === SLOT ? ' <small>· ' + _L('текущий') + '</small>' : ''}</h3>` + (d
      ? `<p><b>${beaten} / 10</b> ${_L('боссов побеждено')}</p><p>${_L('Машина')}: ${car}</p><p>${_L('Деньги')}: ${usd(d.cash || 0)} · ${_L('Долг')}: ${usd(d.debt ?? 300000)}</p>`
      : `<p class="pf-empty">${_L('Пусто — новая игра')}</p>`);
    const row = document.createElement('div'); row.className = 'pf-btns';
    const go = document.createElement('button'); go.className = 'btn'; go.textContent = d ? _L('Продолжить игру') : _L('Новая игра');
    go.onclick = () => { if (n === SLOT) return startCampaign(); try { localStorage.setItem('owd_slot', String(n)); sessionStorage.setItem('owd_after', 'campaign'); } catch (e) { } location.reload(); };
    row.appendChild(go);
    if (d) { const del = document.createElement('button'); del.className = 'btn alt'; del.textContent = _L('Удалить');
      del.onclick = () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = _L('Точно удалить?'); return; } try { localStorage.removeItem(slotKey(n)); } catch (e) { } if (n === SLOT) { try { sessionStorage.setItem('owd_after', 'profiles'); } catch (e) { } location.reload(); } else renderProfiles(); };
      row.appendChild(del); }
    card.appendChild(row); el.appendChild(card);
  }
}
$('pf-back').onclick = () => show('s-title');
$('t-free').onclick = () => METRO?startRace('free'):travel('sunrise','free');
$('t-garage').onclick = openGarage;
$('st-next').onclick = () => { if (storyI < storySeq.length - 1) { storyI++; renderStory(); } else storyDone(); };
$('st-skip').onclick = () => storyDone();
$('st-prev').onclick = () => { if (storyI > 0) { storyI--; renderStory(); } };
$('s-story').addEventListener('keydown', (event) => {
  if (!$('st-choice').hidden) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  event.stopPropagation();
  $(event.key === 'ArrowLeft' ? 'st-prev' : 'st-next').click();
});
function restartRace() { fastStart = true; if (BOSS) return startRace('boss', BOSS.rank); pendingQual = QUAL; pendingCup = !!CUP; startRace(raceMode, RT.id); }
$('r-retry').onclick = restartRace;
$('p-restart').onclick = () => { state = 'race'; restartRace(); };
// "repeat the last race" on the title screen
function rememberRace() { try { if (raceMode === 'free' || CUP) return; localStorage.setItem('owd_last', JSON.stringify({ boss: BOSS ? BOSS.rank : 0, type: RT.id, d: DIST_ID, q: QUAL ? QUAL.rank * 10 + QUAL.i : 0 })); } catch (e) { } }
function lastRace() { try { return JSON.parse(localStorage.getItem('owd_last') || 'null'); } catch (e) { return null; } }
function showLastRace() { const l = lastRace(), b = $('t-last'); if (!b) return; const ok = l && (l.boss ? BOSSES[l.boss] : RACE_TYPES[l.type]); b.hidden = !ok; if (ok) b.title = b.querySelector('span').textContent = _L('Повторить: ') + (l.boss ? '#' + l.boss + ' ' + BOSSES[l.boss].name : RACE_TYPES[l.type].name + ' · ' + DISTRICTS[l.d].name); }
$('t-last').onclick = () => { const l = lastRace(); if (!l) return; initAudio();
  if (l.boss) { const b = BOSSES[l.boss]; if (b.district !== DIST_ID) return travel(b.district, 'list', l.boss); return startBoss(l.boss); }
  if (l.q) return startQual(Math.floor(l.q / 10), l.q % 10);
  if (l.d !== DIST_ID) return travel(l.d, 'quick', l.type); startRace('quick', l.type); };
showLastRace();
// ghost of your best run in time attack and drift contests
const GH = { rec: [], t: 0, play: null, mesh: null };
const ghostKey = () => ('owd_ghost_'+(DIST.region&&!METRO?'':'v4_')) + DIST_ID + '_' + RT.id;
// a run recorded on an older layout of this track would drive through houses: drop it
function ghostRead() { const g = JSON.parse(localStorage.getItem(ghostKey()) || 'null'); return g?.s?.some((p, i) => i % 15 === 0 && roadsDist(p[0], p[1]) > HW + 25) ? null : g; }
function ghostStart() {
  GH.rec = []; GH.t = 0; GH.play = null; if (GH.mesh) { scene.remove(GH.mesh); GH.mesh = null; }
  if (raceMode !== 'quick' || !(RT.metric === 'time' || RT.id === 'drift')) return;
  try { GH.play = ghostRead(); } catch (e) { GH.play = null; }
  if (!GH.play || !player.car.g) return;
  GH.mesh = player.car.g.clone(true); const gm = new THREE.MeshBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.32, depthWrite: false });
  GH.mesh.traverse((o) => { if (o.isMesh) { o.material = gm; o.castShadow = false; } if (o.name === 'owd-kit') o.visible = false; }); GH.mesh.visible = false; scene.add(GH.mesh);
}
function ghostTick(dt) {
  if (raceMode !== 'quick' || !(RT.metric === 'time' || RT.id === 'drift')) return;
  GH.t += dt; if (GH.t >= 0.1) { GH.t = 0; GH.rec.push([+player.x.toFixed(2), +player.z.toFixed(2), +player.h.toFixed(3)]); }
  if (GH.mesh && GH.play) { const f = raceTime / 0.1, i = Math.floor(f), a = GH.play.s[i], b = GH.play.s[i + 1];
    if (a && b) { const k = f - i; GH.mesh.visible = true; GH.mesh.position.set(a[0] + (b[0] - a[0]) * k, player.car.g.position.y, a[1] + (b[1] - a[1]) * k); GH.mesh.rotation.y = a[2] + (b[2] - a[2]) * k; } else GH.mesh.visible = false; }
}
function ghostSave(score, better) { try { if (!GH.rec.length) return; const old = ghostRead(); if (!old || better(score, old.score)) localStorage.setItem(ghostKey(), JSON.stringify({ score, s: GH.rec })); } catch (e) { } }
// next corner: arrow at the top of the screen

function turnHint(){
 const el=$('turnhint');let on=false;
 if(OPT.nav===2||RT.drag||raceMode==='free'){el.hidden=true;return}
 const i=player.idx,h=headingAt(i);
 for(let m=18;m<=165;m+=6){
   const delta=headingAt(i+m/SEG)-h,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
   if(Math.abs(turn)<.39)continue;
   const d=headingAt(i+(m+38)/SEG)-h,sharp=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>.99;
   el.textContent=(turn>0?'↰':'↱')+' '+Math.round(m/5)*5+_L(' м');
   on=true;if(el.dataset.sharp!==(sharp?'1':''))el.dataset.sharp=sharp?'1':'';break
 }
 if(el.hidden===on)el.hidden=!on;
}
function drawGuide(rear){
 const el=$('road-guide'),free=raceMode==='free';
 el.hidden=state!=='race'||rear||OPT.nav!==0||RT.drag||free&&route.length<2;
 if(el.hidden)return;
 const w=Math.round(innerWidth/2),h=Math.round(innerHeight/2),c=el.getContext('2d');
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 c.clearRect(0,0,w,h);camera.updateMatrixWorld();
 const markers=[];
 if(free){
  let a=player,toGo=11;
  for(const b of route){
   const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   if(len<.1)continue;
   while(toGo<len&&markers.length<6){markers.push([a.x+dx*toGo/len,a.z+dz*toGo/len,Math.atan2(dx,dz)]);toGo+=11}
   if(markers.length>=6)break;
   toGo-=len;a=b
  }
 }else for(let i=0;i<6;i++){
   const t=player.idx+(11+i*12)/SEG,p=trackPoint(t,0);
   markers.push([p.x,p.z,headingAt(t)])
 }
 for(const [x,z,hg] of markers){
   const fx=Math.sin(hg),fz=Math.cos(hg);c.beginPath();let ok=true;
   for(const [side,along] of [[-1.8,-1],[0,1.4],[1.8,-1],[1.8,-2.3],[0,.1],[-1.8,-2.3]]){
     const px=x+fx*along+fz*side,pz=z+fz*along-fx*side;
     const q=new THREE.Vector3(px,roadAltitude(px)+.15,pz).project(camera);
     if(q.z<=0||q.z>=1){ok=false;break}
     c.lineTo((q.x+1)*w/2,(1-q.y)*h/2)
   }
   if(ok){c.closePath();c.fillStyle=$('turnhint').dataset.sharp==='1'&&!$('turnhint').hidden?'#ff842bbd':'#50eefba6';c.fill()}
 }
}
let clockT=0;
function updateInstruments(){
 const free=raceMode==='free',bar=$('run-track'),clock=$('race-clock'),drift=$('drift-read'),cue=$('shift-cue');
 bestSpeed=Math.max(bestSpeed,Math.abs(player.speed));
 clock.hidden=free;{const t=performance.now();if(t-clockT>48||raceTime<.1){clockT=t;clock.textContent=fmt(raceTime);}}
 bar.hidden=free||RT.id==='outrun'||RT.metric==='escape';
 if(!bar.hidden){
   const full=RT.pointToPoint?SPRINT_FINISH:N*LAPS;
   const progress=(who,t)=>clamp((progressOf(who.lap,t)-N)/Math.max(1,full),0,1);
   const us=RT.drag?DG.dist/DRAG_M:progress(player,player.idx);
   const other=field.filter(r=>!r.out).map(r=>progress(r,r.t));
   const rivalP=RT.drag?DR.dist/DRAG_M:Math.max(0,...other);
   bar.firstElementChild.style.transform='scaleX('+clamp(us,0,1).toFixed(3)+')';
   bar.lastElementChild.hidden=!other.length&&!RT.drag;
   bar.lastElementChild.style.left=(clamp(rivalP,0,1)*100).toFixed(1)+'%'
 }
 drift.hidden=!(driftRun>0);
 if(!drift.hidden){
   drift.dataset.clean=String(control.angle>=18&&control.angle<=34);
   drift.textContent='DRIFT   '+Math.round(driftRun)+'   ×'+Number(control.chain.toFixed(2))+'    /    '+Math.round(control.angle)+'°   '+control.duration.toFixed(1)+'s'
 }
 cue.hidden=!RT.drag||DG.gear>=GEAR_TOP.length;
 if(!cue.hidden){
   const hot=DG.ov().hot,waiting=state==='count'||!DG.launched;
   cue.dataset.hot=String(!waiting&&hot);
   cue.textContent=waiting?(state==='count'?('● '.repeat(clamp(4-Math.ceil(countT-.6),1,3))+dual('ЖДИ','WAIT')):dual('ГАЗ!','GAS!')):
    (hot?dual('СЕЙЧАС','SHIFT NOW'):dual('ПЕРЕДАЧА','SHIFT'))+'   '+(isTouch?'▲':keyOf('shift').replace('Key',''))+'   /   '+DG.gear+' → '+(DG.gear+1)
 }
}
let gridStart=0;
function resetDrivingInputs(){
 PZ.clear();setTouchNitro(false);WHEEL.on=false;WHEEL.rot=0;touchSteer=0;padSteer=0;cruise=0;
 for(const k of Object.keys(keys))keys[k]=false;
 for(const b of document.querySelectorAll('#touch .on'))b.classList.remove('on');
 carSnd?.horn(false)
}
addEventListener('blur',resetDrivingInputs);
function endGrid(){
 gridTime=0;$('grid-shot').hidden=true;$('hud').classList.remove('pre-roll');$('touch').hidden=!isTouch;camH=null
}
function beginGrid(){
 if(!OPT.intro||fastStart||raceMode==='free')return;
 gridTime=4.2;gridStart=performance.now();$('grid-shot').hidden=false;$('hud').classList.add('pre-roll');$('touch').hidden=true;
 $('grid-name').textContent=CUP?cupById(CUP.id).name+' · '+(CUP.i+1)+' / '+cupById(CUP.id).races.length:BOSS?'#'+BOSS.rank+' / '+BOSS.name:(RT.name||DISTRICTS[DIST_ID].name);
 $('grid-skip').textContent=dual('Пропустить','Skip')+(isTouch?'  ›':'  ↵');$('grid-skip').onclick=endGrid
}
function driverSummary(){
 bestSpeed=Math.max(bestSpeed,Math.abs(player.speed),RT.drag&&DG.trap?DG.trap:0);
 const paid=debtBefore-SAVE.debt;
 const panel=$('driver-stats');panel.hidden=raceMode==='free';$('s-result').classList.remove('photo');
 if(panel.hidden)return;
 const won=$('r-panel').dataset.outcome==='win';
 const relaid=['salt','breakwater','drydock','depot','canal','mesa','neon','market','marina','cypress','ridge','highway'].some((s)=>DIST_ID.includes(s)); // new layouts keep their own records
 const k=[relaid?DIST_ID+'~2':DIST_ID,BOSS?.rank||RT.id||raceMode,LAPS,PCAR].join('/');
 const pb=SAVE.bestRuns??={};
 const lines=[dual('Макс. ','Top ')+Math.round(bestSpeed*(OPT.mph?2.236936:3.6))+' '+units()];
 if(RT.id==='drift')lines.push('DRIFT '+Math.max(bestDrift,Math.round(driftRun)));
 else if(won&&raceTime>0&&RT.id!=='outrun'&&!RT.solo){
  if(!pb[k]||raceTime<pb[k]){personalTime=pb[k]||0;pb[k]=raceTime;saveGame();lines.push((personalTime?dual('Рекорд −','PB −')+(personalTime-raceTime).toFixed(2)+'s':dual('Рекорд ','PB ')+fmt(raceTime)))}
  else lines.push(dual('Рекорд ','PB ')+fmt(pb[k]))
 }
 if(paid>0&&BOSS)lines.push(dual('Приборы ','Cluster ')+'#'+BOSS.rank+'  ✓');
 panel.textContent=lines.join('   /   ');
 finishCut=OPT.motion>0?.8:0;$('s-result').classList.toggle('photo',finishCut>0);
}
// daily goals: three per day, $1000 each
const DAILY_POOL = [['drift', 6000, _L('Набери 6000 очков дрифта')], ['near', 15, _L('Сделай 15 обгонов впритирку')], ['wins', 2, _L('Выиграй 2 заезда')], ['escape', 1, _L('Уйди от погони')], ['km', 10, _L('Проедь 10 км')], ['stars', 3, _L('Собери 3 звезды в испытаниях')]];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function daily() {
  if (!SAVE.daily || SAVE.daily.day !== today()) { let h = 0; for (const c of today()) h = (h * 31 + c.charCodeAt(0)) >>> 0; const pool = DAILY_POOL.map((g, i) => [g, (h >> i) % 7]).sort((x, y) => x[1] - y[1]).slice(0, 3).map(([g]) => ({ k: g[0], n: g[1], p: 0, done: false }));
    SAVE.daily = { day: today(), g: pool }; }
  return SAVE.daily;
}
let kmAcc = 0;
function dailyAdd(k, v) {
  (SAVE.stat ||= {})[k] = (SAVE.stat[k] || 0) + v; saveGame();
  const D = daily(); let changed = false;
  for (const g of D.g) if (g.k === k && !g.done) { g.p = Math.min(g.n, g.p + v); changed = true; if (g.p >= g.n) { g.done = true; SAVE.cash += 1000; pop(_L('ЦЕЛЬ ДНЯ ВЫПОЛНЕНА +$1000'), 'lap'); } }
  if (changed) saveGame();
}
function renderDaily(id) {
  const el = $(id); if (!el) return; const D = daily();
  el.innerHTML = '<h4>' + _L('Цели дня') + ' <span>+$1000</span></h4>' + D.g.map((g) => { const def = DAILY_POOL.find((x) => x[0] === g.k); return `<div class="dg${g.done ? ' done' : ''}"><span>${def[2]}</span><b>${g.done ? '✓' : (g.k === 'km' ? g.p.toFixed(1) : Math.floor(g.p)) + ' / ' + g.n}</b><i style="--p:${g.p / g.n}"></i></div>`; }).join('');
}
const TROPHY = [[9, 0xb04ef0], [8, 0xe8e4da], [7, 0xe0b020], [6, 0xbfe8ff], [5, 0x1fd17a], [4, 0x0b1a3a], [3, 0x8a6a3a], [2, 0xff2d95], [1, 0xb0101a]];
const PAINT_NAMES = new Map(PAINTS.map(([name, color]) => [color, name]));
const TRIM_PALETTE = PAINTS.map(([, color]) => color);
const RIMS = [null, 0xd9a520, 0xe8e8e8, 0x111111, 0xd81d2a, 0x37f3ff];
const UPS = [['engine', _L('Двигатель'), _L('Макс. скорость +14 км/ч и разгон +12% за уровень')], ['nitro', _L('Нитро'), _L('Баллон на 15% дольше и +11 км/ч на нитро')], ['tires', _L('Шины и подвеска'), _L('Руль +8%, дрифт теряет меньше скорости')]];
const PRICES = [1500, 3000, 5000];
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function renderVinyls() {
  const grid = $('g-vinyl-grid');
  if (!grid.children.length) {
    for (const vinyl of [null, { id: 'factory', name: _L('Заводская ливрея'), colors: ['#888', '#444'] }, ...VINYLS]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'vinyl-card';
      button.dataset.vinyl = vinyl?.id || '';
      const name = document.createElement('span');
      name.textContent = vinyl?.name || _L('Без винила');
      button.append(vinyl && vinyl.id === 'factory' ? Object.assign(document.createElement('canvas'), { width: 512, height: 128 }) : vinylPreview(vinyl), name);
      if (vinyl?.boss) { const tag = document.createElement('small'); tag.className = 'vtag'; button.append(tag); }
      button.onclick = () => {
        if (vinyl?.boss) { const own = (SAVE.vinylOwn ||= []); if (!own.includes(vinyl.id)) { if (!SAVE.beaten.includes(vinyl.boss) || SAVE.cash < vinyl.price) return; SAVE.cash -= vinyl.price; own.push(vinyl.id); $('g-cash').textContent = usd(SAVE.cash); } }
        const saved = (SAVE.vinyls ||= {});
        if (vinyl) saved[PCAR] = vinyl.id;
        else delete saved[PCAR];
        saveGame();
        applyVinyl();
        renderVinyls();
      };
      grid.append(button);
    }
  }
  const active = SAVE.vinyls?.[PCAR] === 'factory' ? 'factory' : curVinyl()?.id || '';
  for (const button of grid.children) {
    button.setAttribute('aria-pressed', String(button.dataset.vinyl === active));
    const v = VINYLS.find((x) => x.id === button.dataset.vinyl), tag = button.querySelector('.vtag');
    if (v && v.boss && tag) { const own = (SAVE.vinylOwn || []).includes(v.id), open = SAVE.beaten.includes(v.boss);
      tag.textContent = own ? '' : open ? usd(v.price) : '🔒 ' + _L('Победи босса #') + v.boss; button.disabled = !own && (!open || SAVE.cash < v.price); button.classList.toggle('locked', !own && !open); }
  }
}


// garage → body kit tab: one row per slot, parts are bought once per car
const KIT_SLOTS = [['wheels', _L('Диски')], ['spoiler', _L('Спойлер')], ['hood', _L('Капот')], ['front', _L('Передний бампер')], ['skirts', _L('Пороги')], ['rear', _L('Задний бампер')]];
function renderKit() {
  const el = $('g-kit'); if (!el) return; el.innerHTML = '';
  if (!player.car.kitM) { el.innerHTML = '<p class="gnote">' + _L('Обвес доступен для машин из автосалона и Чёрного списка.') + '</p>'; return; }
  if (!KIT_CARS.has(PCAR)) { el.innerHTML = '<p class="gnote">' + _L('На эту машину обвес не ставится: детали на её кузове сидят неаккуратно. Покраска, винилы и тюнинг двигателя доступны.') + '</p>'; return; }
  const cfg = kitCfg(), saved = kitSaved(), own = ((SAVE.kitOwn ||= {})[PCAR] ||= []);
  const set = (k, v) => { KIT_PREVIEW = null; (SAVE.kit ||= {})[PCAR] = Object.assign(kitSaved(), { [k]: v }); saveGame(); applyKit(); renderKit(); };
  if (KIT_PREVIEW) {
    const pv = KIT_PREVIEW, name = KIT[pv.slot].find((x) => x[0] === pv.id)[1], bar = document.createElement('div'); bar.className = 'kit-confirm';
    bar.innerHTML = `<p>${_L('Примерка')}: <b>${_L(name)}</b> — ${usd(pv.price)}</p>`;
    const buy = document.createElement('button'); buy.className = 'btn'; buy.textContent = _L('Купить') + ' ' + usd(pv.price); buy.disabled = SAVE.cash < pv.price;
    buy.onclick = () => { if (SAVE.cash < pv.price) return; SAVE.cash -= pv.price; own.push(pv.slot + ':' + pv.id); $('g-cash').textContent = usd(SAVE.cash); set(pv.slot, pv.id); };
    const cancel = document.createElement('button'); cancel.className = 'btn alt'; cancel.textContent = _L('Отмена'); cancel.onclick = () => { KIT_PREVIEW = null; applyKit(); renderKit(); };
    if (SAVE.cash < pv.price) bar.innerHTML += `<p class="gnote">${_L('Не хватает денег.')}</p>`;
    const r = document.createElement('div'); r.className = 'pf-btns'; r.append(buy, cancel); bar.appendChild(r); el.appendChild(bar);
  }
  for (const [slot, title] of KIT_SLOTS) {
    const row = document.createElement('div'); row.className = 'kit-row'; row.innerHTML = '<h3>' + title + '</h3>';
    const opts = document.createElement('div'); opts.className = 'kit-opts';
    for (const [id, name, price] of KIT[slot]) {
      if (slot === 'spoiler' && KIT_SKIP[PCAR]?.includes(id)) continue;
      const key = slot + ':' + id, has = !price || own.includes(key), fitted = saved[slot] === id, trying = KIT_PREVIEW && KIT_PREVIEW.slot === slot && KIT_PREVIEW.id === id, b = document.createElement('button');
      b.className = 'kit-opt' + (fitted ? ' on' : '') + (trying ? ' try' : ''); b.setAttribute('aria-pressed', String(fitted));
      b.innerHTML = '<b>' + _L(name) + '</b><small>' + (trying ? _L('примерка') : fitted ? _L('установлено') : has ? _L('куплено') : usd(price)) + '</small>';
      // owned parts go on straight away; new ones are tried on first and bought from the confirm bar
      b.onclick = () => { if (fitted && !KIT_PREVIEW) return; if (has) return set(slot, id); KIT_PREVIEW = { slot, id, price }; applyKit(); renderKit(); };
      opts.appendChild(b);
    }
    row.appendChild(opts);
    if (slot === 'wheels' && cfg.wheels !== 'stock') {
      const sw = document.createElement('div'); sw.className = 'sw';
      for (const c of RIM_COLORS) { const b = document.createElement('button'); b.className = 'swatch' + (cfg.rim === c ? ' on' : ''); b.style.background = hex(c); b.title = _L('Цвет дисков'); b.setAttribute('aria-label', b.title + ' ' + hex(c)); b.onclick = () => set('rim', c); sw.appendChild(b); }
      const h = document.createElement('h4'); h.textContent = _L('Цвет дисков'); row.append(h, sw);
    }
    el.appendChild(row);
  }
  { // presets: save the fitted kit, load it back later (only parts you own go on)
    const row = document.createElement('div'); row.className = 'kit-row'; row.innerHTML = '<h3>' + _L('Пресеты') + '</h3>';
    const ps = ((SAVE.kitPresets ||= {})[PCAR] ||= []), box = document.createElement('div'); box.className = 'kit-opts';
    for (let i = 0; i < 3; i++) {
      const cell = document.createElement('div'); cell.className = 'kit-preset'; cell.innerHTML = `<b>${['A', 'B', 'C'][i]}</b>`;
      const ld = document.createElement('button'); ld.className = 'kit-opt'; ld.textContent = _L('Загрузить'); ld.disabled = !ps[i];
      ld.onclick = () => { const own2 = (SAVE.kitOwn[PCAR] ||= []), cfgp = { ...ps[i] }; for (const [sl] of KIT_SLOTS) { const it = KIT[sl].find((x) => x[0] === cfgp[sl]); if (it && it[2] && !own2.includes(sl + ':' + it[0])) cfgp[sl] = kitSaved()[sl]; } KIT_PREVIEW = null; (SAVE.kit ||= {})[PCAR] = Object.assign(kitSaved(), cfgp); saveGame(); applyKit(); renderKit(); };
      const sv = document.createElement('button'); sv.className = 'kit-opt'; sv.textContent = _L('Сохранить'); sv.onclick = () => { ps[i] = kitSaved(); saveGame(); renderKit(); };
      cell.append(ld, sv); box.appendChild(cell);
    }
    row.appendChild(box); el.appendChild(row); }
  { const row = document.createElement('div'); row.className = 'kit-row'; row.innerHTML = '<h3>' + _L('Цвет обвеса') + '</h3>'; const sw = document.createElement('div'); sw.className = 'sw';
    for (const [id, name, c] of KIT_COLORS) { const b = document.createElement('button'); b.className = 'swatch' + (cfg.color === id ? ' on' : ''); b.title = _L(name); b.setAttribute('aria-label', b.title);
      if (id === 'carbon') b.classList.add('carbon'); else if (id === 'body') { b.textContent = 'BODY'; b.classList.add('std'); } else b.style.background = hex(c);
      b.onclick = () => set('color', id); sw.appendChild(b); }
    row.appendChild(sw); el.appendChild(row); }
}
// dealer cars: try a car on the garage floor before buying it
let CAR_PREVIEW = null, CAR_IDX = -1, CAR_CONFIRM = null, CAR_FLIP = null;
function previewCar(id) {
  endCarPreview(); if (!loadCarModel) return;
  const obj = { car: makeCar({ ...STY.player, type: 'sport', custom: true }) }; CAR_PREVIEW = { id, obj };
  obj.car.g.visible = false; garageScene.add(obj.car.g); obj.car.g.position.copy(player.car.g.position); obj.car.g.rotation.copy(player.car.g.rotation);
  player.car.g.visible = false; renderGarage();
  loadCarModel(id).then((model) => { if (CAR_PREVIEW?.obj !== obj) return; applyBaked(obj, model.clone(true), {}); obj.car.g.visible = true; }).catch(() => { endCarPreview(); renderGarage(); });
}
function endCarPreview() { if (!CAR_PREVIEW) return; garageScene.remove(CAR_PREVIEW.obj.car.g); CAR_PREVIEW = null; player.car.g.visible = true; }
function renderGarage() {
  renderVinyls(); renderKit();
  $('g-cash').textContent = usd(SAVE.cash);
  const sw = (id, list, key) => {
    const el = $(id); el.innerHTML = '';
    list.forEach((c) => {
      const b = document.createElement('button'); b.className = 'swatch' + (SAVE.paint[key] === c ? ' on' : ''); b.title = c === null ? _L('Стандарт') : PAINT_NAMES.get(c) ?? hex(c);
      b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(SAVE.paint[key] === c));
      if (c === null) { b.textContent = 'STD'; b.classList.add('std'); } else b.style.background = hex(c);
      b.onclick = () => { SAVE.paint[key] = c; saveGame(); applyPaint(); renderGarage(); };
      el.appendChild(b);
    });
  };
  const factoryOnly = player.car.baked && (PCAR === 'senator' || PCAR === 'jackal');
  $('g-body-paint').hidden = factoryOnly;
  $('g-factory-paint').hidden = !factoryOnly;
  { const el = $('sw-p1'), cur = curP1(); el.innerHTML = '';
    [null, ...TRIM_PALETTE].forEach((c) => {
      const on = c === null ? p1Str() === 0 : p1Str() === 1 && cur === c, b = document.createElement('button'); b.className = 'swatch' + (on ? ' on' : '');
      b.title = c === null ? _L('Заводской цвет') : PAINT_NAMES.get(c); b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on));
      if (c === null) { b.textContent = 'STD'; b.classList.add('std'); } else b.style.background = hex(c);
      b.onclick = () => setP1(c); el.appendChild(b);
    }); }
  sw('sw-p2', TRIM_PALETTE, 'p2'); sw('sw-rim', RIMS, 'rim');
  { const el = $('sw-tr'); el.innerHTML = '';
    TROPHY.forEach(([rank, c]) => { const got = SAVE.beaten.includes(rank), b = document.createElement('button'); b.className = 'swatch' + (p1Str() && curP1() === c ? ' on' : '') + (got ? '' : ' lock');
      b.style.background = got ? hex(c) : '#1b1b1b'; b.title = got ? _L('Трофей #') + rank + ' ' + BOSSES[rank].name : _L('Победи #') + rank + ' ' + BOSSES[rank].name; b.setAttribute('aria-label', b.title); b.disabled = !got;
      if (!got) b.textContent = '#' + rank; b.onclick = () => setP1(c); el.appendChild(b); });
    CUPS.forEach((c) => { const got = SAVE.cups?.[c.id] === 1, b = document.createElement('button'); b.className = 'swatch' + (p1Str() && curP1() === c.paint ? ' on' : '') + (got ? '' : ' lock cup-lock');
      b.style.background = got ? hex(c.paint) : '#1b1b1b'; b.title = got ? c.paintName : _L('Выиграй: ') + c.name; b.setAttribute('aria-label', b.title); b.disabled = !got; b.onclick = () => setP1(c.paint); el.appendChild(b); }); }
  { // car select: one car at a time on the turntable, ‹ › to flip through, the action button under the name
    const el = $('g-cars'), ids = Object.keys(CARS); if (CAR_IDX < 0) CAR_IDX = Math.max(0, ids.indexOf(PCAR));
    const id = ids[CAR_IDX], c = CARS[id], open = carOpen(id), ready = !c.shop || shopReady(c), afford = !c.shop || SAVE.cash >= c.shop.price;
    let status, act = null;
    if (id === PCAR) status = _L('Твоя машина');
    else if (open) { status = c.shop ? _L('Куплена') : _L('Доступна'); act = [_L('Выбрать'), () => { SAVE.car = id; saveGame(); try { sessionStorage.setItem('owd_after', 'garage'); } catch (e) { } location.reload(); }]; }
    else if (c.shop && ready) { status = usd(c.shop.price) + (afford ? '' : ' · ' + _L('не хватает ') + usd(c.shop.price - SAVE.cash));
      act = [_L('Купить за ') + usd(c.shop.price), () => { if (!CAR_CONFIRM) { CAR_CONFIRM = id; renderGarage(); return; } if (SAVE.cash < c.shop.price) return; SAVE.cash -= c.shop.price; (SAVE.owned ||= []).push(id); SAVE.car = id; saveGame(); try { sessionStorage.setItem('owd_bought','1');sessionStorage.setItem('owd_after', 'garage'); } catch (e) { } location.reload(); }, !afford]; }
    else status = '🔒 ' + (c.shop ? _L('В продаже после победы над #') + c.shop.req + ' ' + BOSSES[c.shop.req].name : _L('Розовый лист: победи #') + c.need + ' ' + BOSSES[c.need].name);
    el.innerHTML = `<div class="carsel"><button class="cs-arrow" id="cs-prev" aria-label="${_L('Предыдущая машина')}">‹</button>
      <div class="cs-mid"><small class="cs-tier">${c.shop ? _L('Автосалон') : _L('Чёрный список')} · ${CAR_IDX + 1} / ${ids.length}</small><b class="cs-name">${c.name}</b><small class="cs-note">${chassis[id].drive} · ${chassis[id].mass} ${_L('кг')} · ${chassis[id].hp} ${_L('л. с.')}</small><small class="cs-note">${c.note}</small><span class="cs-status${open || id === PCAR ? ' ok' : ''}">${status}</span></div>
      <button class="cs-arrow" id="cs-next" aria-label="${_L('Следующая машина')}">›</button></div><div class="cs-dots">${ids.map((x, i) => `<i class="${i === CAR_IDX ? 'on' : ''}${x === PCAR ? ' mine' : ''}${carOpen(x) ? ' open' : ''}"></i>`).join('')}</div>`;
    if (act) { const row = document.createElement('div'); row.className = 'pf-btns cs-act'; const bt = document.createElement('button'); bt.className = 'btn'; bt.disabled = !!act[2];
      bt.textContent = CAR_CONFIRM === id ? _L('Подтвердить покупку: ') + usd(c.shop.price) : act[0]; bt.onclick = act[1]; row.appendChild(bt);
      if (CAR_CONFIRM === id) { const no = document.createElement('button'); no.className = 'btn alt'; no.textContent = _L('Отмена'); no.onclick = () => { CAR_CONFIRM = null; renderGarage(); }; row.appendChild(no); }
      el.appendChild(row); }
    const rev=document.createElement('button');
    rev.id='engine-preview';rev.className='btn alt sm';rev.textContent=LANG==='en'?'▶ Rev engine':'▶ Послушать мотор';
    rev.onclick=()=>{unlockAudio();studio?.dim(1.8);studio?.cue('rev',id);rev.disabled=true;setTimeout(()=>{rev.disabled=false},1300)};
    el.append(rev);
    const go = (d) => { CAR_IDX = (CAR_IDX + d + ids.length) % ids.length; CAR_CONFIRM = null; const nid = ids[CAR_IDX];studio?.cue('launch',nid); if (nid === PCAR) { endCarPreview(); renderGarage(); } else previewCar(nid); };
    $('cs-prev').onclick = () => go(-1); $('cs-next').onclick = () => go(1); CAR_FLIP = go;
  }
  { const h = SAVE.heat || 0, cost = 1000 * h, b = $('g-heat'); b.hidden = !h; b.textContent = _L('Сменить номера: розыск ') + '★'.repeat(h) + ' → 0 · ' + usd(cost); b.disabled = SAVE.cash < cost;
    b.onclick = () => { if (SAVE.cash < cost) return; SAVE.cash -= cost; SAVE.heat = 0; saveGame(); renderGarage(); }; }
  const bk = !!player.car.baked; for (const id of ['sw-p2', 'sw-rim']) { $(id).hidden = bk; $(id).previousElementSibling.hidden = bk; }
  const U = carU(), bars = [[_L('Скорость'), (62 + 4 * U.engine) / 80], [_L('Разгон'), chassisNow.torque*(1 + .12 * U.engine+.04*part('turbo')) / 1.7], [_L('Нитро'), (1 + 0.18 * U.nitro) / 1.7], [_L('Управление'), chassisNow.agility*(1 + .08 * U.tires) / 1.45]].map(([n, v]) => [n, clamp(v, 0.05, 1)]);
  $('g-stats').innerHTML = bars.map(([n, v]) => `<div class="stat"><span>${n}</span><i><b style="width:${Math.round(v * 100)}%"></b></i></div>`).join('');
  const t = $('g-tune'); t.innerHTML = '';
  const setup=document.createElement('div');setup.className='night-setup';
  const caption=document.createElement('small');caption.textContent=CARS[PCAR].name+' / '+chassisNow.drive;
  t.append(caption,setup);
  for(const [key,label] of [['street',_L('Улица')],['grip',_L('Сцепление')],['slide',_L('Скольжение')]]){
    const btn=document.createElement('button');btn.textContent=label;btn.className='btn sm'+(setupNow()===key?'':' alt');
    btn.setAttribute('aria-pressed',String(setupNow()===key));
    btn.onclick=()=>{(SAVE.setups||={})[PCAR]=key;saveGame();renderGarage();};setup.append(btn);
  }
  const individual = (SAVE.parts ||= {})[PCAR] ||= {};
  [...UPS,['turbo',_L('Турбонаддув'),_L('Разгон +4%')],['brakes',_L('Тормоза'),_L('Тормозное усилие +7%')]].forEach(([key, name, desc]) => {
    const bag=key==='turbo'||key==='brakes'?individual:SAVE.up;
    const lv = bag[key]||0, row = document.createElement('div'); row.className = 'up';
    const info = document.createElement('div'); info.className = 'upinfo';
    const h = document.createElement('b'); h.textContent = name; const pips = document.createElement('span'); pips.className = 'pips'; pips.textContent = '■'.repeat(lv) + '□'.repeat(3 - lv);
    const d = document.createElement('small'); d.textContent = desc+(bag===individual?' · '+CARS[PCAR].name:''); info.append(h, pips, d);
    const btn = document.createElement('button'); btn.className = 'btn sm';
    if (lv >= 3) { btn.textContent = 'MAX'; btn.disabled = true; }
    else { const price = PRICES.at(lv); btn.textContent = usd(price); btn.disabled = SAVE.cash < price; btn.onclick = () => { if (SAVE.cash < price) return; SAVE.cash -= price; bag[key] = lv + 1;studio?.cue('install'); saveGame(); renderGarage(); }; }
    row.append(info, btn); t.appendChild(row);
  });
}
function openGarage() {
  state = 'garage';menuAng=player.h+.86; orbitPaused=false; CAR_IDX = -1; CAR_CONFIRM = null;
  garageScene.environment = scene.environment;
  garageFloor.position.set(player.x, -0.03, player.z);
  renderGarage();
  show('s-garage');
}
document.querySelectorAll('[data-gtab]').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('[data-gtab]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  for (const tab of ['cars', 'paint', 'vinyl', 'kit', 'tune']) $('g-' + tab).hidden = b.dataset.gtab !== tab;
}));
$('bl-garage').onclick = openGarage;
$('bl-free').onclick = $('t-free').onclick;
$('r-garage').onclick = () => { if(BOSS?.rank===1&&$('r-panel').dataset.outcome==='win')return finale(); resetRace(); openGarage(); };
$('g-done').onclick = $('t-free').onclick;
$('g-list').onclick = () => { state = 'menu'; renderList(); show('s-list'); };
$('p-resume').onclick = togglePause;
function showWeatherSetting() {
  const label = _L(weather.label);
  $('p-weather').textContent = weather.mode === 'auto'
    ? _L('Погода: ') + _L('Авто') + ' · ' + label
    : _L('Погода: ') + label;
}
$('p-weather').onclick = () => { weather.cycle(); showWeatherSetting(); };
showWeatherSetting();
let settingsFrom = 's-pause', settingsPane = 'drive';
$('p-settings').onclick = () => { settingsFrom = 's-pause'; openSettings(); };
$('t-settings').onclick = () => { settingsFrom = 's-title'; openSettings(); };
$('o-back').onclick = () => show(settingsFrom);
function settingsTab(id) { settingsPane = id; for (const b of $('o-tabs').children) { const on = b.dataset.pane === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $('o-' + b.dataset.pane).hidden = !on; } }
for (const b of $('o-tabs').children) b.onclick = () => settingsTab(b.dataset.pane);
$('o-tabs').onkeydown = (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const all = [...$('o-tabs').children], i = all.findIndex((b) => b.dataset.pane === settingsPane); const n = all[(i + d + all.length) % all.length]; settingsTab(n.dataset.pane); n.focus(); };
let BIND = null, PADBIND = null;
const BIND_ACTIONS = [['up', _L('Газ')], ['down', _L('Тормоз / назад')], ['left', _L('Влево')], ['right', _L('Вправо')], ['drift', _L('Ручник')], ['nitro', _L('Нитро')], ['shift', _L('Передача (драг)')], ['rear', _L('Взгляд назад')], ['horn', _L('Сигнал')], ['view', _L('Камера')]];
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '↑', '↓', '←', '→'];
const keyName = (c) => c.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'L-Shift').replace('ShiftRight', 'R-Shift').replace('ControlLeft', 'L-Ctrl').replace('Space', _L('Пробел'));
function renderBinds() {
  const el = $('o-binds'); if (!el) return; el.innerHTML = '';
  for (const [a, name] of BIND_ACTIONS) {
    const row = document.createElement('div'); row.className = 'bind'; row.innerHTML = `<span>${name}</span>`;
    const k = document.createElement('button'); k.className = 'kbtn' + (BIND === a ? ' wait' : ''); k.textContent = BIND === a ? _L('нажми клавишу…') : keyName(keyOf(a)); k.onclick = () => { BIND = a; PADBIND = null; renderBinds(); };
    row.appendChild(k);
    if (a in PAD_DEF) { const g = document.createElement('button'); g.className = 'kbtn' + (PADBIND === a ? ' wait' : ''); g.textContent = PADBIND === a ? _L('нажми кнопку…') : '🎮 ' + (PAD_NAMES[padOf(a)] || padOf(a)); g.onclick = () => { PADBIND = a; BIND = null; renderBinds(); }; row.appendChild(g); }
    el.appendChild(row);
  }
}
$('o-binds-reset').onclick = () => { OPT.keys = {}; OPT.pad = {}; BIND = PADBIND = null; buildKeymap(); saveOpt(); renderBinds(); };
function openSettings() {
  paintPrefs();
  BIND = PADBIND = null; renderBinds();showStation();
  const dl = [_L('Сложность: лёгкая'), _L('Сложность: обычная'), _L('Сложность: высокая')];
  $('o-diff').textContent = dl[OPT.diff ?? 1]; $('o-diff').onclick = () => { OPT.diff = ((OPT.diff ?? 1) + 1) % 3; saveOpt(); openSettings(); };
  const ml = [_L('Мини-карта: маленькая'), _L('Мини-карта: средняя'), _L('Мини-карта: большая')];
  $('o-mm').textContent = ml[OPT.mm ?? 1]; $('o-mm').onclick = () => { OPT.mm = ((OPT.mm ?? 1) + 1) % 3; saveOpt(); applyMinimapOpts(); openSettings(); };
  $('o-mmt').textContent = OPT.mmTrack ? _L('На мини-карте: только трасса') : _L('На мини-карте: всё'); $('o-mmt').onclick = () => { OPT.mmTrack = !OPT.mmTrack; saveOpt(); applyMinimapOpts(); openSettings(); };
  if ($('s-settings').hidden) show('s-settings');
  settingsTab(settingsPane); $('o-dz-row').hidden = isTouch; document.querySelector('.set-binds').hidden = isTouch;
  if ($('edit-controls')) $('edit-controls').hidden = settingsFrom === 's-title';
  for (const [id, key, fmt] of [['o-mma', 'mmA', (v) => Math.round(v * 100) + '%'], ['o-master', 'master', (v) => Math.round(v * 100) + '%'], ['o-sfx', 'sfx', (v) => Math.round(v * 100) + '%'], ['o-steer', 'steer', (v) => Math.round(v * 100) + '%'], ['o-tilt', 'tilt', (v) => Math.round(v * 100) + '%'], ['o-dz', 'dz', (v) => Math.round(v * 100) + '%']]) {
    const el = $(id), lab = $(id + '-v'); el.value = OPT[key]; lab.textContent = fmt(OPT[key]);
    el.oninput = () => { OPT[key] = +el.value; lab.textContent = fmt(OPT[key]); saveOpt(); if (key === 'mmA') applyMinimapOpts(); };
  }
  const vb = $('o-vib'); vb.textContent = _L('Вибрация: ') + (OPT.vib ? _L('вкл') : _L('выкл')); vb.hidden = !navigator.vibrate;
  vb.onclick = () => { OPT.vib = !OPT.vib; saveOpt(); openSettings(); if (OPT.vib) try { navigator.vibrate(60); } catch (e) { } };
  $('o-touch').hidden = !isTouch;
}
$('b-pause').onclick = () => togglePause();
$('bl-menu').onclick = () => { state = 'menu'; show('s-title'); };
$('p-menu').onclick = () => { state = 'menu'; showHud(false); $('wrong').hidden = true; show('s-title'); };
function toggleMute() {
  muted = !muted; applyVolume();
  $('b-mute').textContent = muted ? '🔇' : '🔊';
  $('p-mute').textContent = muted ? _L('Звук: выкл') : _L('Звук: вкл');
  if (fm) fm.setOn(radioEnabled && !muted);musicState();
}
$('b-mute').onclick = toggleMute;
$('p-mute').onclick = toggleMute;

// Each car keeps its own cluster. Units, pointer style and driving preferences follow the driver.
const clusterDialog=$('cockpit'),touchPanel=$('touch');
let editing=false,grabbing=null;
const units=()=>OPT.mph?'MPH':dual('км/ч','km/h');
$('cockpit-open').textContent=dual('Приборы','Cockpit');
$('cockpit-open').onclick=()=>{
 const carId=PCAR;
 $('cock-title').textContent=dual('Приборы','Cockpit')+' / '+CARS[carId].name;
 const profile=(SAVE.cockpits??={})[carId]??={};
 const redraw=()=>{
  const style=styleFor(carId,profile);
  instrument($('preview-gauge'),{...style,speed:49.5,gear:4,rpm:6.63,nitro:76,mph:OPT.mph,needle:OPT.needle});
  $('cock-types').replaceChildren(...layouts.map((name,i)=>{
    const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(style.type===i));
    b.onclick=()=>{profile.type=i;profile.badge=0;refresh()};return b
  }));
  $('cock-tint').replaceChildren(...colors.map((tint,i)=>{
    const b=document.createElement('button');b.style.setProperty('--paint',tint);b.setAttribute('aria-label',dual('Цвет ','Color ')+(i+1));b.setAttribute('aria-pressed',String(style.tint===tint));
    b.onclick=()=>{profile.color=i;profile.type=style.type;profile.badge=0;refresh()};return b
  }));
  const series=$('cock-series');series.replaceChildren(new Option(dual('Своя панель','Custom cluster'),'0'));
  for(let i=10;i;i--){
    const locked=!SAVE.beaten.includes(i);
    const option=new Option((locked?dual('Победи ','Beat '):'★ ')+'#'+i+' '+BOSSES[i].name,String(i));option.disabled=locked;series.append(option)
  }
  series.value=String(style.badge);
  series.onchange=()=>{profile.badge=+series.value;refresh()};
  $('cock-units').textContent=units();
  $('cock-needle').textContent=[dual('Стрелка','Needle'),dual('Луч','Beam'),dual('Метка','Marker')][OPT.needle];
  $('cock-reset').textContent=dual('Заводская панель','Factory cluster');
 };
 function refresh(){saveGame();redraw()}
 $('cock-reset').onclick=()=>{for(const k of Object.keys(profile))delete profile[k];refresh()};
 $('cock-units').onclick=()=>{OPT.mph=!OPT.mph;saveOpt();redraw()};
 $('cock-needle').onclick=()=>{OPT.needle=(OPT.needle+1)%3;saveOpt();redraw()};
 $('cock-close').onclick=()=>clusterDialog.close();redraw();clusterDialog.showModal()
};
function paintPrefs(){
 const add=(where,key,title,values,display=String)=>{
  const btn=document.createElement('button');btn.id='pref-'+key;
  const sync=()=>btn.textContent=title+' · '+display(OPT[key]);
  btn.onclick=()=>{OPT[key]=values[(values.indexOf(OPT[key])+1)%values.length];sync();applyPlacement();saveOpt()};
  sync();$(where).append(btn)
 };
 const yn=b=>b?dual('Вкл','On'):dual('Выкл','Off'),pct=v=>Math.round(v*100)+'%';
 for(const id of ['driver-prefs','touch-prefs','view-prefs','game-prefs'])$(id).replaceChildren();
 add('game-prefs','nav',dual('Навигация','Navigation'),[0,1,2],i=>['Arcade','Street','Expert'][i]);
 add('driver-prefs','assist',dual('Стабилизация','Stability'),[2,1,0],i=>[dual('Мин','Low'),dual('Средняя','Medium'),dual('Макс','High')][i]);
 add('view-prefs','motion',dual('Эффекты камеры','Camera motion'),[0,.35,.75,1],pct);
 add('game-prefs','intro',dual('Перед стартом','Race intro'),[true,false],yn);
 add('view-prefs','north',dual('Карта','Map'),[false,true],v=>v?dual('Север','North up'):dual('По курсу','Follow'));
 add('view-prefs','mph',dual('Скорость','Speed'),[false,true],units);
 add('touch-prefs','buttonScale',dual('Размер','Button size'),[.85,1,1.15,1.25],pct);
 add('touch-prefs','buttonOpacity',dual('Видимость','Opacity'),[.45,.65,.85,1],pct);
 add('touch-prefs','hand',dual('Левая рука','Left handed'),[true,false],yn);
 const edit=document.createElement('button');edit.id='edit-controls';edit.textContent=dual('Переместить кнопки','Move buttons');edit.onclick=startPlacement;$('touch-prefs').append(edit)
}
function applyPlacement(){
 touchPanel.classList.toggle('reflect',OPT.hand);
 touchPanel.style.setProperty('--button-size',OPT.buttonScale);
 touchPanel.style.setProperty('--alpha',OPT.buttonOpacity);
 for(const b of touchPanel.children){
   const [x,y]=OPT.layout[b.dataset.key||b.id]||[0,0];
   b.style.translate=(x*100)+'vw '+(y*100)+'vh';
 }
}
function startPlacement(){
 editing=true;show(null);touchPanel.classList.add('editing');touchPanel.hidden=false;
 $('placement').hidden=false;$('placement').querySelector('span').textContent=dual('Перетащи кнопки','Drag buttons');
 $('layout-reset').textContent=dual('Сброс','Reset');$('layout-reset').onclick=()=>{OPT.layout={};applyPlacement()};
 $('layout-save').onclick=endPlacement;
}
function endPlacement(){
 editing=false;grabbing=null;touchPanel.classList.remove('editing');$('placement').hidden=true;touchPanel.hidden=!(isTouch&&!$('hud').hidden);
 saveOpt();openSettings()
}
for(const evt of ['pointerdown','pointermove','pointerup','pointercancel','click']){
 touchPanel.addEventListener(evt,e=>{
   if(!editing)return;e.preventDefault();e.stopImmediatePropagation();
   if(evt==='pointerdown'){
     const el=e.target.closest('.tb,.twheel,.ttilt');if(!el)return;
     const id=el.dataset.key||el.id,[x,y]=OPT.layout[id]||[0,0];
     grabbing={id,x,y,box:el.getBoundingClientRect(),px:e.clientX,py:e.clientY,pointer:e.pointerId};el.setPointerCapture(e.pointerId)
   }else if(grabbing?.pointer===e.pointerId){
     if(evt==='pointermove'){
       const {box:b,x,y,px,py,id}=grabbing;
       OPT.layout[id]=[x+clamp(e.clientX-px,3-b.left,innerWidth-b.right-3)*(OPT.hand?-1:1)/innerWidth,y+clamp(e.clientY-py,3-b.top,innerHeight-b.bottom-3)/innerHeight];applyPlacement()
     }else grabbing=null
   }
 },true)
}
addEventListener('keydown',e=>{
 if(clusterDialog.open||editing){e.stopImmediatePropagation();if(editing&&e.code==='Escape')endPlacement();return}
 if(gridTime>0&&state==='count'&&['Space','Enter','Escape'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();endGrid()}
},true);
applyPlacement();

$('p-ctrl').onclick = nextCtrl; $('p-ctrl').hidden = !isTouch; setCtrl(ctrlMode);
$('p-gas').onclick = () => setGasMode(gasMode === 'auto' ? 'manual' : 'auto'); $('p-gas').hidden = !isTouch; setGasMode(gasMode);
$('b-radio').onclick = () => { initAudio(); toggleRadio(); };
$('p-radio').onclick = () => { initAudio(); toggleRadio(); };
$('s-title').querySelector('.ctrl').textContent = isTouch
  ? _L('Слева руль (⇄ — стрелки или наклон). Справа палец скользит по педалям: с ГАЗА вверх — NITRO (нажатие вкл/выкл), влево — ТОРМОЗ и РУЧНИК. В гонках газ авто, в городе — вручную; двойной тап по газу — круиз. Стоишь и держишь тормоз — задний ход.')
  : _L('WASD / стрелки — руль и газ · Пробел — дрифт · Shift — нитро · Esc — пауза');
$('s-title').querySelector('.ctrl').append(' ', _L(isTouch ? _L('Нажми на зеркало, чтобы посмотреть назад.') : _L('Удерживай B, чтобы посмотреть назад.')));
// ---------- quick race ----------
const trapGroup = new THREE.Group(); scene.add(trapGroup); trapGroup.visible = false;
const TRAPS = [0.14, 0.38, 0.62, 0.86].map((q) => { let best = Math.round(q * N), bc = 9; for (let k = -70; k <= 70; k++) { const i = wrap(Math.round(q * N) + k); if (CURV[i] < bc) { bc = CURV[i]; best = i; } } return best; });
{
  const poleM = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.6, metalness: 0.5 }), boxM = new THREE.MeshStandardMaterial({ color: 0xff5b16, roughness: 0.5 }), lampM = noOutline(new THREE.MeshBasicMaterial({ color: 0xff2030 }));
  const signM = noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#ff5b16'; c.fillRect(0, 0, w, h); c.fillStyle = '#080808'; c.font = 'italic bold 34px Arial'; c.textAlign = 'center'; c.fillText('SPEED TRAP', w / 2, 45); }), side: THREE.DoubleSide }));
  for (const i of TRAPS) {
    const g = new THREE.Group(), p = trackPoint(i, HW + 1.6); g.position.set(p.x, 0, p.z); g.rotation.y = headingAt(i);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6, 0.28), poleM); pole.position.y = 3;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.22), poleM); arm.position.set(-2, 5.9, 0);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.9), boxM); cam.position.set(-3.8, 5.55, 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampM); lamp.position.set(-3.8, 5.55, 0.5);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), signM); sign.position.set(0, 4.3, 0.2);
    g.add(pole, arm, cam, lamp, sign); trapGroup.add(g);
  }
}
// ---------- drag ----------
SAVE.stars = SAVE.stars || {};
const DRAG_M = 402, DRAG_T0 = 26, GEAR_TOP = [15, 25, 35, 46, 57, 68], GEAR_MUL = [1, 0.8, 0.62, 0.49, 0.39, 0.31]; let ZONE = [0.86, 0.98];
const DG = { t: 0, d: -3.2, td: -3.2, v: 0, gear: 1, rpm: 0, shiftT: 0, bonusT: 0, launchK: 1, launchT: 0, dist: 0, et: 0, shifts: { perfect: 0, good: 0, bad: 0 }, prevKey: false, done: false, launched: false, jump: false, preGas: false,
  ov() { return { gear: this.gear, rpm: this.rpm, zone: ZONE, hot: this.rpm >= ZONE[0] && this.rpm < ZONE[1] }; } };
const DR = { t: 0, d: 3.2, v: 0, gear: 1, rpm: 0, shiftT: 0, dist: 0, react: 0.25, shiftAt: 0.9, nitroT: 0, used: false, et: 0 };
const dragGroup = new THREE.Group(), sprintGroup = new THREE.Group();
scene.add(dragGroup, sprintGroup);
dragGroup.visible = sprintGroup.visible = false;
{
  const chk = noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(128, 32, (c, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { c.fillStyle = (x + y) % 2 ? '#080808' : '#f4f2ec'; c.fillRect(x * 8, y * 8, 8, 8); } }) }));
  const line = (t, mat, group = dragGroup) => { const c = trackPoint(t, 0), m = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 1).rotateX(-Math.PI / 2), mat); m.rotation.y = headingAt(t); m.position.set(c.x, 0.06, c.z); group.add(m); };
  if (SPRINT_FINISH !== null) line(SPRINT_FINISH, chk, sprintGroup);
  line(DRAG_T0, noOutline(new THREE.MeshBasicMaterial({ color: 0xf4f2ec }))); line(DRAG_T0 + DRAG_M / SEG, chk);
  const poleM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 }), sign = noOutline(new THREE.MeshBasicMaterial({ map: canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#080808'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff5b16'; c.fillRect(0, h - 6, w, 6); c.fillStyle = '#f4f2ec'; c.font = 'italic 900 40px Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText('FINISH · 1/4 MILE', w / 2, 46); }), side: THREE.DoubleSide }));
  const ft = DRAG_T0 + DRAG_M / SEG, g = new THREE.Group(), fp = trackPoint(ft, 0); g.position.set(fp.x, 0, fp.z); g.rotation.y = headingAt(ft);
  for (const sx of [-1, 1]) { const pole = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 0.5), poleM); pole.position.set(sx * (HW + 1), 4, 0); g.add(pole); }
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + 2, 1.8), sign); bm.position.y = 7.4; g.add(bm); dragGroup.add(g);
}
function dragReset() {
  ZONE = RULE('doc') ? [0.9, 0.96] : [0.86, 0.98];
  Object.assign(DG, { t: DRAG_T0, d: -3.2, td: -3.2, v: 0, gear: 1, rpm: 0, shiftT: 0, bonusT: 0, launchK: 1, launchT: 0, dist: 0, et: 0, shifts: { perfect: 0, good: 0, bad: 0 }, prevKey: false, done: false, launched: false, jump: false, preGas: keys.up });
  Object.assign(DR, { t: DRAG_T0, d: 3.2, v: 0, gear: 1, rpm: 0, shiftT: 0, dist: 0, react: rand(0.18, 0.32), shiftAt: rand(0.84, 0.93), nitroT: 0, used: false, et: 0 });
  const r = field[0]; if (r) { Object.assign(r, { t: DRAG_T0, d: 3.2, td: 3.2, speed: 0 }); placeRival(r); }
  dragPlace();
}
function dragPlace() {
  const p = trackPoint(DG.t, DG.d); Object.assign(player, { x: p.x, z: p.z, h: headingAt(DG.t), idx: Math.floor(DG.t), speed: DG.v, vx: 0, vz: 0 }); placePlayer();
  const r = field[0]; if (r) { r.t = DR.t; r.d = DR.d; r.td = DR.d; r.speed = DR.v; r.boost = DR.nitroT > 0; placeRival(r); }
}
// drag: the only pedal job is the launch — press GAS right on GO; after that the car accelerates by itself and you only shift
function dragRev(dt) {
  DG.rpm = 0.18 + Math.sin(performance.now() / 90) * 0.02; drawTacho(0, false, DG.ov());
  if (keys.up && !DG.preGas && !DG.jump) { DG.jump = true;studio?.cue('warn'); pop(_L('ФАЛЬСТАРТ — ЖДИ GO!'), 'crash'); }
  DG.preGas = keys.up;
}
function dragLaunch() { DG.prevKey = keys.drift || keys.shift; DG.launched = false; DG.preGas = keys.up; pop(_L('ГАЗ!'), 'lap'); }
function dragGo(react) {
  DG.launched = true;
  if (DG.jump) { DG.launchK = 0.5; DG.launchT = 1.4; pop(_L('ФАЛЬСТАРТ: ШТРАФ НА СТАРТЕ'), 'crash'); }
  else if (react < 0.25) { DG.launchK = 1.25; DG.launchT = 1.1; pop(_L('ОТЛИЧНЫЙ СТАРТ · ') + react.toFixed(2) + _L(' с'), 'near'); }
  else if (react < 0.5) { DG.launchK = 1.08; DG.launchT = 0.8; pop(_L('ХОРОШИЙ СТАРТ · ') + react.toFixed(2) + _L(' с'), 'lap'); }
  else { DG.launchK = 0.75; DG.launchT = 0.9; pop(_L('ВЯЛЫЙ СТАРТ · ') + react.toFixed(2) + _L(' с'), 'crash'); }
  setTimeout(() => { if (RT.drag && state === 'race' && !DG.done) pop(_L('ДАЛЬШЕ — ТОЛЬКО ПЕРЕДАЧИ'), 'lap'); }, 1300);
}
function dragAccel(o, top, mul, upgrades, k) {
  const r = o.v / top; let a;
  if (o.shiftT > 0) a = -0.6; else if (r >= 1) a = -0.4; else a = 13.5 * (1 + 0.1 * upgrades) * mul * (r < 0.15 ? 0.7 : 0.78 + 0.28 * r) * k;
  return a;
}
function updateDrag(dt) {
  const U = carU(), topScale = 1 + 0.05 * U.engine;
  // player: waits on the line until GAS is pressed (new press after GO, or still held after a jump start); auto-launch after 2 s
  if (!DG.launched && !DG.done) {
    const press = keys.up && (!DG.preGas || DG.jump); DG.preGas = keys.up;
    if (press || raceTime > 2) dragGo(raceTime);
    else { DG.rpm = 0.18 + Math.sin(raceTime * 40) * 0.02; drawTacho(0, false, DG.ov()); }
  }
  const key = keys.drift || keys.shift;
  if (key && !DG.prevKey && DG.launched && DG.shiftT <= 0 && DG.gear < 6 && !DG.done) {
    const r = DG.rpm; let q;
    if (r >= ZONE[0] && r < ZONE[1]) { q = 'perfect'; DG.shiftT = 0.08; DG.bonusT = 0.9; pop(_L('ИДЕАЛЬНО'), 'near'); }
    else if (r >= 0.7 && r < ZONE[0]) { q = 'good'; DG.shiftT = 0.2; pop(_L('ХОРОШО'), 'lap'); }
    else { q = 'bad'; DG.shiftT = 0.32; pop(r < 0.7 ? _L('РАНО') : _L('ПОЗДНО'), 'crash'); }
    studio?.cue(q);DG.shifts[q]++; DG.gear++;
  }
  DG.prevKey = key;
  { const s = steerIn(); if (s < -0.4) DG.td = -3.2; if (s > 0.4) DG.td = 3.2; } DG.d = lerp(DG.d, DG.td, 1 - Math.exp(-dt * 6));
  const top = GEAR_TOP[DG.gear - 1] * topScale; let k = 1;
  if (DG.launchT > 0) { DG.launchT -= dt; k *= DG.launchK; }
  if (DG.bonusT > 0) { DG.bonusT -= dt; k *= 1.15; }
  updateNitro(dt, DG.v > 5 && !DG.done, 30, U.nitro);
  let a = DG.done ? -9 : DG.launched ? dragAccel(DG, top, GEAR_MUL[DG.gear - 1], U.engine, k) * (1+(chassisNow.torque*chassisNow.launch-1)*.32+.022*part('turbo')) : 0;
  if (player.boosting && DG.shiftT <= 0) a += 9 + U.nitro;
  if (DG.shiftT > 0) DG.shiftT -= dt;
  DG.v = Math.max(0, DG.v + a * dt); if (DG.v > top * 1.005 && !player.boosting) DG.v = top * 1.005;
  if (DG.launched) DG.rpm = clamp(DG.v / top, 0, 1.02) + (DG.v / top >= 1 ? Math.sin(raceTime * 60) * 0.02 : 0);
  DG.t += DG.v * dt / SEG; DG.dist += DG.v * dt;
  // rival
  if (raceTime > DR.react) {
    const rtop = GEAR_TOP[DR.gear - 1];
    if (DR.v / rtop >= DR.shiftAt && DR.gear < 6 && DR.shiftT <= 0) { DR.gear++; DR.shiftT = 0.17; DR.shiftAt = rand(0.84, 0.94); }
    if (DR.gear >= 4 && !DR.used) { DR.used = true; DR.nitroT = 2.2; }
    let ra = DR.et ? -9 : dragAccel(DR, GEAR_TOP[DR.gear - 1], GEAR_MUL[DR.gear - 1], 0, 0.93);
    if (DR.nitroT > 0) { DR.nitroT -= dt; if (DR.shiftT <= 0) ra += 9; }
    if (DR.shiftT > 0) DR.shiftT -= dt;
    DR.v = Math.max(0, DR.v + ra * dt); DR.v = Math.min(DR.v, GEAR_TOP[DR.gear - 1] * 1.005 + (DR.nitroT > 0 ? 6 : 0));
    DR.rpm = DR.v / GEAR_TOP[DR.gear - 1]; DR.t += DR.v * dt / SEG; DR.dist += DR.v * dt;
    if (!DR.et && DR.dist >= DRAG_M) DR.et = raceTime;
  }
  dragPlace(); player.idx = Math.floor(DG.t);
  if (!DG.done && DG.dist >= DRAG_M) {
    DG.done = true; DG.et = raceTime; DG.trap = DG.v;
    if (!DR.et) DR.et = raceTime + (DRAG_M - DR.dist) / Math.max(DR.v, 1);
    finishQuick(DG.et <= DR.et ? 1 : 2);
  }
}
// ---------- challenges ----------
let escStarted = false, escAt = 0;
function challengeValue() {
  if(RT.metric==='delivery')return raceTime+5*crashes;
  if (RT.metric === 'time') return raceTime;
  if (RT.metric === 'near') return nearMisses;
  return escStarted ? raceTime - escAt : 0;
}
function starsFor(v) { const s = RT.stars; return RT.metric === 'near' ? s.filter((x) => v >= x).length : s.filter((x) => v <= x).length; }
function checkChallenge() {
  if (RT.metric === 'escape') {
    if (!escStarted) {
      const c = cops.find((o) => o.mode === 'off'); if (!c) return;
      joinPursuit(c); POL.heat = 3; escStarted = true; escAt = raceTime;
    } else if (!POL.pursuit) finishQuick(1, 'escaped');
    return;
  }
  if (player.lap > LAPS) finishQuick(1);
}
function crossed(a, b, c) { return a <= b ? a < c && c <= b : c > a || c <= b; }
function checkKnockout() {
  const act = [player, ...field.filter((r) => !r.out)], k = koDone + 1;
  const lapOf = (o) => (o === player ? player.lap : o.lap), prog = (o) => (o === player ? progressOf(player.lap, player.idx) : progressOf(o.lap, o.t));
  const done = act.filter((o) => lapOf(o) >= k + 1);
  if (act.length < 2 || done.length < act.length - 1) return;
  const rest = act.filter((o) => !done.includes(o)), last = rest.length ? rest[0] : act.slice().sort((x, y) => prog(x) - prog(y))[0];
  koDone++;
  if (last === player) return finishQuick(act.length, 'ko');
  last.out = true; last.car.g.visible = false; pop(last.name + _L(' ВЫБЫЛ'), 'lap');
  if (act.length === 2) finishQuick(1);
}
function checkQuick() {
  if(RT.id==='outrun'&&field[0]&&player.lap>=1){
    const metres=(progressOf(player.lap,player.idx)-progressOf(field[0].lap,field[0].t))*SEG;
    if(Math.abs(metres)>=180)return finishQuick(metres>0?1:2,'outrun');
  }
  if (RT.drag) return;
  if (RT.pointToPoint) {
    const finish = N + SPRINT_FINISH;
    if (progressOf(player.lap, player.idx) >= finish) {
      finishQuick(1 + field.filter(r => progressOf(r.lap, r.t) >= finish).length);
    }
    return;
  }
  if (BOSS) {
    if ((RULE('senator') && !escStarted) || (RULE('diablo') && !escStarted && player.lap+player.idx/N >= 1.45)) { const c = cops.find((o) => o.mode === 'off'); if (c) { joinPursuit(c); POL.heat = RULE('senator') ? 3 : 2; escStarted = true; } }
    if (RULE('diablo') && player.lap+player.idx/N >= 1.78 && field[0]) { field[0].skill = 1.08; }
    if (RULE('viper')) bossScore = Math.round(raceTime * 21);
    if (RULE('touge') && field[0] && player.lap >= 1) { const gap = (progressOf(player.lap, player.idx) - progressOf(field[0].lap, field[0].t)) * SEG; if (gap > 250) return finishQuick(1, 'gap'); if (gap < -250) return finishQuick(2, 'gap'); }
  }
  if (RT.challenge) return checkChallenge();
  if (RT.id === 'speedtrap') {
    if (player.idx !== lastIdx && player.lap >= 1 && player.lap <= LAPS && Math.abs(player.idx - lastIdx) < N / 2) for (const c of TRAPS) if (crossed(lastIdx, player.idx, c)) { let mph = Math.round(Math.max(0, player.speed) * 2.237); const styleBonus = RULE('hollywood') && (player.boosting || driftRun > 20); if (styleBonus) mph = Math.round(mph * 1.2); trapTotal += mph; trapHits++; pop(trapKmh(mph) + ' '+units() + (styleBonus ? ' · ×1.2' : ''), 'near'); }
    lastIdx = player.idx;
  }
  if (RT.id === 'knockout') return checkKnockout();
  if (player.lap > LAPS) finishQuick(1 + field.filter((r) => r.lap > LAPS).length);
}
function carryHeat() { if (POL.pursuit && !POL.busted) { SAVE.heat = Math.max(SAVE.heat || 0, POL.heat); saveGame(); } heli.visible = false; }
function finishQuick(place, reason) {
  if(driftRun>0&&reason!=='busted'){
   const finalSlide=Math.round(driftRun);
   driftTotal+=finalSlide;bestDrift=Math.max(bestDrift,finalSlide);
   dailyAdd('drift',finalSlide);driftRun=0
  }
  carryHeat();
  state = 'done'; showHud(false); $('wrong').hidden = true; POL.pursuit = false; 
  const busted = reason === 'busted', total = RT.rivals + 1;
  let title, win, prize = 0, line, scoreRow, extraRows = [];
  if (busted) { title = _L('ПОЙМАН!'); win = false; line = _L('Заезд закончен, Хейз. Документы на капот. Машину успеешь забрать — сначала поговорим о Крейне.'); }
  else if (RT.drag) {
    win = place === 1; title = win ? _L('ПОБЕДА!') : _L('2-Е МЕСТО'); prize = win ? 1200 : 300;
    scoreRow = [_L('Время на 1/4 мили'), DG.et.toFixed(2) + _L(' с · RICO ') + DR.et.toFixed(2) + _L(' с')];
    extraRows = [[_L('Скорость на финише'), speedLabel(DG.trap)], [_L('Переключения'), _L('идеально ') + DG.shifts.perfect + _L(' · хорошо ') + DG.shifts.good + _L(' · мимо ') + DG.shifts.bad]];
    line = win ? (DG.shifts.perfect >= 4 ? _L('Ни одной лишней сотой. RICO в шоке.') : _L('Есть! Но переключайся в зелёной зоне — будет ещё быстрее.')) : _L('Смотри на тахометр: передача — когда стрелка в зелёной зоне.');
  } else if (RT.challenge) {
    const key = challengeKey(RT.id, DIST_ID);
    const v = challengeValue(), st = starsFor(v), prev = SAVE.stars[key] || 0;
    SAVE.stars[key] = Math.max(prev, st); if (st > prev) dailyAdd('stars', st - prev); win = st > 0; prize = [0, 300, 600, 1000][st];
    title = st ? '★'.repeat(st) + '☆'.repeat(3 - st) : _L('БЕЗ ЗВЁЗД');
    scoreRow = [RT.metric === 'near' ? _L('Обгоны впритирку') : RT.metric === 'escape' ? _L('Ушёл за') : RT.metric==='delivery'?_L('Время со штрафом'):_L('Время круга'), RT.metric === 'near' ? String(v) : fmt(v)];
    extraRows = [[_L('Цели'), RT.stars.map((x) => (RT.metric === 'near' ? x : x + _L(' с'))).join(' · ')], [_L('Лучший результат'), '★'.repeat(SAVE.stars[key]) + '☆'.repeat(3 - SAVE.stars[key])]];
    line = st === 3 ? _L('Три звезды. Это уже уровень Чёрного списка.') : st ? _L('Хорошо, но можно и на три звезды.') : _L('Не вышло. Попробуй ещё раз.');
  } else if (RT.solo) {
    const score = RT.id === 'drift' ? driftTotal : trapTotal, medal = RT.targets.filter((t) => score >= t).length;
    title = [_L('БЕЗ МЕДАЛИ'), _L('БРОНЗА'), _L('СЕРЕБРО'), _L('ЗОЛОТО')][medal]; win = medal > 0; prize = [0, 350, 700, 1200][medal];
    scoreRow = [RT.id === 'drift' ? _L('Очки дрифта') : _L('Сумма скоростей'), scoreText(score, RT.id === 'speedtrap') + ' / ' + scoreText(RT.targets.at(-1), RT.id === 'speedtrap') + (RT.id === 'speedtrap' ? ' '+units() : '')];
    line = medal === 3 ? _L('Чисто. Так даже Ghost не умеет.') : medal ? _L('Неплохо, но до золота можно дотянуть.') : RT.id === 'drift' ? _L('Заходи в поворот боком раньше и не цепляй трафик.') : _L('Камеры стоят на прямых — держи нитро для них.');
  } else {
    win = place === 1; title = place === 1 ? _L('ПОБЕДА!') : (LANG === 'en' ? place + (['', 'ST', 'ND', 'RD'][place] || 'TH') + ' PLACE' : place + '-Е МЕСТО'); prize = [0, 1200, 600, 300][place] || 0;
    scoreRow = [_L('Место'), place + _L(' из ') + total];
    line = reason === 'ko' ? _L('Вылетел на круге ') + koDone + _L('. В нокауте главное — не быть последним.') : win ? _L('Вот это я понимаю. Деньги — в гараж.') : _L('Ещё раз. Ищи, где они тормозят.');
  }
  let qualRow = null;
  if (QUAL && !BOSS) {
    const q = QUAL, had = qualMask(q.rank) & (1 << q.i), qb = BOSSES[q.rank];
    if (win && !busted) { (SAVE.quals ||= {})[q.rank] = qualMask(q.rank) | (1 << q.i); if (!had) prize += 800; }
    const c = qualCount(q.rank); qualRow = [_L('Отборочные к #') + q.rank + ' ' + qb.name, c + ' / 3'];
    if (!busted) line = win ? (c >= 3 ? _L('Все три отборочных позади. ') + qb.name + _L(' ждёт тебя.') : _L('Отборочный засчитан. Осталось: ') + (3 - c) + '.')
      : RT.challenge || RT.solo ? _L('Не засчитано: нужна хотя бы одна звезда или бронза.') : _L('Не засчитано: в отборочном нужна победа.');
  }
  if(!busted&&reason==='outrun')line=win?_L('Отрыв 180 метров. Чистая победа.'):_L('Соперник оторвался на 180 метров.');
  let bossFirst = false, bossLine = null;
  if (BOSS && !busted) {
    if (RT.solo) { const me = RT.id === 'drift' ? driftTotal : trapTotal, them = RULE('viper') ? bossScore : BOSS.target; win = me > them; scoreRow = [_L('Счёт'), scoreText(me, RT.id === 'speedtrap') + _L(' против ') + scoreText(them, RT.id === 'speedtrap') + (RT.id === 'speedtrap' ? ' '+units() : '')]; }
    else if (RT.drag) win = place === 1; else win = place === 1;
    bossFirst = win && !SAVE.beaten.includes(BOSS.rank);
    if(bossFirst)setTimeout(()=>studio?.cue('cash'),670);
    prize = win ? (bossFirst ? 5000 : 2500) : 600;
    title = win ? BOSS.name + _L(' ПОВЕРЖЕН!') : BOSS.name + _L(' ПОБЕДИЛ');
    if (reason === 'gap') line = win ? _L('Ты оторвался на 250 метров — тач-ран окончен досрочно.') : _L('Он ушёл на 250 метров. В тач-ране это конец.');
    if (win) bossLine = BOSS.post; else if (!line || reason !== 'gap') line = _L('Не в этот раз. Подкрути машину в гараже и попробуй снова.');
    if (bossFirst) { SAVE.beaten.push(BOSS.rank); SAVE.debt = Math.max(0, SAVE.debt - PRIZE); }
  }
  if (BOSS && busted) title = _L('ПОЙМАН!');
  if (bossLine) line = bossLine;
  const cup = CUP ? settleCup(place, busted, scoreMedal()) : null;
  const earned = (cup?.prize || 0) + (busted ? 0 : prize + nearMisses * 150 + Math.round(bestDrift / 2) + POL.earned);
  SAVE.cash += earned; saveGame();
  if (win && !busted) dailyAdd('wins', 1);
  if (!busted && RT.metric === 'time') ghostSave(raceTime, (a, b) => a < b); if (!busted && RT.id === 'drift') ghostSave(driftTotal, (a, b) => a > b);
  $('turnhint').hidden = true; if (GH.mesh) GH.mesh.visible = false; rememberRace(); showLastRace();
  $('r-title').textContent = title; $('r-panel').dataset.outcome = busted ? 'busted' : win ? 'win' : 'loss';
  $('radio').hidden = true; $('r-quote').replaceChildren(dialogueLine(busted ? _L('ДЕТЕКТИВ МОРГАН') : 'EMMA', line));
  $('r-stats').innerHTML = [[_L('Режим'), RT.name], ...(qualRow ? [qualRow] : []), ...(scoreRow ? [scoreRow] : []), ...extraRows, [_L('Время'), fmt(raceTime)], [_L('Обгоны впритирку'), nearMisses], [_L('Аварии'), crashes], [_L('Заработано'), '<em>+' + usd(earned) + '</em>'], ...(busted ? [[_L('Штраф'), usd(POL.fine || 0)]] : []), [_L('Деньги'), usd(SAVE.cash)]]
    .map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  $('r-next').hidden = true;
  if (QUAL && qualsReady(QUAL.rank) && !SAVE.beaten.includes(QUAL.rank)) { $('r-next').hidden = false; $('r-next').textContent = _L('Босс открыт: #') + QUAL.rank + ' ' + BOSSES[QUAL.rank].name; }
  showCup(cup);
  if (BOSS) {
    $('r-panel').dataset.outcome = busted ? 'busted' : win ? 'win' : 'loss';
    $('r-stats').insertAdjacentHTML('afterbegin', `<div><span>${_L('Долг Крейну')}</span><b>${usd(SAVE.debt)}${bossFirst ? ' <em>−' + usd(PRIZE) + '</em>' : ''}</b></div>`);
    const nb = nextBossRank();
    if (win && nb) { $('r-next').hidden = false; $('r-next').textContent = _L('Следующий: #') + nb + ' ' + BOSSES[nb].name + ' · ' + DISTRICTS[BOSSES[nb].district].name; }
    if(win && BOSS.rank===1){ $('r-garage').textContent=_L('Завершить ночь')+' →'; }
    else if(bossFirst&&BOSS.after){const b=BOSS;show('s-result');setTimeout(()=>{if(state==='done'&&!$('s-result').hidden&&BOSS===b)playStory(b.after,backToList);},2600);return;}
  }
  show('s-result');
}
function challengeKey(type, district) {
  return type==='delivery'||DISTRICTS[district].expansion ? district + ':' + type : type;
}

function renderQuick() {
  renderDaily('q-daily');
  let selected = DIST_ID, region = REGION_ID;
  const card = (t) => {
    const stars = SAVE.stars[challengeKey(t.id, selected)] || 0;
    const district = DISTRICTS[selected];
    let description = t.desc;
    if (t.metric === 'time' && district.expansion) description = _L('Один круг без соперников. Нормативы зависят от длины трассы.');
    if (t.id === 'sprint' && district.sprintFraction) description = _L('Гонка из точки в точку с тремя соперниками.');
    return `<button class="qcard" data-t="${t.id}" title="${description.replace(/"/g, '&quot;')}"><span class="qi" aria-hidden="true">${t.icon}</span><h3>${t.name}${t.challenge ? ` <span class="qstars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>` : ''}</h3><p>${description}</p><span class="qgo">${_L('Старт')} →</span></button>`;
  };
  const all = Object.values(RACE_TYPES);
  const draw = () => {
    $('q-rows').innerHTML = _L('<h3 class="qsec">Гонки</h3>') + all.filter((t) => !t.challenge).map(card).join('') + _L('<h3 class="qsec">Испытания</h3>') + all.filter((t) => t.challenge).map(card).join('');
    $('q-rows').querySelectorAll('button').forEach((b) => {
      b.onclick = () => selected === DIST_ID
        ? startRace('quick', b.dataset.t)
        : travel(selected, 'quick', b.dataset.t);
    });
  };
  const makeChoice = (district, active, select) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.district = district.id;
    button.className = 'qchip' + (active ? ' on' : '');
    button.textContent = district.name;
    button.setAttribute('aria-pressed', String(active));
    button.onclick = select;
    return button;
  };
  const renderChoices = () => {
    const active = document.activeElement;
    const focusGroup = active?.parentElement?.id;
    const focusDistrict = active?.dataset.district;
    $('q-chips').replaceChildren(...REGIONS.map(district => makeChoice(district, region === district.id, () => {
      if (region !== district.id) selected = region = district.id;
      renderChoices();
    })));
    $('q-sectors').replaceChildren(...sectorsOf(region).map(district => {
      const button = makeChoice(district, selected === district.id, () => { selected = district.id; renderChoices(); });
      const map = document.createElement('canvas'), name = document.createElement('span'), size = document.createElement('small');
      map.width = 200; map.height = 124; map.setAttribute('aria-hidden', 'true'); name.textContent = district.name; size.textContent = districtRouteSummary(district);
      button.classList.add('route-pick'); button.replaceChildren(map, name, size); drawRoadPreview(map, district, selected === district.id ? '#fff3de' : CITY_ZONES[region][2]);
      return button;
    }));
    $('q-chips').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const district = DISTRICTS[selected];
    const feature = $('q-feature');
    const accent = CITY_ZONES[region][2];
    feature.style.setProperty('--district-accent', accent);
    feature.style.setProperty('--district-image', `url("${regionArt(region)}")`);
    feature.innerHTML = `<canvas width="400" height="225" aria-hidden="true"></canvas><div><span>${districtRouteSummary(district)}</span><h3>${district.name}</h3><p>${district.desc}</p></div>`;
    drawRoadPreview(feature.querySelector('canvas'), district, accent);
    draw();
    if (focusDistrict && (focusGroup === 'q-chips' || focusGroup === 'q-sectors')) {
      $(focusGroup).querySelector(`[data-district="${focusDistrict}"]`)?.focus({ preventScroll: true });
    }
  };
  renderChoices();
}
let quickOrigin = 's-list';
function openQuick(origin) {
  quickOrigin = origin;
  renderQuick();
  show('s-quick');
}
// ---------- night cups ----------
function scoreMedal() {
  if (RT.challenge) return starsFor(challengeValue());
  if (RT.solo) return RT.targets.filter((t) => (RT.id === 'drift' ? driftTotal : trapTotal) >= t).length;
  return null;
}
function settleCup(place, busted, medal) {
  const cup = CUP, def = cupById(cup.id), at = busted ? 0 : medal === null ? place : 4 - medal;
  // on the road the rivals score as they stand; in solo contests their order depends on the stage number
  const names = medal === null && field.length === 3
    ? [...field].sort((a, b) => (a.out - b.out) || progressOf(b.lap, b.t) - progressOf(a.lap, a.t)).map((r) => r.name)
    : CUP_RIVALS.map((n, i) => [n, (cup.i * 7 + i * 5 + def.races.length) % 3]).sort((a, b) => a[1] - b[1]).map(([n]) => n);
  const got = scoreCup(cup, at, names), done = cup.i >= def.races.length, out = { cup, def, got, done, prize: 0, place: cupPlace(cup), first: false };
  if (done) {
    out.prize = cupPrize(def, out.place); const best = SAVE.cups?.[cup.id];
    out.first = out.place === 1 && best !== 1; (SAVE.cups ||= {})[cup.id] = Math.min(best || 4, out.place); SAVE.cup = null;
  }
  return out;
}
const cupRows = (cup, got) => cupTable(cup).map(([name, pts], i) => `<div class="cup-row${name === 'me' ? ' me' : ''}"><i>${i + 1}</i><span>${name === 'me' ? 'OLIVER' : name}</span><small>${got ? '+' + (got[name] || 0) : ''}</small><b>${pts}</b></div>`).join('');
function showCup(r) {
  const el = $('r-cup'), go = $('r-cupgo'); el.hidden = !r; if (!r) return;
  el.innerHTML = `<h3>${r.def.name} <span>${r.cup.i} / ${r.def.races.length}</span></h3>` + cupRows(r.cup, r.got);
  if (r.done) {
    $('r-title').textContent = r.place === 1 ? _L('КУБОК ТВОЙ!') : _L('КУБОК ОКОНЧЕН'); $('r-panel').dataset.outcome = r.place === 1 ? 'win' : 'loss';
    $('r-next').hidden = false; $('r-next').textContent = (r.prize ? _L('Приз кубка: ') + usd(r.prize) : _L('Без приза: нужно место в тройке')) + (r.first ? ' · ' + _L('новая краска: ') + r.def.paintName : '');
    go.textContent = _L('К кубкам') + ' →'; go.onclick = () => { CUP = null; state = 'menu'; openCups('s-title', r.def.id); };
  } else {
    const [d, t] = r.def.races[r.cup.i]; go.textContent = _L('Дальше: ') + RACE_TYPES[t].name + ' · ' + DISTRICTS[d].name + ' →'; go.onclick = startCupStage;
  }
}
function startCupStage() {
  const cup = SAVE.cup, def = cup && cupById(cup.id); if (!def) return openCups('s-title');
  const [d, t] = def.races[cup.i]; if (d !== DIST_ID) return travel(d, 'cup'); pendingCup = true; startRace('quick', t);
}
let cupPick = null, cupPane = 'cups', cupOrigin = 's-title';
function openCups(origin, pick) {
  cupOrigin = origin; if (pick) cupPane = 'cups';
  cupPick = pick || SAVE.cup?.id || cupPick || (CUPS.find((c) => SAVE.beaten.length >= c.need && SAVE.cups?.[c.id] !== 1) || CUPS[0]).id;
  show('s-cups'); renderCups();
}
const CUP_MEDAL = { 1: '#ffc94a', 2: '#cfd8e4', 3: '#d08a55' };
function renderCups() {
  for (const b of $('c-tabs').children) b.setAttribute('aria-selected', String(b.dataset.pane === cupPane));
  $('c-title').textContent = cupPane === 'cups' ? _L('Кубки') : _L('Достижения'); $('c-cups').hidden = cupPane !== 'cups'; $('c-feats').hidden = cupPane === 'cups';
  const have = SAVE.beaten.length;
  $('c-list').replaceChildren(...CUPS.map((c) => {
    const b = document.createElement('button'), open = have >= c.need, best = SAVE.cups?.[c.id]; b.type = 'button'; b.className = 'cup-pick' + (open ? '' : ' shut'); b.setAttribute('aria-pressed', String(c.id === cupPick));
    const note = SAVE.cup?.id === c.id ? _L('Идёт: заезд ') + (SAVE.cup.i + 1) + ' / ' + c.races.length : best ? (best === 1 ? _L('Выигран') : _L('Лучшее место: ') + best) : open ? _L('Открыт') : _L('Нужно побед над боссами: ') + c.need;
    b.innerHTML = `<i style="--cup:${CUP_MEDAL[best] || '#fff3de38'}" aria-hidden="true"></i><b>${c.name}</b><small>${note}</small>`;
    b.onclick = () => { cupPick = c.id; renderCups(); $('c-list').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }; return b;
  }));
  const c = cupById(cupPick), on = SAVE.cup?.id === c.id ? SAVE.cup : null, open = have >= c.need, el = $('c-detail'); el.style.setProperty('--district-image', `url("${regionArt(c.region)}")`);
  const stage = ([d, t], i) => `<li class="${on ? (i < on.i ? 'done' : i === on.i ? 'now' : '') : ''}"><canvas width="150" height="94" aria-hidden="true"></canvas><b>${RACE_TYPES[t].name}</b><span>${DISTRICTS[d].name}</span>${on && i < on.i ? `<em>${on.log[i] ? on.log[i] + _L('-е место') : '—'}</em>` : ''}</li>`;
  el.innerHTML = `<header><h3>${c.name}</h3><p>${c.text}</p></header><ol class="cup-stages">${c.races.map(stage).join('')}</ol><div class="cup-foot"><div class="cup-prize"><span>${_L('Приз победителю')}</span><b>${usd(c.cash)}</b><i style="background:${hex(c.paint)}"></i><span>${_L('Краска')} ${LANG === 'en' ? '“' + c.paintName + '”' : '«' + c.paintName + '»'}${SAVE.cups?.[c.id] === 1 ? ' ✓' : ''}</span></div>${on ? '<div class="cup-table">' + cupRows(on) + '</div>' : ''}</div><div class="row-btn"></div>`;
  el.querySelectorAll('canvas').forEach((cv, i) => drawRoadPreview(cv, DISTRICTS[c.races[i][0]], on && i === on.i ? '#ff8a4a' : '#8fd6df'));
  const btn = (text, cls, fn, off) => { const b = document.createElement('button'); b.className = 'btn' + cls; b.textContent = text; b.disabled = !!off; b.onclick = () => fn(b); el.querySelector('.row-btn').append(b); };
  const sure = (b, text) => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = text; return false; };
  if (on) {
    btn(_L('Продолжить: заезд ') + (on.i + 1), '', startCupStage);
    btn(_L('Сняться с кубка'), ' alt', (b) => { if (sure(b, _L('Точно сняться?'))) { SAVE.cup = null; saveGame(); renderCups(); } });
  } else btn(open ? _L('Начать кубок') : _L('Нужно побед над боссами: ') + c.need, '', (b) => {
    if (SAVE.cup && !sure(b, _L('Другой кубок прервётся. Начать?'))) return;
    SAVE.cup = newCup(c.id); saveGame(); startCupStage();
  }, !open);
  const num = (n) => Math.floor(n).toLocaleString(LANG === 'en' ? 'en-US' : 'ru-RU');
  $('c-feats').innerHTML = FEATS.map((f) => { const v = Math.min(f.target, f.value(SAVE)), ok = SAVE.feats?.[f.id]; return `<div class="feat${ok ? ' done' : ''}"><b>${f.name}</b><em>${ok ? '✓ ' : ''}${usd(f.cash)}</em><span>${f.goal}</span><small>${num(v)} / ${num(f.target)}</small><i style="--p:${v / f.target}"></i></div>`; }).join('');
}
for (const b of $('c-tabs').children) b.onclick = () => { cupPane = b.dataset.pane; renderCups(); };
$('t-cups').onclick = () => openCups('s-title');
$('c-back').onclick = () => show(cupOrigin);
// achievements are paid between races, never announced over the road
let newFeats = [];
function showFeats(id) {
  const fresh = claimFeats(SAVE); if (fresh.length) { saveGame(); newFeats.push(...fresh); }
  if (id === 's-result') {
    const el = $('r-feats'); el.hidden = !newFeats.length;
    el.innerHTML = newFeats.map((f) => `<div><span>${_L('Достижение')}</span><b>${f.name}</b><em>+${usd(f.cash)}</em></div>`).join('');
  }
  if (id === 's-result' || id === 's-cups') newFeats = [];
  $('t-cups').dataset.fresh = newFeats.length || '';
}
// ---------- photo mode ----------
const photo = createPhoto({ $, camera, canvas: renderer.domElement, target: (v) => player.car.g.getWorldPosition(v), floor: (x) => roadAltitude(x),
  onSave: () => dailyAdd('photo', 1), onClose: () => { if (state === 'paused') { showHud(true); show('s-pause'); } } });
$('p-photo').onclick = () => { show(null); showHud(false); photo.open(player.h + 2.5); };
$('t-quick').onclick = () => openQuick('s-title');
$('bl-quick').onclick = () => openQuick('s-list');
$('q-back').onclick = () => {
  if (quickOrigin === 's-list') renderList();
  show(quickOrigin);
};
// ---------- loop ----------
applyQuality();resetRace();
let last = performance.now();
// Gas in the last half second before GO, or right on it, gives a clean launch. Holding it from the start is simply a normal one.
let gasAt = null, launchT = 0;
function cleanStart() {
  launchT = 0; const push = raceMode === 'free' ? 0 : 7; player.vx += Math.sin(player.h) * push; player.vz += Math.cos(player.h) * push; earnNitro(15);
  $('count').classList.add('clean'); studio?.cue('pass'); for (let i = 0; i < 8; i++) puff(player.x - Math.sin(player.h) * 1.6, player.z - Math.cos(player.h) * 1.6, 1.2);
}
function frame(now) {
  updateTouchSteer(Math.min(0.05, (now - (frame.last || now)) / 1000)); frame.last = now; pollPad();
  watchFrames(now - last);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if(state==='count'&&gridTime>0){
    gridElapsed=Math.min(4.2,(performance.now()-gridStart)/1000);
    gridTime=4.2-gridElapsed;if(!gridTime)endGrid();
    updateAudio(0,false,false,dt);
  } else if (state === 'count') {
    const prev = Math.ceil(countT - 0.6); countT -= dt; const c = Math.ceil(countT - 0.6), el = $('count');
    gasAt = keys.up ? gasAt ?? countT : null;
    if (countT > 0.6) { if (c !== prev || !el.textContent) { studio?.cue('count');el.textContent = c; el.className = ''; void el.offsetWidth; el.className = 'show'; } }
    else {
      studio?.cue('go');el.textContent='GO!';el.className='';void el.offsetWidth;el.className='show go';
      state='race';if(RT.drag&&raceMode==='quick')dragLaunch();else launchT=gasAt!==null&&gasAt<1.05?0:.32;if(launchT===0)cleanStart();
      setTimeout(()=>{if(el.textContent==='GO!'){el.className='';el.textContent=''}},570);
    }
    if (RT.drag && raceMode === 'quick') { if(state==='count')dragRev(dt); updateAudio(1, true, false, dt, { gas: keys.up, gearOverride: 1, rpmOverride: DG.rpm }); } else updateAudio(keys.up ? 4 : 0, true, false, dt, { gas: keys.up }); if (keys.up && !RT.drag) tyreSmoke(dt, 0, 0.4); updateHud();
  } else if (state === 'race') {
    if (launchT > 0) { launchT -= dt; if (keys.up && gasAt === null) cleanStart(); }
    raceTime += dt; kmAcc += Math.abs(player.speed) * dt / 1000; if (kmAcc >= 0.5) { dailyAdd('km', kmAcc); kmAcc = 0; } ghostTick(dt); turnHint(); if (RT.drag && raceMode === 'quick') updateDrag(dt); else { updatePlayer(dt); for (const r of field) if (!r.out) updateRival(r, dt); updateTraffic(dt); updatePolice(dt); } if (state !== 'race') { requestAnimationFrame(frame); return; } updateHud();
    if (RT.drag && raceMode === 'quick') updateAudio(Math.max(1, DG.v), true, player.boosting, dt, { gas: DG.launched && !DG.done, gearOverride: DG.gear, rpmOverride: DG.rpm }); else updateAudio(Math.abs(player.speed), true, player.boosting, dt);
    if (raceMode === 'race') { if (player.lap > LAPS) finish(true); else if (rival.lap > LAPS) finish(false); }
    else if (raceMode === 'quick') checkQuick();
    if (raceMode === 'free' && state === 'race') updateOpenWorld(dt);
  } else { updateAudio(0, false, false, dt); carSnd?.horn(false);  if (state === 'garage'&&player.car.g.visible) player.car.g.position.y=.01; }
  if(driving()){
    cityLife.tick(raceTime,player.x,player.z);
    cityLife.tour.tick(raceTime,player.x,player.z);
    nature.tick(raceTime,player.x,player.z,player.idx,dt,OPT.lite);
    districtLight(player.idx,dt,BOSS?.rank===1);
    if(OPT.lite)roadGlow.town.value=0; // the low setting keeps the plain road
  }
  const rearView = lookingBack();
  const rearPressed = String(rearView);
  if (rearButton.getAttribute('aria-pressed') !== rearPressed) rearButton.setAttribute('aria-pressed', rearPressed);
  const feed = String(driving() && mirrorEnabled && !rearView && !OPT.lite);
  if (feed !== rearButton.dataset.feed) {
    rearButton.dataset.feed = feed;
    rearMirror.invalidate();
  }
  clearCoat.shade.value.set(state==='garage'?0xffbd7c:state==='menu'?0xff7e44:paintSky[localZone(player.idx)]??0xff9449);
  clearCoat.phase.value=state==='garage'||state==='menu'?menuAng*3:(player.x+player.z)*.098;
  updateFx(dt); updateCamera(dt, rearView);drawGuide(rearView);if(photo.on)photo.aim();cullEnvModels(player.x,player.z,OPT.lite);
  if(player.car.design)player.car.design.brake.value=state==='race'&&(keys.down||keys.drift)?1:0;
  if (player.car.rearLight) player.car.rearLight.emissiveIntensity = state === 'race' && keys.down ? 2.8 : .42;
  const sp = state === 'race' ? Math.max(0, player.speed) : 0;
  drawLines(rearView ? 0 : clamp((sp - 38) / 30, 0, 1) + (player.boosting && state === 'race' ? 0.4 : 0), !rearView && player.boosting && state === 'race');
  weather.update(dt, state === 'race' || state === 'count', sp);
  if(!isTouch&&driving()){
    const hx=Math.sin(player.h),hz=Math.cos(player.h);
    beams.intensity=!OPT.lite&&(NIGHT||slope||['downtown','pier'].includes(localZone(player.idx))||weather.kind==='rain'||weather.kind==='fog')?205:0;
    beams.position.set(player.x+hx*2.65,.92,player.z+hz*2.65);
    beams.target.position.set(player.x+hx*14,.03,player.z+hz*14);
  }
  if(BOSS?.rank===1&&driving()&&TOD){
    const dawn=clamp((player.lap-1+player.idx/N)*1.17,0,1);
    sky.material.uniforms.skyCast.value.set(.19+.81*dawn,.23+.77*dawn,.52+.48*dawn);
    sun.intensity=(1.05+1.95*dawn)*(weather.kind==='clear'?1:.72);
    hemiL.intensity=.97+.7*dawn;
    sun.color.set(0xa7bbff).lerp(sunriseGold,dawn);
    sky.material.uniforms.top.value.set(TOD.top).lerp(sunriseBlue,dawn);
    sky.material.uniforms.bot.value.set(TOD.bot).lerp(sunriseGold,dawn);
    if(weather.kind==='clear')scene.fog.color.set(0x2d264c).lerp(sunriseHaze,dawn);
  }
  if(state==='menu'&&!$('s-title').hidden){
    $('s-title').classList.toggle('still',!player.car.g.visible);
    if(!titleFrame||now-titleFrame>=(isTouch?66:33)){titleFrame=now; renderer.render(garageScene,camera);}
  }else if (state === 'garage') renderer.render(garageScene, camera);
  else if (state !== 'menu') {
    if (rt) { renderer.setRenderTarget(rt); effect.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
    else if(OPT.lite)renderer.render(scene,camera);else effect.render(scene, camera);
    photo.capture();
    if (feed === 'true') rearMirror.render(now, player, player.car.g.position.y+roadAltitude(player.x));
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
{ let after = null; try { after = sessionStorage.getItem('owd_after'); pendingSel = +(sessionStorage.getItem('owd_sel') || 0); sessionStorage.removeItem('owd_after'); sessionStorage.removeItem('owd_sel'); } catch (e) { }
  const url = new URL(location.href), quick = url.searchParams.get('quick');
  if(url.searchParams.get('drive')==='1'){
    after='free';url.searchParams.delete('drive');
    try{history.replaceState(history.state,'',url.href)}catch{}
  }
  if (quick && Object.prototype.hasOwnProperty.call(RACE_TYPES, quick)) {
    url.searchParams.delete('quick');
    try { history.replaceState(history.state, '', url.href); } catch (error) { /* Some file: viewers disallow changing the URL. */ }
    startRace('quick', quick);
    if (ac?.state === 'suspended') {
      const resumeAudio = () => {
        ac.resume();
        removeEventListener('pointerdown', resumeAudio);
        removeEventListener('keydown', resumeAudio);
      };
      addEventListener('pointerdown', resumeAudio);
      addEventListener('keydown', resumeAudio);
    }
  } else if (after === 'free') { show('s-title'); startRace('free'); }
  else if (after === 'qual') { const sel = pendingSel; pendingSel = 0; renderList(); show('s-list'); setTimeout(() => startQual(Math.floor(sel / 10), sel % 10), 400); }
  else if (after === 'cup') { openCups('s-title'); setTimeout(startCupStage, 400); }
  else if (after === 'campaign') { setTimeout(startCampaign, 200); }
  else if (after === 'profiles') { renderProfiles(); show('s-profiles'); }
  else if (after === 'garage') { renderList(); setTimeout(openGarage, 300); } else if (after === 'map') { renderMap(); show('s-map'); } else if (after === 'list') { renderList(); show('s-list'); } else show('s-title'); }
window.__dbg = { nature, wreckCop, spawnCop, photo, openCups, startCupStage, finishQuick, get CUP() { return CUP; }, applyBaked, stockWing, get audio(){return {ac,studio,fm,OPT,muted}}, resetCamera(){camH=null;}, cityLife,CROSS,traffic,SEG,localZone,DIST_ID,TRACK_LEN,BOSSES, loadCarModel: (id) => loadCarModel(id), measureCar, THREE, ENV_PLAN, scene, camera, openGarage, applyKit, CARS, ROADS, PLAZAS, renderList, startQual, qualsReady, show, STASH, EVENTS, COLL, openWorldMap, get WP() { return WP; }, trackPoint, headingAt, DG, DR, COVERS, BREAKERS, heli, startPursuit, SAVE, player, rival, extras, get field() { return field; }, get RT() { return RT; }, startRace, keys, P, N, POL, cops, get state() { return state; } };
