import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(name,ctx,next){if(name==='three'||name.startsWith('three/addons/'))return {url:new URL('../engine/vendor/'+(name==='three'?'three.module.js':name.slice(6)),import.meta.url).href,shortCircuit:true};return next(name,ctx);}});
// Stub only canvas painting; exercise real Three.js mesh construction and face selection.
const ctx=new Proxy({getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}})}, {get:(t,k)=>k in t?t[k]:(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const {makeCharacter,applyFace}=await import('../engine/js/characters.js');
const bob=makeCharacter({preset:'kid',shirt:'#00ff00'},'bob');
assert.equal(bob.spec.mascot,true);assert.equal(bob.spec.hair,'mascot');assert.ok(bob.root.isGroup);
let meshes=0;bob.root.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.geometry.attributes.position.count>0);}});
assert.ok(meshes>50);assert.ok(bob.armL&&bob.armR&&bob.legL&&bob.legR);
const face=bob.face.material;applyFace(bob,'scared');assert.notEqual(bob.face.material,face);applyFace(bob,'mascotSmile');assert.equal(bob.face.material,face);
console.log('PASS: real Three.js mascot mesh construction ('+meshes+' meshes), animated face materials and joints; canvas painting mocked');
