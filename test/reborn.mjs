import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const issues=[];
page.setDefaultTimeout(135000);
await page.route('https://fonts.googleapis.com/**',route=>route.abort());
page.on('pageerror',e=>{console.error(e);issues.push(e.message)});
page.on('console',e=>{if(e.text().includes('Sound init')){issues.push(e.text());console.log('AUDIO',e.text())}if(e.type()==='error'){console.log(e.text().slice(0,500));if(/shader error|VALIDATE_STATUS|compile failed/i.test(e.text()))issues.push(e.text().slice(0,240))}});
const capture=async name=>page.screenshot({path:'evidence/'+name+'.jpg',quality:92,timeout:110000});
const click=async id=>page.locator('#'+id).click({timeout:95000});
try{
 await page.addInitScript(()=>{localStorage.setItem('owd_opt',JSON.stringify({lite:true,intro:false}));localStorage.setItem('owd_weather','clear')});
 await page.goto('http://127.0.0.1:8080/?lang=en&d=sunrise',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__dbg);
 await page.evaluate(()=>window.__dbg.startRace('free'));
 await page.waitForFunction(()=>window.__dbg.state==='race');
 const tour=await page.evaluate(()=>window.__dbg.cityLife.tour);
 console.log('REBORN',JSON.stringify(tour));assert.equal(tour.districts.length,8);assert(tour.batches>0);
 await page.addStyleTag({content:'#hud,#touch,#night-draft,#grid-shot{display:none!important}'});
 for(const [j,label] of ['01-vista','02-downtown','03-old-town','04-hills','05-interstate','06-mirador','07-neon-pier','08-port'].entries()){
  await page.evaluate(j=>{
    const d=window.__dbg,p=d.player,i=(Math.round(d.N*j/8)+[-10,-6,-6,-5,-14,-8,-11,-12][j]+d.N)%d.N;
    const a=d.trackPoint(i,-3);
    Object.assign(p,{x:a.x,z:a.z,h:d.headingAt(i),idx:i,lap:j?1:0,speed:0,vx:0,vz:0});
    p.car.g.position.set(a.x,.03,a.z);p.car.g.rotation.y=p.h;d.resetCamera();
  },j);
  await page.evaluate(()=>new Promise(resolve=>{let f=3;function next(){if(--f)requestAnimationFrame(next);else resolve()}next()}));
  await capture(label);
 }
 assert.equal(issues.length,0);
 console.log('PASS OWEDRIVE 5.0 / districts');
}finally{await browser.close();}
