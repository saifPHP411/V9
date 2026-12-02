import assert from 'node:assert/strict';
import {CAMERA_PRESETS,LIGHTING,resolveCamera,smoother,lensFor} from '../engine/js/cinema.js';
assert.equal(Object.keys(CAMERA_PRESETS).length,13);
assert.equal(Object.keys(LIGHTING).length,8);
for (const preset of Object.keys(CAMERA_PRESETS)) {
  const s=resolveCamera({preset}); assert.ok(s.fov>=18&&s.fov<=80); assert.ok(Number.isFinite(s.amount));
}
assert.equal(resolveCamera({preset:'reaction',fov:44}).fov,44);
assert.equal(resolveCamera({move:'static'}).amount,0);
assert.equal(resolveCamera({shot:'close'}).fov,lensFor('close'));
assert.equal(resolveCamera({},false).fov,undefined);
assert.equal(smoother(-1),0);assert.equal(smoother(.5),.5);assert.equal(smoother(2),1);
for(let i=1;i<=100;i++) assert.ok(smoother(i/100)>=smoother((i-1)/100));
for(const p of Object.values(LIGHTING)) {
  for(const c of ['key','fill','rim']) assert.match(p[c],/^#[0-9a-f]{6}$/i);
  for(const k of ['keyPower','fillPower','rimPower','ambient','exposure']) assert.ok(Number.isFinite(p[k])&&p[k]>0);
}
console.log('PASS: camera presets, overrides, lens defaults, easing, lighting values');
