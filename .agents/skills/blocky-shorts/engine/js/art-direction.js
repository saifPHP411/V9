// Original procedural assets: street architecture, shops, and interior finishing.
import * as T from 'three';
import {M,box,mesh,cyl,sph,tex,canvasTex,textPlane,fitText,rng} from './util.js';
const materials={stone:M('#e5ded1',{roughness:.88}),dark:M('#303b4b',{roughness:.76}),white:M('#f4f1e8',{roughness:.7}),glass:M('#8eabbc',{roughness:.22,metalness:.18,map:tex('windowlit',1)}),neon:M('#f4f7ff',{map:tex('neon',1),roughness:.28,metalness:.08})};
// Batch immutable facade meshes by material and shadow flags. The window
// material objects stay live, so the night lighting remains animatable.
export function batchStatic(group){
 group.updateMatrixWorld(true);const inverse=group.matrixWorld.clone().invert(),buckets=new Map();
 group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry.attributes.normal||!o.geometry.attributes.uv)return;
  const key=o.material.uuid+'|'+o.castShadow+'|'+o.receiveShadow;let b=buckets.get(key);if(!b){b={objects:[],material:o.material,cast:o.castShadow,receive:o.receiveShadow};buckets.set(key,b);}b.objects.push(o);
 });
 for(const b of buckets.values()){if(b.objects.length<3)continue;
  const positions=[],normals=[],uv=[],indices=[];let offset=0;
  for(const o of b.objects){const geo=o.geometry.clone();geo.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
   positions.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);uv.push(...geo.attributes.uv.array);
   const count=geo.attributes.position.count;if(geo.index){for(const x of geo.index.array)indices.push(x+offset);}else{for(let j=0;j<count;j++)indices.push(j+offset);}offset+=count;geo.dispose();o.removeFromParent();}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();group.add(mesh(g,b.material,b.cast,b.receive));
 }
}
function awning(g,x,y,z,w,color='#b23939'){ const a=new T.Group(); a.position.set(x,y,z); g.add(a); box(w,.12,.32,M(color,{roughness:.78}),0,0,0,a); for(const sx of [-w/2+.08,w/2-.08]) box(.08,.52,.08,M('#c7c7cb'),sx,-.26,.15,a); return a; }
function roofUnits(g,w,d,h){ for(const x of [-w*.22,w*.18]){ box(1.6,.7,1.2,materials.dark,x,h+.82,0,g); box(1.1,.25,1.1,materials.stone,x,h+1.34,0,g);} }
export function building(parent,x,z,w,d,floors,seed){
 const r=rng(seed),g=new T.Group();g.position.set(x,0,z);parent.add(g);
 const h=floors*3.5,facade=M(['#b96b54','#8fa4b6','#dbccb1','#566b80','#d6dddc'][seed%5],{map:tex('stucco',3),roughness:.87});
 const trim=materials.stone, metal=materials.dark;
 box(w,h,d,facade,0,h/2,0,g);box(w+.55,.35,d+.55,trim,0,h+.12,0,g);
 box(w+.2,.35,d+.2,metal,0,.17,0,g);
 const windows=[];const litMat=new T.MeshStandardMaterial({color:'#b4c9d6',map:tex('facadeGlass',1),roughness:.27,metalness:.15,emissive:'#ffd4a2',emissiveIntensity:0}),unlitMat=litMat.clone();
 for(const side of [0,Math.PI/2,-Math.PI/2,Math.PI]){
  const s=new T.Group();s.rotation.y=side;g.add(s);const a=side===0||side===Math.PI?w:d,b=side===0||side===Math.PI?d:w;
  s.translateZ(b/2+.05);
  for(let f=0;f<floors;f++){
   box(a+.13,.16,.25,trim,0,f*3.5+.19,0,s);
   const n=Math.max(2,Math.floor(a/2.5));for(let j=0;j<n;j++){
    const xx=(j+.5-n/2)*a/n,yy=f*3.5+1.88,ww=a/n*.64;
    box(ww+.24,2.18,.13,metal,xx,yy,.04,s);
    const glass=r()>.55?litMat:unlitMat;
    box(ww,1.94,.12,glass,xx,yy,.13,s);
    box(.07,1.94,.09,trim,xx,yy,.21,s);box(ww,.07,.09,trim,xx,yy+.18,.21,s);
    box(ww+.30,.14,.32,trim,xx,yy-1.08,.17,s);
    if(f>0 && seed%3===1 && side===0 && j%2===0){
      box(ww+.55,.17,1.0,trim,xx,yy-1.19,.59,s);
      box(ww+.49,.075,.09,metal,xx,yy-.34,1.06,s);
      for(let k=0;k<5;k++)box(.055,.78,.07,metal,xx+(k-2)*(ww+.32)/4,yy-.76,1.06,s);
    }
   }
  }
  for(const xx of [-a/2+.18,a/2-.18])box(.28,h,.17,trim,xx,h/2,.06,s);
 }
 const front=d/2+.32;box(w*.34,2.9,.28,metal,0,1.5,front,g);box(w*.29,2.65,.3,materials.glass,0,1.46,front+.05,g);box(.13,2.65,.12,trim,0,1.46,front+.24,g);
 if(seed%2===0){box(w*.76,.22,1.45,metal,0,3.16,front+.35,g);const name=['CAFE','BOOKS','MARKET','BAKERY','ARCADE'][seed%5];const p=textPlane(w*.68,.65,(c,W,H)=>{c.fillStyle='#26394b';c.fillRect(0,0,W,H);fitText(c,[name],W,H,{color:'#fff1ca',maxSize:100});},{px:128});p.position.set(0,3.67,front+.03);g.add(p);}
 // Ground-level retail bays with independently painted shop interiors, framed glazing and fascia.
 const shop=seed%3!==1;
 if(shop){
   const bayW=w*.28, sign=['COFFEE','BOOK SHOP','MARKET','BAKERY','ARCADE'][seed%5];
   for(const side of [-1,1]){
     const xx=side*w*.32;
     box(bayW+.18,2.67,.16,metal,xx,1.45,front+.12,g);
     const display=textPlane(bayW,2.42,(c,W,H)=>{c.fillStyle='#243344';c.fillRect(0,0,W,H);const a=c.createLinearGradient(0,0,0,H);a.addColorStop(0,'#74644e');a.addColorStop(.55,'#333f46');a.addColorStop(1,'#1d2630');c.fillStyle=a;c.fillRect(0,0,W,H);for(let i=0;i<3;i++){const yy=H*(.26+i*.26);c.fillStyle='#af9476';c.fillRect(0,yy,W,H*.035);for(let j=0;j<6;j++){c.fillStyle=['#bb6e43','#dfbe86','#819b8c','#b6bbc3'][(i+j+seed)%4];c.fillRect(W*(.04+j*.16),yy-H*.14,W*.085,H*.135);}}c.fillStyle='rgba(195,224,255,.12)';c.beginPath();c.moveTo(0,0);c.lineTo(W*.32,0);c.lineTo(W*.70,H);c.lineTo(W*.48,H);c.closePath();c.fill();},{px:512});display.position.set(xx,1.45,front+.235);g.add(display);
     box(.095,2.42,.10,trim,xx,1.45,front+.28,g);box(bayW,.08,.12,trim,xx,.26,front+.28,g);
   }
   box(w*.9,.56,.24,metal,0,3.43,front+.36,g);
   const fascia=textPlane(w*.83,.46,(c,W,H)=>{c.fillStyle='#263947';c.fillRect(0,0,W,H);fitText(c,[sign],W,H,{color:'#fff0cd',maxSize:80});},{px:256});fascia.position.set(0,3.43,front+.50);g.add(fascia);
   const canopy=['#a84343','#4762a8','#c18a27'][seed%3];
   for(let i=0;i<10;i++){const q=box(w*.09,.11,1.15,M(i%2===0?canopy:'#f1e2c9',{roughness:.87}),w*.09*(i-4.5),2.88,front+.75,g);q.rotation.x=.13;}
   box(w*.9,.22,.12,M(canopy),0,2.78,front+1.25,g);
 }else{awning(g,0,2.72,front+.55,w*.72,'#536779');}

 if(!shop)for(const xx of [-w*.26,w*.26]){ box(w*.18,1.35,.22,materials.glass,xx,1.25,front+.22,g); box(w*.2,.12,.28,trim,xx,2.0,front+.2,g); }
 box(w*.4,.8,d*.4,metal,0,h+.55,0,g);for(let i=0;i<3;i++)box(.07,.24,.07,trim,-w*.15+i*.5,h+1.06,0,g); roofUnits(g,w,d,h);
 batchStatic(g);
 return {g,mood(m){litMat.emissiveIntensity=m==='night'?.72:0;}};
}
export function cityLayer(g,opts={}){
 const buildings=[];for(let i=0;i<7;i++)buildings.push(building(g,-48+i*16,-18,12+(i%3)*.65,9+(i%2)*1.4,3+i%3,17+i));
 for(let i=0;i<7;i++)buildings.push(building(g,-55+i*18,-42,15,11,5+i%3,40+i));
 // Low street furniture keeps the action lane free.
 for(let i=-3;i<=3;i++){const x=i*13;box(2.5,.35,1.25,materials.stone,x,.18,-10.5,g);for(let j=0;j<3;j++)sph(.55,M('#528d4c'),x-.8+j*.8,.69,-10.5,g,10);box(.52,.95,.52,materials.dark,x+3,.48,-9.1,g);box(.62,.10,.62,materials.stone,x+3,1.0,-9.1,g);}
 // Detailed street-level props, placed outside the actor movement lane.
 for(let i=0;i<5;i++){const x=-32+i*16;const b=new T.Group();b.position.set(x,.34,-9.5);g.add(b);
   const wood=M('#a67749',{map:tex('wood'),roughness:.8});for(let j=0;j<4;j++)box(2.35,.12,.19,wood,0,.71,-.3+j*.19,b);for(let j=0;j<3;j++)box(2.35,.17,.10,wood,0,1.0+j*.21,-.42,b);for(const xx of [-.88,.88]){box(.13,.75,.62,materials.dark,xx,.36,0,b);box(.13,.55,.09,materials.dark,xx,1.08,-.46,b);}
   const p=new T.Group();p.position.set(x+3,.34,-9.4);g.add(p);cyl(.08,.12,2.8,materials.dark,0,1.4,0,p,12);box(.85,.62,.13,materials.dark,0,2.58,0,p);const sign=textPlane(.72,.5,(c,W,H)=>{c.fillStyle='#436d8e';c.fillRect(0,0,W,H);fitText(c,['P'],W,H,{color:'#fff',maxSize:100});});sign.position.set(0,2.58,.075);p.add(sign);
 }
 return m=>buildings.forEach(b=>b.mood(m));
}
export function roomFinish(g,w,d,h){
 const base=M('#eee8df',{roughness:.8}),crown=M('#c2b8aa',{roughness:.85});
 for(const z of [-d/2+.065]){box(w,.19,.12,base,0,.095,z,g);box(w,.22,.18,crown,0,h-.11,z,g);box(w,.09,.11,base,0,2.02,z,g);}
 for(const x of [-w/2+.065,w/2-.065]){box(.12,.19,d,base,x,.095,0,g);box(.18,.22,d,crown,x,h-.11,0,g);box(.11,.09,d,base,x,2.02,0,g);}
}
export function door(g,x,z,rot=0){const p=new T.Group();p.position.set(x,0,z);p.rotation.y=rot;g.add(p);const m=M('#826246',{map:tex('wood'),roughness:.72});box(1.8,3.25,.15,m,0,1.62,0,p);for(const xx of [-.97,.97])box(.15,3.45,.22,materials.stone,xx,1.72,.03,p);box(2.08,.15,.22,materials.stone,0,3.43,.03,p);for(const y of [1,2.3])box(1.32,.89,.06,M('#9a7855'),0,y,.10,p);sph(.09,M('#c5a15b',{metalness:.6,roughness:.3}),.68,1.55,.19,p,12);return p;}
export function books(g,x,y,z,seed){const r=rng(seed);for(let i=0;i<5;i++){const hh=.35+r()*.35;box(.16,hh,.37,M(['#a54843','#395f8c','#677d51','#d1b25e'][i%4]),x+i*.18,y+hh/2,z,g);}}
