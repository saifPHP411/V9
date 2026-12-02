import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createRequire} from 'node:module';
registerHooks({resolve(name,ctx,next){if(name==='three'||name.startsWith('three/addons/'))return {url:new URL('../engine/vendor/'+(name==='three'?'three.module.js':name.slice(6)),import.meta.url).href,shortCircuit:true};return next(name,ctx);}});
const require=createRequire(import.meta.url);let create;try{create=require('@napi-rs/canvas').createCanvas}catch{try{const {Canvas}=require('skia-canvas');create=(w,h)=>new Canvas(w,h)}catch{console.log('SKIP: real canvas unavailable');process.exit(0)}}
globalThis.document={createElement:()=>create(1,1)};
const {makeCharacter}=await import('../engine/js/characters.js');const {REST,BASES,blend,applyPose,ACTIONS}=await import('../engine/js/poses.js');const {M,tex}=await import('../engine/js/util.js');
assert.notEqual(M('#fff',{map:tex('cloth')}),M('#fff',{map:tex('denim')}));
const c=makeCharacter({},'bob');assert.ok(c.armL.userData.elbow&&c.legL.userData.knee);let P=REST();blend(P,BASES.run(.2,0),1);applyPose(c,P);assert.notEqual(c.armL.userData.elbow.rotation.x,0);assert.ok(c.legL.userData.knee.rotation.x>0||c.legR.userData.knee.rotation.x>0);assert.ok(ACTIONS.inspect&&ACTIONS.flinch);for(const name of ['startledTurn','stopBraced','checkPhone','whisper','celebrate','duck']){for(const u of [0,.25,.5,.75,1]){const p=REST();blend(p,ACTIONS[name](u,u,{}),1);applyPose(c,p);assert.ok(Number.isFinite(c.hips.position.y));}}
const {SETS}=await import('../engine/js/sets.js');for(const name of ['city','street','restaurant','classroom','bedroom','school_hall','park']){const a=SETS[name]({});let n=0;a.group.traverse(o=>{if(o.isMesh)n++});assert.ok(n>30);a.setMood('day');a.setMood('night');console.log(name,n,'meshes');}console.log('PASS: materials, articulated motion, environment construction and lighting states');
