// District marquees use shared atlas UVs, baked into two batches per sector.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const brands={
 downtown:['CRANE','BLAST','ARDO BANK','HAYES AUTO'],
 port:['PORT ARDO','TORQUE LAB','PACIFIC','DOCK 09'],
 hills:['MIRADOR','VELOCITY','CANYON CLUB','SUNFUEL'],
 vista:['MIRAGE','EL DIABLO','NIGHTSHIFT','VISTA'],
 highway:['SUNFUEL','MOTEL 101','BLACK FANG','BLAST'],
 railyard:['WEST DEPOT','TORQUE LAB','RAIL 17','BLACK FANG'],
 spillway:['TORQUE LAB','BLAST','FLOODWAY','VELOCITY'],
 pier:['PACIFIC','BOARDWALK','SUNFUEL','PIER 04']
};
export function marquees({scene,region,n,point,heading,clear}){
 const names=brands[region]||brands.downtown;
 const neon=region==='vista'||region==='port'||region==='railyard';
 const inks=neon?['#ff4585','#7fffea','#9a74ff','#ffbd6a']:['#ffbc65','#ff5934','#50d8d3','#ff9a4d'];
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const c=canvas.getContext('2d');
 for(let i=0;i<4;i++){
   c.save();c.translate(0,i*256);
   c.fillStyle='#121626';c.fillRect(0,0,1024,256);
   c.fillStyle=inks[i];
   for(let x=-60;x<1100;x+=44){c.beginPath();c.moveTo(x,10);c.lineTo(x+26,10);c.lineTo(x+12,29);c.lineTo(x-14,29);c.fill();}
   c.fillRect(0,227,1024,8);
   c.shadowColor=inks[i];c.shadowBlur=neon?21:6;
   c.font='italic 1000 170px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(names[i],512,135,950);
   c.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const boards=[],metal=[];
 for(let i=0;i<28;i++){
   const k=Math.floor(n*(i+.63)/28), left=i%2?1:-1;
   const p=point(k,15.5*left);
   if(!clear(p.x,p.z))continue;
   const angle=heading(k)+Math.PI+left*.76;
   const matrix=new T.Matrix4().makeRotationY(angle).setPosition(p.x,0,p.z);
   const geom=new T.PlaneGeometry(7.6,1.9).translate(0,5.95,.16),uv=geom.attributes.uv;
   for(let j=0;j<4;j++)uv.setY(j,((3-i%4)+.01+uv.getY(j)*.98)/4);
   boards.push(geom.applyMatrix4(matrix));
   metal.push(new T.BoxGeometry(7.72,2.04,.26).translate(0,5.95,0).applyMatrix4(matrix),
      new T.BoxGeometry(.23,5,.23).translate(0,2.5,0).applyMatrix4(matrix));
 }
 const add=(list,material)=>{if(!list.length)return;material.userData.outlineParameters={visible:false};const m=new T.Mesh(mergeGeometries(list),material);scene.add(m);for(const g of list)g.dispose();};
 add(boards,new T.MeshBasicMaterial({map:tex,toneMapped:false}));
 add(metal,new T.MeshLambertMaterial({color:0x242735}));
}
// Small cartographic blocks and actual route silhouettes fitted to region anchors.
export function streetAtlas(ctx,w,h,zones,regions,preview){
 let seed=83;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-.28);
 for(let x=-w;x<w;x+=20)for(let y=-h;y<h;y+=14){
   if(random()<.16)continue;
   ctx.fillStyle=['#202e39','#263541','#17222c','#35404a'][Math.floor(random()*4)];
   ctx.fillRect(x,y,17,11);ctx.fillStyle='#dfbf782e';ctx.fillRect(x+1,y+1,14,1);
 }
 ctx.restore();
 for(const [id,[x,y]] of Object.entries(zones)){
   const route=preview(regions[id]);
   const pts=route.points;
   if(!pts?.length)continue;
   const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z);
   const a=Math.min(...xs),b=Math.max(...xs),d=Math.min(...zs),e=Math.max(...zs);
   const k=108/Math.max(1,b-a,e-d);
   ctx.beginPath();pts.forEach((p,i)=>{const u=x*w/100+(p.x-(a+b)*.5)*k,v=y*h/100+(p.z-(d+e)*.5)*k;i?ctx.lineTo(u,v):ctx.moveTo(u,v)});
   ctx.closePath();ctx.strokeStyle='#c7ae86a8';ctx.lineWidth=2;ctx.stroke();
 }
}