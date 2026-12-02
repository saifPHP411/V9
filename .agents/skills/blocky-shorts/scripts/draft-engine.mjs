import fs from 'node:fs';
import path from 'node:path';
import { createRequire, registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { makeQualityDraw } from './quality-scene.mjs';
import { drawScene } from './draft-raster.mjs';

export async function openDraft(project, fps, scale, opening, lit=false) {
  const root=fileURLToPath(new URL('../',import.meta.url)), require=createRequire(import.meta.url);
  let binding;
  try { binding=require('@napi-rs/canvas'); }
  catch {
    try {const installed=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;binding=installed?require(path.join(installed,'@napi-rs/canvas')):createRequire(path.join(project,'package.json'))('@napi-rs/canvas');}
    catch { const skia=require('skia-canvas');binding={createCanvas:(w,h)=>new skia.Canvas(w,h),GlobalFonts:{registerFromPath:(file,family)=>skia.FontLibrary.use(family,[file])}}; }
  }
  const {createCanvas,GlobalFonts}=binding;
  for(const [file,family] of [['ExtraBold','BS Bold'],['Black','BS Black']])
    GlobalFonts.registerFromPath(path.join(root,'engine/fonts/InterDisplay-'+file+'.otf'),family);
  registerHooks({resolve(name,context,next){
    if(name==='three'||name.startsWith('three/addons/')){
      const sub=name==='three'?'three.module.js':name.slice(6);
      return {url:pathToFileURL(path.join(root,'engine/vendor',sub)).href,shortCircuit:true};
    }
    return next(name,context);
  }});
  globalThis.document={createElement:()=>createCanvas(1,1),body:{appendChild(){}},fonts:{async load(){}}};
  globalThis.location={search:'?project=/project/&fps='+fps+'&scale='+scale+'&opening='+encodeURIComponent(opening || '')};
  globalThis.fetch=async name=>{
    const file=path.join(project,name.replace(/^\/project\//,''));
    return {ok:fs.existsSync(file),json:async()=>JSON.parse(fs.readFileSync(file,'utf8'))};
  };
  globalThis.window={};
  const canvas=createCanvas(1,1);
  globalThis.blockyDraft={draw:lit === 'quality' ? makeQualityDraw() : (canvas,scene,camera,THREE)=>drawScene(canvas,scene,camera,THREE,lit), renderer:{domElement:canvas, shadowMap:{},setPixelRatio(){},compile(){},
    setSize(w,h){canvas.width=w;canvas.height=h;}}};
  await import('../engine/js/engine.js');
  return window.ENGINE;
}
