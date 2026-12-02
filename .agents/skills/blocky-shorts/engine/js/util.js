// Shared helpers: math, easing, seeded random, canvas textures, materials.
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => (b === a ? (x >= b ? 1 : 0) : clamp((x - a) / (b - a)));
export const smooth = t => t * t * (3 - 2 * t);
export const E = {
  linear: t => t,
  in: t => t * t * t,
  out: t => 1 - Math.pow(1 - t, 3),
  inout: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  elastic: t => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1),
  expoIn: t => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
};
export function rng(seed) {
  let s = seed | 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const hash = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const toV = (a) => (a instanceof THREE.Vector3 ? a.clone() : Array.isArray(a) ? V(a[0] || 0, a[1] || 0, a[2] || 0) : V());
export const deg = d => d * Math.PI / 180;
export const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
// smooth pseudo-noise for handheld / tremble (deterministic in t)
export const noise1 = (t, s = 0) => Math.sin(t * 1.31 + s) * .5 + Math.sin(t * 2.71 + s * 1.7) * .3 + Math.sin(t * 5.13 + s * 2.3) * .2;

// ---------- canvas textures
export function canvasTex(w, h, draw, { repeat = 0, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 32;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
export function noiseFill(base, amt, seed, blotch = 0) {
  return (g, w, h) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < blotch; i++) { g.fillStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},0.03)`; const s = 20 + r() * 80; g.fillRect(r() * w, r() * h, s, s); }
    const id = g.getImageData(0, 0, w, h);
    for (let i = 0; i < id.data.length; i += 4) { const n = (r() - .5) * amt; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
    g.putImageData(id, 0, 0);
  };
}
const texCache = {};
export function tex(name, rep = 1) {
  const k = name + rep; if (texCache[k]) return texCache[k];
  const T = {
    asphalt: () => canvasTex(768, 768, (g,w,h)=>{ noiseFill('#8d9097', 20, 3, 50)(g,w,h); const r=rng(303); g.strokeStyle='rgba(255,255,255,.04)'; for(let i=0;i<220;i++){ g.beginPath(); const x=r()*w, y=r()*h; g.moveTo(x,y); g.lineTo(x+r()*24-12,y+r()*24-12); g.stroke(); } g.fillStyle='rgba(0,0,0,.08)'; for(let i=0;i<80;i++) g.fillRect(r()*w,r()*h,6+r()*20,1+r()*4); }, { repeat: rep }),
    grass: () => canvasTex(512, 512, (g,w,h)=>{ noiseFill('#4f9a35', 36, 5, 32)(g,w,h); const r=rng(305); for(let i=0;i<700;i++){ const x=r()*w, y=r()*h; g.fillStyle=`rgba(${50+r()*30|0},${110+r()*70|0},${30+r()*30|0},${.10+r()*.12})`; g.fillRect(x,y,.8,3+r()*4); } }, { repeat: rep }),
    dirt: () => canvasTex(256, 256, noiseFill('#9b7a52', 34, 6, 30), { repeat: rep }),
    concrete: () => canvasTex(512, 512, (g,w,h)=>{ noiseFill('#b9bcc2', 14, 7, 24)(g,w,h); g.strokeStyle='rgba(60,65,72,.08)'; g.lineWidth=1; for(let i=0;i<55;i++){ g.beginPath(); const x=(i*83)%w; g.moveTo(x,0); g.lineTo(x+((i%3)-1)*16,h); g.stroke(); } }, { repeat: rep }),
    carpet: () => canvasTex(256, 256, noiseFill('#6c7a92', 22, 8), { repeat: rep }),
    stone: () => canvasTex(256, 256, (g, w, h) => { noiseFill('#a7adb5', 30, 9)(g, w, h); g.strokeStyle = 'rgba(60,64,70,.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 24; x < w; x += 48) g.strokeRect(x, y, 48, 32); }, { repeat: rep }),
    brick: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b5523b'; g.fillRect(0, 0, w, h); const r = rng(12); for (let y = 0; y < h; y += 24) for (let x = (y / 24 % 2) * 26 - 26; x < w; x += 52) { g.fillStyle = `hsl(${10 + r() * 8},${45 + r() * 15}%,${38 + r() * 10}%)`; g.fillRect(x + 2, y + 2, 48, 20); } }, { repeat: rep }),
    wood: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a0623a'; g.fillRect(0, 0, w, h); const r = rng(21); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(60,30,10,${.1 + r() * .2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 8 - 4, w * .6, y + r() * 8 - 4, w, y); g.stroke(); } }, { repeat: rep }),
    planks: () => canvasTex(512, 512, (g, w, h) => { const r = rng(31); for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(28,${45 + r() * 10}%,${42 + r() * 8}%)`; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 64, w, 3); for (let k = 0; k < 3; k++) g.fillRect(r() * w, i * 64, 3, 64); } }, { repeat: rep }),
    tiles: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e9ecef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c3c8ce'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, { repeat: rep }),
    checker: () => canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#d9c79a' : '#bfa877'; g.fillRect(x * 64, y * 64, 64, 64); } }, { repeat: rep }),
    cloth: () => canvasTex(512,512,(g,w,h)=>{noiseFill('#f3f3f3',9,72,15)(g,w,h);g.fillStyle='rgba(75,75,75,.06)';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1);for(let x=0;x<w;x+=4)g.fillRect(x,0,1,h);},{repeat:rep}),
    denim: () => canvasTex(512,512,(g,w,h)=>{noiseFill('#e0e0e0',18,73,36)(g,w,h);g.strokeStyle='rgba(30,30,30,.10)';g.lineWidth=1;for(let x=-h;x<w;x+=5){g.beginPath();g.moveTo(x,0);g.lineTo(x+h,h);g.stroke();}},{repeat:rep}),
    hairgrain: () => canvasTex(256,512,(g,w,h)=>{g.fillStyle='#e7e7e7';g.fillRect(0,0,w,h);const r=rng(91);for(let i=0;i<100;i++){g.strokeStyle=`rgba(40,32,28,${.025+r()*.12})`;g.lineWidth=.5+r()*1.6;const x=r()*w;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+8,h*.33,x-5,h*.68,x+3,h);g.stroke();}},{repeat:rep}),
    shingles: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#7d4a33'; g.fillRect(0, 0, w, h); const r = rng(49); for (let y = 0; y < h + 32; y += 28) { for (let x = ((y / 28) % 2) * -32; x < w + 32; x += 64) { const shade = 24 + r() * 18; g.fillStyle = `hsl(16, 42%, ${shade}%)`; g.beginPath(); g.moveTo(x, y + 26); g.lineTo(x + 26, y); g.lineTo(x + 58, y); g.lineTo(x + 32, y + 26); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + 6, y + 3, 36, 3); } } }, { repeat: rep }),
    siding: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d4d7dc'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.08)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, y + 4, w, 1); } }, { repeat: rep }),
    stucco: () => canvasTex(512, 512, (g, w, h) => { noiseFill('#ddd2c5', 16, 57, 55)(g, w, h); g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 140; i++) g.fillRect((i * 73) % w, (i * 41) % h, 2, 2); }, { repeat: rep }),
    roof: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6a3d2a'; g.fillRect(0, 0, w, h); const r = rng(71); for (let y = 0; y < h; y += 18) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 52) { g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.05})`; g.fillRect(x + r() * 12, y + 4, 24 + r() * 18, 2); } } }, { repeat: rep }),
    sidewalk: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c7cad0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,95,104,.28)'; g.lineWidth = 4; for (let x = 0; x <= w; x += 96) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 96) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 18; i++) g.fillRect((i * 83) % w, (i * 47) % h, 26, 6); }, { repeat: rep }),
    wallpaper: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8e6f2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; for (let x = -64; x < w + 64; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 90, h); g.stroke(); } }, { repeat: rep }),
    windowlit: () => canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fef3c8'); gr.addColorStop(1, '#d6e7ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(w * .15, h * .12, w * .18, h * .76); g.fillRect(w * .48, h * .18, w * .12, h * .62); }, { repeat: rep }),
    facadeGlass: () => canvasTex(256,512,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#c7dce9');a.addColorStop(.35,'#8caebe');a.addColorStop(1,'#566b7d');g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle='rgba(28,48,66,.22)';g.fillRect(0,h*.72,w,h*.28);g.fillStyle='rgba(236,249,255,.18)';g.beginPath();g.moveTo(0,h*.08);g.lineTo(w*.37,0);g.lineTo(w,h*.67);g.lineTo(w,h*.92);g.closePath();g.fill();g.fillStyle='rgba(225,238,248,.10)';for(let i=0;i<4;i++)g.fillRect(0,h*(.08+i*.045),w,h*.009);},{repeat:rep}),
    neon: () => canvasTex(512,512,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,w,h); gr.addColorStop(0,'#0f1025'); gr.addColorStop(1,'#21314a'); g.fillStyle=gr; g.fillRect(0,0,w,h); g.strokeStyle='rgba(255,105,180,.65)'; g.lineWidth=14; g.strokeRect(28,28,w-56,h-56); g.strokeStyle='rgba(120,220,255,.55)'; g.lineWidth=6; g.strokeRect(54,54,w-108,h-108); }, {repeat:rep}),
    paper: () => canvasTex(512,512,(g,w,h)=>{ noiseFill('#f3eddc',9,314,15)(g,w,h); g.strokeStyle='rgba(110,90,65,.08)'; for(let y=36;y<h;y+=42){ g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); } }, {repeat:rep}),

  };
  texCache[k] = (T[name] || T.concrete)();
  return texCache[k];
}

// ---------- materials & mesh helpers
const matCache = {};
export function M(color, opts = {}) {
  const k = String(color) + JSON.stringify(Object.fromEntries(Object.entries(opts).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>[key,v?.isTexture?v.uuid:v])));
  if (!matCache[k]) matCache[k] = new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, ...opts });
  return matCache[k];
}
export function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent, seg = 24) { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
export function sph(r, mat, x = 0, y = 0, z = 0, parent, seg = 18) { const m = mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * .7 | 0)), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
export function emissive(color, intensity = 1) { return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: .4 }); }
export function textPlane(w, h, draw, { px = 256, emissiveI = 0 } = {}) {
  const t = canvasTex(Math.round(px * w / h), px, draw);
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: emissiveI ? '#ffffff' : '#000000', emissiveMap: emissiveI ? t : null, emissiveIntensity: emissiveI });
  return mesh(new THREE.PlaneGeometry(w, h), mat, false, true);
}
// Fit multi-line text into a canvas box
export function fitText(g, lines, w, h, { font = "'BS Black'", color = '#fff', maxSize = 120, lineGap = 1.08 } = {}) {
  let size = maxSize; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (; size > 8; size -= 2) { g.font = `900 ${size}px ${font}`; const wide = Math.max(...lines.map(l => g.measureText(l).width)); if (wide < w * .9 && lines.length * size * lineGap < h * .9) break; }
  g.fillStyle = color; const total = lines.length * size * lineGap;
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 - total / 2 + size * lineGap * (i + .5)));
  return size;
}
