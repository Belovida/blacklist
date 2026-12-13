// Render a playable demo using the same audio graph as the release.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const bundle=await build({stdin:{contents:`
 import {soundscape} from './src/soundscape.js';
 import {createCarAudio,CAR_SOUND} from './src/car-audio.js';
 import {STATIONS,catalog} from './src/music.js';
 window.soundTest={soundscape,createCarAudio,CAR_SOUND,STATIONS,catalog};`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
try{
 const page=await browser.newPage();page.on('pageerror',e=>console.error('AUDIO error',e.message));
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 const data=await page.evaluate(async sample=>{
  const {soundscape,createCarAudio,CAR_SOUND,STATIONS,catalog}=window.soundTest;
  window.ART={'engine-wav':sample};
  const rate=32000,dur=40,ac=new OfflineAudioContext(2,rate*dur,rate);
  const opts={sfx:1,fx:.88,city:.8,ui:.83,music:.8,output:0};
  const s=soundscape(ac,ac.destination,opts,false),car=createCarAudio(ac,s.engine,'tuner',s.effects);
  const player={x:0,z:0,h:0},other={x:-3,z:26,lap:1,speed:28},cop={mode:'chase',x:5,z:-20};
  await ac.decodeAudioData(Uint8Array.from(atob(sample),x=>x.charCodeAt(0)).buffer);
  // Advance game time deterministically in the offline renderer.
  const points=[];
  for(let j=1;j<dur*20;j++)points.push(ac.suspend(j/20));
  const output=ac.startRendering();
  for(let j=1;j<dur*20;j++){
    await points[j-1];
    const t=j/20,on=t>=6&&t<32,speed=Math.min(81,Math.max(0,t-9)*5.7),heat=t>=21&&t<28?3:0;
    const key=t<6?'title':t<20?'':t<31?'final':t<33?'':'garage';
    s.director(key,t<25?.54:.94,key==='final'?1:0);s.score.pump();
    if(j===120)s.cue('launch','tuner');
    if([121,141,161].includes(j))s.cue('count');
    if(j===180)s.cue('go');
    if(j===370)s.cue('near',.88);
    if(j===560)s.cue('escape');
    if(j===640)s.cue('win');
    if(j===706)s.cue('rev','muscle');
    car.update(.05,{speed,active:on,gas:t>9&&t<30&&!(t>17&&t<18),slip:t>16&&t<17?.66:0,boost:t>19&&t<20.7,rain:t>17,tuning:1});
    other.z=(18.5-t)*22;cop.z=-6-(t-24)**2*2;
    s.city({on,speed,player,vehicles:[other],zone:t<14?'downtown':'pier',heat,police:[cop],covered:t>13&&t<15,heli:!!heat,rain:t>17,surface:'road',view:0});
    await ac.resume();
  }
  const render=await output;s.score.stop();
  const l=render.getChannelData(0),r=render.getChannelData(1),pcm=new Int16Array(l.length*2);
  let peak=0;const energy=Array(8).fill(0);
  for(let i=0;i<l.length;i++){
   peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));energy[Math.floor(i/(rate*5))]+=(l[i]**2+r[i]**2)/(rate*10);
   pcm[i*2]=Math.round(Math.max(-1,Math.min(1,l[i]))*32767);pcm[i*2+1]=Math.round(Math.max(-1,Math.min(1,r[i]))*32767);
  }
  const u=new Uint8Array(pcm.buffer);let raw='';
  for(let i=0;i<u.length;i+=24576)raw+=btoa(String.fromCharCode(...u.subarray(i,i+24576)));
  return {raw,peak,rms:energy.map(v=>Math.sqrt(v)),profiles:Object.keys(CAR_SOUND).length,channels:STATIONS.length,files:new Set(STATIONS.flatMap(x=>x.tracks.map(t=>t.file))).size,total:catalog.length};
 },fs.readFileSync('audio/idle.txt','utf8').trim());
 const {raw,...stats}=data;console.log('AUDIO',JSON.stringify(stats));
 assert.equal(stats.profiles,31);assert.equal(stats.channels,8);assert.equal(stats.files,60);
 assert(stats.peak<1&&stats.peak>.04);assert(stats.rms.every(n=>n>.002));
 fs.mkdirSync('audio-demo',{recursive:true});fs.writeFileSync('audio-demo/OWEDRIVE-4.1.pcm',Buffer.from(raw,'base64'));
}finally{await browser.close()}
