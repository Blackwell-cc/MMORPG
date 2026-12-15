// Materials shared by both branches. World coordinates unless called during a rig draw.
import {TAU,ease,clamp,brush,fill,halo,jewel} from '../warrior-play-v99f/ink.mjs';
import {arc,line,plate,leaf,polar,frac,white,gold,teal} from '../warrior-play-v103/ornaments.mjs';
export const flame='#ff6937',amber='#ffc04c',ruby='#ff3951',ice='#52e9f7',jade='#36efc1';
export const hues={gale:flame,pierce:ice,finish:ruby,cross:'#ff9260',honed:'#ffbf57',
  dawn:'#fff175',command:ice,rampart:'#57dbff',verdict:'#ffcc45',safeguard:jade};
export const decay=(t,hold,end)=>1-ease((t-hold)/(end-hold));
export function stroke(c,pts,width,hue){
  brush(c,pts,width*2.4,hue+'2b');brush(c,pts,width*1.42,hue+'89');
  brush(c,pts,width,hue);brush(c,pts,width*.42,white);
}
export function streak(c,x,y,dx,dy,w,hue,bend=0){
  stroke(c,[[x,y],[x+dx*.35-bend*dy,y+dy*.35+bend*dx],[x+dx*.72-bend*dy,y+dy*.72+bend*dx],[x+dx,y+dy]],w,hue);
}
export function gems(c,r,n,angle,hue,scale=1){
  for(let i=0;i<n;i++){
    c.save();c.rotate(angle+i*TAU/n);c.translate(r,0);c.scale(scale,scale);
    plate(c,[[-17,0],[0,-6],[24,0],[0,6]],hue+'a9',1.6,white);
    plate(c,[[2,-2],[11,0],[2,2],[-6,0]],white,1,hue);
    c.restore();
  }
}
export function sparks(c,t,r,n,hue,calm){
  if(t<0||t>.69)return;
  const v=clamp(t/.69),f=1-(1-v)**3;
  c.save();c.globalAlpha*=decay(v,.23,1);
  for(let i=0;i<(calm?5:n);i++){
    const a=i*2.4+.24,b=r*f*(.38+.66*frac(i*.36));
    const x=b*Math.cos(a),y=.67*b*Math.sin(a)-42*v*(1-v);
    const h=2+5*frac(i*.43);
    if(i%4===0)jewel(c,x,y,h*1.82,white,a);
    else streak(c,x,y,-h*4*Math.cos(a)*(1-v),-h*3*Math.sin(a)*(1-v),h*.83,hue);
  }
  c.restore();
}
// Three mirrored feather groups with a gold spine. Outer feathers open last.
export function wings(c,x,y,t,size,color,calm){
  if(t<0||t>=1.02)return;
  c.save();c.translate(x,y);c.scale(size,size);c.globalAlpha*=decay(t,.46,1.02);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let i=4;i>=0;i--){
      const k=calm?.94:ease((t-i*.022)/.229);
      if(k<=0)continue;
      c.save();c.rotate(.181*i-.24*k+.61*(1-k));c.translate(21,0);
      c.scale(k*(1-i*.107),k);
      const g=c.createLinearGradient(0,0,164,-62);
      g.addColorStop(0,color+'3e');g.addColorStop(.72,color+'b9');g.addColorStop(1,white);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(67,-9,164,-72);
      c.quadraticCurveTo(114,-4,58,1);c.lineTo(78,-11);c.quadraticCurveTo(20,19,0,0);
      c.fillStyle=g;c.fill();c.lineWidth=2;c.strokeStyle=white;c.stroke();
      streak(c,11,0,110,-47,3,gold,.094);c.restore();
    }
    c.restore();
  }
  c.restore();
}
// A rosette rather than a screen flash. Keep the center hollow for the target.
export function sun(c,t,r,color,calm){
  if(t<0||t>.82)return;
  const k=ease(t/.186)*decay(t,.37,.82);
  c.save();c.globalAlpha*=k*(calm?.64:1);
  const a=calm?0:t*.65;
  c.rotate(a);c.scale(.68+.32*ease(t/.32),.68+.32*ease(t/.32));
  for(let i=0;i<12;i++){
    c.rotate(TAU/12);
    const l=r*(i%3?.71:1);
    plate(c,[[r*.27,0],[r*.5,-r*.061],[l,0],[r*.5,r*.061]],color+'78',1.38,white);
  }
  arc(c,r*.48,0,TAU,2.6,gold);arc(c,r*.39,0,TAU,2,white);
  gems(c,r*.56,6,0,color,.56);
  c.restore();
}
export function petal(c,x,y,t,color,calm){
  if(t<0||t>1.04)return;
  const k=ease(t/.24);
  c.save();c.translate(x,y);c.globalAlpha*=decay(t,.54,1.04);
  c.save();c.scale(k,.53*k);
  for(let i=0;i<8;i++){
    c.rotate(TAU/8);
    const g=c.createLinearGradient(16,0,112,0);
    g.addColorStop(0,color+'12');g.addColorStop(1,color+'b0');
    plate(c,[[15,0],[68,-18],[112,0],[68,18]],g,1.8,white);
  }
  arc(c,93,0,TAU,2.5,gold);gems(c,93,8,0,color,.58);
  c.restore();
  if(!calm)for(let i=0;i<12;i++){
    const a=i*2.4,b=frac(i*.43+t*.86),h=10* Math.sin(Math.PI*b);
    jewel(c,Math.cos(a)*69,Math.sin(a)*32-b*172,h,white,b);
  }
  c.restore();
}
export function bulwark(c,t,{x,y,dir,flash},calm){
  const k=ease(t/.218);if(!k)return;
  const dx=dir.x,dy=dir.y;
  const baseX=x+dx*100,baseY=y+dy*100;
  for(const i of [-1,1,0]){
    const d=i*106;
    c.save();c.translate(baseX-d*dy-37*Math.abs(i)*dx,baseY+d*dx-37*Math.abs(i)*dy);
    const face=dx<0?-1:1;
    c.transform(face*(.56+.44*Math.abs(dy)),-i*.09,0,1,0,0);
    c.scale(i?.75:1,(i?.56:.86)*k);c.translate(0,-71);
    const g=c.createLinearGradient(0,-100,0,93);
    g.addColorStop(0,'#79ffffa6');g.addColorStop(.46,'#0e89aba2');g.addColorStop(1,'#05437130');
    const frame=[[0,-113],[26,-88],[62,-78],[57,9],[44,44],[0,86],[-44,44],[-57,9],[-62,-78],[-26,-88]];
    halo(c,0,0,115,ice,.27+flash*.4);
    plate(c,frame,g,6,ice);line(c,[...frame,frame[0]],2.5,white);
    c.save();c.scale(.85,.87);line(c,[...frame,frame[0]],2.7,gold);c.restore();
    for(const a of [-1,1])line(c,[[a*48,-48],[a*21,-20],[a*42,11]],3.2,white);
    leaf(c,0,-12,43,gold);jewel(c,0,-106,14,white);
    if(flash&&!calm){c.globalAlpha*=flash*.54;fill(c,frame,white)}
    c.restore();
  }
}
