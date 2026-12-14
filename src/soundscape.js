import { createScore } from './score.js';
import { CAR_SOUND } from './car-audio.js';
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
export function soundscape(ac,master,opt,mobile){
 const node=(dest,value=1)=>{const g=ac.createGain();g.gain.value=value;g.connect(dest);return g};
 const set=(p,v,time=.06)=>p.setTargetAtTime(v,ac.currentTime,time);
 const eq=ac.createBiquadFilter(),comp=ac.createDynamicsCompressor();
 eq.type='highpass';eq.Q.value=.71;eq.connect(comp);
 // A clean -2 dB margin, then a soft knee only above the regular programme level.
 const limiter=ac.createWaveShaper(),trim=ac.createGain();trim.gain.value=.79;
 limiter.curve=Float32Array.from({length:2049},(_,i)=>{
   const x=i/1024-1,a=Math.abs(x);
   return a<=.72?x:Math.sign(x)*(.72+.22*Math.tanh((a-.72)/.22));
 });
 comp.connect(trim);trim.connect(limiter);limiter.connect(master);
 comp.threshold.value=-9;comp.ratio.value=10;comp.attack.value=.003;comp.release.value=.18;
 const engine=node(eq),ambient=node(eq),effects=node(eq),ui=node(eq),music=node(eq),fmVolume=node(eq),radio=node(fmVolume,0),scoreBus=node(music,0);
 const score=createScore(ac,scoreBus),delay=ac.createDelay(),wet=node(eq,0),lp=ac.createBiquadFilter();
 delay.delayTime.value=.118;engine.connect(delay);effects.connect(delay);lp.frequency.value=2600;delay.connect(lp);lp.connect(wet);
 const pan=(dest,x=0)=>{if(!ac.createStereoPanner)return node(dest);const p=ac.createStereoPanner();p.pan.value=x;p.connect(dest);return p};
 const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function hit(bus,f,end,dur,v,wave='sine',wait=0,x=0){
   if(ac.state==='closed'||!v)return;
   const t=ac.currentTime+wait,env=node(x?pan(bus,x):bus,0),isNoise=wave==='noise';
   const o=isNoise?ac.createBufferSource():ac.createOscillator();
   if(isNoise){o.buffer=noise;const filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=1.4;
    filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(end,t+dur);filter.connect(env);o.connect(filter)}
   else{o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);o.connect(env)}
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+Math.min(.018,dur*.07));
   env.gain.exponentialRampToValueAtTime(.00006,t+dur);o.start(t);o.stop(t+dur+.025);
 }
 function cue(id,q=0){
   const chord=(notes,bus=ui,vol=.078)=>notes.forEach((f,i)=>hit(bus,f,f,.39,vol,'triangle',i*.094));
   switch(id){
     case 'click':hit(ui,1730,650,.045,.056,'noise');hit(ui,500,230,.069,.034);break;
     case 'page':hit(ui,1300,350,.17,.067,'noise');break;
     case 'map':hit(ui,450,4500,.19,.1,'noise');chord([370,554]);break;
     case 'install':for(let i=0;i<5;i++){hit(ui,3400,1300,.068,.115,'noise',i*.048);hit(ui,210,95,.09,.082,'triangle',i*.048)}break;
     case 'cash':chord([554,830,1109]);break;
     case 'warn':hit(effects,180,84,.24,.09,'triangle');break;
     case 'near':hit(effects,840,2600,.18,.14,'noise',0,q);hit(effects,1800,420,.42,.136,'noise',.07,-q);if(Math.random()<.33)hit(effects,398,342,.22,.043,'square',.13,q);break;
     case 'radio':hit(ui,2400,650,.21,.107,'noise');chord([277,415]);break;
     case 'count':hit(effects,440,440,.15,.12);break;
     case 'go':hit(effects,880,880,.38,.14);hit(effects,135,47,.26,.19);break;
     case 'perfect':chord([830,1244],effects,.09);break;
     case 'good':hit(effects,545,610,.13,.071);break;
     case 'bad':hit(effects,275,108,.27,.076,'triangle');hit(effects,1500,340,.26,.11,'noise');break;
     case 'pass':chord([494,740],effects,.058);break;
     case 'win':chord([294,440,554,659,880],ui,.095);break;
     case 'loss':case 'busted':chord([370,330,277,185]);break;
     case 'escape':chord([330,494,587,740],effects);break;
     case 'launch':case 'rev':{
       const p=CAR_SOUND[q]||CAR_SOUND.tuner;
       if(id==='launch')for(let i=0;i<3;i++)hit(engine,430,95,.15,.12,'noise',i*.077);
       const offset=id==='launch'?.21:0;
       for(const [harm,vol] of [[.5,.105],[1,.081],[2,.045],[3,.024]]){
        const o=ac.createOscillator(),g=node(engine,0),t=ac.currentTime+offset;
        o.type=p.electric?'sine':harm===1?p.wave:'triangle';
        o.frequency.setValueAtTime(p.base*harm,t);o.frequency.exponentialRampToValueAtTime(p.top*harm,t+.55);o.frequency.exponentialRampToValueAtTime(p.base*harm,t+1.75);
        g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.1);g.gain.linearRampToValueAtTime(vol*1.4,t+.54);g.gain.exponentialRampToValueAtTime(.0001,t+1.92);
        o.connect(g);o.start(t);o.stop(t+2);
       }
       if(p.turbo)hit(engine,4600,1200,.39,p.turbo*.09,'noise',offset+.58);
       break;
     }
   }
 }
 function bed(freq,wave='noise',dest=ambient){
   const stereo=pan(dest),gain=node(stereo,0);let src,f;
   if(wave==='noise'){
     src=ac.createBufferSource();src.loop=true;src.buffer=noise;const filter=ac.createBiquadFilter();
     filter.type='bandpass';filter.Q.value=.78;src.connect(filter);filter.connect(gain);f=filter.frequency;
   }else{src=ac.createOscillator();src.type=wave;src.connect(gain);f=src.frequency}
   f.value=freq;src.start(0,wave==='noise'?Math.random():0);
   return (vol=0,hz=freq,x=0,tc=.1)=>{set(gain.gain,vol,tc);set(f,hz,tc);if(stereo.pan)set(stereo.pan,clamp(x,-1,1),tc)};
 }
 const air=bed(450),spray=bed(940),rotor=bed(64,'triangle',effects),siren=bed(780,'triangle',effects),alt=bed(520,'sine',effects);
 const engines=Array.from({length:mobile?3:6},()=>({play:bed(85,'triangle'),road:bed(470),car:null}));
 const districts={
   pier:[790,.086],spillway:[580,.103],port:[175,.108],railyard:[540,.035],
   vista:[280,.052],highway:[390,.07],hills:[1150,.025],downtown:[235,.061]
 };
 let deadline=0,oldZone='',bumpAt=0,beepAt=0,sideAt=0,lastD=new WeakMap(),nextMix=0,lastMusic='',lastHeat=-1,duck=0,prevTime=0;
 function mix(){
   set(ambient.gain,opt.city);set(effects.gain,opt.fx);set(ui.gain,opt.ui);set(engine.gain,opt.sfx);
   set(eq.frequency,[28,75,34][opt.output]||28);
   comp.threshold.value=[-9,-17,-12][opt.output]||-9;
   set(music.gain,opt.music);set(fmVolume.gain,opt.fmVolume??.82);
 }
 mix();
 // Fade out before opening the other path. Heat changes must not reopen a gate.
 function gate(gain,target,t,wait=0){
   const value=gain.value;
   gain.cancelScheduledValues(t);
   gain.setValueAtTime(value,t);
   if(wait){gain.linearRampToValueAtTime(0,t+.014);gain.setValueAtTime(0,t+wait)}
   gain.linearRampToValueAtTime(target,t+wait+.018);
 }
 function director(key,level,rank=0,listen=false){
   if(listen){key='';rank=0;level=0}
   if(lastMusic===key&&lastHeat===level&&rank===director.rank&&director.radio===listen)return;
   const change=director.radio!==listen||Boolean(lastMusic)!==Boolean(key);
   lastMusic=key;lastHeat=level;director.rank=rank;director.radio=listen;
   if(key)score.select(key,level,rank);
   else score.stop();
   if(change){
    const now=ac.currentTime;
    gate(scoreBus.gain,key?(key==='escape'||rank?.73:.56):0,now,key?.023:0);
    gate(radio.gain,listen?1:0,now,listen?.023:0);
   }
 }
 function pulsing(t,offset=0){return .7+.3*Math.sin(t*1.45+offset)}
 function incident(zone){
   const x=Math.random()>.5?.69:-.69;
   if(zone==='pier'||zone==='spillway'){
     hit(ambient,935,1440,.4,.019,'sine',0,x);hit(ambient,1250,880,.68,.022,'sine',.23,x);
   }else if(zone==='port'){
     for(const h of [94,141,188])hit(ambient,h,h*.988,1.95,.032,'triangle',0,x);
     hit(ambient,1500,360,.35,.079,'noise',1.15,-x);
   }else if(zone==='hills'){
     for(let j=0;j<4;j++)hit(ambient,3470,4010,.083,.009,'sine',j*.11,x);
   }else if(zone==='railyard'){
     for(let j=1;j<=4;j++)hit(ambient,392*j,391*j,1.75,.039/j,'sine',0,x);
   }else if(zone==='vista'){
     for(let j=0;j<4;j++){hit(ambient,95,46,.26,.092,'sine',.52*j,x);hit(ambient,880,440,.12,.018,'triangle',.52*j+.26,x)}
   }else if(zone==='downtown'){
     [343,412].forEach(f=>hit(ambient,f,f*.99,.4,.015,'square',0,x));
   }else hit(ambient,280,1280,.87,.07,'noise',0,x);
 }
 function city({on,zone,player:p,vehicles,police,heat,heli,covered,rain,surface,speed,view}){
   const now=ac.currentTime;
   if(now<nextMix&&on===city.active)return;
   const dt=Math.max(.025,now-prevTime);prevTime=now;nextMix=now+.04;city.active=on;
   set(wet.gain,on&&covered?.32:0,.16);
   if(!on){air();spray();rotor();siren();alt();engines.forEach(v=>{v.play();v.road();v.car=null});nextMix=now+.25;return}
   const [freq,vol]=districts[zone]||districts.vista;
   const env=(covered?.18:1)*clamp(1-speed/100,.19,1);
   air(vol*env*pulsing(now),freq,.17*Math.sin(now*.7),.58);
   spray(rain?.047+.018*pulsing(now):0,1900,-.23,.26);
   if(zone!==oldZone){deadline=now+.8;oldZone=zone}
   if(now>deadline&&env>.32){incident(zone);deadline=now+4+Math.random()*7}
   if(speed>7&&now>bumpAt&&['stone','steel','dirt'].includes(surface)){
     hit(effects,surface==='steel'?184:104,52,.13,surface==='dirt'?.03:.05,'triangle');
     bumpAt=now+clamp((surface==='steel'?9:3)/speed,.09,.6);
   }
   const cs=Math.cos(p.h),sn=Math.sin(p.h);
   function spatial(c){
     const pos=c.car?.g.position||c,x=pos.x-p.x,z=pos.z-p.z,d=Math.max(1,Math.hypot(x,z));
     const pan=(sn*z-cs*x)/d*(opt.output===2?.95:.77);
     return {d,pan,c};
   }
   const near=vehicles.map(spatial).filter(a=>a.d<92).sort((a,b)=>a.d-b.d).slice(0,engines.length);
   const rec=new WeakMap();
   for(const v of engines)if(!near.some(a=>a.c===v.car)){v.car=null;v.play();v.road()}
   for(const a of near){
     const {c,d,pan}=a, v=engines.find(v=>v.car===c)||engines.find(v=>!v.car);
     if(!v)continue;v.car=c;
     const diff=clamp(((lastD.get(c)??d)-d)/dt,-110,110),doppler=340/(340-diff);
     rec.set(c,d);
     const rival=c.lap!=null,level=(1-d/92)/(1+.042*d)*(view===1?.73:1);
     const speed=Math.abs(c.speed||0);
     v.play((rival?.085:.049)*level,(rival?c.enginePitch||78:52+Math.abs(c.d||0)*2)*(1+(speed%16)*.046)*doppler,pan,.05);
     v.road(.076*level,440+speed*13+Math.abs(diff)*6,pan,.065);
     if(diff>10&&d<9&&!rival&&now>beepAt){hit(ambient,360,318,.25,.032,'square',0,pan);beepAt=now+4}
   }
   lastD=rec;
   const nearest=heat&&police.filter(c=>c.mode==='chase'||c.mode==='block').map(spatial).sort((a,b)=>a.d-b.d)[0];
   const level=nearest?.065/(1+nearest.d/28):0;
   siren(level,770+290*Math.sin(now*(heat>=3?9:3.9)),nearest?.pan||0);
   alt(heat>=2?level*.62:0,650+180*Math.sin(now*14),-(nearest?.pan||0));
   rotor(heli&&!covered?.028*(1+.64*Math.sin(now*62)):0,62+Math.sin(now)*4,Math.cos(now*.64)*.7);
 }
 function dim(seconds=1.3){clearTimeout(duck);set(music.gain,opt.music*.42);set(fmVolume.gain,(opt.fmVolume??.82)*.68);duck=setTimeout(()=>{set(music.gain,opt.music,.22);set(fmVolume.gain,opt.fmVolume??.82,.22)},seconds*1000)}
 return {engine,ambient,ui,effects,radio,music,score,scoreBus,fmVolume,city,mix,cue,dim,director,hit};
}
