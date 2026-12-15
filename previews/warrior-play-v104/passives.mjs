import {ease,clamp,TAU,halo,jewel} from '../warrior-play-v99f/ink.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {arc,crest,line,polar,white,gold,teal,frac} from '../warrior-play-v103/ornaments.mjs';
import {flame,ice,decay,stroke,streak,petal,sparks,bulwark} from './motifs.mjs';
export function adorn(c,t,{rig,bits,charge,buff,reflect},calm){
  if(reflect){
    const {rim,center}=shieldSocket(rig,bits);
    halo(c,center.x,center.y,112,ice,.43);jewel(c,rim.x,rim.y,29,white,.34);
  }
  if(!charge&&!buff)return;
  const {tip,root}=socket(rig,bits);
  const h=calm?1:.85+.15*Math.sin(9*t);
  const k=charge===3||buff;
  if(k){
    const color=buff?gold:flame;
    streak(c,...root,tip[0]-root[0],tip[1]-root[1],22,color);
    halo(c,...tip,76,color,.65*h);
  }
  for(let i=1;i<=charge;i++){
    jewel(c,root[0]+i*(tip[0]-root[0])/3,root[1]+i*(tip[1]-root[1])/3,16*h,white,.36);
  }
}
export function paintAuras(c,t,{state:s},calm){
  const {x,y}=s.me;
  if(s.guard)bulwark(c,t-s.guard.start,{x,y,dir:s.guard.dir,flash:decay(t-s.lastBlock,.01,.29)},calm);
  for(const [m,p] of s.pulls){
    const age=s.now()-p.start;
    if(age>.54)continue;
    c.save();c.globalAlpha*=decay(age,.308,.54);
    streak(c,p.x,p.y-11,m.x-p.x,m.y-p.y,11,ice);
    streak(c,x,y-21,m.x-x,m.y-y,6,gold);
    jewel(c,m.x,m.y-14,19,white);c.restore();
  }
  for(const [ally,until] of s.wards){
    c.save();c.translate(ally.x,ally.y-63);
    c.globalAlpha*=clamp((until-s.now())*3);
    const a=calm?0:t*1.28;
    c.save();c.scale(.79,1);
    for(let i=0;i<6;i++){
      const b=a+i*TAU/6;
      arc(c,79,b,b+.89,3.2,teal);arc(c,82,b,b+.77,1.2,white);
      jewel(c,...polar(b,79),6,gold);
    }
    c.restore();crest(c,-52,-32,18,teal);c.restore();
  }
  if(s.run>s.now()){
    for(let i=0;i<5;i++){
      const u=frac(i*.2+t*1.72);
      c.save();c.globalAlpha*=(1-u)*.72;
      const xx=x-Math.cos(s.me.facing)*u*109,yy=y-Math.sin(s.me.facing)*u*109-9;
      jewel(c,xx,yy,9*(1-u),gold,i);c.restore();
    }
  }
}
export function paintProc(c,t,{event:e},calm){
  const {x,y,key}=e;
  if(t<0||t>1.12)return;
  if(key==='protect'){petal(c,x,y,t,teal,calm);return}
  c.save();c.translate(x,y);
  c.globalAlpha*=decay(t,.13,.692);
  const k=ease(t/.281);
  if(key==='block'||key==='absorb'||key==='anchor'){
    const ox=e.dir?.x*90||0,oy=e.dir?.y*90||0;
    c.translate(ox,oy-65);
    if(key==='anchor')crest(c,-45,-14-32*k,19,gold);
    else{sparks(c,t,123,21,ice,calm);jewel(c,0,0,36,white)}
  }else if(['rhythm','flow','pursuit','guardlight','release'].includes(key)){
    const light=key==='guardlight',color=light?ice:gold;
    c.scale(1,.58);c.globalAlpha*=key==='flow'?.49:.9;
    const n=key==='rhythm'?3:6;
    for(let i=0;i<n;i++){
      const a=TAU*i/n+(calm?0:k);
      const r=48+43*k;
      arc(c,r,a,a+4/n,5,color);jewel(c,...polar(a,r),12,white);
    }
  }
  c.restore();
}
