// คัดจาก previews/warrior-play-v103/ornaments.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {TAU,clamp,brush,path,fill,ease,halo,jewel} from '../warrior-play-v99f/ink.mjs';
export const gold='#ffbf44',white='#ffffdb',teal='#59ffdb',sky='#8deaff',rose='#ff6653';
export const frac=x=>x-Math.floor(x);
export const polar=(a,r,y=1)=>[r*Math.cos(a),r*y*Math.sin(a)];
export function line(c,p,w,col){
  path(c,p);c.lineCap='round';c.lineJoin='round';c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
export function plate(c,p,col,w=2,edge=white){
  fill(c,p,col);c.strokeStyle=edge;c.lineJoin='round';c.lineWidth=w;c.stroke();
}
export function arc(c,r,a,b,w,col){
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
export function crescent(c,r,a,span,w,col,k=.23){
  const pts=Array.from({length:22},(_,i)=>polar(a+i/21*span,r*(1-k*(1-i/21)**2)));
  brush(c,pts,w*1.5,col+'42');brush(c,pts,w,col);brush(c,pts,w*.43,white);
}
export function leaf(c,x,y,r,ink=teal){
  c.save();c.translate(x,y);c.scale(r/24,r/24);
  plate(c,[[0,-23],[8,-10],[0,1],[-8,-10]],ink,1.4);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);plate(c,[[2,13],[5,0],[19,-6],[15,6]],ink,1.5);c.restore();
  }
  line(c,[[0,0],[0,21]],3,white);c.restore();
}
export function crest(c,x,y,r,ink,broken=false){
  c.save();c.translate(x,y);c.scale(r/25,r/25);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);if(broken){c.translate(3,side*4);c.rotate(.14)}
    const p=[[0,-24],[11,-19],[21,-17],[20,2],[15,14],[0,25]];
    if(broken)p.push([4*side,7],[-4*side,1],[4*side,-8]);
    plate(c,p,'#1b2739',6,'#251431');plate(c,p,ink,2.8,white);c.restore();
  }
  if(!broken)leaf(c,0,0,16,gold);
  c.restore();
}
// Paired cheek plates and flared mane. The jaws part at the leading edge of the call.
export function lion(c,x,y,t,calm){
  if(t<0||t>.79)return;
  const k=ease(t/.139),v=1-ease((t-.27)/.52);
  c.save();c.translate(x,y-(calm?156:105+105*ease(t/.48)));
  const scale=.42+.48*k+.28*(1-v);c.scale(scale,scale);
  c.globalAlpha*=v*k*(calm?.53:.9);
  halo(c,0,0,150,'#ff7c16',.66);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let i=0;i<9;i++){
      const a=-1.45+i*.353,d=85+12*(i%2)+12*Math.sin(t*9+i);
      const p=[polar(a-.42,40),polar(a-.24,d*.76),polar(a,d),polar(a+.05,d*.72),polar(a+.49,48)];
      plate(c,p,i%2?'#c13e18cc':'#f0811acc',2.1,gold);
      brush(c,[polar(a-.24,37),polar(a-.17,59),polar(a-.06,d*.96)],6,white);
    }
    plate(c,[[15,-41],[55,-51],[51,-22],[40,-14]],'#8b2717',3,gold);
    plate(c,[[0,-55],[36,-36],[47,-8],[38,22],[14,43],[0,51]],'#a33c14',2.8,gold);
    fill(c,[[1,-43],[35,-31],[15,-15],[6,-16]],'#f18917');
    plate(c,[[6,-13],[20,-20],[45,-22],[31,-6],[13,-3]],'#642219',2,gold);
    fill(c,[[10,-12],[32,-16],[24,-8],[16,-8]],white);
    plate(c,[[6,-2],[22,1],[44,-5],[29,21],[10,13]],'#ffc14c',1.5);
    plate(c,[[12,13],[23,11],[14,35]],white,1.5,gold);c.restore();
  }
  fill(c,[[-15,8],[0,2],[15,8],[0,18]],'#45182a');
  plate(c,[[0,-68],[13,-45],[0,-24],[-13,-45]],'#ff7330',3);
  jewel(c,0,-46,12,white);halo(c,0,-46,34,gold,.7);
  const jaw=43+12*Math.sin(k*2.1);
  plate(c,[[-21,28],[-10,jaw-11],[10,jaw-11],[21,28],[17,jaw],[0,jaw+9],[-17,jaw]],gold,2);
  c.restore();
}
// Cloth follows a fixed pole. The two free tail corners oscillate at different phases.
export function banner(c,x,y,t,calm,face=1){
  if(t<0||t>2.27)return;
  const u=ease(t/.235),tail=1-ease((t-1.42)/.85),side=-face;
  c.save();c.translate(x+side*73,y);c.scale(side,1);c.globalAlpha*=tail*ease(t/.065);
  const h=74+141*u;
  halo(c,0,-h*.63,132,'#ffae16',calm?.28:.52);
  line(c,[[0,2],[0,-h]],9,'#6d321c');line(c,[[0,2],[0,-h]],5,gold);
  line(c,[[-1,-8],[-1,-h]],1.7,white);
  plate(c,[[0,-h-24],[10,-h],[0,-h+8],[-10,-h]],gold,2);
  jewel(c,0,-h-6,16,white,t);
  const point=(i,j)=>{
    const a=i*(calm?3.4:6.2)-(calm?0:t*10)+j*.67;
    return [3+i*(128-29*(1-Math.abs(j*2-1))*i**3)*u,
      -h+10+j*92+i*(6+10*Math.sin(a))];
  };
  const edge=Array.from({length:23},(_,i)=>i/22);
  const rim=[...edge.map(i=>point(i,0)),point(1,.5),...edge.map(i=>point(i,1)).reverse()];
  plate(c,rim,'#a12726',6,gold);
  for(let i=0;i<22;i++){
    const a=i/22,b=(i+1.25)/22;
    const col=100+Math.round(49*(1+Math.cos(6*a-(calm?0:t*10))));
    fill(c,[point(a,0),point(b,0),point(b,.5),point(b,1),point(a,1),point(a,.5)],'rgb('+col+',32,39)');
  }
  for(const j of [.07,.93])line(c,edge.map(i=>point(i,j)),2.5,'#ffce70');
  const [xx,yy]=point(.38,.5);
  c.save();c.translate(xx,yy);c.scale(Math.max(.02,u),1);
  plate(c,[[0,-31],[30,0],[0,31],[-30,0]],'#8a1d25',2.5,gold);
  leaf(c,0,-1,23,gold);c.restore();
  for(const i of [0,1])jewel(c,...point(1,i),9,white,.4);
  if(!calm)for(let i=0;i<16;i++){
    const p=frac(t*.69+.38*i);
    jewel(c,Math.sin(i*8)*62+p*75,-p*h,6*Math.sin(Math.PI*p),i%2?gold:white,t);
  }
  c.restore();
}
export function hexWall(c,x,y,t,dir,flash,calm=false){
  const side=dir.x<0?-1:1,offset=dir.y*53;
  c.save();c.translate(x+dir.x*42,y-53+offset);c.scale(side,1);
  c.globalAlpha*=ease(t/.14);
  halo(c,30,0,127,'#15bbef',.3+.45*flash);
  const color=c.createLinearGradient(-10,0,63,0);
  color.addColorStop(0,'#13377706');color.addColorStop(.6,'#157bce63');color.addColorStop(1,'#4fffe7b0');
  const cover=[[-27,-103],[25,-82],[56,-48],[65,0],[56,48],[25,82],[-27,103],[4,58],[19,0],[4,-58]];
  fill(c,cover,color);c.save();c.clip();
  for(let row=-4;row<5;row++)for(let i=-1;i<=3;i++){
    const xx=i*27,yy=row*31.18+i%2*15.59;
    const p=Array.from({length:6},(_,j)=>[xx+17*Math.cos(j*TAU/6),yy+17*Math.sin(j*TAU/6)]);
    c.save();c.globalAlpha*=.25+flash*.6+.12*Math.cos(i+row+(calm?0:t*6));
    plate(c,p,'#58ecff44',1.6,teal);c.restore();
  }
  c.restore();
  const bow=cover.slice(0,7);
  line(c,bow,9,'#164365');line(c,bow,6,teal);line(c,bow,2,white);
  for(const i of [1,3,5])jewel(c,...bow[i],10+flash*15,white,.28);
  if(flash>0){
    halo(c,51,0,82,teal,flash*.8);
    c.globalAlpha*=flash;crest(c,50,0,39,'#0d8b9d');
  }
  c.restore();
}
