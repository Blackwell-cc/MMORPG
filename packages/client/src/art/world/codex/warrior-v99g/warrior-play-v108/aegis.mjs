// คัดจาก previews/warrior-play-v108/aegis.mjs @ 757c1a6 (Codex V108 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v108.mjs · ห้ามแก้มือ
// Original Warrior seal. World-space feet, shield-space glint. Relative seconds only.
import {TAU,clamp,ease,halo,jewel,fill,brush} from '../warrior-play-v99f/ink.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {times} from './ward.mjs';
const pearl='#fffddd',ice='#b5ffff',cyan='#3fe8ff',blue='#107fff',gold='#ffce63';
const part=v=>v-Math.floor(v);
const at=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
const fade=(t,a,b)=>1-ease((t-a)/(b-a));
const diamond=(c,x,y,w,h,color)=>fill(c,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],color);
function arc(c,r,start,end,width,color){
  c.beginPath();c.arc(0,0,r,start,end);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function ray(c,x,y,w,h,color){
  const g=c.createLinearGradient(0,y,0,y-h);
  g.addColorStop(0,color+'00');g.addColorStop(.13,color+'b0');g.addColorStop(.38,color+'78');g.addColorStop(1,color+'00');
  fill(c,[[x-w,y],[x-w*.46,y-h],[x+w*.46,y-h],[x+w,y]],g);
}
function seal(c,t,r,power,calm){
  c.save();c.scale(r/144,.52*r/144);
  halo(c,0,0,189,blue,.58);
  arc(c,143,0,TAU,14,'#028ad37a');arc(c,143,0,TAU,4,ice);
  arc(c,119,0,TAU,2.8,gold);arc(c,109,0,TAU,2,ice);
  c.rotate(calm?.36:t*1.57);
  for(let i=0;i<8;i++){
    c.rotate(TAU/8);
    arc(c,134,.102,.68,5,cyan);
    arc(c,151,.23,.55,2,gold);
    diamond(c,137,0,28,13,'#134e87');diamond(c,137,0,24,10,gold);
    diamond(c,137,0,16,6,pearl);diamond(c,137,0,10,4,cyan);
    if(power>.15){
      for(let j=0;j<5;j++){
        const [x,y]=at(125,.15+.122*j);
        diamond(c,x,y,j===2?5:2.5,j===2?4:2.5,ice);
      }
    }
  }
  if(power>.05){
    c.globalAlpha*=power;
    c.rotate(calm?0:-t*2.82);
    for(let i=0;i<4;i++){
      c.rotate(TAU/4);
      arc(c,82,.22,1.32,3,cyan);
      brush(c,[[24,0],[73,-17],[103,0],[73,17],[24,0]],5,ice,()=>.86);
      jewel(c,84,0,10,pearl,.2);
    }
  }
  c.restore();
}
// Guild crest with a split enamel face, raised rim, and three leaf vanes per side.
function crest(c,s){
  c.save();c.scale(s,s);c.lineJoin='round';
  halo(c,0,-58,179,blue,.52);halo(c,0,-102,106,ice,.46);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let i=0;i<3;i++){
      const x=173-i*18,y=-107+i*43;
      c.beginPath();c.moveTo(71,-55+i*43);c.quadraticCurveTo(x-28,y+34,x,y);
      c.quadraticCurveTo(x-11,y+52,72,-10+i*36);c.closePath();
      c.fillStyle=i===0?'#fff4bbdb':'#85eaffcc';c.fill();
      c.strokeStyle=i===0?gold:ice;c.lineWidth=3;c.stroke();
      brush(c,[[81,-24+i*39],[x-30,y+37],[x-7,y+13]],6,'#309ac1');
    }
    c.restore();
  }
  function shield(z,inner,rim,w){
    c.save();c.scale(z,z);c.beginPath();c.moveTo(0,-132);
    c.quadraticCurveTo(46,-97,106,-92);
    c.bezierCurveTo(105,21,91,63,0,110);
    c.bezierCurveTo(-91,63,-105,21,-106,-92);
    c.quadraticCurveTo(-46,-97,0,-132);c.closePath();
    c.fillStyle=inner;c.fill();c.strokeStyle=rim;c.lineWidth=w;c.stroke();c.restore();
  }
  // Draw both halves as a single silhouette, with a vertical axis of symmetry.
  const g=c.createLinearGradient(0,-144,0,110);
  g.addColorStop(0,'#177bd6a3');g.addColorStop(.54,'#195bb26b');g.addColorStop(1,'#00bfdb42');
  shield(1,g,'#2bcfff73',12);shield(1,'#00000000',pearl,4);
  shield(.9,'#07399233',gold,4);shield(.84,'#2ccaff16',ice,1.8);
  for(const k of [-1,1]){
    fill(c,[[0,-76],[k*80,-66],[k*65,-1],[0,80]],k===1?'#1394ff30':'#79f1ff2d');
    diamond(c,k*93,-62,6,12,pearl);
  }
  // Twin laurels surround the three-leaf insignia of the village guild.
  c.save();c.translate(0,-43);
  halo(c,0,-8,83,cyan,.55);
  for(const k of [-1,1]){
    c.save();c.scale(k,1);
    c.beginPath();c.moveTo(10,45);c.bezierCurveTo(48,35,65,8,64,-24);
    c.lineWidth=2;c.strokeStyle=pearl;c.stroke();
    for(let i=0;i<5;i++){
      const a=.17+.227*i;
      const xx=65*Math.cos(a),yy=62*Math.sin(a)-14;
      c.save();c.translate(xx,yy);c.rotate(a-.13);
      c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(15,-7,15,-23);
      c.quadraticCurveTo(1,-16,0,1);c.fillStyle=i%2?ice:pearl;c.fill();c.restore();
    }
    c.beginPath();c.moveTo(0,11);c.quadraticCurveTo(8,-15,40,-17);
    c.quadraticCurveTo(34,7,0,11);c.fillStyle=pearl;c.fill();
    brush(c,[[2,10],[17,-1],[32,-10]],3,gold);c.restore();
  }
  diamond(c,0,10,3,34,gold);
  diamond(c,0,-14,10,23,pearl);diamond(c,0,-14,4,14,gold);
  diamond(c,0,16,11,9,pearl);diamond(c,0,16,7,6,cyan);
  c.restore();
  diamond(c,0,-104,21,30,gold);diamond(c,0,-104,16,24,'#1066b4');
  diamond(c,0,-104,10,18,ice);jewel(c,0,-104,10,pearl);
  for(const k of [-1,1]){
    halo(c,k*97,-81,34,cyan,.86);jewel(c,k*97,-81,16,pearl,.12);
    jewel(c,k*131,-36,10,pearl,.14);
  }
  c.restore();
}
export function paintCast(c,t,{cast},calm=false){
  if(t<0||t>=times[2]||cast.contact)return;
  const u=ease(t/times[2]);
  c.save();c.translate(cast.x,cast.y);c.globalAlpha*=ease(t/.095);
  seal(c,t,calm?115:67+u*79,1,calm);
  for(let i=0;i<(calm?4:12);i++){
    const [x,y]=at(116,(calm?0:t*1.57)+i*TAU/12);
    ray(c,x,y*.45,4,48+u*74,ice);
  }
  c.restore();
}
export function paintEdge(c,t,{rig,bits},calm=false){
  const p=shieldSocket(rig,bits),flash=ease(t/.24)*fade(t,.47,.76);
  if(!flash)return;
  c.save();c.translate(p.center.x,p.center.y);c.rotate(p.angle);c.globalAlpha*=flash;
  halo(c,0,0,128,cyan,.58);
  c.save();c.scale(p.rx/p.ry,1);
  for(let i=0;i<3;i++){
    const a=(calm?0:t*5)+i*TAU/3;
    arc(c,p.ry+7,a,a+1.79,8,blue);arc(c,p.ry+7,a,a+1.79,4,pearl);
  }
  c.restore();jewel(c,0,-3,calm?25:29+37*flash,pearl,.06);c.restore();
}
export function paintSigil(c,t,{x,y,left,rank,hitAge},calm=false){
  if(t<0||left<=0)return;
  const flare=fade(t,.38,.96),hit=fade(hitAge,0,.38);
  c.save();c.translate(x,y);c.globalAlpha*=ease(left/.38);
  c.save();c.globalAlpha*=.48+.52*flare;
  seal(c,t+times[2],calm?106:83+63*flare+Math.sin(t*2.1)*3,flare,calm);c.restore();
  if(flare){
    const pop=ease(t/.194);
    c.save();c.globalAlpha*=flare;
    halo(c,0,-104,213,cyan,.78);
    if(!calm){
      for(let i=0;i<16;i++){
        const a=(i+.3)*TAU/16+t*.85,xx=Math.cos(a)*114;
        ray(c,xx,Math.sin(a)*50,5+(i%3)*5,90+pop*(115+73*Math.cos(i*3)),i%3===1?gold:cyan);
      }
    }
    c.translate(0,-110-(calm?0:16*pop+8*t));
    c.globalAlpha*=calm?.64:pop;
    crest(c,(calm?.78:.59+.398*pop)*(.8+.2*flare));
    if(!calm)for(let i=0;i<28;i++){
      const u=part(i*.1327+t*.84),xx=(i%2?1:-1)*(91+Math.sin(i*42)*55);
      const yy=118-260*u,h=Math.sin(Math.PI*u)**2;
      jewel(c,xx,yy,h*(6+i%6),i%3===0?gold:pearl,.24);
    }
    c.restore();
  }
  halo(c,0,-61,118,cyan,.14+.45*hit);
  if(!calm)for(let i=0;i<5+rank;i++){
    const u=part(t*.49+i*.618),a=i*2.4+t;
    const xx=Math.cos(a)*(61+11*Math.sin(i)),yy=Math.sin(a)*29-145*u;
    c.save();c.globalAlpha*=Math.sin(u*Math.PI);
    jewel(c,xx,yy,4.5+i%3,i%2?pearl:cyan,.18);c.restore();
  }
  c.restore();
}
export function paintShell(c,t,{x,y,left,rank,hitAge},calm=false){
  if(t<0||left<=0)return;
  const lift=ease(t/.63),power=fade(t,.36,.76),hit=fade(hitAge,0,.38);
  c.save();c.translate(x,y);c.globalAlpha*=ease(left/.38);
  if(!calm&&power){
    c.save();c.globalAlpha*=power*.84;
    for(let i=0;i<2;i++){
      const pts=[];
      for(let j=0;j<=30;j++){
        const k=j/30,a=k*3.14+i*2.9+t*6.2,r=121-38*lift;
        const xx=r*Math.cos(a),yy=Math.sin(a)*35-10-(lift*161+k*35)*(i?.8:1);
        pts.push([xx,yy]);
      }
      const taper=k=>{
        const [x,y]=pts[Math.round(k*30)];
        const lens=ease((Math.hypot(x,(y+104)*1.18)-34)/31);
        return lens*Math.sin(k*Math.PI)**.67;
      };
      brush(c,pts,12,blue+'77',taper);brush(c,pts,5,cyan,taper);brush(c,pts,2.1,pearl,taper);
    }
    c.restore();
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(0,-61);
    const a=calm?0:Math.sin(t*2)*.08;
    c.globalAlpha*=clamp(.46+.35*power+.48*hit);
    arc(c,77,-.88+a,.88+a,6,'#00aaff6e');arc(c,77,-.88+a,.88+a,2.2,ice);
    c.translate(77,6+a*53);
    diamond(c,0,0,10,17,gold);diamond(c,0,0,7,13,'#107dc6');diamond(c,0,0,4,8,ice);
    if(rank===5){diamond(c,0,-22,3,5,pearl);diamond(c,0,22,3,5,pearl)}
    c.restore();
  }
  c.restore();
}
