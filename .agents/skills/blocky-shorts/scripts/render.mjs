#!/usr/bin/env node
// Blocky Shorts renderer driver — zero npm dependencies (talks to headless Chrome over the DevTools protocol).
//
//   node render.mjs check   <project>                      validate story, write build/info.json + build/events.json
//   node render.mjs preview <project> [--every 0.5|--times 1,2.5] [--scale 0.5] [--cols 6] [--out name.jpg] [--frames]
//                                                           -> build/preview/sheet.jpg (+ single frames with --frames)
//   node render.mjs frames  <project> [--fps 30] [--from N] [--to M] [--budget 280] [--workers 1] [--gpu]
//                                                           -> build/frames/00000.png ... (resumable; skips existing)
//   node render.mjs browser                                print the path of a working Chrome/Chromium
//   --strict                                               fail check/frames if there are engine warnings
//
// Env: CHROME_PATH to force a browser binary.
import { spawn, spawnSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {pythonCommand, windowsBrowserCandidates, productionBackend} from './platform.mjs';
const PYTHON=pythonCommand();
import { fileURLToPath } from 'node:url';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, projArg, ...rest] = process.argv.slice(2);
const opt = {}; for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) { const k = rest[i].slice(2); const v = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true; opt[k] = v; } }
if (cmd === 'browser') {
  const chrome = findChrome();
  if (chrome) console.log(chrome);
  process.exit(chrome ? 0 : 2);
}
if (!cmd || !projArg) { console.log(fs.readFileSync(new URL(import.meta.url)).toString().split('\n').slice(1, 10).join('\n')); process.exit(1); }
const PROJ = path.resolve(projArg); const BUILD = path.join(PROJ, 'build'); fs.mkdirSync(BUILD, { recursive: true });
if (!fs.existsSync(path.join(PROJ, 'story.json'))) { console.error('No story.json in ' + PROJ); process.exit(1); }

// ---------------------------------------------------------------- find chrome
export function findChrome() {
  const c = [process.env.CHROME_PATH];
  if (process.platform === 'win32') {
    // Windows GUI browsers need not implement a useful --version CLI exit.
    // The subsequent actual CDP launch and WebGL checks verify the binary.
    c.push(...windowsBrowserCandidates());
    for (const n of ['chrome.exe','msedge.exe','chromium.exe']) {
      const r=spawnSync('where.exe',[n],{encoding:'utf8',timeout:5000});
      if(r.status===0)c.push(...r.stdout.split(/\r?\n/).map(x=>x.trim()));
    }
    return c.find(p=>p && fs.existsSync(p) && fs.statSync(p).isFile());
  }
  for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'chrome-headless-shell', 'headless_shell']) { try { c.push(execSync(`command -v ${n}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()); } catch { } }
  c.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe');
  const home = os.homedir();
  for (const base of [path.join(home, '.cache/ms-playwright'), path.join(home, '.cache/puppeteer'), path.join(home, 'Library/Caches/ms-playwright'), '/ms-playwright', '/opt/pw-browsers']) {
    try { for (const f of walk(base, 4)) if (/(chrome|headless_shell|chrome-headless-shell|Chromium)$/.test(f) && fs.statSync(f).isFile()) c.push(f); } catch { }
  }
  return c.find(p => p && fs.existsSync(p) && spawnSync(p, ['--version'], { timeout: 5000, stdio: 'ignore' }).status === 0);
}
function* walk(dir, depth) { if (depth < 0) return; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) yield* walk(p, depth - 1); else yield p; } }
const hash = (data) => createHash('sha256').update(data).digest('hex');
const hashFile = (file) => fs.existsSync(file) ? hash(fs.readFileSync(file)) : null;
const writeBuild = (name, value) => fs.writeFileSync(path.join(BUILD, name), JSON.stringify(value, null, 1));
const sourceSignature = () => ({story_sha256:hashFile(path.join(PROJ,'story.json')),timing_sha256:hashFile(path.join(BUILD,'timing.json')),engine_sha256:hash(JSON.stringify([...walk(path.join(SKILL,'engine'),10)].sort().map(hashFile))),driver_sha256:hash(JSON.stringify([...walk(path.join(SKILL,'scripts'),2)].filter(p=>/\.(mjs|cpp|c|py)$/.test(p)).sort().map(hashFile)))});


function reportWarnings(info) {
  if (!info.warnings.length) return;
  console.log('\nWARNINGS:');
  info.warnings.forEach(w => console.log('  - ' + w));
  if (opt.strict) throw new Error('Resolve the engine warnings before rendering.');
}

// ---------------------------------------------------------------- static server: skill at /, project at /project/
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const file = u.startsWith('/project/') ? path.join(PROJ, u.slice(9)) : path.join(SKILL, u);
      fs.readFile(file, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); });
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}
// ---------------------------------------------------------------- minimal CDP client
async function getWS() { if (globalThis.WebSocket) return globalThis.WebSocket; try { return (await import('ws')).default; } catch { console.error('Need Node 22+ (built-in WebSocket) or `npm i ws`.'); process.exit(1); } }
async function launch(chrome, gpu) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-chrome-'));
  const args = ['--headless=new', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-background-networking', '--disable-component-update', '--no-default-browser-check', '--disable-sync', '--ignore-gpu-blocklist', 'about:blank'];
  if (process.platform === 'win32') args.splice(args.indexOf('--no-sandbox'),1);
  if (!gpu) args.unshift('--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  const p = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((res, rej) => {
    let buf = '';
    const timeout = setTimeout(() => rej(new Error('Chrome did not start:\n' + buf)), 30000);
    function finish(error, url) {
      clearTimeout(timeout);
      p.stderr.off('data', read);
      p.stderr.resume();
      if (error) rej(error);
      else res(url);
    }
    function read(data) {
      buf += data;
      const match = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) finish(null, match[1]);
    }
    p.stderr.on('data', read);
    p.once('exit', code => finish(new Error('Chrome exited ' + code + '\n' + buf)));
    p.once('error', finish);
  }).catch(error => {
    p.kill();
    fs.rmSync(dir, { recursive: true, force: true });
    throw error;
  });
  const WS = await getWS(); const ws = new WS(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const msg = JSON.parse(typeof m.data === 'string' ? m.data : m.data.toString()); if (msg.id && pend.has(msg.id)) { const { res, rej } = pend.get(msg.id); pend.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const close = () => { try { ws.close(); } catch { } p.kill('SIGKILL'); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } };
  return { send, sessionId, evaluate, close };
}
async function openEngine(chrome, port, q = '') {
  const b = await launch(chrome, !!opt.gpu);
  await b.send('Page.navigate', { url: `http://127.0.0.1:${port}/engine/index.html?project=/project/${q}` }, b.sessionId);
  const t0 = Date.now();
  while (true) {
    const st = await b.evaluate('JSON.stringify({ready: !!window.READY, err: window.ENGINE_ERROR || null})').catch(() => '{}');
    const s = JSON.parse(st || '{}'); if (s.ready) break; if (s.err) { b.close(); throw new Error('Engine error: ' + s.err); }
    if (Date.now() - t0 > 180000) { b.close(); throw new Error('Engine did not become ready in 180 s'); }
    await new Promise(r => setTimeout(r, 250));
  }
  return b;
}
const save = (file, dataUrl) => {
  fs.writeFileSync(file + '.tmp', Buffer.from(dataUrl.split(',')[1], 'base64'));
  fs.renameSync(file + '.tmp', file);
};

// ---------------------------------------------------------------- main
const chrome = findChrome();
if (!chrome && !['motion', 'check', 'preview', 'frames','eval'].includes(cmd)) { console.error('No Chrome/Chromium found. Run scripts/setup.sh, or set CHROME_PATH.'); process.exit(2); }
const srv = await serve(); const port = srv.address().port;
const qs = (o) => Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => `&${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('');
// Each native worker owns its engine module and canvases. Keep the driver resumable.
const canvasReady = spawnSync(process.execPath,['-e',`try{require('@napi-rs/canvas')}catch{try{require('skia-canvas')}catch{process.exit(1)}}`],{stdio:'ignore'}).status===0;
const eglReady=process.platform==='linux' && canvasReady && spawnSync(PYTHON,['-c','import ctypes;ctypes.CDLL("libEGL.so.1");ctypes.CDLL("libGL.so.1")'],{stdio:'ignore'}).status===0;
const backend = opt.backend || productionBackend(process.platform,eglReady,!!chrome);
async function openProject(options = {}) {
  if (backend === 'webgl') { if(!chrome) throw new Error('Chrome/Edge not found. Set CHROME_PATH to its executable.'); return openEngine(chrome, port, qs(options)); }
  if (process.platform==='win32') throw new Error('Native EGL is Linux-only. Use --backend webgl --gpu or run the Linux backend in WSL2.');
  if (backend !== 'quality') throw new Error('Full-quality production requires webgl or quality.');
  const { fork } = await import('node:child_process');
  const proc = fork(path.join(SKILL, 'scripts', 'quality-worker.mjs'), [], {stdio:['ignore','inherit','inherit','ipc'], execArgv:[]});
  let next = 0;
  const pending = new Map();
  proc.on('message', ({id, value, error}) => {
    const pair = pending.get(id);
    if (pair) { pending.delete(id); error ? pair.reject(new Error(error)) : pair.resolve(value); }
  });
  proc.on('exit', code => { for (const pair of pending.values()) pair.reject(new Error('Render worker exited: '+code)); pending.clear(); });
  function ask(payload) {
    return new Promise((resolve,reject) => { const id=++next; pending.set(id,{resolve,reject}); proc.send({id,...payload}); });
  }
  const close = () => proc.disconnect();
  try { await ask({project:PROJ, options}); } catch (error) { close(); throw error; }
  return {evaluate: expr => ask({expr}), close};
}
try {
  if (cmd === 'motion') {
    const fps = Number(opt.fps ?? 15), scale = Number(opt.scale ?? .5);
    let start = Number(opt.start ?? 0), length = Number(opt.duration ?? 8);
    if (!Number.isInteger(fps) || fps < 1 || !Number.isFinite(scale) || scale <= 0 || scale > 1 ||
        !Number.isFinite(start) || start < 0 || !Number.isFinite(length) || length <= 0) {
      throw new Error('Invalid motion preview range, scale or frame rate.');
    }
    const driver = opt.backend || (process.platform==='win32'?'webgl':eglReady ? 'quality' : chrome ? 'webgl' : 'cpu');
    if(driver==='quality'&&process.platform==='win32') throw new Error('Native EGL is Linux-only. Use WebGL or WSL2.');
    if (!['webgl','quality','cpu','cpu-lit'].includes(driver)) throw new Error('Use --backend quality, webgl, cpu or cpu-lit.');
    if (driver === 'webgl' && !chrome) throw new Error('No working Chrome. Use the CPU preview backend.');
    const directory = fs.mkdtempSync(path.join(BUILD,'motion-'));
    let browser;
    try {
      let engine;
      if (driver !== 'webgl') {
        const { openDraft } = await import('./draft-engine.mjs');
        engine = await openDraft(PROJ, fps, scale, opt.opening, driver==='quality'?'quality':driver==='cpu-lit');
      } else {
        browser = await openEngine(chrome,port,qs({fps,scale,opening:opt.opening}));
      }
      const read = (method,args=[]) => engine ? engine[method](...args) :
        browser.evaluate('ENGINE.'+method+'(...'+JSON.stringify(args)+')');
      const events = await read('events'), info = await read('info');
      reportWarnings(info);
      if (opt.shot !== undefined) {
        if (opt.start !== undefined || opt.duration !== undefined) throw new Error('Choose --shot or a time range.');
        const number=Number(opt.shot), shot=info.shots[number-1];
        if (!Number.isInteger(number) || !shot) throw new Error('Unknown shot number: '+opt.shot);
        start=Math.ceil(shot.start*fps-1e-7)/fps;
        length=shot.end-start;
        if (length<=0) throw new Error('Shot is shorter than one preview frame at this fps.');
      }
      if (start >= info.duration) throw new Error('Preview starts after the story ends.');
      const duration = Math.min(length,info.duration-start), count = Math.ceil(duration*fps-1e-8);
      for(let i=0;i<count;i++){
        const frame = Math.min(info.frames-1,Math.floor(start*fps+1e-7)+i);
        save(path.join(directory,String(i).padStart(5,'0')+'.jpg'),await read('frame',[frame]));
      }
      const run = (program,args) => {
        const result=spawnSync(program,args,{stdio:'inherit'});
        if(result.error || result.status !== 0)throw result.error || new Error(program+' exited '+result.status);
      };
      fs.writeFileSync(path.join(directory,'info.json'),JSON.stringify(info));
      fs.writeFileSync(path.join(directory,'events.json'),JSON.stringify(events));
      run(PYTHON,[path.join(SKILL,'scripts','bs.py'),'mix',PROJ,'--preview-build',directory]);
      const tmp=path.join(directory,'motion.mp4');
      run('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-i',path.join(directory,'%05d.jpg'),
        '-ss',String(start),'-i',path.join(directory,'mix.wav'),'-t',String(duration),'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2',
        '-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',tmp]);
      const dest=path.resolve(opt.out || path.join(BUILD,'preview','motion.mp4'));
      fs.mkdirSync(path.dirname(dest),{recursive:true}); fs.copyFileSync(tmp,dest);
      if(['webgl','quality'].includes(driver) && dest===path.join(BUILD,'preview','motion.mp4'))writeBuild('motion-evidence.json',{...sourceSignature(),backend:driver,gpu:!!opt.gpu,scale,fps,start,duration,file_sha256:hashFile(dest)});
      console.log('Motion preview ('+driver+', '+info.timing+'): '+dest);
    } finally {
      browser?.close();
      fs.rmSync(directory,{recursive:true,force:true});
    }
  } else if (cmd === 'check') {
    const b = await openProject({ scale: .125 });
    const { info, events, audit } = await b.evaluate('(() => { const events = ENGINE.events(); return {info: ENGINE.info(), events, audit: ENGINE.audit()}; })()').finally(b.close);
    writeBuild('framing-audit.json',audit);
    writeBuild('info.json', info);
    writeBuild('events.json', events);
    console.log(`OK  duration ${info.duration.toFixed(2)}s  ${info.shots.length} shots  ${info.lines.length} lines  timing: ${info.timing}  sound events: ${events.length}`);
    info.shots.forEach(s => console.log(`  shot ${s.i + 1}  ${s.start.toFixed(2)}–${s.end.toFixed(2)}s  [${s.set}]  ${s.lines.join(' / ')}`));
    if (!info.warnings.length) console.log('\nNo warnings.');
    reportWarnings(info);
  } else if (cmd === 'preview') {
    const scale = Number(opt.scale || .125); const fps = opt.fps ? Number(opt.fps) : undefined;
    const b = await openProject({ scale, fps, q: .85 });
    try {
      const info = await b.evaluate('ENGINE.info()');
      let times = opt.times ? String(opt.times).split(',').map(Number) : null;
      if (!times) {
        const every = Number(opt.every || 0);
        times = every ? [] : info.shots.flatMap(s => [s.start, (s.start + s.end) / 2, Math.max(s.start, s.end - .08)]);
        if (every > 0) for (let t = 0; t < info.duration; t += every) times.push(+t.toFixed(3));
      }
      if (!times.length || times.some(t => !Number.isFinite(t) || t < 0 || t >= info.duration)) {
        throw new Error('Preview times must fall within the video.');
      }
      const dir = path.join(BUILD, 'preview'); fs.mkdirSync(dir, { recursive: true });
      const cols = Number(opt.cols || 6); const name = opt.out || 'sheet.jpg';
      if (opt.frames) {
        const samples=[];
        for (const t of times) { const name=`t${t.toFixed(3).padStart(8,'0')}.jpg`; const f=path.join(dir,name);save(f,await b.evaluate(`ENGINE.frameAt(${t})`));samples.push({time:t,file:name,sha256:hashFile(f)}); }
        const contact=spawnSync(PYTHON,[path.join(SKILL,'scripts','contact-sheet.py'),dir,path.join(dir,name),String(cols),String(Number(opt.thumb||240)),JSON.stringify(samples)],{stdio:'inherit'});if(contact.status!==0)throw new Error('Contact sheet assembly failed.');
        writeBuild('preview-evidence.json',{...sourceSignature(),backend,gpu:!!opt.gpu,scale,fps:info.fps,shots:info.shots.map(s=>({start:s.start,end:s.end})),samples,sheet:name,sheet_sha256:hashFile(path.join(dir,name))});
      } else save(path.join(dir,name),await b.evaluate(`ENGINE.sheet(${JSON.stringify(times)}, ${cols}, ${Number(opt.thumb || 240)})`));
      console.log(`contact sheet (${times.length} frames): ${path.join(dir, name)}`);
      reportWarnings(await b.evaluate('ENGINE.info()'));
    } finally {
      b.close();
    }
  } else if (cmd === 'frames') {
    const fps = Number(opt.fps || 0) || undefined; const workers = Number(opt.workers || 1); const budget = Number(opt.budget || 0) * 1000;
    const dir = path.join(BUILD, 'frames'); fs.mkdirSync(dir, { recursive: true });
    const probe = await openProject({ fps, scale: .125 });
    const { info, events } = await probe.evaluate('(() => { const events = ENGINE.events(); return {info: ENGINE.info(), events}; })()').finally(probe.close);
    reportWarnings(info);
    const render = {
      fps: info.fps, frames: info.frames, duration: info.duration, width: info.width, height: info.height,
      ...sourceSignature(),
      gpu: !!opt.gpu, backend, frame_format: 'png',
    };
    const previousFile = path.join(BUILD, 'render.json');
    const previous = fs.existsSync(previousFile) ? JSON.parse(fs.readFileSync(previousFile, 'utf8')) : null;
    if (fs.readdirSync(dir).some(name => /^\d+\.(png|jpg)$/.test(name)) && JSON.stringify(previous) !== JSON.stringify(render)) {
      throw new Error('Story, timing, engine or render settings changed. Move build/frames to a backup folder, then render again.');
    }
    writeBuild('render.json', render);
    writeBuild('events.json', events);
    const from = Number(opt.from || 0), to = Math.min(Number(opt.to ?? info.frames), info.frames);
    const todo = []; for (let i = from; i < to; i++) if (!fs.existsSync(path.join(dir, String(i).padStart(5, '0') + '.png'))) todo.push(i);
    console.log(`${info.frames} frames @ ${info.fps}fps (${info.duration.toFixed(2)}s). ${todo.length} to render, ${workers} worker(s).`);
    const T0 = Date.now(); let done = 0, stopped = false;
    await Promise.all(Array.from({ length: Math.min(workers, todo.length) }, async (_, w) => {
      const b = await openProject({ fps });
      try {
        for (let k = w; k < todo.length; k += workers) {
          if (budget && Date.now() - T0 > budget) { stopped = true; break; }
          const i = todo[k]; save(path.join(dir, String(i).padStart(5, '0') + '.png'), await b.evaluate(`ENGINE.frame(${i})`)); done++;
          if (done % 30 === 0) { const el = (Date.now() - T0) / 1000; console.log(`  ${done}/${todo.length}  ${el.toFixed(0)}s elapsed, ~${(el / done * (todo.length - done)).toFixed(0)}s left`); }
        }
      } finally {
        b.close();
      }
    }));
    const left = todo.length - done;
    const missing = Array.from({ length: info.frames }, (_, i) => i).filter(i => !fs.existsSync(path.join(dir, String(i).padStart(5, '0') + '.png'))).length;
    console.log(stopped || left || missing ? `PAUSED: ${missing} frames left in the full sequence.` : `DONE: all ${info.frames} frames in ${dir}`);
  } else if (cmd === 'eval') {
    const b = await openProject({ scale: .125 });
    console.log(JSON.stringify(await b.evaluate(String(opt.js)).finally(b.close), null, 1));
  } else { console.error('unknown command ' + cmd); process.exit(1); }
} catch (e) { console.error(String(e.stack || e)); process.exitCode = 1; }
srv.close();
