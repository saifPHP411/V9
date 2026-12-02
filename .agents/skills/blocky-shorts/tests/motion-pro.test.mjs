import assert from 'node:assert/strict';
import {gait,travel,gazeAngles,movementPhase} from '../engine/js/motion-pro.js';
const m={t0:1,t1:3,kind:'walk',from:{distanceTo:()=>8},to:{}};
assert.equal(travel(m,0),0);assert.equal(travel(m,2),.5);assert.equal(travel(m,4),1);
assert.equal(movementPhase(m,2),gait(4));assert.equal(movementPhase(m,4),gait(8));
assert.equal(gazeAngles([0,0,0],[0,0,5],0)[1],0);assert.equal(gazeAngles([0,0,0],[5,0,0],0)[1],.88);
assert.equal(gazeAngles([0,0,0],[0,0,5],90)[1],-.88);
for(let i=1;i<=100;i++)assert.ok(travel(m,1+i/50)>=travel(m,1+(i-1)/50));
console.log('PASS: deterministic distance-based gait and bounded gaze');
const {plantedGait}=await import('../engine/js/motion-pro.js');
for(const kind of ['walk','run','sneak'])for(let i=0;i<=100;i++){
 const pose=plantedGait(i/100,kind);
 for(const side of ['L','R']){assert.ok(Number.isFinite(pose['l'+side]));assert.ok(pose['knee'+side]>=0);assert.ok(Math.abs(pose['l'+side]+pose['knee'+side]+pose['ankle'+side])<1e-10);}
}
const a=plantedGait(.1),b=plantedGait(.2);const foot=p=>-.98*Math.sin(p.lL)-.84*Math.sin(p.lL+p.kneeL);assert.ok(Math.abs(foot(b)-foot(a)+.215)<1e-8);
console.log('PASS: sagittal stance travels opposite root distance; shoe rotation compensated');
