import { cuts, createScore } from './score.js';
const TRACKS = [
  { title: 'Me Robo El Show', file: 'music/me-robo-el-show.mp3' },
  { title: 'Sacúdete', file: 'music/sacudete.mp3' },
  { title: 'Sueños Perdidos', file: 'music/suenos-perdidos.mp3' },
  { title: 'Sola Solita', file: 'music/sola-solita.mp3' },
  { title: 'I Owe, So I Drive', file: 'music/i-owe-so-i-drive.mp3' },
  { title: 'Low', file: 'music/low.mp3' },
  { title: 'Storm Surge', file: 'music/storm-surge.mp3' },
  { title: 'Ghost in the Haze', file: 'music/ghost-in-the-haze.mp3' },
  { title: 'Leave a Legacy', file: 'music/leave-a-legacy.mp3' },
  { title: 'No, I’m Running', file: 'music/no-im-running.mp3' },
  { title: 'End of the Road', file: 'music/end-of-the-road.mp3' },
  { title: 'Drive Me Out of the Dark', file: 'music/drive-me-out-of-the-dark.mp3' },
  { title: 'Red Flag', file: 'music/red-flag.mp3' },
  { title: 'Hard Wired, Born Blind', file: 'music/hard-wired-born-blind.mp3' },
  { title: 'Rich', file: 'music/rich.mp3' },
  { title: 'City Life', file: 'music/city-life.mp3' },
  { title: 'Give It Up', file: 'music/give-it-up.mp3' },
  { title: 'Singularity', file: 'music/singularity.mp3' },
  { title: 'Tiny Spaceships', file: 'music/tiny-spaceships.mp3' },
  { title: 'Silent Grey', file: 'music/silent-grey.mp3' },
  { title: 'Disappointment Room', file: 'music/disappointment-room.mp3' },
  { title: 'That’s On You', file: 'music/thats-on-you.mp3' },
  { title: 'Made It Out Alive', file: 'music/made-it-out-alive.mp3' },
  { title: 'Extremely Bizarre Love Triangle', file: 'music/extremely-bizarre-love-triangle.mp3' },
];

// Third station: guitar rock with vocals (all CC BY from ccMixter, see CREDITS.md).
const ROCK = [
  { title: 'Come Home', file: 'music/come-home.mp3' },
  { title: 'Where You Are Now', file: 'music/where-you-are-now.mp3' },
  { title: 'Hard Wired, Born Blind', file: 'music/hard-wired-born-blind.mp3' },
  { title: 'Numbers', file: 'music/numbers.mp3' },
  { title: 'This Is the World We Wanted', file: 'music/world-we-wanted.mp3' },
  { title: 'City Life', file: 'music/city-life.mp3' },
  { title: 'Could Be', file: 'music/could-be.mp3' },
  { title: 'Singularity', file: 'music/singularity.mp3' },
  { title: "The Remixin' Blues", file: 'music/remixin-blues.mp3' },
];


const files=[...new Map([...TRACKS,...ROCK].map(t=>[t.file,t])).values()];
const all=files.concat(cuts.map(([title],i)=>({title,file:'fm'+i})));
const preset=(id,name,tag,tint,mp3,beats=[])=>({id,name,tag,tint,tracks:[...mp3.map(i=>files[i]),...beats.map(i=>all[30+i])]});
export const STATIONS=[
 preset('nightshift','Night Shift 106.3','SYNTHWAVE','#ff7497',[],[0,1,2,3,4,5]),
 preset('redline','Redline 98.4','ROCK','#ff5533',[24,25,13,26,27,15,28,17,29,12,16,18,19,20,21,22,23],[6,7]),
 preset('west','West Coast 92.7','HIP-HOP','#ffd05f',[5,6,8,9,10,14],[8,9]),
 preset('fuego','Fuego 101.5','LATIN','#ff9145',[0,1,2,3],[10,11,12]),
 preset('velocity','Velocity 104.8','DRUM & BASS','#40e6df',[],[13,14,15,16,17,18]),
 preset('after','Afterhours 88.9','PHONK','#b294ff',[],[19,20,21,22,23]),
 preset('pacific','Pacific FM 95.2','CHILL','#78c1fc',[],[24,25,26,27,28,29]),
 preset('owd','OWEDRIVE','ORIGINALS','#ffb578',[4,7,11])
];
export const STATION_NAME=STATIONS[0].name;
export const catalog=all;
export function createRadio(ac,out,onChange,station=0){
 const storage='owd_deck_41';
 let saved={},fav=new Set(),enabled=false,audible=false,deck=-1,failed=0,current=null,last=0,queue=[],history=[];
 try{saved=JSON.parse(sessionStorage.getItem(storage)||'{}');fav=new Set(JSON.parse(localStorage.getItem('owd_star')||'[]'))}catch{}
 const bus=ac.createGain();bus.gain.value=0;bus.connect(out);
 const decks=[0,1].map(()=>{
   const gain=ac.createGain(),audio=new Audio();audio.preload='none';gain.gain.value=0;gain.connect(bus);
   ac.createMediaElementSource(audio).connect(gain);
   const score=createScore(ac,gain);
   audio.onended=()=>{if(active()?.audio===audio&&current?.file.startsWith('music/'))next()};
   audio.onerror=()=>{if(active()?.audio===audio&&current?.file.startsWith('music/')&&enabled&&failed++<STATIONS[station].tracks.length)setTimeout(()=>{if(active()?.audio===audio&&enabled)next()},200)};
   audio.onplaying=()=>{failed=0};
   return {audio,gain,score};
 });
 function active(){return decks[deck]}
 const synthetic=()=>current?.file.startsWith('fm');
 function play(){
   if(!enabled||!audible||!active())return;
   if(synthetic()){const d=active();if(!d.score.name){d.score.select(current.file,.7,0,next);if(d.resume)d.score.seek(d.resume);d.resume=0}}
   else if(active().audio.paused)active().audio.play().catch(()=>{});
 }
 function save(){
   if(!current)return;
   const time=synthetic()?active().score.beat:active().audio.currentTime;
   try{sessionStorage.setItem(storage,JSON.stringify({id:STATIONS[station].id,file:current.file,time,queue:queue.map(t=>t.file)}))}catch{}
 }
 function stop(d){d.audio.pause();if(d.score.name)d.resume=d.score.beat;d.score.stop()}
 function load(t,seek=0){
   if(!t)return;
   if(current)history.push(current);if(history.length>40)history.shift();
   const prev=active(),now=ac.currentTime;
   if(prev){
    const p=prev.gain.gain,v=p.value;p.cancelScheduledValues(now);p.setValueAtTime(v,now);p.linearRampToValueAtTime(0,now+.014);
    clearTimeout(prev.t);prev.t=setTimeout(()=>{if(active()!==prev)stop(prev)},32);
   }
   deck=(deck+1)%2;current=t;const d=active();clearTimeout(d.t);stop(d);d.resume=0;
   d.gain.gain.cancelScheduledValues(now);d.gain.gain.setValueAtTime(0,now);
   d.gain.gain.setValueAtTime(0,now+.02);d.gain.gain.linearRampToValueAtTime(synthetic()?.72:.34,now+.056);
   if(!synthetic()){
     d.audio.src=window.__ASSETS?.[t.file]||t.file;
     if(seek>0)d.audio.currentTime=seek;
   }
   play();if(synthetic()&&seek>0)d.score.seek(seek);save();onChange?.();
 }
 function next(){
   if(!queue.length){
     queue=STATIONS[station].tracks.slice();
     for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}
     if(queue[0]===current)queue.push(queue.shift());
   }
   load(queue.shift());
 }
 function sync(){
   const on=enabled&&audible;
   const t=ac.currentTime,v=bus.gain.value;
   bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(v,t);bus.gain.linearRampToValueAtTime(on?1:0,t+.016);
   clearTimeout(last);
   if(!on){save();last=setTimeout(()=>{if(!enabled||!audible)decks.forEach(stop)},36);return}
   if(!current){
     const list=STATIONS[station],resume=saved?.id===list.id&&list.tracks.find(t=>t.file===saved.file);
     if(resume){queue=(saved.queue||[]).map(f=>list.tracks.find(t=>t.file===f)).filter(Boolean);load(resume,saved.time)}
     else next();
   }else play();
 }
 window.addEventListener('pagehide',save);
 return {
   get track(){return current?.title||''},get station(){return STATIONS[station].name},
   get file(){return current?.file},get favorites(){return all.filter(t=>fav.has(t.file))},
   get starred(){return fav.has(current?.file)},get selected(){return station},
   star(){if(!current)return;const f=current.file;fav.has(f)?fav.delete(f):fav.add(f);try{localStorage.setItem('owd_star',JSON.stringify([...fav]))}catch{}},
   choose(t){station=STATIONS.findIndex(s=>s.tracks.includes(t));queue=[];load(t)},
   setStation(i){if(i===station)return;station=i;queue=[];failed=0;next()},
   previous(){const t=history.pop();if(t){this.choose(t);history.pop()}else if(current){const list=STATIONS[station].tracks;load(list[(list.indexOf(current)+list.length-1)%list.length])}},
   next,save,retry:play,
   listen(on){if(audible!==on){audible=on;sync()}},
   setOn(on){if(enabled!==on){enabled=on;sync()}}
 };
}
