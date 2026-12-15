// คัดจาก previews/warrior-gait-v99c/gait.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
// Distance drives the cycle. No clock, equipment bits, body artwork or idle pose.
import { RAD,solve } from '../warrior-rig-v99/skeleton.mjs';
export const scale=.228*1.23; // world pixels per art pixel for this Warrior
export const profiles={
  walk:{stride:280,period:950,contact:.565,flat:.092,roll:.385,heel:-10,toe:34,lead:63},
  jog: {stride:1400/3,period:(1400/3)*scale/220*1000,contact:.324,flat:.059,roll:.17,heel:-6,toe:39,lead:63}
};
const phase=x=>x-Math.floor(x);
const ease=x=>x*x*(3-2*x);
const TAU=Math.PI*2;

// Boot support measured on the bottom Bézier of V99b, including half the
// outline width. The integral of support height is the horizontal travel
// due to rolling. Keep the ground contact instantaneously stationary.
function sole(width){
  const step=.25, table=[];
  let arc=0;
  for(let i=-80;i<=260;i++){
    const a=i*step*RAD;
    let high=-Infinity;
    for(let k=0;k<=160;k++){
      const t=k/160,u=1-t;
      const x=-30*u**3-60*t*u*u+3*(width-16)*t*t*u+(width-1)*t**3;
      high=Math.max(high,x*Math.sin(a)+(16+18*t*u)*Math.cos(a));
    }
    const depth=high+1.95;
    if(table.length)arc+=.5*(depth+table.at(-1).depth)*step*RAD;
    table.push({depth,arc});
  }
  return angle=>{
    const k=angle/step+80,i=Math.floor(k),t=k-i,a=table[i],b=table[i+1];
    return [a.arc+(b.arc-a.arc)*t-table[80].arc,a.depth+(b.depth-a.depth)*t];
  };
}
const support=[sole(54),sole(63)];

// Swing in terms of ankle travel, sole clearance and foot pitch. Derivatives
// are per full cycle. End tangents match the belt speed of the planted foot.
function swing(g,side){
  const start=g.lead-g.stride*g.contact+support[side](g.toe)[0];
  const end=g.lead+support[side](g.heel)[0];
  const keys=g===profiles.walk?[
    [.635,-87,9,39,46,180,-21],
    [.753,-23,21,16,776,0,-278],
    [.84,39,16,-5,550,-92,-168],
    [.905,64,10,-12,182,-140,-25]
  ]:[
    [.418,-94,20,55,0,164,73],
    [.505,-83,27,63,343,2,-59],
    [.645,-10,23,31,644,41,-298],
    [.77,57,33,-2,331,-88,-172],
    [.875,75,19,-12,-12,-215,2]
  ];
  keys.unshift([g.contact,start,0,g.toe,-g.stride,0,0]);
  keys.push([1,end,0,g.heel,-g.stride,0,0]);
  return p=>{
    let i=0;
    while(p>keys[i+1][0])i++;
    const a=keys[i],b=keys[i+1],span=b[0]-a[0],t=(p-a[0])/span;
    return [1,2,3].map(k=>a[k]+(b[k]-a[k])*ease(t)+
      span*t*(1-t)*((1-t)*a[k+3]-t*b[k+3]));
  };
}
const swings=Object.fromEntries(Object.entries(profiles).map(([name,g])=>[name,[swing(g,0),swing(g,1)]]));
export function target(name,p,side){
  const g=profiles[name];
  let x,clearance=0,angle;
  if(p<=g.contact){
    angle=p<g.flat?g.heel*(1-ease(p/g.flat)):p<=g.roll?0:g.toe*ease((p-g.roll)/(g.contact-g.roll));
    x=g.lead-g.stride*p+support[side](angle)[0];
  }else [x,clearance,angle]=swings[name][side](p);
  return [x+(side?16:-16),-support[side](angle)[1]-clearance-side*3,angle];
}

// Reuse the original two-link solver at projected hip positions. The forward
// hip turns with the leading leg. Shoulders rotate the other way.
function limb(r,name,p,side){
  const sign=side?1:-1;
  const x=r.root.x+sign*16+8*Math.cos(TAU*p)+5*Math.max(0,Math.cos(TAU*(p+.048)))**4;
  const y=r.root.y+1.6*Math.sin(TAU*p)-side*2;
  const leg=solve({x:x+29,y,near:target(name,p,side)}).near;
  // Keep the shin winding continuous as the heel folds above knee height.
  if(leg.knee.a<0)leg.knee.a+=360;
  return leg;
}
export function locomotion(name,distance){
  const g=profiles[name],run=name==='jog',p=phase(distance/(g.stride*scale));
  const t=TAU*p,weight=Math.cos(2*t-(run?1.34:1.23));
  const bob=(run?9:5.8)*weight;
  const lean=(run?6:1.8)+(run?1.6:1.05)*Math.sin(2*t-.8)+.6*Math.cos(t);
  const swing=Math.cos(t-.14),follow=Math.cos(t-.48);
  const r=solve({
    x:2.1*Math.sin(t-.6)+1.5*Math.sin(2*t-.5),y:(run?-138.8:-144)+bob,
    lean,nod:-.74*lean+.8*Math.sin(2*t-1.9),
    arm:[(run?111:106)+(run?26:18)*swing,(run?-32:-16)+7*follow,
         (run?21:28)+6*Math.cos(t-.64)+2*Math.sin(2*t-.35)],
    off:[82-(run?15:11)*swing,-41-4*follow,-7-4*Math.cos(t-.45)]
  });
  r.near=limb(r,name,p,0);r.far=limb(r,name,phase(p+.5),1);
  const twist=4.3*Math.cos(t+.08);
  for(const b of [r.right,r.left]){
    for(const joint of Object.values(b))joint.x+=b===r.right?-twist:twist;
  }
  // Let the upper body absorb part of the rise. The neck settles a
  // fraction later, keeping the face legible without locking it in place.
  const settle=(run?1.9:1.15)*(Math.cos(2*t-2.06)-1.35*weight);
  for(const j of [r.chest,...Object.values(r.right),...Object.values(r.left)])j.y+=settle;
  const followY=settle-.14*bob;
  r.neck.y+=followY;r.head.y+=followY;
  return r;
}
