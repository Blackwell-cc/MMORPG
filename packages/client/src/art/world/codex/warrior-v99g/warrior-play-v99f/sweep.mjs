// คัดจาก previews/warrior-play-v99f/sweep.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
import {ease,clamp,brush,path,fill,jewel,halo} from './ink.mjs';

// World space in pixels, in the same coordinate system as the resolved area.
// Keep the old three branching faults. The tip and the release are joined
// before the crescent reaches the outside edge. No ellipse on the damage arc.
export const durationS=.76;
const faults=[
  [[.16,-.65],[.27,-.63],[.36,-.72],[.49,-.6],[.6,-.62],[.67,-.73],[.77,-.65],[.91,-.72]],
  [[.13,-.08],[.23,.08],[.33,.01],[.44,.15],[.55,.04],[.67,.11],[.78,-.01],[.93,.05],[.986,-.05]],
  [[.18,.58],[.31,.54],[.38,.68],[.49,.56],[.56,.69],[.67,.63],[.76,.78],[.85,.75],[.94,.87]],
  [[.36,-.72],[.45,-.87],[.52,-.86],[.62,-.96]],
  [[.6,-.62],[.66,-.49],[.75,-.46],[.85,-.34]],
  [[.33,.01],[.41,-.19],[.54,-.23],[.64,-.39]],
  [[.67,.11],[.73,.25],[.84,.22],[.9,.36]],
  [[.56,.69],[.62,.84],[.71,.91],[.75,.98]]
];
function fissures(c,age,extent,point,calm,crackReach,face){
  const fade=1-ease((age-.34)/.42),hot=1-ease((age-.17)/.35);
  c.save();c.globalAlpha*=fade;c.lineJoin='round';
  faults.forEach((branch,i)=>{
    const reach=crackReach?crackReach(age,branch[0][1]*face):extent;
    const pts=[];
    for(const [j,[r,a]] of branch.entries()){
      const p=point(r,a);
      if(r<=reach)pts.push(p);
      else{
        if(j>0){
          const q=pts.at(-1),k=(reach-branch[j-1][0])/(r-branch[j-1][0]);
          pts.push([q[0]+(p[0]-q[0])*k,q[1]+(p[1]-q[1])*k]);
        }
        break;
      }
    }
    if(pts.length<2)return;
    const w=i===1?7:i<3?5:2.6;
    path(c,pts);
    const draw=(k,color)=>{c.lineWidth=k*w;c.strokeStyle=color;c.stroke()};
    draw(1.38,'#261724a6');draw(1,'#48272a');
    c.save();c.globalAlpha*=hot;
    draw(2.3,'#ff872338');draw(.74,'#f16c22');draw(.34,'#ffe495');
    if(!calm&&i<3){
      c.globalCompositeOperation='lighter';
      for(let j=1;j<pts.length;j+=2)halo(c,...pts[j],23,'#ff8013',.43);
      jewel(c,...pts.at(-1),8*hot,'#fff6ae',age*2);
    }
    c.restore();
  });
  if(!calm){
    for(let i=0;i<33;i++){
      const branch=faults[i%3],p=branch[1+(i*7% (branch.length-1))];
      const reach=crackReach?crackReach(age,branch[0][1]*face):extent;
      if(p[0]>reach)continue;
      const k=clamp((age-p[0]*.09-(i%7)*.022)/.49);
      const [x,y]=point(p[0]+.03*Math.cos(i*3.2),p[1]+Math.sin(i*2)*.06);
      const h=k*(1-k)*(102+11*(i%9)),size=(1-k)*(2+i%4);
      if(k<=0||k>=1)continue;
      c.save();c.translate(x+Math.sin(i)*k*18,y-h);c.rotate(i+k*7);
      if(i%3===0){
        fill(c,[[-size,0],[0,-1.4*size],[size*.8,0],[0,size]],'#643b28');
        fill(c,[[-size,0],[0,-1.4*size],[size*.8,0]],'#ffc25d');
      }else{halo(c,0,0,size*3,'#ffac25',.45);jewel(c,0,0,size*1.65,'#fff5ae',0)}
      c.restore();
    }
  }
  c.restore();
}
export function paintSweep(c,t,{x,y,angle,spread,radius,originTip,visual},calm=false){
  if(t<0||t>=durationS)return;
  const h=spread/2,face=Math.cos(angle)<0?-1:1;
  const point=(k,u)=>[Math.cos(angle+h*u)*radius*k,Math.sin(angle+h*u)*radius*k];
  const grow=ease(t/.112),reach=.25+.75*grow;
  c.save();c.translate(x,y);
  c.beginPath();c.moveTo(0,0);c.arc(0,0,radius,angle-h,angle+h);c.closePath();c.clip();
  fissures(c,t,reach,point,calm,visual?.crackReach,face);
  if(t<.438){
    const alpha=1-ease((t-.169)/.269);
    const tip=originTip??point(.24,-.22*face);
    const tail=1.06*ease((t-.148)/.267);
    const lo=-.16+1.16*ease(t/.104)-tail;
    const hi=-.22-.78*ease(t/.072);
    const arc=visual?.release?.({t,face,point,tip,grow,lo,hi})??((r,l=lo,b=hi)=>{
      const points=[];
      for(let i=0;i<=48;i++){
        const f=i/48,a=(l+(b-l)*f)*face;
        const p=point((.965-.062*(1-f))*r,a);
        const k=1-grow;
        points.push([p[0]*grow+k*(tip[0]+(f-1)*16),p[1]*grow+k*(tip[1]+(1-f)*face*38)]);
      }
      return points;
    });
    c.save();c.globalAlpha*=alpha*(calm ? .72 : 1);
    const crest=arc(1),scale=.53+.47*grow;
    brush(c,crest,43*scale,'#b6491673');
    brush(c,crest,32*scale,'#ee8124');
    brush(c,crest,24*scale,'#ffbf45');
    brush(c,crest,14*scale,'#fff4a8');
    brush(c,crest,6*scale,'#fffff0');
    if(grow>.05){
      const second=arc(.916,lo-.093,hi+.078);
      brush(c,second,8*grow,'#ff9934');
      brush(c,second,3*grow,'#fff6ba');
      brush(c,arc(.79,lo-.22,hi+.12),3*grow,'#abfbe4cf');
      brush(c,arc(1.028,lo-.098,hi+.15),2.4*grow,'#fff4b8');
    }
    if(!calm){
      c.globalCompositeOperation='lighter';
      brush(c,crest,64*scale,'#ff941551');
      for(let i=4;i<48;i+=6){
        const [px,py]=crest[i];
        halo(c,px,py,34,'#ed8318',.31*grow);
        jewel(c,px+Math.cos(i)*17,py+14*Math.sin(i),5+i%8,'#fffadd',.23*t+i);
      }
      halo(c,...crest[42],42,'#ffd352',.72);
      jewel(c,...crest[42],21*scale,'#ffffda',t*3.4);
    }
    c.restore();
  }
  c.restore();
}
