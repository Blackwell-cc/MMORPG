// The room owns damage and targeting. Coordinates here are in world pixels.
type Ctx = CanvasRenderingContext2D;
type Point = {x:number;y:number};
const tau=Math.PI*2;
const sat=(v:number)=>Math.max(0,Math.min(1,v));
const noise=(i:number)=>.5+.5*Math.sin(38.13*i+1.83);
const out=(v:number)=>1-(1-sat(v))**3;
const gold="#ffbb44", light="#fff2af", deep="#321f24", clay="#a95526";
function path(c:Ctx,pts:number[],color:string,width=0) {
  c.beginPath();c.moveTo(pts[0]!,pts[1]!);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i]!,pts[i+1]!);
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  else {c.closePath();c.fillStyle=color;c.fill();}
}
function haze(c:Ctx,x:number,y:number,r:number,color:string) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.45,color+"99");g.addColorStop(1,color+"00");
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function shard(c:Ctx,x:number,y:number,w:number,angle:number) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,w);
  path(c,[-1,0,-.6,-.9,.6,-1,1,.35,.1,1,-.8,.7],deep);
  path(c,[-.9,0,-.55,-.8,.56,-.94,.4,-.15,-.3,.23],"#edaf62");
  path(c,[-.3,.23,.4,-.15,.56,-.94,.9,.32,.1,.8],"#985331");
  path(c,[-.9,0,-.55,-.8,.56,-.94],light,.14);
  c.restore();
}
export function earthCharge(c:Ctx,u:number,calm:boolean) {
  const t=sat(u);
  c.save();c.globalAlpha=sat(u*5)*sat((1.09-u)/.1);
  haze(c,0,0,14+24*t,gold);
  for(let i=0;i< (calm?3:6);i++){
    const a=tau*i/(calm?3:6)+(calm?0:t*2.4), r=calm?18:36-t*t*24;
    shard(c,r*Math.cos(a),r*Math.sin(a),3+t*2,a);
  }
  path(c,[0,-10,7,0,0,10,-7,0],light);
  c.restore();
}
function seal(c:Ctx,p:Point,t:number,fade:number,calm:boolean) {
  c.save();c.translate(p.x,p.y);
  const scale=calm?1:.48+.52*out(t*2.8);
  c.scale(scale,scale*.56);c.globalAlpha=sat(t*5)*fade;
  haze(c,0,0,111,"#823907");
  c.lineJoin="round";c.rotate(calm?0:t*.56);
  for(const r of [55,78,91]){
    c.beginPath();c.arc(0,0,r,0,tau);
    c.lineWidth=6;c.strokeStyle="#bf5c19be";c.stroke();
    c.lineWidth=2;c.strokeStyle=light;c.stroke();
  }
  for(let i=0;i<4;i++){
    c.rotate(tau/4);
    path(c,[-55,-55,55,-55,55,55],gold,2);
    path(c,[0,-74,32,-41,0,-20,-32,-41,0,-74],light,2);
    path(c,[-13,-53,0,-67,13,-53,0,-57],gold);
    path(c,[0,-101,7,-90,0,-80,-7,-90],light);
  }
  c.rotate(calm?0:-1.4*t);
  for(let i=0;i<28;i++){
    c.rotate(tau/28);
    path(c,[-4,-81,0,-87,4,-81],i%2?gold:light,2);
  }
  c.restore();
}

// Cracks and dust belong below the sprites. Leave gaps in the shock front.
export function earthGround(c:Ctx,foot:Point,p:Point,ms:number,impact:number,r:number,heavy:boolean,calm:boolean) {
  const age=ms-impact;
  if(ms<0 || age>=970)return;
  const t=sat(ms/impact), fade=sat((970-age)/490);
  if(age<230)seal(c,foot,t,sat(1-age/230),calm);
  c.save();c.translate(p.x,p.y);c.lineJoin="round";c.lineCap="round";
  c.globalAlpha=fade*t;
  haze(c,0,0,r*1.24,deep);
  const hot=sat(1-age/440);
  c.globalAlpha=fade*(.26+.6*hot)*t;
  haze(c,0,0,r,heavy?"#ff981b":"#ffcb45");
  const extend=.67*t+.33*out(age/110);
  for(let i=0;i<11;i++){
    const a=i*tau/11+noise(i)*.19;
    c.save();c.rotate(a);
    const len=r*(.72+.28*noise(i+7))*extend, bend=(noise(i*4)-.5)*21;
    const line=[0,0,len*.38,bend,len*.51,-bend*.3,len*.78,bend*.82,len,0];
    c.globalAlpha=fade*t;
    path(c,line,deep,age<0?3:6);
    path(c,[len*.51,-bend*.3,len*.72,-13,len*.85,-16],deep,2);
    c.globalAlpha*=.28+.72*hot;
    path(c,line,gold,age<0?1:3);
    if(!calm && age>=0 && age<290)path(c,line,light,1.5);
    c.restore();
  }
  if(age>=0 && !calm){
    const u=sat(age/380);
    for(let i=0;i<8;i++){
      const a=tau*i/8,v=r*(.28+.8*out(u));
      c.globalAlpha=(1-u)*.9;c.strokeStyle=i%2?gold:light;c.lineWidth=5*(1-u);
      c.beginPath();c.arc(0,0,v,a+.08,a+.59);c.stroke();
    }
  }
  c.restore();
}

// A split sandstone blade, with the lit edge and dark side sharing one ridge.
function spire(c:Ctx,x:number,y:number,h:number,w:number,slant:number) {
  if(h<1)return;
  c.save();c.translate(x,y);c.transform(w,0,-slant*h,h,0,0);
  path(c,[-1,0,-.86,-.41,-.48,-.6,-.24,-.94,.13,-1,.57,-.63,.5,-.43,.94,-.32,1,0],deep);
  path(c,[-.92,-.04,-.78,-.4,-.37,-.58,-.16,-.91,.09,-.96,-.16,-.32,.12,-.06],"#df9146");
  path(c,[.09,-.96,.46,-.59,.31,-.43,.82,-.28,.87,-.03,.12,-.06,-.16,-.32],"#884326");
  path(c,[.09,-.96,.46,-.59,.31,-.43,.02,-.51],"#b86730");
  path(c,[-.78,-.39,-.36,-.58,-.16,-.91,.09,-.96,-.2,-.6],light);
  path(c,[-.16,-.32,.31,-.43,.73,-.28,.04,-.31,.2,-.13],deep);
  path(c,[-.92,-.04,-.16,-.32,.12,-.06],clay);
  path(c,[.1,-.95,-.08,-.32,.31,-.43,-.19,-.28],gold);
  c.restore();
}
// Descending keystone with a carved gold mountain crest.
function keystone(c:Ctx,x:number,y:number,s:number) {
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin="round";
  const rock=[-40,-18,-15,-40,18,-36,38,-16,34,16,9,36,-22,30,-39,9];
  path(c,rock,deep);path(c,[...rock,-40,-18],deep,5);
  path(c,[-40,-18,-15,-40,18,-36,38,-16,13,-9,-20,-12],"#e5a55a");
  path(c,[-40,-18,-20,-12,-15,19,-22,30,-39,9],clay);
  path(c,[13,-9,38,-16,34,16,9,36,16,20],"#633726");
  path(c,[-20,-12,13,-9,16,20,9,36,-22,30,-15,19],"#914520");
  path(c,[-20,-12,13,-9,16,20,-7,26,-15,19],"#5c3226");
  path(c,[-39,-18,-15,-39,18,-36,36,-17],light,3);
  path(c,[-39,-18,-19,-11,13,-9,36,-16],gold,2);
  path(c,[-36,5,-26,8,-25,-4,-18,-9],gold,2.4);
  path(c,[33,-10,24,-2,30,4,20,18,12,21],gold,2.6);
  path(c,[-16,15,-3,-7,12,15,-16,15],gold,3);
  path(c,[-12,8,9,8],light,2.4);
  path(c,[-3,-5,5,7,-10,7],light);
  c.restore();
}

export function earthStrike(c:Ctx,p:Point,ms:number,impact:number,r:number,heavy:boolean,calm:boolean) {
  const age=ms-impact;
  if(ms<0 || age>=830)return;
  c.save();c.translate(p.x,p.y);
  const t=sat(ms/impact);
  if(age<0){
    if(heavy && t>.035){
      const drop=calm?0:sat((t-.52)/.48)**2;
      const y=-36-(calm?26:164)*(1-drop);
      c.globalAlpha=out((t-.035)/.32)*(calm ? .6 : 1);
      haze(c,0,y,77,gold);
      if(!calm)for(let i=0;i<7;i++){
        const angle=t*3+i*tau/7;
        shard(c,Math.cos(angle)*60,y+Math.sin(angle)*46,4+noise(i)*4,angle);
      }
      if(!calm)for(let i=-2;i<=2;i++){
        const x=i*15;
        path(c,[x-5,y,x,y-28-drop*60,x+5,y],i%2?light:gold);
      }
      keystone(c,0,y,.58+.64*out((t-.035)/.34));
    }
    if(!calm)for(let i=0;i<9;i++){
      const a=i*2.4, v=r*(.52+.4*noise(i));
      c.globalAlpha=t;
      shard(c,v*Math.cos(a),v*Math.sin(a)*.48-t*(heavy?37:24),2+noise(i+5)*5,t*3+i);
    }
    c.restore();return;
  }
  const fade=sat((710-age)/205);
  if(heavy && age<155) {
    c.globalAlpha=sat(1-age/155);
    keystone(c,0,-35+age*.13,1.22-age*.003);
  }
  const rise=calm?1:out((age+18)/(heavy?135:102));
  const sink=calm?0:sat((age-368)/260)**2;
  // Keep a window at the center for the victim. The larger side blades
  // frame the hit, the short front blades crumble before the ruptures fade.
  c.globalAlpha=fade;
  for(let i=0;i<7;i++){
    const a=(i-3)*.56,side=Math.sin(a),front=Math.cos(a);
    const h=(heavy?42:88)*(1-.33*Math.abs(side))*(.83+.31*noise(i+5));
    spire(c,side*r*.66,-front*17+8,h*rise*(1-sink),13+noise(i)*7,side*(heavy ? .81 : .44));
  }
  for(const side of [-1,1])spire(c,side*r*.37,17,(heavy?15:26)*rise*(1-sink),10,side*.73);
  if(!calm){
    const u=sat(age/820);
    c.globalAlpha=.8*sat(1-age/245);
    haze(c,0,-8,heavy?88:67,light);
    for(let i=0;i<13;i++){
      const a=i*2.4,d=r*(.14+.95*out(u))*(.76+.29*noise(i));
      c.globalAlpha=.62*(1-u)**1.5;
      haze(c,Math.cos(a)*d,Math.sin(a)*d*.58-u*17,(15+17*noise(i+14))*(1+u),i%3?"#ffce87":"#c47e48");
    }
    for(let i=0;i<(heavy?27:17);i++){
      const a=i*2.4, flight=sat(age/(445+345*noise(i+14)));
      const d=r*(.2+flight*(.53+.52*noise(i+6)));
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.55-(heavy?151:97)*(1+noise(i))*2*flight*(1-flight);
      c.globalAlpha=sat((1-flight)*3);
      if(i%3===1)path(c,[x,y,x-5*Math.cos(a),y+10*(1-2*flight)],light,2);
      else shard(c,x,y,(heavy?5:3)+5*noise(i),i+flight*6);
    }
  }
  c.restore();
}
