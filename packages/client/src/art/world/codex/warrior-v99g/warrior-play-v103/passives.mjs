// คัดจาก previews/warrior-play-v103/passives.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {TAU,brush,fill,ease,clamp,halo,jewel} from '../warrior-play-v99f/ink.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {teal,gold,sky,rose,white,crest,leaf,arc,line,polar,frac,crescent} from './ornaments.mjs';

export const colors={heart:rose,edge:'#a5baff',steadfast:gold,block:sky,hunt:'#699cff',breather:'#70ff97',riposte:white,counter:white,pace:teal};
function chain(c,t,to,calm){
  const {x,y}=to;
  c.save();c.globalAlpha*=1-ease((t-.13)/.38);
  for(let j=0;j<(calm?1:3);j++){
    const pts=[[0,0]];
    for(let i=1;i<14;i++){
      const k=i/14,d=Math.sin(i*8.93+j*1.39+(calm?0:Math.floor(t*22)))*17;
      pts.push([x*k+d*.61,y*k+d]);
    }
    pts.push([x,y]);line(c,pts,12,'#5050da58');line(c,pts,5,sky);
    line(c,pts,j?1.4:2.8,white);
    if(!calm&&j===0)for(const i of [3,9,12]){
      const [a,b]=pts[i];line(c,[[a,b],[a+10,b-18],[a,b-23],[a+19,b-39]],2,sky);
      jewel(c,a,b,8,white,i);
    }
  }
  for(const [a,b] of [[0,0],[x,y]]){
    halo(c,a,b,70,'#8076ff',.81);jewel(c,a,b,36,white,.42);
  }
  c.restore();
}
export function paintPassive(c,t,{event:e,actor},calm=false){
  const key=e.key,col=colors[key];
  if(!col||t<0||t>1.49)return;
  const k=clamp(t/.86),rise=ease(t/.38);
  const fixed=['edge','counter','pace'].includes(key);
  const {x,y}=fixed?e:actor;
  c.save();c.translate(x,y);
  c.globalAlpha*=ease(t/.042)*(1-ease((t-.36)/.91))*(calm?.64:1);
  if(key==='edge'){
    c.translate(0,-41);chain(c,t,{x:e.to.x-e.x,y:e.to.y-e.y},calm);
  }else if(key==='counter'){
    c.translate(0,-40);c.globalAlpha*=1-ease(t/.36);
    halo(c,0,0,93,gold,.69);jewel(c,0,0,38,white,.36);
    brush(c,[[-86,67],[0,0],[85,-98]],18,white);
    brush(c,[[-65,-74],[0,0],[65,45]],9,gold);
  }else if(key==='pace'){
    c.globalAlpha*=1-ease(k);
    for(const side of [-1,1]){
      const a=actor.x-x,b=actor.y-y;
      for(let i=0;i<3;i++){
        const r=side*(11+i*8);
        brush(c,[[a*.1,r],[a*.43,b*.5+r*1.8-17],[a,b+r]],8-i*1.5,i?teal:white);
        jewel(c,Math.cos(i+side)*k*76,r-41*k,9,teal,.32);
      }
    }
    c.scale(1,.47);crescent(c,30+65*rise,k*3,4.6,7,teal);
  }else if(key==='block'||key==='steadfast'){
    c.globalAlpha*=1-ease(t/.53);
    if(key==='block'){
      c.translate(e.dir.x*85,-49+e.dir.y*44);
      for(let i=0;i<14;i++){
        const a=i*TAU/14;
        brush(c,[polar(a,11),polar(a,37),polar(a,87*rise)],6,i%2?sky:white);
      }
      jewel(c,0,0,29,white,.4);
    }else{
      c.scale(1,.5);
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        arc(c,52+15*rise,a,a+.86,6,gold);arc(c,52+15*rise,a,a+.86,2,white);
        jewel(c,...polar(a,62),12,white,.2);
      }
    }
  }else if(key==='riposte'){
    c.translate(0,-48);c.globalAlpha*=1-ease(k);
    for(let i=0;i<2;i++)crescent(c,65-rise*34,i*Math.PI+rise*4,2.4,8,white);
  }else{
    const heal=key==='breather',ward=key==='heart';
    halo(c,0,-40,85,col,.32);
    c.save();c.scale(1,.53);
    for(let j=0;j<3;j++)crescent(c,56+j*5,t*2+j*TAU/3,1.95,4,col);
    c.restore();
    for(let i=0;i<(calm?4:11);i++){
      const a=i*2.4+rise*1.36,b=clamp((t-i*.038)/.847);
      const xx=Math.cos(a)*(35+frac(.38*i)*42),yy=Math.sin(a)*24-b*140,h=8*Math.sin(b*Math.PI);
      if(h<=0)continue;
      halo(c,xx,yy,17,col,.48);
      if(heal&&i%2){
        line(c,[[xx-h,yy],[xx+h,yy]],4,col);line(c,[[xx,yy-h],[xx,yy+h]],4,col);
      }else jewel(c,xx,yy,h,white,a);
    }
    c.translate(-54,-62-31*rise);
    if(ward)crest(c,0,0,21,'#c53944');
    else if(heal)leaf(c,0,0,21,col);
    else{
      fill(c,[[0,-27],[18,-4],[0,20],[-18,-4]],'#2851dc');
      line(c,[[0,-27],[18,-4],[0,20],[-18,-4],[0,-27]],3,sky);jewel(c,0,-4,13,white);
    }
  }
  c.restore();
}
export function adorn(c,t,{rig,bits,ready,guard,flash},calm){
  c.save();
  if(guard||flash>0){
    const {rim,center}=shieldSocket(rig,bits);
    halo(c,center.x,center.y,124,teal,.39+.31*flash);
    jewel(c,rim.x,rim.y,25+flash*21,white,.21);
  }
  if(ready){
    const {root,tip}=socket(rig,bits);
    const k=calm?.8:.85+.15*Math.cos(t*13);
    halo(c,...tip,91,gold,.7*k);
    brush(c,[root,[(tip[0]+root[0])/2,(tip[1]+root[1])/2],tip],27*k,white);
    jewel(c,...tip,36*k,white,calm?.31:t*3);
  }
  c.restore();
}
