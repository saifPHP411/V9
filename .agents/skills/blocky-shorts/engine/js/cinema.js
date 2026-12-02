// Cinematic direction presets. Numeric values are intentionally restrained for portrait animation.
export const CAMERA_PRESETS = Object.freeze({
  establish: {shot:'establishing', fov:56, from:'front-left', angle:'high', move:'crane-down', amount:.12},
  dialogue: {shot:'medium', tight:.85, fov:39, from:'front-left', move:'push', amount:.10},
  reaction: {shot:'close', tight:1.0, fov:34, from:'front-right', move:'push', amount:.09},
  reveal: {shot:'full', fov:43, from:'front-left', move:'orbit-right', amount:.23},
  pursuit: {shot:'cowboy', fov:53, from:'front-right', angle:'eye', move:'track-right', amount:.14},
  insert: {shot:'extreme', fov:32, from:'front', move:'push', amount:.06},
  suspense: {shot:'medium', fov:34, from:'front-left', angle:'eye', move:'push', amount:.15},
  decision: {shot:'medium', fov:37, from:'front', move:'static', amount:0},
  hero: {shot:'cowboy', fov:42, from:'front-right', angle:'eye', move:'orbit-left', amount:.16},
  portrait: {shot:'close',tight:1.05,fov:39,from:'front',move:'static',amount:0},
  heroClose: {shot:'close', tight:1.05, fov:34, from:'front-left', move:'push', amount:.05},
  overheadReveal: {shot:'wide', fov:50, from:'front', angle:'high', move:'crane-down', amount:.18},
  isolation: {shot:'wide', fov:51, from:'behind-left', angle:'high', move:'pull', amount:.13},
});
// key/fill/rim: linear-light intensity multipliers; distinct hues without crushing faces.
export const LIGHTING = Object.freeze({
  daylight: {key:'#fff0db', keyPower:1.0, fill:'#c9e1ff', fillPower:.48, rim:'#fff4dd', rimPower:.65, ambient:.82, exposure:1.0},
  comedy: {key:'#fff1dd', keyPower:.94, fill:'#e2edff', fillPower:.65, rim:'#fff3d9', rimPower:.60, ambient:.95, exposure:1.02},
  golden: {key:'#ffd19b', keyPower:1.0, fill:'#afc7ed', fillPower:.45, rim:'#ffbd82', rimPower:.95, ambient:.83, exposure:1.04},
  interior: {key:'#ffe5c5', keyPower:.95, fill:'#c9def5', fillPower:.53, rim:'#ffe1aa', rimPower:.64, ambient:.80, exposure:1.0},
  mystery: {key:'#b8c9ef', keyPower:1.1, fill:'#aebfe4', fillPower:.85, rim:'#9fe4ff', rimPower:.90, ambient:.9, exposure:1.04},
  night: {key:'#a8bfff', keyPower:1.5, fill:'#a9bde9', fillPower:.85, rim:'#93c7ff', rimPower:.85, ambient:.95, exposure:1.06},
  emergency: {key:'#ffc1a8', keyPower:.88, fill:'#a6b8e2', fillPower:.53, rim:'#ff655e', rimPower:1.1, ambient:.73, exposure:.99},
  storm: {key:'#c5d4e8', keyPower:.72, fill:'#a6c0df', fillPower:.57, rim:'#d8e9f8', rimPower:.52, ambient:.88, exposure:1.02},
});
export const lensFor = shot => ({extreme:32,close:32,medium:38,cowboy:43,full:46,wide:52,establishing:57}[shot] ?? 46);
export const smoother = u => {u=Math.max(0,Math.min(1,u));return u*u*u*(u*(u*6-15)+10);};
export function resolveCamera(spec={},enabled=true) {
  const merged={...(CAMERA_PRESETS[spec.preset] || {}),...spec};
  if(enabled) {merged.fov ??= lensFor(merged.shot);if(merged.amount == null && (!merged.move || merged.move==='push')) merged.amount=.12;
    if(merged.move==='static' && merged.amount==null) merged.amount=0;merged.ease ??='cinema';}
  return merged;
}
