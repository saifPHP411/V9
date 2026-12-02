import {pythonCommand} from './platform.mjs';
// Export the animated Three.js scene to the local EGL renderer. Geometry and
// canvas textures are shared across frames. Canvas overlays stay in engine.js.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const worker = fileURLToPath(new URL('./quality-egl.py', import.meta.url));

export function makeQualityDraw() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blocky-egl-'));
  process.once('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const geometries = new WeakMap(), textures = new WeakMap();
  let nextId = 0;
  function geometry(g) {
    if (geometries.has(g)) return geometries.get(g);
    const {position, normal, uv} = g.attributes;
    const vertices = new Float32Array(position.count * 8);
    for (let i = 0; i < position.count; i++) {
      vertices.set([position.getX(i), position.getY(i), position.getZ(i),
        normal?.getX(i) ?? 0, normal?.getY(i) ?? 1, normal?.getZ(i) ?? 0,
        uv?.getX(i) ?? 0, uv?.getY(i) ?? 0], i * 8);
    }
    const indices = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({length:position.count}, (_,i)=>i);
    const id = nextId++;
    fs.writeFileSync(path.join(dir,id+'.vert'), Buffer.from(vertices.buffer));
    fs.writeFileSync(path.join(dir,id+'.idx'), Buffer.from(indices.buffer));
    geometries.set(g, id); return id;
  }
  function texture(map, THREE) {
    if (!map?.image?.getContext) return null;
    if (textures.has(map)) return textures.get(map);
    const c = map.image, id = nextId++;
    const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    fs.writeFileSync(path.join(dir,id+'.rgba'), pixels);
    const meta = {id, w:c.width, h:c.height, flip:map.flipY,
      repeat:[map.wrapS === THREE.RepeatWrapping, map.wrapT === THREE.RepeatWrapping]};
    textures.set(map, meta); return meta;
  }
  return function draw(canvas, scene, camera, THREE) {
    const objects = [], color = c => c?.toArray() || [0,0,0];
    const sun = scene.children.find(o=>o.isDirectionalLight);
    const hemi = scene.children.find(o=>o.isHemisphereLight);
    const sunCamera = sun.shadow.camera;
    sunCamera.position.copy(sun.position); sunCamera.lookAt(sun.target.position); sunCamera.updateMatrixWorld();
    const matrix = new THREE.Matrix4(), lights = [], directional = [];
    scene.traverseVisible(o => {
      if(o.isDirectionalLight && o!==sun && o.intensity>0) directional.push({direction:o.position.clone().sub(o.target.position).normalize().toArray(),color:color(o.color).map(v=>v*o.intensity)});
      if (o.isPointLight && o.intensity > 0) lights.push({
        pos:o.getWorldPosition(new THREE.Vector3()).toArray(),color:color(o.color),
        intensity:o.intensity,range:o.distance||200});
      if (!o.isMesh && !o.isPoints) return;
      const g = o.geometry, groups = Array.isArray(o.material) ? g.groups :
        [{start:0, count:g.index?.count ?? g.attributes.position.count}];
      for (const group of groups) {
        const m = Array.isArray(o.material) ? o.material[group.materialIndex] : o.material;
        if (!m.visible) continue;
        const map = texture(m.map,THREE);
        objects.push({geometry:geometry(g), start:group.start,count:group.count,
          model:o.matrixWorld.elements, normal:new THREE.Matrix3().getNormalMatrix(o.matrixWorld).elements,
          sky:m.isShaderMaterial && m.uniforms?.top ? ['bot','hor','top'].map(k=>color(m.uniforms[k].value)) : null,
          color:color(m.color), emission:color(m.emissive).map(v=>v*(m.emissiveIntensity??0)),
          map, uv:m.map ? [...m.map.repeat.toArray(),...m.map.offset.toArray()] : [1,1,0,0],
          side:m.side, blend:m.transparent, alpha:m.opacity, test:m.alphaTest||0,
          depth:m.depthWrite, offset:m.polygonOffset?m.polygonOffsetFactor:0, basic:!!(m.isMeshBasicMaterial||m.isPointsMaterial),
          points:o.isPoints, size:m.size || 1, roughness:m.roughness??1, metalness:m.metalness??0,
          cast:o.castShadow&&!m.transparent, receive:o.receiveShadow,
          order:o.renderOrder, distance:o.getWorldPosition(new THREE.Vector3()).distanceToSquared(camera.position)});
      }
    });
    objects.sort((a,b)=>a.order-b.order || Number(a.blend)-Number(b.blend) || (a.blend?b.distance-a.distance:a.distance-b.distance));
    const description={width:canvas.width,height:canvas.height,objects,
      projection:matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).toArray(),
      shadow:matrix.multiplyMatrices(sunCamera.projectionMatrix,sunCamera.matrixWorldInverse).toArray(),
      eye:camera.position.toArray(), sun:sun.position.clone().sub(sun.target.position).normalize().toArray(),
      sunlight:color(sun.color).map(v=>v*sun.intensity), hemi:color(hemi.color).map(v=>v*hemi.intensity),
      ground:color(hemi.groundColor).map(v=>v*hemi.intensity), lights:lights.sort((a,b)=>b.intensity/(2+b.pos.reduce((n,v,i)=>n+(v-camera.position.toArray()[i])**2,0))-a.intensity/(2+a.pos.reduce((n,v,i)=>n+(v-camera.position.toArray()[i])**2,0))).slice(0,8), directional:directional.slice(0,2), shadowSize:sun.shadow.mapSize.x, exposure:scene.userData.exposure??1,
      lens:scene.userData.lens, fog:[scene.fog.near,scene.fog.far],fogColor:color(scene.fog.color)};
    fs.writeFileSync(path.join(dir,'scene.json'),JSON.stringify(description));
    const run = spawnSync(pythonCommand(),[worker,dir],{stdio:['ignore','ignore','pipe']});
    if(run.status!==0) throw new Error('4K EGL render failed: '+(run.error?.message || run.stderr?.toString() || run.signal));
    const ctx=canvas.getContext('2d'), image=ctx.createImageData(canvas.width,canvas.height);
    image.data.set(fs.readFileSync(path.join(dir,'frame.rgba'))); ctx.putImageData(image,0,0);
  };
}
