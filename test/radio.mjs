// The complete release contains the licensed songs. Check real playback here.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const bundle=await build({entryPoints:['src/music.js'],bundle:true,format:'iife',globalName:'fmTest',write:false});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();
 await page.route('**/radio-test.html',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Radio</title>'}));
 await page.goto('http://127.0.0.1:8082/radio-test.html');
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 const files=await page.evaluate(()=>fmTest.catalog.filter(t=>t.file.endsWith('.mp3')).map(t=>t.file));
 assert.equal(files.length,30);
 for(const path of files)assert(fs.statSync('web/'+path).size>10000);
 const playback=await page.evaluate(async()=>{
   const ac=new AudioContext(),out=ac.createAnalyser();out.connect(ac.destination);await ac.resume();
   const fm=fmTest.createRadio(ac,out,()=>{},7);
   fm.setOn(true);fm.listen(true);
   const pcm=new Float32Array(out.fftSize);
   let peak=0;
   for(let i=0;i<100;i++){
    await new Promise(r=>setTimeout(r,100));out.getFloatTimeDomainData(pcm);
    peak=Math.max(peak,...pcm);if(peak>.01)break;
   }
   fm.save();const snap=JSON.parse(sessionStorage.getItem('owd_deck_41'));fm.star();
   fm.setOn(false);
   const fm2=fmTest.createRadio(ac,out,()=>{},7);fm2.setOn(true);fm2.listen(true);
   const resume=fm.file===fm2.file&&fm2.starred;
   fm2.next();const changed=fm2.file!==fm.file;fm2.setOn(false);
   await ac.close();
   return {peak,resume,changed,seconds:snap.time,name:fm.track};
 });
 console.log('AUDIO MP3',JSON.stringify(playback));
 assert(playback.peak>.01&&playback.seconds>0&&playback.changed&&playback.resume);
}finally{await browser.close()}
