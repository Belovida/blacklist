// Short excitation and damped panel resonances. Banks are built once per context.
const limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function bank(ac){
 const sr=ac.sampleRate;
 let seed=37935;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function sample(duration,fill){
  const b=ac.createBuffer(1,Math.ceil(duration*sr),sr),d=b.getChannelData(0);
  function grain(t,sec,level,cut,ring=0,tone=0){
   const start=Math.floor(t*sr),n=Math.min(d.length-start,Math.floor(sec*sr));
   let lo=0,sub=0,a=0,b=0;
   const damp=Math.exp(-5/Math.max(1,n)),coef=2*damp*Math.cos(6.283185*ring/sr),k=1-Math.exp(-cut*6.283185/sr);
   for(let i=0;i<n;i++){
    lo+=k*(2*rand()-1-lo);sub+=.037*(lo-sub);
    const x=lo-sub,phase=i/n;
    const env=Math.min(1,i/(sr*.00065))*Math.exp(-phase*5)*(1-phase);
    let v=x;
    if(ring){
     const y=coef*a-damp*damp*b+x*(i<sr*.006?1:.015);b=a;a=y;
     v+=(a-b)*tone;
    }
    d[start+i]+=v*env*level;
   }
  }
  fill(grain,d);
  let peak=.001;
  for(const x of d)peak=Math.max(peak,Math.abs(x));
  for(let i=0;i<d.length;i++)d[i]=.92*Math.tanh(d[i]*1.7/peak);
  return b;
 }
 const body=[],crunch=[],brick=[],chips=[];
 for(let j=0;j<3;j++){
  body.push(sample(.46,(g,d)=>{
   g(.001,.054,1,2200);g(.014,.15,.68,680);
   for(const [f,v,dt,dec] of [[89,.74,.002,.075],[138,.42,.009,.052],[201,.21,.013,.039],[63,.36,.042,.071]]){
    const freq=f*(.91+rand()*.19),start=Math.floor(sr*dt);
    for(let i=start;i<d.length;i++){
     const t=(i-start)/sr;
     d[i]+=v*(1-Math.exp(-900*t))*Math.exp(-t/dec)*Math.sin(6.283185*freq*(t+.004*(1-Math.exp(-36*t))));
    }
   }
  }));
  crunch.push(sample(.68,g=>{
   for(let k=0;k<5;k++){
    const start=.006+k*(.036+rand()*.033),a=1-k*.142;
    g(start,.27,a,1600,230+rand()*520,.078);
    for(let i=0;i<11;i++)g(start+rand()**2*.081,.007+rand()*.046,(.3+rand())*a,1300+rand()*4100);
   }
  }));
  brick.push(sample(.57,g=>{
   g(.001,.095,1.4,3800);g(.005,.33,1.3,500,178+rand()*130,.065);
   for(let i=0;i<32;i++)g(.025+rand()**2*.35,.013+rand()*.035,.18+rand()*.34,660+rand()*2600);
  }));
  chips.push(sample(1.14,g=>{
   for(let i=0;i<68;i++){
    const t=rand()**2*.94;
    g(t,.034+rand()*.142,(1-t)*(.32+.68*rand()),6600,2100+rand()*5000,.19);
   }
  }));
 }
 const grind=sample(1.2,(g,d)=>{
  let low=0,mid=0;
  for(let i=0;i<d.length;i++){
   low+=.06*(2*rand()-1-low);mid+=.44*(low+2*rand()-1-mid);
   d[i]=(.23*mid+.53*low)*(.56+.2*Math.sin(127*i/sr)+.17*Math.sin(43*i/sr));
  }
  for(let k=0;k<112;k++)g(rand()*1.15,.035+rand()*.13,.12+.24*rand(),1200+rand()*2900,370+rand()*1430,.042);
  for(let k=0;k<256;k++){d[k]*=k/256;d[d.length-1-k]*=k/256;}
 });
 return {body,crunch,brick,chips,grind};
}
export function collisionAudio(ac,out){
 const buffers=bank(ac);
 let variant=0,last=-1,lastPower=0,slide;
 function channel(x){
  const p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();
  if(p.pan)p.pan.value=limit(x,-1,1);p.connect(out);return p;
 }
 function crash(power=1,kind='metal',side=0,weight=1){
  const t=ac.currentTime,p=limit(power);
  if(p<.025||t-last<.105&&p<lastPower+.26)return;
  last=t;lastPower=p;
  variant=(variant+1+Math.floor(Math.random()*2))%3;
  const rate=limit(1/Math.sqrt(weight),.77,1.22)*(.95+.1*Math.random());
  const wall=kind==='wall',level=.052+.48*p**.75;
  function layer(pool,amp,delay,pitch,cut,pan){
   const src=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();
   src.buffer=pool[variant];src.playbackRate.value=rate*pitch;
   f.type='lowpass';f.frequency.value=cut;f.Q.value=.57;
   g.gain.value=level*amp;src.connect(f);f.connect(g);g.connect(channel(pan));src.start(t+delay);
  }
  layer(buffers.body,wall?1.06:.92,0,1.13-.21*p,480+1250*p,side*.44);
  layer(wall?buffers.brick:buffers.crunch,.3+.64*p,.002,1.27-.29*p,1520+6100*p,side);
  if(kind==='rail')layer(buffers.crunch,.35,.062,1.7,5500,side);
  if(p>.35)layer(buffers.body,.12+p*.21,.063+.094*Math.random(),1.37,540,-side*.28);
  if(kind==='glass'||kind==='metal'&&p>.84)layer(buffers.chips,kind==='glass'?.72:.31,.049,1,7900,side*.83);
  if(p>.55)layer(buffers.brick,.18*p,.2+Math.random()*.08,1.26,3780,-side*.52);
 }
 function scrape(power=.5,side=0){
  const now=ac.currentTime,p=limit(power);
  if(p<.05)return;
  if(!slide||now>slide.end-.018){
   const source=ac.createBufferSource(),gain=ac.createGain(),filter=ac.createBiquadFilter(),pan=channel(side);
   source.buffer=buffers.grind;source.loop=true;source.connect(filter);filter.connect(gain);gain.connect(pan);
   gain.gain.value=0;source.start(now,Math.random());slide={source,gain,filter,pan};
  }
  const {source,gain,filter,pan}=slide;
  if(pan.pan)pan.pan.setTargetAtTime(limit(side,-1,1),now,.02);
  filter.frequency.setTargetAtTime(920+4300*p,now,.042);
  source.playbackRate.setTargetAtTime(.65+p*.72,now,.025);
  const g=gain.gain,v=g.value;
  g.cancelScheduledValues(now);g.setValueAtTime(v,now);g.linearRampToValueAtTime(.045+.21*p,now+.022);
  g.setTargetAtTime(0,now+.075,.038);slide.end=now+.28;source.stop(slide.end);
 }
 return {crash,scrape};
}
