import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
const page=await browser.newPage({hasTouch:true,viewport:{width:844,height:390}});
const issues=[];
page.setDefaultTimeout(135000);
await page.route('https://fonts.googleapis.com/**',route=>route.abort());
page.on('pageerror',e=>{console.error(e);issues.push(e.message)});
page.on('console',e=>{if(e.text().includes('Sound init')){issues.push(e.text());console.log('AUDIO',e.text())}if(e.type()==='error'){console.log(e.text().slice(0,500));if(/shader error|VALIDATE_STATUS|compile failed/i.test(e.text()))issues.push(e.text().slice(0,240))}});
const capture=async name=>page.screenshot({path:'evidence/'+name+'.jpg',quality:80,timeout:110000});
const click=async id=>page.locator('#'+id).click({timeout:95000});
try{
 await page.addInitScript(()=>localStorage.setItem('owd_opt',JSON.stringify({lite:true,nav:0})));
 await page.goto('http://127.0.0.1:8080/?lang=en',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__dbg);
 await page.evaluate(()=>window.__dbg.startRace('quick','drag'));
 await page.waitForFunction(()=>window.__dbg.state==='count'||window.__dbg.state==='race');
 await page.evaluate(()=>{const el=document.getElementById('grid-skip');if(!el.parentElement.hidden)el.click()});
 await page.waitForFunction(()=>window.__dbg.state==='race',null,{timeout:320000});
 const launch=await page.locator('#touch .tg').boundingBox();
 await page.mouse.move(launch.x+20,launch.y+20);await page.mouse.down();
 await page.waitForFunction(()=>window.__dbg.DG.launched);
 assert.equal(await page.evaluate(()=>window.__dbg.DG.jump),false);
 await page.mouse.up();await capture('drag');
 await page.evaluate(()=>{const d=window.__dbg;Object.assign(d.DG,{dist:401.99,v:48,gear:4});d.DR.dist=290});
 await page.waitForFunction(()=>window.__dbg.state==='done');
 await page.waitForTimeout(1260);await capture('finish-test');
 const speeds=await page.evaluate(()=>[document.getElementById('driver-stats').textContent,Math.round(window.__dbg.DG.trap*3.6)]);
 assert(Number(speeds[0].match(/\d+/)[0])>=speeds[1]);
 assert.match(await page.locator('#driver-stats').textContent(),/PB/);
 
 await page.evaluate(()=>{let d=window.__dbg;d.audio.OPT.intro=false;d.SAVE.cockpits={tuner:{type:1}};d.startRace('quick','sprint')});
 await page.waitForFunction(()=>window.__dbg.state==='race',null,{timeout:320000});
 await capture('mobile');
 await page.setViewportSize({width:390,height:844});await capture('mobile-tall');
 await page.setViewportSize({width:844,height:390});
 assert(await page.locator('#road-guide').isVisible());
 await click('b-pause');await click('p-settings');await click('pref-hand');await click('edit-controls');
 await capture('layout');
 const gas=await page.locator('#touch .tg').boundingBox();
 await page.mouse.move(gas.x+14,gas.y+16);await page.mouse.down();await page.mouse.move(gas.x+29,gas.y-1);await page.mouse.up();
 await click('layout-save');
 assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('owd_opt')).layout.up.length===2));
 assert.equal(issues.length,0);
 console.log('PASS touchscreen, mirrored button layout, drag launch, digital HUD, road guide')
}finally{await browser.close()}
