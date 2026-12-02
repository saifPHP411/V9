import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MASCOT,resolveMascot} from '../engine/js/mascot.mjs';
for(const [name,spec] of [['bob',{}],['BOB',{preset:'kid',shirt:'#00ff00',hat:'beanie'}],['hero',{preset:'bob',hair:'bald',extras:[],expr:'scared'}],['main',{mascot:true,pants:'#ffffff'}]]){
  const r=resolveMascot(spec,name);
  for(const key of ['skin','shirt','hair','hairColor','pants','shoes','sunglasses','hat','extras','mascot'])assert.deepEqual(r[key],MASCOT[key]);
  assert.equal(r.expr,spec.expr||'mascotSmile');
}
assert.equal(resolveMascot({preset:'teacher'},'teacher').preset,'teacher');
assert.equal(resolveMascot({preset:'bob',backpack:'#222'},'hero').backpack,'#222');
for(const f of ['original-avatar.png','character-reference.png'])assert.ok(fs.statSync(new URL('../assets/mascot/'+f,import.meta.url)).size>10000);
console.log('PASS: canonical identity, old wardrobe lock, expressions, NPC isolation, reference assets');
