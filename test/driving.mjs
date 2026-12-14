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
