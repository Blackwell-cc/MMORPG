// V105 · actor-space ribbons and world-space rings. All times supplied by the preview clock.
import {TAU,ease,halo,jewel,brush} from '../warrior-play-v99f/ink.mjs';
import {paintCast} from '../warrior-play-v99f/cast.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {arc,plate,polar,frac,line,white,gold,teal,crescent,crest} from '../warrior-play-v103/ornaments.mjs';
import {flame,ice,decay,stroke,streak,gems,sparks,wings,sun} from '../warrior-play-v104/motifs.mjs';
import * as old from '../warrior-play-v104/effects.mjs';
import {pose,shieldIds,moves} from './moves.mjs';

const rose='#ff5354',violet='#938aff',pale='#ffeb92';
const hue={maelstrom:gold,royalcut:rose,tempo:flame,sunseal:pale,muster:violet,oath:teal};
export function paintTrail(id,c,t,p,calm){
  if(!hue[id])return old.paintTrail(id,c,t,p,calm);
  if(id!=='maelstrom'&&id!=='royalcut')return;
  const m=moves[id],hits=m.beats??[m.impact];
  for(const [i,h] of hits.entries()){
    const a=i?[0,.375,.59][i]:m.wind,u=t-h;
    if(t<=a||u>.25)continue;
    const trace=[];
    for(let k=0;k<=16;k++){
      const at=a+(Math.min(t,h+.06)-a)*k/16;
      trace.push(socket(pose(id,at,p.dy),p.bits).tip);
    }
    c.save();c.globalAlpha*=decay(u,.04,.25)*(calm?.48:1);
    stroke(c,trace,id==='royalcut'?64:45,hue[id]);
    brush(c,trace.map(([x,y])=>[x*.88,y*.90]),11,pale);
    brush(c,trace.map(([x,y])=>[x*1.09,y*1.045]),5,white);c.restore();
  }
}
export function paintEdge(id,c,t,p,calm){
  if(!hue[id])return old.paintEdge(id,c,t,p,calm);
  const m=moves[id],color=hue[id],k=ease(t/m.wind)*decay(t,m.durationS-.26,m.durationS);
  if(!k)return;
  c.save();c.globalAlpha*=k*(calm?.68:1);
  if(shieldIds.has(id)){
    const q=shieldSocket(p.rig,p.bits);
    c.translate(q.center.x,q.center.y);c.rotate(q.angle);c.scale(q.rx/q.ry,1);
    halo(c,0,0,154,color,.62);
    const spin=calm?0:t*3;
    for(let i=0;i<6;i++){
      const a=spin+i*TAU/6;
      arc(c,q.ry+8,a,a+.83,8,color);arc(c,q.ry+8,a,a+.78,3,white);
    }
    gems(c,q.ry+9,6,spin,gold,.76);
    jewel(c,0,0,24+19*k,white,.2);
  }else{
    const {tip:[x,y],root:[a,b]}=socket(p.rig,p.bits);
    const f=id==='tempo'?ease((t-m.wind)/(m.impact-m.wind)):1;
    streak(c,a,b,x-a,y-b,34,color);
    halo(c,x,y,123,color,.76);jewel(c,a+f*(x-a),b+f*(y-b),44,white,t*.9);
  }
  c.restore();
}
// Each short cut has its own moving head, linger and direction. No actor-sized flash.
function flurry(c,t,s,calm,boost){
  for(const [i,h] of s.beats.entries()){
    const u=t-h;if(u<-.07||u>.395)continue;
    const k=ease((u+.07)/.204),a=-s.arc/2+.068;
    const r=s.range*(.8+i*.095);
    c.save();c.globalAlpha*=decay(u,.092,.395)*(calm?.53:1);
    c.scale(1,i===1?-1:1);
    const end=(s.arc-.136)*k;
    crescent(c,r,a,end,i===2?23:16,i===1?flame:gold,.34);
    crescent(c,r-14,a,end,5,pale,.41);
    jewel(c,...polar(a+end,r),21,white,a+end);
    for(let j=0;j<(calm?2:10);j++){
      const v=frac(j*.387);
      const b=a+end*v;
      const [x,y]=polar(b,r*(.5+.49*v));
      streak(c,x,y,-18*Math.sin(b),18*Math.cos(b),4,j%2?white:gold);
    }
    if(boost)crescent(c,r*.68,a,end,17,rose);
    c.restore();
  }
}
function coronet(c,x,y,r,col){
  c.save();c.translate(x,y);c.scale(r/40,r/40);
  plate(c,[[-30,11],[-39,-17],[-17,-6],[0,-31],[17,-6],[39,-17],[30,11]],'#884522c2',3,gold);
  plate(c,[[-26,8],[-30,-7],[-15,0],[0,-24],[15,0],[30,-7],[26,8]],gold,1.4,white);
  line(c,[[-27,16],[27,16]],4,pale);
  plate(c,[[0,-15],[8,-4],[0,6],[-8,-4]],col,1.7,white);
  for(const j of [-1,1])jewel(c,j*38,-17,8,white);
  c.restore();
}
function perimeter(c,r,t,u,col,pull,calm,boost){
  const spin=calm?0:t*(pull?-1:1)*.74;
  const k=ease(u/(pull?.398:.207));
  const d=pull?r*(1-.73*k):r*(.24+.76*k);
  c.save();c.scale(1,.68);
  c.globalAlpha*=decay(u,.127,.55);
  for(let i=0;i<10;i++){
    const a=spin+i*TAU/10;
    arc(c,r,a,a+.57,2.5,col);arc(c,r-7,a,a+.34,1.8,white);
    if(pull){
      c.save();c.rotate(a);c.translate(d-29,0);
      line(c,[[16,-9],[0,0],[16,9]],3.1,pale);
      line(c,[[26,-7],[15,0],[26,7]],2.4,white);c.restore();
    }
  }
  if(u>=0){
    halo(c,0,0,d*1.32,col,.26);
    for(let i=0;i<6;i++)crescent(c,d,spin+i*TAU/6,1.03,pull?9:17,col,.10);
    gems(c,d,10,spin,gold,.87);
    if(boost){gems(c,d*.75,8,-spin,ice,.94);arc(c,d*.77,0,TAU,5,ice)}
  }
  c.restore();
}
export function paintFloor(id,c,t,p,calm){
  if(!hue[id])return old.paintFloor(id,c,t,p,calm);
  const {cast}=p,m=moves[id],u=t-m.impact,r=m.range;
  if(t<0||t>=m.lightS)return;
  paintCast(c,t,{x:cast.x,y:cast.y,contactS:m.beats?.at(-1)??m.impact},calm);
  c.save();c.translate(cast.x,cast.y);
  c.globalAlpha*=ease(t/m.wind)*decay(t,m.lightS-.31,m.lightS)*(calm?.72:1);
  const col=hue[id];
  if(id==='tempo'||id==='oath'){
    if(u>0){
      const oath=id==='oath';
      if(oath){
        wings(c,0,-93,u,1.32,teal,calm);
        c.save();c.translate(0,-188);sun(c,u,84,gold,calm);c.restore();
        c.save();c.globalAlpha*=ease(u/.18)*decay(u,.62,1);
        coronet(c,0,-166-22*ease(u/.29),38,teal);c.restore();
      }else{
        const k=ease(u/.205);
        c.save();c.globalAlpha*=decay(u,.293,.71);
        for(const d of [-1,1]){
          c.save();c.scale(d,1);
          for(let i=0;i<(calm?1:3);i++){
            const x=54+33*i,y=-(210-44*i)*k;
            streak(c,24,0,x,y,14-3*i,i===1?gold:flame,.217);
            jewel(c,x+24,y,19-i*3,white);
          }
          c.restore();
        }
        c.restore();
      }
    }
    if(id==='oath')perimeter(c,r,t,u,teal,false,calm,false);
  }else if(shieldIds.has(id))perimeter(c,r,t,u,col,id==='muster',calm,cast.charged);
  else{
    c.rotate(Math.atan2(cast.dy,cast.dx));
    const a=(m.arc??1.93)/2;
    if(u<.24){
      c.save();c.globalAlpha*=.86*decay(u,.02,.24);
      for(let j=0;j<7;j++)arc(c,r,-a+j*a*2/7,-a+(j+.88)*a*2/7,2.2,col);
      for(const j of [-1,1])streak(c,0,0,...polar(j*a,r),3,pale);
      c.restore();
    }
    if(id==='maelstrom')flurry(c,t,m,calm,cast.charged);
    else if(u>=0){
      const d=ease(u/.117);
      c.save();c.globalAlpha*=decay(u,.16,.81);
      streak(c,22,0,r*d-22,0,21,rose);
      for(let i=0;i<7;i++){
        const x=(.23+.12*i)*r*d,dy=(i%2?1:-1)*(13+frac(i*.41)*26);
        line(c,[[x-11,0],[x,dy*.38],[x-8,dy*.54],[x+7,dy]],6,'#571f23');
        line(c,[[x-11,0],[x,dy*.38],[x-8,dy*.54],[x+7,dy]],2,pale);
      }
      c.restore();
    }
  }
  c.restore();
}
export function paintRelease(id,c,t,p,calm){
  if(!hue[id])return old.paintRelease(id,c,t,p,calm);
  if(t<0||t>=1.02)return;
  const {point,points,cast}=p,col=hue[id],o=cast??point;
  c.save();c.globalAlpha*=decay(t,.39,.86)*(calm?.64:1);
  const main=points[0]??point;
  if(id==='royalcut'){
    const dir=cast?.face??1;
    c.save();c.translate(main.x,main.y);
    halo(c,0,0,160,rose,.63);
    c.save();c.scale(dir,1);c.globalAlpha*=decay(t,.124,.411);
    const h=ease((t+.058)/.156);
    streak(c,-98,-213,148*h,305*h,25,rose);
    streak(c,-92,-213,151*h,302*h,7,pale);
    streak(c,-131,6,247,-12,7,gold);jewel(c,0,0,51,white,-.39);c.restore();
    sparks(c,t,207,29,gold,calm);c.restore();
  }else if(id==='muster'){
    c.save();c.translate(o.x,o.y-69);sun(c,t,117,violet,calm);c.restore();
    for(const q of points){
      const k=ease(t/.406),x=q.x+(o.x-q.x)*.68*k,y=q.y+(o.y-q.y)*.68*k;
      c.save();c.globalAlpha*=decay(t,.231,.437);
      streak(c,q.x,q.y+11,x-q.x,y-q.y,8,violet,.082);
      jewel(c,x,y+11,14,white);c.restore();
    }
  }else if(id==='tempo'||id==='oath'){
    const k=ease(t/.47);
    for(const d of [-1,1]){
      for(let j=0;j<(calm?2:6);j++){
        const a=frac(j*.38),x=o.x+d*(49+56*a),y=o.y-(94+141*a)*k;
        halo(c,x,y,21,col,.65);jewel(c,x,y,12-5*a,white,.26);
      }
    }
    if(id==='oath'){c.save();c.globalAlpha*=decay(t,.37,.71);crest(c,o.x,o.y-44,24,teal);c.restore()}
  }else{
    c.save();c.translate(point.x,point.y);
    if(id==='sunseal'){
      halo(c,0,0,134,pale,.6);sun(c,t,89,gold,calm);
      if(cast?.charged)gems(c,86,8,t*.53,ice);
    }
    sparks(c,t,161,19,col,calm);c.restore();
  }
  if(id!=='muster')for(const q of points){
    c.save();c.translate(q.x,q.y);c.globalAlpha*=decay(t,.086,.344);
    halo(c,0,0,65,col,.69);jewel(c,0,0,28,white,.48);
    sparks(c,t,89,10,col,calm);c.restore();
  }
  c.restore();
}
