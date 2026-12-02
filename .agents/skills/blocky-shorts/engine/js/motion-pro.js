// Deterministic distance-driven locomotion and gaze, independent of frame order.
export const clamp01=x=>Math.max(0,Math.min(1,x));
export function travel(m,t){const u=clamp01((t-m.t0)/Math.max(.001,m.t1-m.t0));return m.kind==='slide'?1-(1-u)**3:u*u*(3-2*u);}
export function gait(distance,kind='walk'){const stride=kind==='run'?3.05:kind==='sneak'?1.22:2.15;return distance/stride;}
export function gazeAngles(from,target,yaw){const dx=target[0]-from[0],dy=target[1]-from[1],dz=target[2]-from[2];const a=Math.atan2(dx,dz)-yaw*Math.PI/180;return [Math.max(-.45,Math.min(.45,-Math.atan2(dy,Math.hypot(dx,dz)))),Math.max(-.88,Math.min(.88,Math.atan2(Math.sin(a),Math.cos(a)))),0];}
export function movementPhase(m,t){return gait(m.from.distanceTo(m.to)*travel(m,t),m.kind);}

// Plan a stance foot in world-distance phase and a smooth lifted swing; solve
// the sagittal two-link leg with the shoe oriented independently of the shin.
export function plantedGait(phase, kind='walk'){
 const run=kind==='run', sneak=kind==='sneak', stride=run?3.05:sneak?1.22:2.15;
 const stance=run?.45:.59, hipY=run?1.73:sneak?1.72:1.82, L1=.98,L2=.84;
 function leg(offset){const q=((phase+offset)%1+1)%1;let z,y=.19;
  if(q<stance) z=stride*(stance/2-q);
  else{const u=(q-stance)/(1-stance);z=stride*stance*(u*u*(3-2*u)-.5);y+=(run?.42:sneak?.10:.23)*Math.sin(Math.PI*u)**2;}
  const dy=hipY-y, d=Math.min(L1+L2-.001,Math.hypot(dy,z));
  const knee=Math.acos(Math.max(-1,Math.min(1,(d*d-L1*L1-L2*L2)/(2*L1*L2))));
  const hip=-Math.atan2(z,dy)-Math.atan2(L2*Math.sin(knee),L1+L2*Math.cos(knee));
  return {hip,knee,ankle:-hip-knee,z,y};}
 const a=leg(0),b=leg(.5),s=Math.sin(phase*Math.PI*2);
 return {hipY,hipDY:0,lL:a.hip,lR:b.hip,kneeL:a.knee,kneeR:b.knee,ankleL:a.ankle,ankleR:b.ankle,up:[run?.22:sneak?.24:.035,.035*s,0],aL:[.65*s,0,.07],aR:[-.65*s,0,-.07],elbowL:run?-.75:-.22,elbowR:run?-.75:-.22};
}
