// คัดจาก previews/warrior-play-v103/effects.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {TAU,clamp,brush,fill,ease,halo,jewel} from '../warrior-play-v99f/ink.mjs';
import {paintCast} from '../warrior-play-v99f/cast.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {fractures,stone} from '../warrior-play-v102/light.mjs';
import {gold,white,teal,sky,rose,frac,polar,line,plate,arc,crescent,leaf,crest,lion,banner,hexWall} from './ornaments.mjs';
import {moves,spinTurn} from './moves.mjs';
export const colors={guard:sky,rally:gold,storm:'#49ecff',quake:'#c18bff',valor:rose};
function shock(c,t,color,calm){
  const u=clamp(t/.54),v=1-(1-u)**3;
  c.save();c.globalAlpha*=(1-ease(t/.54))*(calm?.5:1);
  halo(c,0,0,114,color,.58);
  for(let i=0;i<(calm?5:21);i++){
    const a=i*2.4,d=(32+frac(i*.673)*80)*v;
    brush(c,[polar(a,d*.32),polar(a,d*.74),polar(a,d)],7*(1-u),i%3?color:white);
    jewel(c,...polar(a,d),4+3*frac(i*.347),white,t*5+a);
  }
  jewel(c,0,0,40*(1-ease(t/.255)),white,.23);c.restore();
}
function pulse(c,age,r,color,calm,delay=0){
  const k=clamp((age-delay)/.77),size=r*(1-(1-k)**3);
  if(k<=0||k>=1)return;
  c.save();c.globalAlpha*=(1-ease((k-.23)/.77))*(calm?.5:1);
  const g=c.createRadialGradient(0,0,0,0,0,size);
  g.addColorStop(0,color+'00');g.addColorStop(.62,color+'00');g.addColorStop(1,color+'63');
  c.fillStyle=g;c.beginPath();c.arc(0,0,size,0,TAU);c.fill();
  for(let i=0;i<14;i++){
    const a=i*TAU/14+(calm?0:vary(k)*.23);
    arc(c,size,a,a+.425,10-6*k,color+'99');arc(c,size,a,a+.411,3,white);
    arc(c,size*.95,a+.24,a+.49,2.4,color);
    jewel(c,...polar(a,size),11*(1-k),i%2?white:color,.4);
  }
  c.restore();
}
function vary(t){return t*(2-t)}
function vortex(c,t,calm,front){
  const k=spinTurn(t),a=calm?.27:k*TAU;
  const start=ease((t-.09)/.156),fade=1-ease((t-1.025)/.31);
  if(!start||!fade)return;
  const r=moves.storm.range*(.72+.28*start+.09*Math.sin(k*TAU-.8));
  c.save();c.globalAlpha*=start*fade*(calm?.6:1);
  if(front){
    c.beginPath();c.rect(-250,3,500,187);c.clip();
  }
  for(let i=0;i<3;i++){
    c.save();c.translate(0,-i*23);
    c.scale(1,.44);
    const end=a+i*2.21,span=3.42+i*.24;
    const color=i===0?sky:i===1?'#659aff':'#8cfff5';
    crescent(c,r-i*7,end-span,span,44-i*7,color);
    crescent(c,r+9,end-span*.73,span*.6,6,white);
    const [x,y]=polar(end-.17,r-i*7);
    halo(c,x,y,45,color,.8);jewel(c,x,y,14,white,.3);
    c.restore();
  }
  if(!calm)for(let i=0;i<21;i++){
    const b=i*2.4+a*.64,[x,y]=polar(b,r*(.6+.55*frac(i*.43)),.44);
    jewel(c,x,y-68*frac(i*.38+t*1.34),3+4*frac(i*.87),i%3?sky:white,b);
  }
  c.restore();
}
function spires(c,age,r,calm){
  if(age<0||age>=1.17)return;
  c.save();c.globalAlpha*=1-ease((age-.49)/.68);
  for(let i=0;i<(calm?9:23);i++){
    const a=i*2.4,h=(31+79*frac(i*.418))*(calm?.53:1);
    const d=r*(.5+.46*frac(i*.727));
    const k=clamp((age-d/r*.12)/.76),u=ease(k/.16)*(1-ease((k-.4)/.6));
    const [x,y]=polar(a,d,.68);
    if(!u)continue;
    c.save();c.translate(x,y);c.transform(1,0,-.32*Math.cos(a),1,0,0);
    halo(c,0,0,44,'#9537fe',.65*u);
    const z=-h*u;
    plate(c,[[-13,0],[-14,z*.39],[-6,z*.82],[4,z],[12,z*.57],[15,-4],[7,3]],'#42235c',2.4,'#ffcf79');
    fill(c,[[-13,0],[-6,z*.81],[4,z],[2,z*.37]],'#9652e1');
    fill(c,[[-6,z*.81],[4,z],[1,z*.58],[-13,z*.39]],'#f4c2ff');
    brush(c,[[6,1],[2,z*.48],[4,z]],3.5,white);
    if(!calm){stone(c,21,-h*Math.sin(k*Math.PI),8,a+k*5);jewel(c,4,z,9,white,a)}
    c.restore();
  }
  c.restore();
}
export function ground(id,c,t,{cast,contact},calm){
  const {range:r,times:[,wind,hit],tail}=moves[id];
  if(t<0||t>=tail)return;
  const age=t-hit,color=colors[id];
  paintCast(c,t,{x:cast.x,y:cast.y,contactS:id==='storm'?.94:hit},calm);
  c.save();c.translate(cast.x,cast.y);
  if(id==='storm'){
    c.translate(0,-32);vortex(c,t,calm,false);c.restore();return;
  }
  c.save();c.scale(1,.68);
  if(age<0&&r){
    c.globalAlpha*=ease(t/wind)*.86;
    for(let i=0;i<10;i++){
      const a=i*TAU/10+(calm?0:t);
      arc(c,r,a,a+.55,2.6,color);jewel(c,...polar(a,r),7,white,a);
    }
  }else if(r&&contact){
    if(id==='quake'){
      c.save();c.globalAlpha*=1-ease((age-.48)/.85);
      c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
      for(let i=0;i<5;i++){
        c.save();c.rotate(i*TAU/5);c.scale(1.69,.7);fractures(c,age,calm);c.restore();
      }
      c.restore();
    }
    pulse(c,age,r,color,calm);
    if(!calm)pulse(c,age,r*.94,id==='rally'?'#ff7443':gold,false,.158);
  }
  c.restore();
  if(id==='quake')spires(c,age,r,calm);
  if(id==='valor')banner(c,0,0,age,calm,cast.face);
  if(id==='rally')lion(c,0,-4,age,calm);
  c.restore();
}
export function edge(id,c,t,{rig,bits},calm){
  const {times:[,wind,hit,end]}=moves[id];
  const q=ease(t/wind)*(1-ease((t-end+.31)/.31));
  const shield=shieldSocket(rig,bits),blade=socket(rig,bits),color=colors[id];
  c.save();c.globalAlpha*=q;
  if(id==='storm'||id==='valor'){
    const {root,tip}=blade;
    brush(c,[root,[(root[0]+tip[0])/2,(root[1]+tip[1])/2],tip],37,color);
    halo(c,...tip,106,color,.7);jewel(c,...tip,calm?18:37,white,.2+t*5);
  }else{
    const {x,y}=shield.center;
    halo(c,x,y,156,color,.43);c.translate(x,y);c.rotate(shield.angle);
    c.scale(shield.rx/shield.ry,1);
    for(let i=0;i<3;i++){
      const a=(calm?0:t*6)+i*TAU/3;
      arc(c,shield.ry+12,a,a+1.88,7,color);arc(c,shield.ry+12,a,a+1.88,3.4,white);
      jewel(c,...polar(a,shield.ry+12),17,white,a);
    }
    if(Math.abs(t-hit)<.124)halo(c,0,0,104,gold,.68);
  }
  c.restore();
}
export function burst(id,c,t,{point,cast,points},calm){
  if(t<0||t>.74)return;
  c.save();c.translate(point.x,point.y);
  if(id!=='storm')shock(c,t,colors[id],calm);
  c.restore();
  if(id==='quake'&&t<.45){
    c.save();c.translate(point.x,point.y);c.globalAlpha*=1-ease((t-.07)/.38);
    for(let i=-3;i<=3;i++){
      const x=i*37,y=-(172-34*Math.abs(i))*ease(t/.09);
      brush(c,[[0,0],[x*.64,y*.39],[x,y]],17,'#bf82ff');
      brush(c,[[0,0],[x*.64,y*.39],[x,y]],5,white);
    }
    c.restore();
  }
  if(id==='rally'||id==='storm'){
    c.save();c.globalAlpha*=1-ease(t/.38);
    for(const p of points){
      halo(c,p.x,p.y,62,colors[id],.5);
      jewel(c,p.x,p.y,22,white,.2);
    }
    c.restore();
  }
}
export function stormFront(c,t,x,y,calm){
  c.save();c.translate(x,y-32);vortex(c,t,calm,true);c.restore();
}
export function markers(c,s,calm){
  for(const [m,e] of s.mobs){
    if(m.hp<=0)continue;
    if(e.called>s.seconds()){
      const k=s.time-e.mark;
      const x=m.x,y=m.y-71-(calm?0:4*Math.sin(k*6));
      c.save();c.globalAlpha*=ease(k/.123);
      halo(c,x,y,31,gold,.66);
      plate(c,[[x-6,y-18],[x+6,y-18],[x+3,y+1],[x-3,y+1]],gold,3,'#692610');
      jewel(c,x,y+10,8,gold);jewel(c,x,y+9,4,white);c.restore();
    }
    if(e.cracked>s.seconds())crest(c,m.x+37,m.y-51,13,'#aa68e4',true);
  }
}
export function persistent(c,s,calm){
  if(!s.me.hp)return;
  const {x,y}=s.me;
  if(s.guard){
    const age=s.time-s.guard.start;
    hexWall(c,x,y,age,s.guard.dir,1-ease((s.time-s.block)/.33),calm);
  }
  for(const [p,end] of s.party){
    if(end<=s.seconds())continue;
    c.save();c.translate(p.x,p.y);
    c.globalAlpha*=clamp((end-s.seconds())*3);
    halo(c,0,-37,90,'#f78620',.18);
    for(let i=0;i<7;i++){
      const u=calm?.4:frac(s.time*1.39+i*.32);
      const xx=(i%2?-1:1)*(31+18*frac(i*.37));
      c.save();c.globalAlpha*=Math.sin(Math.PI*u);
      brush(c,[[xx,0],[xx-3,-u*46],[xx,-u*87]],4,gold);
      jewel(c,xx,-u*89,5,white,.25);c.restore();
    }
    c.restore();
  }
}
