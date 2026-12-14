import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:640,height:360}});
const issues=[];
page.setDefaultTimeout(135000);
await page.route('https://fonts.googleapis.com/**',route=>route.abort());
page.on('pageerror',e=>{console.error(e);issues.push(e.message)});
page.on('console',e=>{if(e.text().includes('Sound init')){issues.push(e.text());console.log('AUDIO',e.text())}if(e.type()==='error'){console.log(e.text().slice(0,500));if(/shader error|VALIDATE_STATUS|compile failed/i.test(e.text()))issues.push(e.text().slice(0,240))}});
try{
 await page.addInitScript(()=>{localStorage.setItem('owd_opt',JSON.stringify({lite:true,intro:false}));localStorage.setItem('owd_radio','nightshift')});
 await page.goto('http://127.0.0.1:8080/?lang=en&d=downtown',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__dbg);
 await page.locator('#t-fm').click();await page.waitForTimeout(450);
 await page.locator('#fm-close').click();await page.waitForTimeout(300);
 const radio=await page.evaluate(async()=>{
   const {studio:s,fm}=window.__dbg.audio;
   const preset=fm.file;
   const read=()=>[s.radio.gain.value,s.scoreBus.gain.value,!!s.score.name];
   const a=read();
   for(const k of ['garage','rival7','escape','final'])s.director(k,.72,7,true);
   const b=read();return {a,b,preset};
 });
 console.log('AUDIO priority',JSON.stringify(radio));assert(radio.preset&&radio.a[0]>.98&&!radio.a[1]&&!radio.a[2]&&!radio.b[1]&&!radio.b[2]);
 await page.locator('#t-fm').click();await page.locator('#fm-power').click();await page.locator('#fm-close').click();
 await page.waitForTimeout(700);
 assert(await page.evaluate(()=>{const {studio:s}=window.__dbg.audio;return s.radio.gain.value===0&&s.scoreBus.gain.value>.3&&!!s.score.name}));
 const ids=await page.evaluate(()=>[...Object.keys(window.__dbg.CARS),'police']);
 assert.equal(ids.length,32);
 for(let j=0;j<ids.length;j+=8){
 const photos=await page.evaluate(async names=>{
   const d=window.__dbg,T=d.THREE;
   const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   R.setSize(580,315);R.toneMapping=T.ACESFilmicToneMapping;
   const canvas=document.createElement('canvas');canvas.width=2320;canvas.height=1440;const ctx=canvas.getContext('2d');
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,580/315,.1,40);
   scene.background=new T.Color(0x1a1f32);scene.add(new T.HemisphereLight(0xfff5ff,0xb29294,1.94));
   for(const [x,z,col] of [[4,-2,0xffdaae],[-4,3,0x7ddcff]]){
    const key=new T.DirectionalLight(col,2);key.position.set(x,4,z);scene.add(key);
   }
   const floor=new T.Mesh(new T.PlaneGeometry(35,35),new T.MeshLambertMaterial({color:0x232536}));
   floor.rotation.x=-Math.PI/2;floor.position.y=-.05;scene.add(floor);
   let info=[];
   for(const [k,id] of names.entries()){
    const m=(await d.loadCarModel(id)).clone(true),car={g:new T.Group(),flame:new T.Group()};
    d.applyBaked({car},m,{});scene.add(car.g);
    const b=new T.Box3().setFromObject(m,true),size=b.getSize(new T.Vector3());
    m.traverse(o=>{
     if(!o.isMesh)return;
     const geo=o.geometry,pos=geo.attributes.position,idx=geo.index;
     if(!(pos.array instanceof Float32Array))throw Error('Packed coordinates '+id);
     const a=new T.Vector3(),b=new T.Vector3(),v=i=>idx?idx.getX(i):i;
     let max=0;
     for(let i=0;i<(idx?.count??pos.count);i+=3){
       for(let j=0;j<3;j++){
        a.fromBufferAttribute(pos,v(i+j)).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(pos,v(i+(j+1)%3)).applyMatrix4(o.matrixWorld);
        max=Math.max(max,a.distanceTo(b));
       }
     }
     if(!Number.isFinite(max)||max>size.z*.84)throw Error('Stretched polygon '+id+' '+max);
    });
    const x=(k%2)*1160,y=Math.floor(k/2)*360;
    ctx.fillStyle='#101423';ctx.fillRect(x,y,1160,360);
    for(const side of [1,-1]){
     cam.position.set(3.45*side,2.03,4.85*side).multiplyScalar(size.z/4.55);cam.lookAt(0,size.y*.45,0);
     R.render(scene,cam);ctx.drawImage(R.domElement,x+(side===1?0:580),y);
    }
    ctx.fillStyle='#ffd8a5';ctx.font='bold 23px sans-serif';ctx.fillText(id.toUpperCase(),x+28,y+344);
    if(car.design?.id!==id||!m.userData.form||car.design.trim.children.length!==3||!Number.isFinite(size.x+size.y+size.z))throw Error('Bodywork '+id);
    info.push([id,...size.toArray().map(t=>+t.toFixed(2)),car.design?.id||'-']);
    scene.remove(car.g);
   }
   R.dispose();R.forceContextLoss();return {info,jpg:canvas.toDataURL('image/jpeg',.93).split(',')[1]};
 },ids.slice(j,j+8));
 console.log('FLEET',JSON.stringify(photos.info));
 fs.writeFileSync('evidence/garage-'+(1+j/8)+'.jpg',Buffer.from(photos.jpg,'base64'));
 }
 assert.equal(issues.length,0);console.log('PASS Fleet, police, FM priority');
}finally{await browser.close()}
