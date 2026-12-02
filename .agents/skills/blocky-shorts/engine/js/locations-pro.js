import * as T from 'three';
import {M,box,cyl,sph,mesh,tex,canvasTex,textPlane,fitText,rng,emissive} from './util.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
// Original, multi-layer set with working lighting and a clear movement lane.
export function schoolHall(opts={}){
 const g=new T.Group(), w=13,d=37,h=7.2;
 const wall=M('#e9e4d9',{roughness:.92}), trim=M('#c4c2ba'), blue=M('#355676',{roughness:.65}),metal=M('#293742',{metalness:.25,roughness:.45});
 const floor=mesh(new T.PlaneGeometry(w,d),M('#c9cbd0',{map:tex('tiles',12),roughness:.58}),false,true);floor.rotation.x=-Math.PI/2;g.add(floor);
 for(const side of [-1,1]){
   box(.22,h,d,wall,side*w/2,h/2,0,g);box(.10,1.25,d,blue,side*(w/2-.14),.75,0,g);box(.16,.13,d,trim,side*(w/2-.16),.085,0,g);
   for(let i=0;i<10;i++){
     const z=-16+i*3.4;
     box(.25,h,.33,trim,side*(w/2-.15),h/2,z,g);
     if(side===-1){const locker=new T.Group();locker.position.set(-5.8,0,z);g.add(locker);
       for(let j=0;j<3;j++){const zz=(j-1)*.84;box(.65,3.8,.77,blue,0,1.95,zz,locker);box(.10,3.64,.69,M('#497b9d'),.37,1.95,zz,locker);for(let k=0;k<4;k++)box(.035,.045,.37,metal,.43,3.32+k*.12,zz,locker);box(.08,.17,.11,metal,.45,1.95,zz+.20,locker);}
     }else if(i%2===0){
       const door=new T.Group();door.position.set(6.29,0,z);door.rotation.y=-Math.PI/2;g.add(door);
       box(2.4,4.5,.18,metal,0,2.25,0,door);box(2.16,4.25,.23,M('#986643',{map:tex('wood'),roughness:.8}),0,2.17,.1,door);box(.85,1.55,.1,M('#a7bfd2',{roughness:.25,metalness:.15}),.30,3.1,.25,door);box(.16,.12,.17,metal,-.77,2.0,.3,door);
       const p=textPlane(1.6,.38,(c,W,H)=>{c.fillStyle='#23374d';c.fillRect(0,0,W,H);fitText(c,[`ROOM ${101+i}`],W,H,{maxSize:80});});p.position.set(0,4.86,.15);door.add(p);
     }else{const p=textPlane(2.25,1.7,(c,W,H)=>{c.fillStyle='#d9ba78';c.fillRect(0,0,W,H);for(let j=0;j<6;j++){c.fillStyle=['#e9e6db','#ffe394','#a9d1e3'][j%3];c.fillRect(15+(j%3)*W/3,14+(j>2?H/2:0),W/4,H*.34);}},{px:256});p.position.set(6.34,3.2,z);p.rotation.y=-Math.PI/2;g.add(p);}
   }
 }
 box(w,.15,d,wall,0,h,0,g);box(w,h,.25,wall,0,h/2,-d/2,g);
 const exit=textPlane(3.2,.7,(c,W,H)=>{c.fillStyle='#276447';c.fillRect(0,0,W,H);fitText(c,['EXIT'],W,H,{maxSize:100});},{emissiveI:.75});exit.position.set(0,5.4,-18.28);g.add(exit);
 box(4.0,4.5,.21,metal,0,2.25,-18.25,g);for(const x of [-.96,.96]){box(1.8,4.1,.23,blue,x,2.08,-18.1,g);box(1.1,1.1,.12,M('#a7bfd2',{roughness:.25}),x,3.25,-17.96,g);box(1.35,.13,.14,trim,x,2,-17.9,g);}
 const lamps=[];for(let z=-15;z<=15;z+=6){const m=emissive('#fff0d5',.9);box(4.2,.11,.72,m,0,h-.15,z,g);const l=new T.PointLight('#fff0dc',22,12,1.5);l.position.set(0,6.75,z);g.add(l);lamps.push({m,l});}
 return {group:g,interior:true,spots:{center:{pos:[0,0,3]},entrance:{pos:[0,0,12],yaw:180},exit:{pos:[0,0,-15]},lockers:{pos:[-4.4,0,1],yaw:-90},classdoor:{pos:[4.4,0,-2],yaw:90}},walkZone:{x:[-3,3],z:[-13,10]},setMood(m){for(const {m:mat,l} of lamps){mat.emissiveIntensity=m==='night'?.45:.9;l.intensity=m==='night'?8:22;}}};
}
export function park(opts={}){
 const g=new T.Group(),r=rng(815);const grass=mesh(new T.PlaneGeometry(100,100),M('#81b45c',{map:tex('grass',18),roughness:1}),false,true);grass.rotation.x=-Math.PI/2;grass.position.y=-.04;g.add(grass);
 const path=M('#d9c7ab',{map:tex('stone',5),roughness:.9});box(7,.10,65,path,0,.01,0,g);box(48,.10,5,path,0,.012,-9,g);
 const wood=M('#9a663c',{map:tex('wood')}), iron=M('#405159');
 for(const s of [-1,1])for(let i=0;i<7;i++){const x=s*(8+4*r()),z=-26+i*8;const tree=new T.Group();tree.position.set(x,0,z);g.add(tree);cyl(.28,.42,3.3,wood,0,1.65,0,tree,12);for(let j=0;j<6;j++){const a=j*Math.PI*2/6;const b=mesh(new T.IcosahedronGeometry(1.55+.32*r(),2),M(['#548e40','#6ca74b','#428242'][j%3]));b.position.set(Math.cos(a)*1.12,4+(.5*r()),Math.sin(a)*1.1);tree.add(b);}if(i%2===0){const bench=new T.Group();bench.position.set(s*5,0,z+3);bench.rotation.y=s*Math.PI/2;g.add(bench);for(let j=0;j<4;j++)box(2.7,.14,.21,wood,0,.95,-.36+j*.24,bench);for(let j=0;j<3;j++)box(2.7,.19,.12,wood,0,1.25+j*.26,-.49,bench);for(const xx of [-1.1,1.1])box(.15,.95,.65,iron,xx,.47,0,bench);}}
 const fountain=new T.Group();fountain.position.set(13,0,-9);g.add(fountain);cyl(3.1,3.2,.65,M('#d8d4cc',{map:tex('stone')}),0,.33,0,fountain,48);cyl(2.83,2.83,.09,M('#4e9fce',{roughness:.18,metalness:.18}),0,.69,0,fountain,48);cyl(.43,.85,2.3,M('#dedad1'),0,1.5,0,fountain,20);
 return {group:g,interior:false,spots:{center:{pos:[0,.06,2]},path:{pos:[0,.06,0]},left:{pos:[-2,.06,2]},right:{pos:[2,.06,2]},fountain:{pos:[9,.06,-9]},far:{pos:[0,.06,-20]}},walkZone:{x:[-3,3],z:[-18,14]},setMood(){}};
}
