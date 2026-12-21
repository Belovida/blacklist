// The illuminated car and contact patch are real 3D, the backdrop is a painted plate.
export function makeStudio(T,scene,stage){
 const loader=new T.TextureLoader();
 const roof=loader.load(window.ART.roof),shop=loader.load(window.ART.workshop);
 for(const tex of [roof,shop]){tex.colorSpace=T.SRGBColorSpace;}
 scene.background=roof;
 const rim=new T.DirectionalLight(0xff964f,2.35);rim.position.set(3,2,-6);scene.add(rim);
 const fill=new T.DirectionalLight(0x88bff9,1.2);fill.position.set(-6,1,3);scene.add(fill);
 scene.userData.setPlate=(garage)=>{
   scene.background=garage?shop:roof;
   rim.color.set(garage?0xffca99:0xff8045);
   fill.color.set(garage?0xb2e2ff:0x989ced);
 };
 scene.userData.fitPlate=(w,h)=>{
   const a=w/h;
   for(const tex of [roof,shop]){
      const rx=Math.min(1,a/2),ry=Math.min(1,2/a);
      tex.repeat.set(rx,ry);tex.offset.set((1-rx)*(tex===roof?.76:.22),(1-ry)*.43);
   }
 };
 const shadow=document.createElement('canvas');shadow.width=shadow.height=128;
 const ctx=shadow.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#02030aff');grad.addColorStop(.54,'#040411cc');grad.addColorStop(1,'#05041300');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const pad=new T.Mesh(new T.PlaneGeometry(4.8,6.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}));
 pad.rotation.x=-Math.PI/2;pad.position.y=.019;stage.add(pad);
 // tight contact patch right under the sills and tyres, so the car sits on the floor
 const core=document.createElement('canvas');core.width=64;core.height=128;
 const c2=core.getContext('2d');c2.filter='blur(7px)';c2.fillStyle='#000';c2.fillRect(13,14,38,100);
 const contact=new T.Mesh(new T.PlaneGeometry(2.75,5.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(core),transparent:true,depthWrite:false,opacity:.92}));
 contact.position.z=.004;pad.add(contact);
 return pad;
}