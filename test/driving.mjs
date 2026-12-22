import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chassis,draftPower,handling} from '../src/driving.js';
import {intro,chapters,writeCampaign,endings} from '../src/sunrise.js';
const source=readFileSync('src/game.js','utf8');
const ids=Array.from(source.split('const CARS = {')[1].split('};')[0].matchAll(/^  (\w+):/gm),m=>m[1]);
assert.deepEqual(ids.sort(),Object.keys(chassis).sort());
let cases=0;
for(const car of Object.values(chassis)){
 for(const wet of [true,false])for(const setup of ['street','slide','grip']){
  for(const speed of [-12,0,35,90])for(const tires of [-1,5]){
   const h=handling(car,wet,setup,tires,speed,true);
   assert(Object.values(h).every(n=>n>0&&Number.isFinite(n)));
   cases++;
  }
 }
 assert(handling(car,true,'street',1,50,true).brake<handling(car,false,'street',1,50,true).brake);
}
const p={x:0,z:0,speed:40,h:0},r={...p,z:12};
assert(draftPower(p,[r],0,1)>0);
for(const params of [{out:true},{x:7},{z:54},{z:-12},{h:Math.PI}])assert.equal(draftPower(p,[{...r,...params}],0,1),0);
const bosses=Object.fromEntries(Array.from({length:10},(_,i)=>[i+1,{pre:[{}]}]));
writeCampaign(bosses);
assert.equal(chapters.length,11);assert.equal(endings.length,3);
assert(bosses[1].after.length&&intro.length);
const html=readFileSync('web/index.html','utf8');
for(const p of [...intro,...Object.values(bosses).flatMap(b=>b.after||[]),...endings.flatMap(e=>e.pages)])assert(html.includes('"'+p.img+'": "data:image/'),p.img);
console.log(ids.length+' cars, '+cases+' handling cases, drafting and story artwork verified.');

for(const id of ['roof','workshop','envelope','last-duel','tank','diablo',...Array.from({length:8},(_,i)=>'rival'+(2+i))])assert(html.includes('"'+id+'": "data:image/'),id);

import {steerResponse,slideState} from '../src/driving.js';
import {styleFor,routing} from '../src/instruments.js';
assert.equal(styleFor('muscle').type,2);assert.equal(styleFor('tuner').type,0);assert.equal(styleFor('hyper').type,1);
const path=routing(Array.from({length:80},(_,i)=>({x:i,z:Math.sin(i)})),[]);
assert.equal(path({x:0,z:0},null).length,0);assert(path({x:0,z:0},{x:40,z:0}).length>=5);
for(const car of Object.values(chassis)){
 const run=fps=>{let v=0;for(let i=0;i<fps/2;i++)v=steerResponse(v,1,50,1/fps,car);return v};
 assert(Math.abs(run(30)-run(120))<.0001);
 assert(steerResponse(0,1,60,.05,car)<steerResponse(0,1,10,.05,car));
 const s={gas:true,slip:0,lift:0},a=slideState(s,.03,car,{yaw:1,lateral:1},{forward:35,lateral:8,steer:.78,gas:false,brake:false,hand:false,setup:'slide',help:1});
 assert(a.slide&&a.lateral<8&&a.turn>0)
}
console.log('PASS steering, lift-off, routing and instruments');

// night cups: every stage exists, points add up, the prize goes to the right place
{
 const {CUPS,FEATS,newCup,scoreCup,cupPlace,cupTable,cupPrize,claimFeats}=await import('../src/cups.js');
 const routes=readFileSync('src/city-routes.js','utf8'),types=source.split('const RACE_TYPES = {')[1].split('\n};')[0];
 for(const cup of CUPS){
  for(const [d,t] of cup.races){
   assert.ok(new RegExp(`\\['${d}',`).test(routes)||new RegExp(`^  ${d}: \\{`,'m').test(source),`${cup.id}: unknown track ${d}`);
   assert.ok(types.includes(`${t}:`),`${cup.id}: unknown race ${t}`);
  }
  const run=newCup(cup.id);cup.races.forEach(()=>scoreCup(run,1,['RICO','NOVA','JUNE']));
  assert.equal(run.pts.me,10*cup.races.length);assert.equal(cupPlace(run),1);assert.equal(cupPrize(cup,1),cup.cash);
 }
 const tie=newCup('harbor');scoreCup(tie,1,['RICO','NOVA','JUNE']);scoreCup(tie,2,['RICO','NOVA','JUNE']);
 assert.equal(tie.pts.me,tie.pts.RICO);assert.equal(cupTable(tie)[0][0],'me');
 const caught=newCup('harbor');assert.equal(scoreCup(caught,0,['NOVA','RICO','JUNE']).me,0);assert.equal(caught.pts.NOVA,10);assert.equal(cupPrize(CUPS[0],4),0);
 const save={cash:0,beaten:[10],stat:{wins:1}},first=claimFeats(save);
 assert.deepEqual(first.map(f=>f.id).sort(),['boss1','win1']);assert.equal(save.cash,1500);assert.equal(claimFeats(save).length,0);
 assert.equal(new Set(FEATS.map(f=>f.id)).size,FEATS.length);
 console.log('Cups and achievements verified');
}

// pursuit: distances in metres, one good driver can leave one patrol, a full net is harder
{
 const P=await import('../src/pursuit.js');
 for(const h of [1,2,3,4,5]){
  assert.equal(new Set(P.ROLES.map(r=>P.station(r,h,40).join())).size,4,'every unit has its own place');
  const places=P.ROLES.map(r=>P.station(r,h,40));
  for(const a of places)for(const b of places)if(a!==b)assert(Math.abs(a[0]-b[0])>4.4||Math.abs(a[1]-b[1])>2.2,'units do not share a place');
  assert(P.sight(h)>=85&&P.unitsWanted(h,true)<=4);
 }
 const bend=[[6,1/60]];
 assert(P.cornerSpeed(bend,1)<P.cornerSpeed(bend,5));assert(P.cornerSpeed([[90,1/60]],1)>P.cornerSpeed(bend,1));assert.equal(P.cornerSpeed([],1),99);
 assert(P.topSpeed(1)<P.topSpeed(5));assert(P.pull(10,1)>P.pull(45,1));
 assert(P.chaseSpeed({behind:80,want:7,playerSpeed:40,heat:3,corner:99})>40);
 assert(P.chaseSpeed({behind:-60,want:7,playerSpeed:40,heat:3,corner:99})<40,'a unit too far ahead waits');
 assert(P.chaseSpeed({behind:-20,want:5,playerSpeed:0,heat:3,corner:99})<0,'and backs up to a stopped car');
 assert(P.hitDamage(6,true)>P.hitDamage(6,false));assert(P.hitDamage(6,true,true)<P.hitDamage(6,true));assert.equal(P.hitDamage(1,false),0);
 // traffic: following a slow car costs less than meeting one head on, a heavy car keeps more
 assert(P.afterCrash(40,20,1350)>P.afterCrash(40,-20,1350));assert(P.afterCrash(40,0,1900)>P.afterCrash(40,0,1000));
 let red=0,blue=0;for(let i=0;i<240;i++){const [r,b]=P.beacon(i/60,0);assert(!(r&&b));red+=r;blue+=b}assert(red>40&&blue>40);
 console.log('Pursuit rules verified');
}

// scenery: the noise has to tile, or seams would show on roads, rocks and water
{
 const {noiseField,HEAVENS,TOWN,DUST}=await import('../src/nature.js'),s=64,f=noiseField(s,5,4,4);
 let lo=1,hi=0,inside=0,seam=0;
 for(let y=0;y<s;y++){for(let x=0;x<s-1;x++){lo=Math.min(lo,f[y*s+x]);hi=Math.max(hi,f[y*s+x]);inside=Math.max(inside,Math.abs(f[y*s+x]-f[y*s+x+1]));}seam=Math.max(seam,Math.abs(f[y*s]-f[y*s+s-1]));}
 assert(lo>=0&&hi<=1&&hi-lo>.9);assert(seam<=inside*1.15,'noise tiles');
 const known=['downtown','port','hills','highway','vista','railyard','spillway','pier'];
 for(const table of [HEAVENS,TOWN,DUST])for(const id of Object.keys(table))assert(known.includes(id),'unknown district '+id);
 console.log('Scenery tables verified');
}
