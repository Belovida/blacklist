// Rotating rooftop stage with a procedural skyline. Only active in menu & workshop.
export function makeStudio(T,scene,stage){
 const c=document.createElement('canvas'); c.width=1536; c.height=864;
 const g=c.getContext('2d');
 const sky=g.createLinearGradient(0,0,0,864);
 ['#080e21','#1e3159','#b65864','#ff9657','#ffdb95','#33263e'].forEach((v,i)=>sky.addColorStop([0,.18,.33,.405,.46,1][i],v));
 g.fillStyle=sky;g.fillRect(0,0,c.width,c.height);
 const sun=g.createRadialGradient(1155,305,12,1155,305,300);
 sun.addColorStop(0,'#fff7bb');sun.addColorStop(.38,'#ffb45f90');sun.addColorStop(1,'#ff6a3400');
 g.fillStyle=sun;g.fillRect(0,0,c.width,c.height);
 g.fillStyle='#fff4c2';g.beginPath();g.arc(1155,305,81,0,Math.PI*2);g.fill();
 let seed=1964;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let layer=0;layer<3;layer++){
   for(let x=0;x<c.width;){
     const w=10+Math.floor(rand()*42), y=Math.floor(343+layer*30-Math.pow(rand(),3)*132*(Math.abs(x-1155)<125?.34:1));
     g.fillStyle=['#78404c','#432c48','#182137'][layer];g.fillRect(x,y,w,540-y);
     if(rand()<.28)g.fillRect(x+w/2,y-21,2,24);
     g.fillStyle=layer===2?'#ffad65':'#ffca9366';
     for(let a=x+4;a<x+w-3;a+=6)for(let b=y+7;b<434;b+=10)if(rand()<.23)g.fillRect(a,b,2,3);
     x+=w;
   }
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 scene.background=texture;scene.fog=new T.Fog(0x25223a,8,28);
 const rim=new T.DirectionalLight(0xff9550,3.2);rim.position.set(3,2,-6);scene.add(rim);
 const cool=new T.DirectionalLight(0x8acfff,1.9);cool.position.set(-6,1,3);scene.add(cool);
 function ring(r,width,color,arc,angle){
   const m=new T.Mesh(new T.RingGeometry(r,r+width,128,1,angle,arc),new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}));
   m.rotation.x=-Math.PI/2;m.position.y=.016;stage.add(m);
 }
 ring(3.28,.024,0xb5b6c2,Math.PI*2,0);
 for(let i=0;i<8;i++)ring(3.36,.07,i%2?0xff7039:0xffb35e,.69,i*Math.PI/4);
 const shadow=document.createElement('canvas');shadow.width=shadow.height=128;
 const ctx=shadow.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#02030aff');grad.addColorStop(.54,'#040411cc');grad.addColorStop(1,'#05041300');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const pad=new T.Mesh(new T.PlaneGeometry(4.8,6.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}));
 pad.rotation.x=-Math.PI/2;pad.position.y=.019;stage.add(pad);
 return pad;
}