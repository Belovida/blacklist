// Sound of San Ardo • original instrumental scores. Pitches are scale degrees.
// A tune specifies tempo, key, chord roots, melody, groove and instrumentation.
const modes=[[0,2,3,5,7,8,10],[0,2,4,5,7,9,11],[0,2,3,5,7,9,10],[0,1,3,5,7,8,10]];
export const cuts=[
 ['Glowing Exit',111,38,'0526','42765942',0,0],
 ['Sundial',104,40,'3045','27435682',0,2],
 ['Boulevard Blue',116,36,'0564','96237432',0,0],
 ['Purple Glass',96,43,'1250','45864102',0,1],
 ['Southbound',121,41,'0634','74265432',0,2],
 ['Paper Plates',109,37,'0356','06987453',0,0],
 ['Side Pipes',144,40,'0263','00736420',1,3],
 ['Metal Rain',133,38,'0635','47600342',1,0],
 ['Pink Slip',102,37,'0362','30245014',2,2],
 ['Borrowed Time',91,42,'5043','96742534',2,0],
 ['Ardo Libre',98,38,'0465','24765842',3,2],
 ['Calle Oro',107,43,'0354','68754230',3,1],
 ['Azotea',93,41,'5204','91024586',3,0],
 ['Flash Point',171,41,'0562','87302464',4,0],
 ['Split Second',166,36,'6203','70469724',4,2],
 ['Copper Wire',177,39,'4035','23984674',4,3],
 ['Altitude',160,38,'0351','54962078',4,1],
 ['Wake',173,43,'5042','64983567',4,0],
 ['Overpass',168,40,'0456','24030746',4,2],
 ['Dead Signal',138,37,'0105','40104261',5,3],
 ['Night Watch',124,41,'0651','47403561',5,0],
 ['Darkroom',132,38,'0310','51042672',5,3],
 ['Last Call',145,36,'5064','01642730',5,0],
 ['Afterimage',128,42,'0321','76143650',5,3],
 ['Ferry Lights',81,40,'3504','64947530',6,1],
 ['Mirador',76,38,'0215','75428654',6,2],
 ['Sunday Service',92,43,'0543','72045634',6,1],
 ['Dawn Patrol',87,41,'5203','02473652',6,2],
 ['Ocean Air',83,36,'1450','85397654',6,1],
 ['First Light',78,42,'3051','24796427',6,1]
];
const themes={
 title:['San Ardo',102,38,'0526','42763542',0,0],
 garage:['Hayes Auto',86,38,'3056','42730246',2,2],
 list:['The Blacklist',112,38,'0154','42763510',5,3],
 debt:['Three Hundred Thousand',72,38,'5013','42760321',6,0],
 emma:['Seven Missed Calls',80,41,'3520','42768974',6,1],
 crane:['Crane',69,37,'0141','41030210',5,3],
 home:['Debt Paid',92,38,'0354','42768927',6,1],
 deal:['One Last Signature',73,38,'5104','42761021',6,3],
 air:['On the Air',115,38,'0345','42768297',0,2],
 escape:['Code Three',150,38,'0103','00471031',4,3],
 race:['Red Line',132,40,'0256','24766035',1,0],
 final:['Before Sunrise',154,38,'0526','42763542',4,0]
};
// Each rival enters on a distinct signature, keyed to the car and driving style.
Object.assign(themes,{
 rival10:['Heavyweight',108,38,'0035','00140321',1,3],
 rival9:['On Camera',148,41,'5364','25857942',5,2],
 rival8:['Clean Cut',174,36,'0412','07040357',4,3],
 rival7:['Two Lanes',126,43,'0304','47307436',3,0],
 rival6:['Blind Corner',141,37,'1530','41466207',5,3],
 rival5:['Shed Skin',129,40,'0625','74734062',0,2],
 rival4:['Immunity',117,36,'0421','04325114',2,3],
 rival3:['Intercept',168,39,'5106','12702064',4,0],
 rival2:['One Take',157,40,'0536','02567420',1,2]
});
const grooves=[
// kick, backbeat, bass pattern, lead rhythm
 ['048c','4c','02468ace','0368ad'],['0368ab','4c','023568ac','0469ce'],['03a','4c','037ac','0369be'],
 ['048c','3b','0378be','13689bd'],['0a','4c','026a','03569bd'],['038b','48c','0378b','0369cef'],['08','4c','068e','047be']
];
const midi=x=>440*2**((x-69)/12);
const has=(seq,n)=>seq.includes(n.toString(16));
const bank=new WeakMap();
function instruments(ac){
 if(bank.has(ac))return bank.get(ac);
 const sr=ac.sampleRate,inst={};
 function make(key,duration,fn){
   const buffer=ac.createBuffer(1,Math.ceil(duration*sr),sr),a=buffer.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=fn(i/sr,i)*Math.min(1,i/30,(a.length-i)/200);
   inst[key]=buffer;
 }
 const pi=Math.PI*2,s=Math.sin;
 let seed=73,prev=0;
 function noise(){seed=(seed*16807)%2147483647;return seed/1073741824-1}
 make('kick',.52,t=>s(pi*(50*t+2.6*(1-Math.exp(-60*t))))*Math.exp(-9*t)+.26*noise()*Math.exp(-150*t));
 make('snare',.32,t=>(.68*noise()+.44*s(187*pi*t))*Math.exp(-17*t));
 make('hat',.16,t=>{const n=noise(),out=n-prev;prev=n;return out*.56*Math.exp(-38*t)});
 make('bass',2.4,t=>Math.tanh(1.4*s(pi*55*t)+.27*s(pi*110*t)+.11*s(pi*165*t))*Math.exp(-.7*t));
 make('pad',4.5,t=>(.5*s(pi*220*t)+.35*s(pi*221*t)+.15*s(pi*440*t))*Math.min(1,t*5));
 make('keys',2.6,t=>(.6*s(pi*220*t+1.9*Math.exp(-5*t)*s(pi*440*t))+.3*s(pi*221*t))*Math.exp(-1.9*t));
 make('pluck',1.8,t=>(.58*s(pi*220*t)+.22*s(pi*440*t)+.14*s(pi*661*t)+.06*s(pi*1102*t))*Math.exp(-3.4*t));
 make('drive',1.5,t=>Math.tanh(2.1*s(pi*220*t)+1.38*s(pi*330*t)+.36*s(pi*439*t))*Math.exp(-1.6*t));
 make('bell',1.9,t=>(.5*s(pi*220*t)+.23*s(pi*445*t)+.16*s(pi*589*t))*Math.exp(-4*t));
 bank.set(ac,inst);return inst;
}
export function createScore(ac,out){
 const kit=instruments(ac),voices=new Set();
 let bus,delay,echo;
 function connect(){
 bus=ac.createGain();delay=ac.createDelay();echo=ac.createGain();
 bus.connect(out);delay.connect(echo);echo.connect(bus);echo.gain.value=.19;
 }
 connect();
 let seq=null,id='',next=0,index=0,timer=0,intensity=0,ended=null,rank=0;
 function note(kind,m,t,d,v,pan=0,send=false){
   const src=ac.createBufferSource(),amp=ac.createGain();
   src.buffer=kit[kind];if(m!=null)src.playbackRate.value=midi(m)/(kind==='bass'?55:220);
   amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(v,t+.008);
   amp.gain.setTargetAtTime(0,t+Math.max(.012,d*.75),Math.max(.01,d*.09));
   src.connect(amp);let dest=amp;
   if(pan&&ac.createStereoPanner){dest=ac.createStereoPanner();dest.pan.value=pan;amp.connect(dest)}
   dest.connect(bus);if(send)dest.connect(delay);
   voices.add(src);src.onended=()=>voices.delete(src);src.start(t);src.stop(t+d*1.38+.035);
 }
 function step(t,i){
   const [,bpm,base,chords,mel,style,mode]=seq,sp=15/bpm,k=i%16,bar=i>>4;
   const [kick,sn,bass,rhythm]=grooves[style],scale=modes[mode],root=+chords[bar%4];
   const pitch=d=>base+12*Math.floor(d/7)+scale[d%7];
   const story=['crane','debt','emma','deal'].includes(id);
   const section=Math.floor(bar/4)%8,radio=id.startsWith('fm');
   const heat=radio?[.42,.68,.9,.8,.32,.85,.99,.58][section]:intensity;
   const drum=story?.18:heat<.26?.36:1;
   if(has(kick,k)||(heat>.82&&k===14))note('kick',null,t,.43,.29*drum);
   if(has(sn,k))note('snare',null,t,.22,.157*drum,.07);
   if(k%2===0||heat>.75)note('hat',null,t+(k%2?.011:0),.09,(k%4===2?.077:.042)*drum,k%4?.34:-.3);
   if(has(bass,k)&&(!story||k===0))note('bass',pitch(root)-(root>4?12:0),t,sp*(heat>.6?1.84:3.2),k===0?.2:.146);
   if(k===0||k===8&&heat>.67){
    [0,2,4].forEach((d,j)=>note(style===1?'drive':style===3?'keys':'pad',pitch(root+d+7),t+.014*j,sp*(style===1?5:heat>.67?8:15),style===1?.049:.077,(j-1)*.48));
   }
   const riff=radio?section!==0||bar>1:heat>.22||k%4===0;
   if(riff&&has(rhythm,k)&&(!story||k<9)){
     const loc=(rhythm.indexOf(k.toString(16))+bar*2+rank)%8;
     const degree=+mel[section===4?7-loc:loc]+(section===6&&k>7?7:0);
     note(['pluck','drive','keys','pluck','keys','bell','keys'][style],pitch(14+degree),t,sp*(k%4?1.55:3.2),story?.118:.099,k%3?.18:-.18,true);
   }
   if(heat>.66&&has('26ae',k))note('pluck',pitch(7+root+[4,2,7,4][k>>2]),t,sp*1.3,.063,-.32,true);
   if(k===15&&bar%4===3&&heat>.55)note('snare',null,t,.1,.096,-.22);
 }
 function pump(){
   if(!seq||ac.state==='closed')return;
   if(next<ac.currentTime-.2)next=ac.currentTime+.02;
   while(next<ac.currentTime+.18){
     if(ended&&index>=16*48){const cb=ended;ended=null;seq=null;cb();return}
     step(next,index++);next+=15/seq[1];
   }
 }
 function select(key,heat=.35,boss=0,cb=null){
   intensity=heat;rank=boss;
   if(id===key&&seq)return;
   if(!bus)connect();
   id=key;seq=key.startsWith('fm')?cuts[+key.slice(2)]:themes[key];ended=cb;
   clearInterval(timer);index=0;next=ac.currentTime+.055;
   if(seq){delay.delayTime.value=45/seq[1];pump();timer=setInterval(pump,55)}
 }
 return {select,pump,get beat(){return index},seek(beat){index=beat},get name(){return seq?.[0]},stop(){
   seq=null;id='';ended=null;clearInterval(timer);
   if(!bus)return;
   const now=ac.currentTime,oldBus=bus,oldEcho=echo,oldDelay=delay;
   oldBus.gain.setValueAtTime(1,now);oldBus.gain.linearRampToValueAtTime(0,now+.012);
   for(const src of voices)src.stop(now+.014);
   voices.clear();bus=null;delay=null;echo=null;
   setTimeout(()=>{oldBus.disconnect();oldDelay.disconnect();oldEcho.disconnect()},80);
 }};
}
