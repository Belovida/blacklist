import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:1100,height:660}});
const issues=[];
page.setDefaultTimeout(30000);
await page.route('https://fonts.googleapis.com/**',route=>route.abort());
page.on('pageerror',e=>{console.error(e);issues.push(e.message)});
page.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,500));if(/shader error|VALIDATE_STATUS|compile failed/i.test(e.text()))issues.push(e.text().slice(0,240))}});
const capture=async name=>page.screenshot({path:'evidence/'+name+'.jpg',quality:80,timeout:110000});
const click=async id=>page.locator('#'+id).click({timeout:16000});
try{
 await page.goto('http://127.0.0.1:8080/?lang=ru',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__dbg,null,{timeout:45000});
 await page.waitForTimeout(2200);
 await capture('home');
 for(const [width,height] of [[390,844],[844,390],[1100,660]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(350);
   const box=await page.locator('#night-start').boundingBox();
   assert(box&&box.x>=0&&box.x+box.width<=width+2&&box.y<height);
   await capture('screen-'+width);
 }
 await click('t-city');await capture('city');await click('m-back');
 await click('night-start');await click('st-next');await capture('comic');await click('st-skip');await capture('career');
 await click('bl-garage');await page.locator('[data-gtab="tune"]').click();await capture('tuning');await click('orbit-car');
 await page.locator('.night-setup button').last().click();
 assert.equal(await page.evaluate(()=>window.__dbg.SAVE.setups.tuner),'slide');
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__dbg);
 await page.evaluate(()=>{let d=window.__dbg;d.SAVE.beaten=[10,9,8,7,6,5,4,3,2,1];d.SAVE.debt=0;});
 for(let i=0;i<3;i++){
   await click('night-log');if(!i)await capture('duel');await click('st-skip');
   await page.locator('#st-choice button').nth(i).click();await capture('final-'+i);
   await click('st-skip');await click('bl-menu');
 }
 assert.equal(await page.evaluate(()=>window.__dbg.SAVE.finals.length),3);
 await page.setViewportSize({width:640,height:360});
 await click('night-quality');
 assert.match(await page.locator('#night-quality').textContent(),/низкая/);
 await click('t-quick');await clickMode('outrun');
 async function clickMode(id){await page.locator('[data-t="'+id+'"]').click();}
 await page.waitForFunction(()=>window.__dbg.state==='race',null,{timeout:335000,polling:500});
 await page.keyboard.down('ArrowUp');
 await page.waitForFunction(()=>window.__dbg.player.speed>1,null,{timeout:30000});
 await capture('race');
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
 await page.waitForFunction(()=>window.__dbg.state==='count'||window.__dbg.state==='race',null,{timeout:30000});
 await page.waitForTimeout(1800);await capture('vista');
 assert.equal(issues.length,0);
 console.log('PASS OWEDRIVE 3.1 / menus, garage, campaign, 3 endings, driving');
}finally{await browser.close();}
