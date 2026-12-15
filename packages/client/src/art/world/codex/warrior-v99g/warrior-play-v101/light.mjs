// คัดจาก previews/warrior-play-v101/light.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {brush,ease,fill,halo,jewel,TAU} from '../warrior-play-v99f/ink.mjs';
import {paintCast,durationS as sealTail} from '../warrior-play-v99f/cast.mjs';
import {shieldSocket,wind,impact} from './motion.mjs';
export const durationS=impact+sealTail,burstS=.38;
const hot='#fff9d9',amber='#ffb03e',mint='#71ffed';
const fract=k=>k-Math.floor(k);
function arc(c,x,y,rx,ry,start,end,width,color){
  c.beginPath();c.ellipse(x,y,rx,ry,0,start,end);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function gold(c,x,y,rx,ry,start,end,w){
  arc(c,x,y,rx,ry,start,end,w+3,'#a34b1f9a');
  arc(c,x,y,rx,ry,start,end,w,amber);
  arc(c,x,y,rx,ry,start,end,w*.42,hot);
}
function ray(c,x,y,angle,from,to,w,col){
  const p=d=>[x+Math.cos(angle)*d,y+Math.sin(angle)*d];
  brush(c,[p(from),p(from*.6+to*.4),p(to)],w,col);
}
// Ground layer in world pixels. The casting seal is the same painter used for Q and R.
export function paintBash(c,t,{cast,contact},calm=false){
  if(t<0||t>=durationS)return;
  const {x,y,dx,dy}=cast;
  paintCast(c,t,{x,y,contactS:impact},calm);
  c.save();c.translate(x,y);
  const age=t-impact;
  if(age<0){
    const k=ease(t/impact);
    c.globalAlpha*=Math.sin(k*Math.PI)*(calm?.38:.86);
    c.scale(1,.53);
    for(let i=0;i<(calm?4:10);i++){
      const a=i*TAU/(calm?4:10)+(calm?0:t*4.8);
      ray(c,0,0,a,91-42*k,129-32*k,3.5,i%2?amber:mint);
      jewel(c,Math.cos(a)*(119-38*k),Math.sin(a)*(119-38*k),8,hot,a);
    }
  }else{
    // A grounded step reads even on a miss. The larger shock ring is hit-only.
    const landed=!!contact?.hits.length,u=1-(1-Math.min(age/.43,1))**3;
    const r=22+(landed?139:65)*u;
    c.translate(dx*(landed?57:26),dy*(landed?57:26));
    c.globalAlpha*=(1-ease(age/.45))*(calm?.46:1);
    c.save();c.scale(1,.49);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+(calm?0:.4*u);
      gold(c,0,0,r,r,a+.018,a+.91,4.5-2*u);
      arc(c,0,0,r*.79,r*.79,a+.18,a+.78,2.4,mint);
    }
    c.restore();
    if(landed&&!calm){
      for(let i=0;i<17;i++){
        const a=i*2.4,k=fract(i*.729),d=(.47+k*.61)*r;
        const xx=Math.cos(a)*d,yy=Math.sin(a)*d*.49;
        const h=Math.sin(Math.PI*Math.min(age/.36,1))*k*34;
        halo(c,xx,yy,17*k+6,'#ffbf66',.4);
        c.save();c.translate(xx,yy-h);c.rotate(i+u*3);c.scale(.54+k,.54+k);
        fill(c,[[-6,-1],[-2,-5],[5,-2],[4,3],[-4,4]],'#7b4325');
        fill(c,[[-6,-1],[-2,-5],[5,-2],[0,1]],'#ffce75');c.restore();
      }
    }
  }
  c.restore();
}
// Shimmer in local rig coordinates, always anchored to the equipped shield.
export function paintShield(c,t,{rig,bits},calm=false){
  if(t<0||t>=.65)return;
  const {center,angle,rx,ry}=shieldSocket(rig,bits);
  const q=ease(t/.132)*(1-ease((t-.39)/.26)),push=ease((t-wind)/.096);
  c.save();c.translate(center.x,center.y);c.rotate(angle);
  c.globalAlpha*=q*(calm?.52:1);
  halo(c,rx*.64,0,ry*1.56,amber,.28+.28*push);
  const spin=calm?0:t*7;
  for(let i=0;i<4;i++){
    const a=spin+i*TAU/4;
    gold(c,0,0,rx+8,ry+6,a,a+1.17,6);
    jewel(c,(rx+8)*Math.cos(a),(ry+6)*Math.sin(a),i%2?11:17,hot,a);
  }
  if(t<impact){
    const k=ease(t/impact);
    for(let j=0;j<(calm?2:7);j++){
      const a=j*2.4+spin*.5,d=1+(1-k)*(1+fract(.73*j));
      const xx=Math.cos(a)*rx,yy=Math.sin(a)*ry;
      brush(c,[[xx*d,yy*d],[xx*d*.82,yy*d*.82],[xx,yy]],5,j%2?mint:hot);
    }
  }
  c.globalCompositeOperation='lighter';
  arc(c,0,0,rx+3,ry+1,-1.08,1.08,9,amber);
  jewel(c,rx*.8,0,16+21*push,hot,.23);
  c.restore();
}
// Contact originates at the face of the shield. The surface turns edge-on to the
// ground direction. The light and flecks stay at the recorded impact after recoil.
export function paintImpact(c,t,{point,dx,dy,points=[]},calm=false){
  if(t<0||t>=burstS)return;
  // Project the short pressure front from the live socket to off-axis contacts.
  if(t<.192){
    c.save();c.globalAlpha*=(1-ease(t/.192))*(calm?.45:.85);
    for(const target of points){
      const vx=target.x-point.x,vy=target.y-point.y;
      if(Math.hypot(vx,vy)<28)continue;
      for(const side of [-1,1]){
        const path=[[point.x,point.y],[point.x+vx*.42-side*vy*.2,point.y+vy*.42+side*vx*.2],
          [target.x,target.y]];
        brush(c,path,8,'#ffa22989');brush(c,path,2.6,side>0?mint:hot);
      }
      jewel(c,target.x,target.y,14,hot,.25);
    }
    c.restore();
  }
  c.save();c.translate(point.x,point.y);c.rotate(Math.atan2(dy,dx));
  const u=1-(1-t/burstS)**3,k=ease(t/.056);
  c.globalAlpha*=(1-ease((t-.046)/.31))*(calm?.52:1);
  const width=17+u*24,height=37+u*58;
  const x=8+u*30;
  c.lineCap='round';c.lineJoin='round';
  // Temporary luminous guard with a gilded rim and two sweeping cusps.
  const g=c.createLinearGradient(x-width,0,x+width,0);
  g.addColorStop(0,'#1d916900');g.addColorStop(.58,'#1875678a');g.addColorStop(1,'#63fbe8d4');
  c.beginPath();c.ellipse(x,0,width,height,0,0,TAU);c.fillStyle=g;c.fill();
  for(const side of [-1,1]){
    const a=side>0?.09:-Math.PI+.09;
    gold(c,x,0,width,height,a,a+Math.PI-.18,4.2);
    arc(c,x,0,width*.8,height*.89,a+.1,a+Math.PI-.26,1.8,mint);
    jewel(c,x,side*height,11,hot,.08);
    const curl=[[x-38,side*height*.86],[x+width,side*height*1.02],
      [x+width+34,side*height*.46],[x+width+24,side*height*.09]];
    brush(c,curl,8,'#ffab4799');brush(c,curl,3.2,hot);
  }
  halo(c,0,0,105,'#ffae31',.62);
  c.globalCompositeOperation='lighter';
  if(!calm){
    for(let i=0;i<21;i++){
      const m=fract(i*.687),angle=(i*2.4)%TAU;
      const d=(34+85*m)*u;
      const xx=(Math.cos(angle)+.5)*d,yy=Math.sin(angle)*d;
      ray(c,xx,yy,angle,-(10+21*m)*(1-u),7,1.7+m*2.7,i%4?amber:mint);
      jewel(c,xx,yy,3.6+m*4.3,hot,angle+u*3);
    }
  }
  c.globalAlpha*=1-ease((t-.042)/.146);
  halo(c,0,0,40+31*k,amber,.95);
  for(let i=0;i<8;i++){
    const a=i*TAU/8-.18;
    ray(c,0,0,a,0,(i%2?45:74)*(calm?.52:1)*(.58+.42*k),i%2?6:11,i%2?mint:amber);
  }
  jewel(c,0,0,calm?18:38,hot,-.18);
  c.restore();
}
