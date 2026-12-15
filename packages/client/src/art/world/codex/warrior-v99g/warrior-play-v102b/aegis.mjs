// คัดจาก previews/warrior-play-v102b/aegis.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {TAU,path,brush,ease,fill,halo,jewel,clamp} from '../warrior-play-v99f/ink.mjs';
import {paintShield} from '../warrior-play-v101/light.mjs';
import {impact,shieldSocket} from '../warrior-play-v101/motion.mjs';
import {flightMs,stunMs} from './control.mjs';

export const burstS=.59;
const pale='#fffad2',mint='#8bffeb',gold='#ffbe4c';
const outline=[[0,-93],[28,-78],[65,-70],[65,-20],[61,12],[52,37],[37,58],[0,86],[-37,58],[-52,37],[-61,12],[-65,-20],[-65,-70],[-28,-78]];
function edge(c,p,col,w){
  fill(c,p,col);c.lineWidth=w;c.strokeStyle='#fffac9';c.stroke();
}
function stamp(c,i){
  const p=outline.map(([x,y])=>[x*i,y*i]);
  path(c,p,true);
}
function emblem(c,glow){
  c.lineJoin='round';c.lineCap='round';
  const face=c.createLinearGradient(-62,-71,55,65);
  face.addColorStop(0,'#68fff1ca');face.addColorStop(.44,'#1b988ccf');
  face.addColorStop(.52,'#07575edb');face.addColorStop(1,'#23cbaac4');
  fill(c,outline,face);
  for(const [col,w] of [['#174540',12],['#51ffeb',9],['#a46729',6],['#ffdd72',4],[pale,1.8]]){
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  fill(c,[[0,-89],[26,-75],[61,-67],[59,-27],[12,54],[0,81]],'#8bfced39');
  stamp(c,.84);c.strokeStyle='#a4fff0';c.lineWidth=2;c.stroke();
  for(const side of [1,-1]){
    c.save();c.scale(side,1);
    edge(c,[[0,-89],[26,-75],[64,-68],[46,-55],[23,-64],[0,-79]],'#ffc554',1.5);
    edge(c,[[58,5],[50,32],[33,53],[0,79],[8,59],[33,42]],'#ffbf47',1.7);
    // Laurel blades echo the guild's golden sprout.
    for(let i=0;i<2;i++){
      const x=8-i*2,y=13+i*21;
      edge(c,[[x,y],[x+6,y-22],[x+32-i*7,y-36],[x+24-i*6,y-13]],i?gold:'#ffe890',2);
    }
    jewel(c,53,-57,7,pale,.2);c.restore();
  }
  edge(c,[[0,-56],[15,-34],[0,5],[-15,-34]],'#ffe366',2.5);
  fill(c,[[0,-53],[12,-34],[0,-20],[-11,-34]],pale);
  edge(c,[[0,-9],[6,35],[0,51],[-6,35]],gold,2);
  halo(c,0,-29,42,'#ffcd3d',.34);
  c.save(); // Preserve the shield silhouette while the highlight crosses it.
  stamp(c,.96);c.clip();c.translate(glow*191-95,0);
  fill(c,[[-56,83],[-38,85],[59,-94],[37,-94]],'#fffff245');c.restore();
}
function wings(c,t,k,calm){
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let i=0;i<3;i++){
      const x=52-i*4,y=-50+30*i;
      const end=74+(38-9*i)*k;
      const yy=y-(15+(1-i*.21)*37)*k;
      const path=[[x,y],[80,y-3],[end,yy],[end-15,yy+27],[x+5,y+20]];
      fill(c,path,'#147c789c');c.lineWidth=3;c.strokeStyle=mint;c.stroke();
      brush(c,[[x-5,y],[70,y-1],[end,yy]],5,pale);
      if(!calm)jewel(c,end,yy,5+2*Math.sin(t*15+i),mint,.5);
    }
    c.restore();
  }
}
function icon(c,t,k,calm){
  halo(c,0,0,143,'#17f9da',.54);
  wings(c,t,k,calm);emblem(c,calm?.35:ease((t+.03)/.28));
  if(!calm){
    c.globalCompositeOperation='lighter';
    for(const [x,y] of [[0,-93],[64,-70],[-64,-70],[0,85]]){
      halo(c,x,y,26,gold,.72);jewel(c,x,y,12+5*Math.sin(t*22+x),pale,t*2);
    }
  }
}
export function edgeShield(c,t,params,calm=false){
  paintShield(c,t,params,calm);
  if(t<.164||t>=impact)return;
  const {rim}=shieldSocket(params.rig,params.bits);
  const k=ease((t-.164)/(impact-.164)),s=.47+1.81*k;
  c.save();c.translate(rim.x,rim.y);c.scale(s*.8,s);c.globalAlpha*=k*(calm?.58:.82);
  icon(c,t-impact,k*.55,calm);c.restore();
}
export function paintAegis(c,t,{point,dx,dy,points=[]},calm=false){
  if(t<0||t>=burstS)return;
  const u=1-(1-clamp(t/.36))**3,k=ease(t/.107);
  const fade=1-ease((t-.205)/.385),s=.65+.51*k-.13*ease((t-.116)/.24);
  c.save();c.globalAlpha*=fade*(calm?.62:.94);
  const x=point.x+dx*(5+46*u),y=point.y+dy*65*u-21*u;
  halo(c,point.x,point.y,113,gold,.48*(1-k));
  if(!calm)for(let i=0;i<17;i++){
    const a=2.4*i,d=(91+63*((i*.618)%1))*u;
    const px=x+Math.cos(a)*d+dx*22,py=y+Math.sin(a)*d+dy*22;
    brush(c,[[x,y],[(x+px)*.5,(y+py)*.5],[px,py]],5*(1-u)+1,i%3?mint:gold);
    jewel(c,px,py,(1-u)*5+4,pale,t*6+i);
  }
  for(const p of points){
    const a=ease(t/.21);
    halo(c,p.x,p.y,51,'#fff0a1',.74*(1-a));
    jewel(c,p.x,p.y,35*(1-a),pale,.26);
  }
  c.translate(x,y);c.rotate(-dx*(.09-.07*k));c.scale(s*(.8+.1*k),s);
  icon(c,t,.55+.45*k,calm);c.restore();
}
function star(c,x,y,r,a){
  const p=Array.from({length:10},(_,i)=>{
    const ang=a+i*TAU/10,d=r*(i%2?.47:1);
    return [x+Math.sin(ang)*d,y-Math.cos(ang)*d];
  });
  c.lineJoin='round';fill(c,p,'#ffca31');c.strokeStyle='#642d10';c.lineWidth=3;c.stroke();
  fill(c,p,'#ffce41');c.lineWidth=1.4;c.strokeStyle=pale;c.stroke();jewel(c,x-1,y-1,3,pale);
}
// Slime-local demo pixels. Independent of the next cast's clock and direction.
export function paintStun(c,t,{x,y},calm=false){
  const ms=t*1000;if(ms<0||ms>=stunMs)return;
  const flight=clamp(ms/flightMs),spin=calm?0:t*7;
  c.save();c.translate(x,y-60-(calm?0:Math.sin(flight*Math.PI)*10));
  c.globalAlpha*=ease((t-.092)/.109)*(1-ease((ms-stunMs+150)/150));
  c.beginPath();c.ellipse(0,0,24,6,0,0,TAU);
  c.lineWidth=3;c.strokeStyle='#8f450cbf';c.stroke();c.lineWidth=1.5;c.strokeStyle='#ffeb70';c.stroke();
  for(let i=0;i<3;i++){
    const a=i*TAU/3+spin+.41;
    star(c,24*Math.cos(a),6*Math.sin(a),7+1.45*Math.sin(a),spin*.7+i);
  }
  c.restore();
}
