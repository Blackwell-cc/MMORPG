// คัดจาก previews/warrior-play-v102b/quake.mjs @ 441671d (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {clamp,ease,brush,halo,TAU,jewel} from '../warrior-play-v99f/ink.mjs';
import {paintCast} from '../warrior-play-v99f/cast.mjs';
import {paintBlade,paintBurst,paintCleave,paintTrail,fractures,stone,makeFacetPainter} from '../warrior-play-v102/light.mjs';
import {impact,phase,launch,sampleTrail,radius,flatten} from './motion.mjs';

export const durationS=impact+1.49,burstS=.958;
export const trail=(c,t,p,calm)=>paintTrail(c,phase(t),{...p,sample:sampleTrail},calm);
export const blade=(c,t,p,calm)=>paintBlade(c,phase(t),p,calm);
const gold='#ffbc43',white='#fff7d3',fire='#fa5c15';
const frac=k=>k-Math.floor(k);
const rim=(c,r,a,b,w,color)=>{
  c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke();
};
function takeoff(c,t,calm){
  const k=clamp((t-launch)/.42);
  if(!k||k>=1||calm)return;
  c.save();c.globalAlpha*=1-ease(k);
  for(let i=0;i<14;i++){
    const a=i*2.4,r=35+k*(44+29*frac(i*.315)),x=r*Math.cos(a),y=r*Math.sin(a)*.54;
    const h=(36+frac(i*.37)*94)*k;
    brush(c,[[x,y],[x*.87,y-h*.41],[x*.72,y-h]],i%3?3:6,i%3?gold:white);
    halo(c,x,y,22,gold,.37);jewel(c,.72*x,y-h,4,white,.18);
  }
  c.restore();
}
function wave(c,t,calm){
  const k=clamp(t/.38),expand=1-(1-k)**3;
  const glow=1-ease((t-.16)/.57);
  if(!glow)return;
  c.save();c.globalAlpha*=glow*(calm?.57:1);
  const r=radius*(.13+.87*expand);
  halo(c,0,0,r,'#e36418',.31);
  for(let i=0;i<13;i++){
    const a=TAU*i/13+.08*expand;
    rim(c,r,a,a+.46,15-11*k,'#df500faa');
    rim(c,r,a,a+.449,6-3*k,gold);rim(c,r,a,a+.427,2.4,white);
    rim(c,r*.92,a+.32,a+.73,3.5,gold);
    rim(c,r*.77,a-.13,a+.09,2,white);
    if(!calm)for(let j=0;j<3;j++){
      const n=i*3+j,u=a+j*.123,d=r*(.66+.31*frac(.789*n)),x=Math.cos(u)*d,y=Math.sin(u)*d;
      halo(c,x,y,24+18*frac(n*.661),'#ef962b',.43);
      stone(c,x,y,3+7*frac(n*.25),u+k*5);
    }
  }
  c.restore();
}
export function paintQuake(c,t,{cast,contact},calm=false){
  if(t<0||t>=durationS)return;
  const {x,y,dx,dy}=cast;
  if(t<impact){
    paintCleave(c,phase(t),{cast},calm);
    c.save();c.translate(x,y);takeoff(c,t,calm);c.restore();
  }else paintCast(c,t,{x,y,contactS:impact},calm);
  // The faint perimeter and the blast have exactly the same projected footprint.
  c.save();c.translate(x,y);c.scale(1,flatten);
  if(t<impact){
    c.globalAlpha*=ease((t-.22)/.28)*(calm?.26:.59);
    rim(c,radius,0,TAU,1.6,gold);
    for(let i=0;i<16;i++){
      const a=i*TAU/16+(calm?0:t*.74);
      rim(c,radius-5,a,a+.19,3,gold);
      jewel(c,radius*Math.cos(a),radius*Math.sin(a),i%2?6:10,white,a);
    }
  }else if(contact?.point){
    const age=t-impact;
    c.save();c.beginPath();c.arc(0,0,radius,0,TAU);c.clip();
    c.translate(contact.point.x-x,(contact.point.y-y)/flatten);
    c.rotate(Math.atan2(dy/flatten,dx));c.globalAlpha*=1-ease((age-.81)/.68);
    for(const [a,sx,sy] of [[0,1.26,1.46],[3.26,2.1,1.25],[1.79,1.22,.68],[-1.65,1.18,.61]]){
      c.save();c.rotate(a);c.scale(sx,sy);
      fractures(c,age/(sx>1.75?1.3:1),calm);c.restore();
    }
    c.restore();wave(c,age,calm);
  }
  c.restore();
  if(!calm&&contact?.point&&t>=impact){
    c.save();c.translate(x,y);
    for(const p of rocks)if(!p.front)flyingRock(c,p,t-impact,contact.point.x-x,contact.point.y-y);
    c.restore();
  }
}
// A fan of irregular, faceted basalt chips. Each arc lands in the same ellipse.
// Larger pieces linger higher and fracture on their first bounce.
const rocks=Array.from({length:50},(_,i)=>{
  const a=i*2.39996+.42,r=radius*(.46+.51*frac(i*.692+.41));
  const hero=i%4===0;
  const x=r*Math.cos(a),y=r*Math.sin(a)*flatten;
  return {x,y,front:Math.abs(x)>158&&y>-61,
    size:(hero?12:4)+(hero?10:7)*frac(i*.274+.18),
    h:(hero?166:59)+(hero?98:116)*frac(i*.864+.21),
    delay:.012+.061*(r/radius)+.045*frac(i*.734),phase:a,
    time:(hero?.55:.344)+frac(.483*i)*.165};
});
const paintFlyingFacets=makeFacetPainter([
  [[[-1,.21],[-.57,-.74],[.31,-1],[1,-.34],[.7,.51],[-.25,1]],'#331b22'],
  [[[-.97,.16],[-.55,-.72],[.27,-.97],[.94,-.32],[.13,.21]],'#af5c32'],
  [[[-.97,.16],[.14,.21],[-.24,.92]],'#754037'],
  [[[.14,.21],[.94,-.32],[.61,.51],[-.21,.93]],'#472530'],
  [[[-1,.21],[-.57,-.74],[.31,-1],[-.39,-.55]],'#ffce74'],
  [[[-.1,.24],[.97,-.37],[.62,.01]],'#ff8c2d']
]);
function flyingRock(c,p,t,x0,y0){
  const dt=t-p.delay;if(dt<0)return;
  const k=dt/p.time;if(k>1.19)return;
  const u=clamp(k),v=1-(1-u)**1.52;
  const x=x0*.36*(1-v)+p.x*(.64+.36*v),y=y0*.36*(1-v)+p.y*(.64+.36*v);
  const z=p.h*4*u*(1-u),size=p.size*(.57+.43*ease(u/.18));
  c.save();c.globalAlpha*=(1-ease((k-.91)/.28))*ease(k/.12);
  if(k>=1){
    const b=(k-1)/.19;
    halo(c,p.x,p.y,21,gold,.5);
    for(const sign of [-1,1])stone(c,x+sign*b*21,y-15*4*b*(1-b),size*.39,p.phase+sign*6*b);
  }else{
    if(k<.48){
      c.save();c.globalAlpha*=1-ease((k-.18)/.3);
      const tail=[[x*.91,y-z*.47],[x*.96,y-z*.73],[x,y-z]];
      brush(c,tail,size*1.46,'#fd6324a8');brush(c,tail,size*.43,'#ffe59a');
      c.restore();
    }
    halo(c,x,y-z,size*1.94,fire,.42);
    c.translate(x,y-z);c.rotate(p.phase+k*4.6);c.scale(size,size*(1+.38*Math.sin(p.phase)));
    paintFlyingFacets(c);
  }
  c.restore();
}
export function paintRocks(c,t,params,calm=false){
  if(t<0||t>=burstS)return;
  const {cast,point}=params,center=cast??point;
  c.save();c.translate(center.x,center.y);
  const x0=point.x-center.x,y0=point.y-center.y;
  if(!calm){
    for(const p of rocks)if(p.front)flyingRock(c,p,t,x0,y0);
  }else for(const p of rocks.slice(0,7)){
    c.save();c.globalAlpha*=.62*(1-ease(t/.46));
    stone(c,p.x,p.y,p.size*.64,p.phase);c.restore();
  }
  c.restore();
  paintBurst(c,t,{...params,points:[]},calm);
  if(!calm&&t<.537){
    c.save();c.translate(center.x,center.y);c.globalAlpha*=1-ease((t-.185)/.352);
    for(let i=0;i<32;i++){
      const a=i*2.4,d=radius*(.38+.59*frac(i*.43)),k=clamp((t-.058*frac(.61*i))/.44);
      const x=Math.cos(a)*d,y=Math.sin(a)*d*flatten,h=4*k*(1-k)*(64+149*frac(i*.713));
      if(Math.abs(x)<81)continue;
      const end=x*(1+.15*k);
      brush(c,[[x,y-h*.25],[x+(end-x)*.4,y-h*.72],[end,y-h]],3+4*(1-k),i%2?gold:'#ff7028');
      jewel(c,end,y-h,5,white,a+k);
    }
    c.restore();
  }
}
