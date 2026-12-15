// คัดจาก previews/warrior-play-v100/light.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {paintCast} from '../warrior-play-v99f/cast.mjs';
import {halo,fill,brush,jewel,ease,TAU} from '../warrior-play-v99f/ink.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {launch,arrival,advance,thrustPose} from './motion.mjs';

export const durationS=1.004,contactDurationS=.31;
const gold='#ffb137',ice='#68ffe3',hot='#fffbe0';
const fract=n=>n-Math.floor(n);
function oval(c,x,y,rx,ry,angle,color,width){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function split(c,t,p,calm){
  if(t<0||t>.55)return;
  const u=1-(1-t/.55)**3;
  c.save();c.translate(p.x,p.y);c.globalAlpha*=1-ease(t/.55);
  oval(c,0,0,26+u*97,12+u*48,0,'#ffe499',2.6);
  if(!calm)for(let i=0;i<19;i++){
    const a=i*2.4,r=36+fract(.73*i)*81*u;
    const x=Math.cos(a)*r,y=Math.sin(a)*r*.48;
    brush(c,[[x*.47,y*.47],[x*.87,y*.87],[x,y]],i%3?3:6,i%3?gold:hot);
    halo(c,x,y,14,'#ffc472',.46);
  }
  c.restore();
}
// Scrapes remain fixed in the world while the rotating seal travels with the actor.
function track(c,t,p,calm){
  if(t<launch||p.d<1)return;
  const a=Math.atan2(p.dy,p.dx),d=p.d;
  c.save();c.translate(p.x,p.y);c.rotate(a);
  c.globalAlpha*=1-ease((t-arrival)/.54);
  for(const side of [-1,1]){
    const path=[];
    for(let i=0;i<=21;i++){
      const u=i/21;
      path.push([d*u,side*(18+12*Math.sin(u*Math.PI)+fract(i*.63)*6)]);
    }
    brush(c,path,10,'#5d321289');brush(c,path,5,'#ef9b44c9');brush(c,path,2.6,'#fff0ae');
    if(!calm)for(let i=1;i<16;i++){
      const k=fract(i*.784+side*.35),x=i*22+k*18;
      if(x>d)continue;
      const y=side*(14+32*k),age=Math.max(0,t-launch-(x/p.limit)*(arrival-launch));
      const lift=35*Math.sin(Math.PI*Math.min(1,age/.37));
      const size=1.8+3.7*k;
      c.save();c.translate(x-19*age,y+side*lift);c.rotate(k*7+age*4);
      fill(c,[[-size,0],[0,-size*.82],[size,0],[1,size]],'#74411f');
      fill(c,[[-size,0],[0,-size*.82],[size,0],[0,1]],'#ffc570');
      c.restore();
    }
  }
  c.restore();
}
function wake(c,t,p,calm){
  if(t<launch||p.d<1)return;
  const d=p.d,fade=1-ease((t-arrival)/.307);
  if(!fade)return;
  c.save();c.translate(p.x,p.y-49);c.rotate(Math.atan2(p.dy,p.dx));
  c.globalAlpha*=fade*(calm?.62:1);
  const end=d+12,tail=d*ease((t-arrival)/.335);
  const g=c.createLinearGradient(tail,0,end,0);
  g.addColorStop(0,'#16998500');g.addColorStop(.4,'#107f78ac');g.addColorStop(1,'#ffd468cc');
  fill(c,[[tail,-16],[end*.92,-34],[end,0],[end*.92,34],[tail,16]],g);
  c.globalCompositeOperation='lighter';
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const line=[];
      for(let j=0;j<=17;j++){
        const u=j/17;
        line.push([tail+(end-tail)*u,side*(6+i*14+(9+i*2)*Math.sin(u*5+i*1.12-t*12))]);
      }
      brush(c,line,15-i*3,i===1?'#10d2b777':'#ff8f2b88');
      brush(c,line,4-i*.95,i===1?ice:'#ffe693');
    }
  }
  brush(c,[[tail,0],[(tail+end)/2,0],[end,0]],6,hot);
  if(!calm)for(let i=0;i<24;i++){
    const k=fract(i*.6523),x=(d+36)*fract(i*.3917-t*.85);
    const y=(i%2?1:-1)*(18+k*52);
    brush(c,[[x-16-k*53,y],[x-6,y],[x,y]],k*3+1,i%4?gold:ice);
    if(i%4===1)jewel(c,x,y,5+k*5,hot,t*3);
  }
  // Narrow release rings perpendicular to the path, left behind by the dash.
  for(const fraction of [.12,.56]){
    if(d<p.limit*fraction)continue;
    const x=p.limit*fraction,u=ease((d-x)/235);
    for(const side of [-1,1]){
      const points=[];
      for(let i=0;i<=18;i++){
        const a=(i/18-.5)*2.9+side*u;
        points.push([x+side*(9+u*19)*Math.cos(a),(35+u*40)*Math.sin(a)]);
      }
      brush(c,points,8,'#ff901e73');brush(c,points,3,side===1?ice:hot);
      jewel(c,...points[6],8,hot,u);
    }
  }
  c.restore();
}
export function paintRush(c,t,{path:p,images,bits,scale},calm=false){
  if(t<0||t>=durationS)return;
  const x=p.x+p.dx*p.d,y=p.y+p.dy*p.d;
  track(c,t,p,calm);split(c,t-launch,p,calm);
  split(c,t-arrival,{x:p.x+p.dx*p.limit,y:p.y+p.dy*p.limit},calm);
  paintCast(c,t,{x,y,contactS:arrival},calm);
  if(t<launch){
    c.save();c.translate(x,y);
    const u=ease(t/launch);
    c.globalAlpha*=Math.sin(Math.PI*u)*.86;
    for(let i=0;i<(calm?4:12);i++){
      const a=i*2.4+t*3,r=102-49*u;
      const xx=Math.cos(a)*r,yy=Math.sin(a)*r*.53;
      const h=66*fract(.3+i*.619+u*.6);
      brush(c,[[xx,yy],[xx,yy-h*.6],[xx,yy-h]],3.5,i%3?'#ffe18e':ice);
      jewel(c,xx,yy-h,5,hot);
    }
    c.restore();
  }
  if(!calm&&t>launch&&t<arrival+.17){
    for(const delay of [.137,.084,.041]){
      const age=t-delay;
      if(age<launch||age>=arrival)continue;
      const d=p.limit*advance(age);
      c.save();c.translate(p.x+p.dx*d,p.y+p.dy*d);
      c.globalAlpha*=.31-delay*1.52;
      c.scale(scale*p.face,scale);
      dress(c,images,thrustPose(age,p.dy),bits);
      c.restore();
    }
  }
  wake(c,t,p,calm);
}
// Rig space, lit edge follows the selected hand attachment even on the release frame.
export function paintPoint(c,t,{rig,bits},calm=false){
  const a=ease(t/.149)*(1-ease((t-.502)/.217));
  if(!a)return;
  const {root,tip}=socket(rig,bits),dx=tip[0]-root[0],dy=tip[1]-root[1];
  const burst=ease((t-.19)/.09)*(1-ease((t-arrival)/.132));
  c.save();c.translate(...tip);c.rotate(Math.atan2(dy,dx));c.globalAlpha*=a*(calm?.65:1);
  const length=Math.hypot(dx,dy);
  const point=12+burst*59;
  fill(c,[[-length,0],[-8,-18],[point,0],[-8,18]],'#db7424a9');
  c.globalCompositeOperation='lighter';
  halo(c,0,0,101+burst*71,gold,.7);
  brush(c,[[-length,0],[-36,0],[point,0]],23,'#ffc332');
  brush(c,[[-length,0],[-32,0],[point,0]],10,hot);
  for(const side of [-1,1]){
    const line=[[-length,0],[-65,side*(32+burst*32)],[-14,side*18],[point,0]];
    brush(c,line,9,side>0?ice:'#ffe0aa');
  }
  jewel(c,3,0,26+burst*34,hot,t*3);
  if(!calm){
    jewel(c,3,0,45+burst*40,'#ffda73bb',t*3+.785);
    for(let i=0;i<9;i++){
      const u=fract(i*.618+t*3.5),r=(1-u)*120;
      const x=-u*114,y=Math.sin(i*1.7+t*8)*r;
      jewel(c,x,y,6+8*u,i%2?ice:hot);
    }
  }
  c.restore();
}
export function paintContact(c,t,{x,y,dx,dy},calm=false){
  if(t<0||t>=contactDurationS)return;
  const u=1-(1-t/contactDurationS)**3;
  c.save();c.translate(x,y-29);c.rotate(Math.atan2(dy,dx));
  c.globalAlpha*=(1-ease(t/contactDurationS))*(calm?.56:1);
  halo(c,0,0,68,'#ff8919',.65);
  oval(c,0,0,12+22*u,14+46*u,0,'#ffefad',2);
  c.globalCompositeOperation='lighter';
  jewel(c,0,0,34*(1-u),hot,.37);
  for(let i=0;i<(calm?4:11);i++){
    const a=2.4*i,r=15+u*(38+fract(i*.81)*39);
    const xx=Math.cos(a)*r,yy=Math.sin(a)*r;
    brush(c,[[xx*u,yy*u],[xx*.89,yy*.89],[xx,yy]],5,i%3?'#ffb340':ice);
    jewel(c,xx,yy,5*(1-u),hot);
  }
  c.restore();
}
