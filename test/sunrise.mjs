import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:1100,height:660}});
const issues=[];
page.setDefaultTimeout(135000);
await page.route('https://fonts.googleapis.com/**',route=>route.abort());
page.on('pageerror',e=>{console.error(e);issues.push(e.message)});
page.on('console',e=>{if(e.text().includes('Sound init')){issues.push(e.text());console.log('AUDIO',e.text())}if(e.type()==='error'){console.log(e.text().slice(0,500));if(/shader error|VALIDATE_STATUS|compile failed/i.test(e.text()))issues.push(e.text().slice(0,240))}});
const capture=async name=>page.screenshot({path:'evidence/'+name+'.jpg',quality:80,timeout:110000});
const click=async id=>page.locator('#'+id).click({timeout:95000});
try{
 await page.goto('http://127.0.0.1:8080/?lang=ru',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__dbg,null,{timeout:120000});
 await page.waitForTimeout(2200);
 await capture('home');
 for(const [width,height] of [[390,844],[844,390],[1100,660]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(350);
   const box=await page.locator('#night-start').boundingBox();
   assert(box&&box.x>=0&&box.x+box.width<=width+2&&box.y<height);
   await capture('screen-'+width);
 }
 await click('t-fm');await capture('radio-open');
 assert(await page.evaluate(()=>document.getElementById('deck').open&&document.querySelectorAll('#fm-dial button').length===8));

 await click('preset-4');await click('fm-next');await click('fm-star');
 await capture('radio');await page.setViewportSize({width:640,height:360});await capture('radio-small');
 assert(await page.evaluate(()=>window.__dbg.audio.fm.starred&&window.__dbg.audio.fm.selected===4));
 await click('fm-power');await click('fm-power');await click('fm-close');await page.setViewportSize({width:1100,height:660});
 await click('t-city');await capture('city');await click('m-back');
 await click('night-start');await click('st-next');await capture('comic');await click('st-skip');await capture('career');
 await click('bl-garage');await click('cockpit-open');await capture('cockpit');
 assert.equal(await page.locator('#cock-series option:disabled').count(),10);
 await page.locator('#cock-types button').nth(1).click();await click('cock-units');await capture('digital');await click('cock-units');
 await page.locator('#cock-types button').nth(2).click();await capture('classic');await click('cock-close');
 await page.locator('[data-gtab="cars"]').click();await click('engine-preview');await capture('engine');await page.locator('[data-gtab="tune"]').click();await capture('tuning');await click('orbit-car');
 await page.locator('.night-setup button').last().click();
 assert.equal(await page.evaluate(()=>window.__dbg.SAVE.setups.tuner),'slide');
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__dbg);
 await page.evaluate(()=>{let d=window.__dbg;if(d.SAVE.cockpits.tuner.type!==2)throw Error('cockpit save');d.SAVE.beaten=[10,9,8,7,6,5,4,3,2,1];d.SAVE.debt=0;});
 await page.evaluate(()=>document.getElementById('cockpit-open').click());
 assert.equal(await page.locator('#cock-series option:disabled').count(),0);
 await page.locator('#cock-series').selectOption('10');
 assert.equal(await page.evaluate(()=>window.__dbg.SAVE.cockpits.tuner.badge),10);
 await click('cock-reset');await click('cock-close');
 for(let i=0;i<3;i++){
   await click('night-log');if(!i)await capture('duel');await click('st-skip');
   await page.locator('#st-choice button').nth(i).click();await capture('final-'+i);
   await click('st-skip');await click('bl-menu');
 }
 assert.equal(await page.evaluate(()=>window.__dbg.SAVE.finals.length),3);
 await page.setViewportSize({width:640,height:360});
 await click('t-settings');await page.locator('#o-tabs [data-pane=view]').click();await click('p-quality');
 assert.match(await page.locator('#p-quality').textContent(),/низкая/);
 await capture('settings-small');await click('o-back');
 await click('t-quick');await clickMode('outrun');
 async function clickMode(id){await page.locator('[data-t="'+id+'"]').click();}
 await page.waitForFunction(()=>window.__dbg.state==='race',null,{timeout:480000,polling:500});
 await page.keyboard.down('ArrowUp');
 await page.waitForFunction(()=>window.__dbg.player.speed>1,null,{timeout:130000,polling:500});
 await capture('race');await page.keyboard.press('KeyC');assert.equal(await page.evaluate(()=>window.__dbg.SAVE.view),1);
 for(const i of [2,3,4,0]){
   await page.keyboard.press('KeyC');
   assert.equal(await page.evaluate(()=>window.__dbg.SAVE.view),i);
   if(i===4||i===3)await capture('view-'+i);
 }
 await page.keyboard.up('ArrowUp');await page.keyboard.press('KeyR');
 assert(await page.evaluate(()=>window.__dbg.state==='paused'&&document.getElementById('deck').open));
 await click('fm-close');await page.waitForFunction(()=>window.__dbg.state==='race');
 await click('b-pause');await click('p-settings');await page.locator('#o-tabs [data-pane=sound]').click();await capture('audio-mixer');
 await page.locator('#mix-fmVolume').fill('0.75');
 assert.equal(await page.evaluate(()=>window.__dbg.audio.OPT.fmVolume),.75);
 await page.locator('#mix-music').fill('0.35');assert.equal(await page.evaluate(()=>window.__dbg.audio.OPT.music),.35);
 await click('o-back');await click('p-resume');
 await page.keyboard.up('ArrowUp');
 await page.evaluate(()=>{window.__dbg.startRace('quick','delivery')});
 await page.waitForFunction(()=>window.__dbg.RT.id==='delivery');
 assert.equal(await page.evaluate(()=>window.__dbg.RT.stars.length),3);
 await page.evaluate(()=>window.__dbg.startRace('quick','marathon'));
 assert.equal(await page.evaluate(()=>window.__dbg.RT.laps),5);
 await page.goto('http://127.0.0.1:8080/?lang=en&d=vista',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__dbg);
 assert.equal(await page.evaluate(()=>window.__dbg.SAVE.finals.length),3);
 await page.evaluate(()=>window.__dbg.startRace('quick','sprint'));
 await page.waitForFunction(()=>window.__dbg.state==='count'||window.__dbg.state==='race',null,{timeout:130000,polling:500});
 await page.waitForTimeout(1800);await capture('vista');
 await page.goto('http://127.0.0.1:8080/?lang=ru&d=downtown',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__dbg,null,{timeout:145000});
 await page.locator('#t-free').waitFor({state:'visible',timeout:95000});
 await click('t-free');
 await page.waitForFunction(()=>window.__dbg?.DIST_ID==='sunrise',null,{timeout:145000});
 await page.waitForFunction(()=>window.__dbg.state==='race',null,{timeout:235000,polling:500});
 const report=await page.evaluate(()=>{
   const d=window.__dbg;
   return {length:d.TRACK_LEN,areas:[...new Set(d.P.map((p,i)=>d.localZone(i)))],cross:d.CROSS.length,people:d.cityLife.people,traffic:d.traffic.length,roads:d.ROADS.length};
 });
 console.log('CITY',JSON.stringify(report));
 assert.equal(report.areas.length,8);assert(report.length>4800&&report.people>0&&report.cross>0&&report.roads>0);
 await capture('boulevard');
 await page.evaluate(()=>window.__dbg.openWorldMap());await capture('streets');
 assert(await page.evaluate(()=>document.querySelector('#wm-canvas').getBoundingClientRect().bottom<=document.querySelector('.wm-bar').getBoundingClientRect().top+1));
 await click('wm-in');await click('wm-out');
 await page.keyboard.press('KeyM');
 await page.evaluate(()=>window.__dbg.startRace('boss',1));
 await page.waitForFunction(()=>window.__dbg.RT.laps===1&&window.__dbg.state==='race',null,{timeout:480000,polling:500});
 await page.mouse.move(15,15);
 await page.waitForFunction(()=>{const {studio:s,fm}=window.__dbg.audio;return !!(s&&fm?.file&&s.radio.gain.value>.98&&s.scoreBus.gain.value===0&&!s.score.name)},null,{timeout:36000});
 console.log('PASS Final race FM exclusivity');
 for(const [j,label] of ['vista-start','office','plaza','observatory','bridge','coast','beach','docks'].entries()){
  await page.evaluate(j=>{
    const d=window.__dbg,p=d.player,i=(Math.round(d.N*j/8)+[-8,-4,-4,15,9,0,9,-6][j]+d.N)%d.N;
    const a=d.trackPoint(i,-3);
    Object.assign(p,{x:a.x,z:a.z,h:d.headingAt(i),idx:i,lap:j?1:0,speed:0,vx:0,vz:0});
    p.car.g.position.set(a.x,.03,a.z);p.car.g.rotation.y=p.h;d.resetCamera();
  },j);
  await page.evaluate(()=>new Promise(resolve=>{let f=3;function next(){if(--f)requestAnimationFrame(next);else resolve()}next()}));
  await capture(label);
 }
 assert.equal(issues.length,0);
 console.log('PASS OWEDRIVE 5.1 / menus, garage, campaign, 3 endings, driving');
}finally{await browser.close();}
