import type { AreaShape } from "@upclass/shared";
import { BASTION_MOVES } from "@upclass/shared/data/bastion.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type C=CanvasRenderingContext2D;
const tau=2*Math.PI,clamp=(n:number)=>Math.max(0,Math.min(1,n));
let atlas:HTMLImageElement|undefined,parts:Path2D[]|undefined;
function rig(){
  if(parts)return parts;
  // Front gauntlets pivot beneath the tile eaves. The pennant pivots on the mast.
  const cuts=[
    "M0 473H84L106 492L126 482Q219 513 210 590L197 627L222 718H0Z",
    "M214 718L268 580L352 481L388 487L430 508L460 547L459 610L438 645L449 718Z",
    "M434 0H635V186L515 169L473 150L437 112Z"
  ].map(d=>new Path2D(d));
  const shell=new Path2D();shell.rect(0,0,703,716);
  for(const cut of cuts)shell.addPath(cut);
  return parts=[...cuts,shell];
}
function oval(c:C,x:number,y:number,w:number,h:number,color:string|CanvasGradient){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
}
function tile(c:C,x:number,y:number,a:number,k:number){
  c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
  c.lineJoin="round";c.lineWidth=2.2;c.strokeStyle="#57231b";c.fillStyle="#ba4620";
  c.beginPath();c.moveTo(-12,-9);c.quadraticCurveTo(0,-16,12,-9);c.lineTo(10,10);
  c.quadraticCurveTo(0,4,-10,10);c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(-10,5);c.quadraticCurveTo(-2,-1,9,5);c.strokeStyle="#ffb15b";c.stroke();
  c.fillStyle="#ed7735";c.fillRect(-6,-9,5,11);c.restore();
}
// Ballistic fragments. Angles and launch heights are stable across frames.
function rubble(c:C,x:number,y:number,u:number,r:number,tiles=false,n=20){
  if(u>=1)return;
  c.save();c.globalAlpha*=1-u*u;
  for(let j=0;j<n;j++){
    const a=j*2.4,dist=r*(.44+.56*(j%7)/6)*Math.sqrt(u);
    const px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist*.73-(110+41*(j%4))*u*(1-u);
    if(tiles && j%3===0)tile(c,px,py,a+u*6,.4+.22*(j%2));
    else{
      const sz=2+(j%5)*1.35;
      oval(c,px,py,sz,sz*.83,"#703a23");oval(c,px,py-2,sz*.85,sz*.52,j%2?"#f3b14c":"#ffe1a2");
    }
  }
  c.restore();
}
function signal(c:C,a:AreaShape,t:number,hit:number,breach:boolean){
  if(a.shape!=="cone" && a.shape!=="circle")return;
  const x=toDemo(a.x),y=toDemo(a.y),r=toDemo(a.radius);
  const arc=a.shape==="circle"?tau:a.spread,start=a.shape==="circle"?-tau/4:a.angle-arc/2;
  c.save();c.translate(x,y);c.lineCap="round";c.lineJoin="round";
  const ring=(radius:number,frac:number,width:number,color:string)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,radius,start,start+frac*arc);c.stroke();
  };
  if(hit<0){
    const shade=c.createRadialGradient(0,0,0,0,0,r);
    shade.addColorStop(0,"#ffed9314");shade.addColorStop(.82,"#ffae4559");shade.addColorStop(1,"#ff875d20");
    c.fillStyle=shade;c.beginPath();if(a.shape==="cone")c.moveTo(0,0);c.arc(0,0,r,start,start+arc);c.closePath();c.fill();
    c.shadowBlur=10;c.shadowColor="#ff7822";c.strokeStyle="#ffab5b";c.lineWidth=2;c.stroke();
    ring(r,t,3.4,"#fff0af");ring(r*(.24+.76*t),1,1.8,"#fff6cfb0");
    if(a.shape==="circle"){
      c.rotate(.45*t);
      for(let i=0;i<8;i++){
        c.rotate(tau/8);c.fillStyle="#ffdf86";c.beginPath();c.moveTo(-5,r-7);c.lineTo(0,r-15);c.lineTo(5,r-7);c.fill();
      }
      if(breach)for(let j=0;j<7;j++){
        c.rotate(tau/7);c.beginPath();c.moveTo(0,0);c.lineTo(9,r*.34*t);c.lineTo(-4,r*.5*t);c.lineTo(11,r*.84*t);
        c.strokeStyle="#8e461d";c.lineWidth=4;c.stroke();c.strokeStyle="#ffe68d";c.lineWidth=1.8;c.stroke();
      }
    }
  }else{
    const u=clamp(hit/380);
    c.globalAlpha*=1-u;
    c.shadowColor="#ff8d19";c.shadowBlur=12;
    ring(r*(.6+.42*Math.sqrt(u)),1,12,"#ff9b32");
    ring(r*(.52+.48*Math.sqrt(u)),1,4,"#fff6b9");
    c.shadowBlur=0;
    if(a.shape==="cone"){
      for(let j=0;j<3;j++)ring(r*(.38+.12*j+.38*u),1,5,"#fff5cc");
    }else{
      if(breach)for(let j=0;j<12;j++){
        c.rotate(tau/12);
        const h=(.25+.15*(j%3))*r*Math.sin(Math.PI*Math.sqrt(u));
        c.beginPath();c.moveTo(-13,r*.64);c.lineTo(4,r*.7+h);c.lineTo(16,r*.64);
        c.fillStyle="#aa542d";c.fill();c.strokeStyle="#ffdf71";c.lineWidth=2;c.stroke();
      }
      rubble(c,0,0,u,r*1.2,!breach,28);
    }
  }
  c.restore();
}
function barrage(c:C,x:number,y:number,area:AreaShape,t:number){
  const dx=toDemo(area.x)-x,dy=toDemo(area.y)-y;
  for(let j=-1;j<=1;j++){
    const u=clamp((t-.13-.08*Math.abs(j))/(.87-.08*Math.abs(j)));
    if(!u)continue;
    const px=x+u*(dx+j*34),py=y+u*dy-4*u*(1-u)*(115+18*j);
    c.save();c.shadowColor="#ff922b";c.shadowBlur=12;
    tile(c,px,py,j+u*6,1.22-.2*Math.abs(j));c.restore();
  }
}
export class BastionView extends SlimeView {
  private last?:[number,number];
  private stride=0;
  private born?:number;
  private cast?:{at:number;index:number;area:AreaShape;origin:[number,number]};
  private reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!atlas && typeof Image!=="undefined"){
      atlas=new Image();
      atlas.src=new URL("../../../../../previews/watchtower-mini/options.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 232;}
  override barOffset(){return 249;}
  override shadowScale(){return 2.3;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=BASTION_MOVES.findIndex(m=>"bastion."+m.id===id);
    if(index>=0)this.cast={at,index,area,origin:[this.x,this.y]};
  }
  override draw(c:C,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!atlas?.complete || !atlas.naturalWidth){super.draw(c,img,now);return;}
    this.born??=now;
    const age=now-this.born,fall=this.deadAt===null?0:clamp((now-this.deadAt)/1.16);
    const stun=this.stunLook(now),down=!!stun || this.mode==="stunned" || this.deadAt!==null;
    if(this.last)this.stride+=Math.min(28,Math.hypot(this.x-this.last[0],this.y-this.last[1]))*tau/94;
    this.last=[this.x,this.y];
    const walk=this.moving && !down && !this.reduced && !this.cast;
    const gait=walk?Math.sin(this.stride):0;
    let dig=0,force=0,swing=0,fire=0,leap=0;
    if(down){
      delete this.cast;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
      if(fall)rubble(c,this.x,this.y-90,clamp(fall*1.33),156,true,36);
    }else if(this.cast){
      const {at,index,area,origin}=this.cast,move=BASTION_MOVES[index]!;
      const ms=(now-at)*1000,t=clamp(ms/move.windupMs),hit=ms-move.windupMs,u=clamp(hit/move.recoveryMs);
      if(hit>=move.recoveryMs)delete this.cast;
      else{
        signal(c,area,t,hit,index===1);
        if(index===1){
          dig=clamp(t*4)*clamp((1-t)*10);
          leap=Math.sin(Math.PI*Math.sqrt(u))*30;
          for(let i=0;i<14 && dig>0;i++){
            const f=i/14;
            oval(c,origin[0]+(this.x-origin[0])*f,origin[1]+(this.y-origin[1])*f,7+f*16,4+f*7,"#ad672f98");
          }
        }else if(index===0){
          force=t*(1-u);swing=Math.sin(Math.PI*Math.sqrt(u));
        }else{
          fire=Math.sin(Math.PI*t);
          if(!u)barrage(c,this.x,this.y-151,area,t);
        }
      }
    }else if(age<.65)rubble(c,this.x,this.y,age/.65,132);
    const pieces=rig(),sign=this.faceRight?-1:1;
    const sink=(this.reduced?0:dig*158+fall*178);
    c.save();c.globalAlpha*=1-fall;
    c.translate(this.x,this.y);
    if(sink>0){c.beginPath();c.rect(-180,-350,360,359);c.clip();}
    if(!this.reduced){
      c.translate(-sign*swing*29-5*Math.cos(this.knockAngle)*clamp(1-(now-this.hitAt)/.12),
        sink-leap-6*Math.abs(gait)+fire*7+(down?9:0));
      c.rotate(sign*(gait*.045+force*.055-swing*.17+fall*.28));
    }
    c.scale(.326*sign,.326);c.translate(-350,-690);
    if(now-this.hitAt<.075)c.filter="brightness(1.55)";
    const part=(i:number,x:number,y:number,a:number,dx=0,dy=0)=>{
      c.save();c.translate(x+dx,y+dy);c.rotate(this.reduced?0:a);c.translate(-x,-y);
      c.clip(pieces[i]!,i===3?"evenodd":"nonzero");
      c.drawImage(atlas!,0,0,703,716,0,0,703,716);c.restore();
    };
    // Dark shoulder roots keep the two paws connected through the raised pose.
    oval(c,151,541,94,69,"#422124");oval(c,354,540,99,78,"#422124");
    const breath=this.reduced?0:Math.sin(now*3.1)*4;
    part(3,335,506,down?.065:-fire*.052,0,breath);
    part(2,434,59,.04*Math.sin(now*6)+.09*gait,fire*-23,breath+fire*3);
    for(let j=0;j<2;j++){
      const dir=j?1:-1,beat=dir*(dig?Math.sin(now*32):gait);
      part(j,j?359:140,526,-beat*.18+dir*(.26*force-.43*swing),beat*29-swing*29,
        -Math.max(0,beat)*40-force*39+swing*39+leap*.7);
    }
    c.restore();
    if(dig>0){
      c.save();c.globalAlpha*=dig;
      const soil=c.createRadialGradient(this.x,this.y,8,this.x,this.y,88);
      soil.addColorStop(0,"#391808e6");soil.addColorStop(.65,"#a0511db0");soil.addColorStop(1,"#fccb6600");
      oval(c,this.x,this.y,88,24,soil);
      for(let j=-6;j<=6;j++){
        const phase=now*16+j*5.4,h=10+(6-Math.abs(j))*2.3+4*Math.sin(phase);
        c.save();c.translate(this.x+j*11,this.y+6+3*Math.sin(j*7.4));
        c.rotate(j*.065+.14*Math.sin(phase));
        c.beginPath();c.moveTo(-13,2);c.lineTo(-10,-h*.72);c.lineTo(2,-h);
        c.lineTo(12,-h*.68);c.lineTo(14,-2);c.lineTo(5,4);c.closePath();
        c.fillStyle=j%2?"#8b4024":"#aa582e";c.fill();
        c.lineWidth=1.8;c.strokeStyle="#572716";c.stroke();
        c.beginPath();c.moveTo(-10,-h*.72);c.lineTo(2,-h);c.lineTo(12,-h*.68);c.lineTo(0,-h*.49);
        c.fillStyle=j%2?"#f3ae59":"#ffdb89";c.fill();c.restore();
      }
      rubble(c,this.x,this.y,(now*3)%1,92,false,13);c.restore();
    }
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
