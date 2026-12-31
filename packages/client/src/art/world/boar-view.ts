import type {AreaShape} from "@upclass/shared";
import {BOAR_COMBAT as rules, BOAR_MOVES} from "@upclass/shared/data/furnace-boar.ts";
import type {WorldImages} from "./assets.ts";
import {SlimeView} from "./slime.ts";
import {paintBreak} from "./monster-break.ts";
import {bossWarning} from "./boss-warning.ts";
import {toDemo} from "./units.ts";

type Ctx=CanvasRenderingContext2D;
const tau=Math.PI*2;
const reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
// Crops, pivot at the planted hooves. The sheet is not uniformly spaced.
const frames=[
  [0,0,360,341,182,318],[361,0,356,341,537,317],[718,0,362,341,904,319],[1081,0,367,341,1250,319],
  [0,345,356,343,180,667],[365,345,348,343,542,667],[714,345,367,343,901,645],[1082,345,366,343,1255,651],
  [0,692,362,394,185,1045],[363,692,353,394,536,1047],[720,692,350,394,896,1045],[1071,692,377,394,1250,1045],
] as const;
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
let sheet:HTMLImageElement|undefined;

function flame(c:Ctx,x:number,y:number,h:number,n:number){
  c.save();c.translate(x,y);
  for(const color of ["#eb481b","#ff9822","#ffef96"]){
    c.fillStyle=color;c.beginPath();c.moveTo(-.26*h,0);
    c.bezierCurveTo(-.48*h,-h*.3,.12*h,-h*.53,Math.sin(n)*h*.26,-h);
    c.quadraticCurveTo(.7*h,.08*h,0,0);c.fill();h*=.68;
  }
  c.restore();
}

function lane(c:Ctx,a:Extract<AreaShape,{shape:"rect"}>,ms:number){
  const t=clamp(ms/rules.dashMs),heat=clamp((ms-rules.dashMs)/rules.afterburnMs);
  const fade=clamp(1-(ms-rules.dashMs-rules.afterburnMs)/380);
  if(!fade)return;
  const l=toDemo(a.length),w=toDemo(a.width);
  c.save();c.translate(toDemo(a.x),toDemo(a.y));c.rotate(a.angle);
  c.globalAlpha=fade;c.beginPath();c.roundRect(0,-w/2,l,w,12);
  c.strokeStyle="#ffdf80";c.lineWidth=2.5;c.stroke();c.clip();
  c.fillStyle="rgba(255,110,24,"+(.18+.19*heat)+")";c.fillRect(0,-w/2,l*t,w);
  c.strokeStyle="#fff1aa";c.lineWidth=3;
  for(const sign of [-1,1]){
    const y=sign*w*(1-heat)/2;
    c.beginPath();c.moveTo(0,y);c.lineTo(l*t,y);c.stroke();
  }
  for(let j=0;j<l*t;j+=17){
    const wave=reduced?0:ms*.012;
    flame(c,j,Math.sin(j)*w*.3,heat===1?65:12+22*heat+6*Math.sin(j+wave),j+wave);
  }
  c.restore();
}

function impact(c:Ctx,a:AreaShape,u:number){
  if(a.shape!=="circle"&&a.shape!=="cone")return;
  for(const p of a.shape==="circle"&&a.second?[a,a.second]:[a]){
    const outer=toDemo(a.radius),inner=a.shape==="circle"?toDemo(a.innerRadius??0):0;
    const span=a.shape==="cone"?a.spread:tau;
    const start=a.shape==="cone"?a.angle-span/2:0;
    c.save();c.translate(toDemo(p.x),toDemo(p.y));c.globalAlpha=1-u;
    c.lineCap="round";c.shadowBlur=9;c.shadowColor="#ff6618";
    for(let j=0;j<3;j++){
      const r=inner+(outer-inner)*clamp(1.8*Math.sqrt(u)-j*.22);
      if(r<=inner)continue;
      c.lineWidth=6-j;c.strokeStyle=j===0?"#fff6bf":"#ff9434";
      c.beginPath();c.arc(0,0,r,start,start+span);c.stroke();
    }
    c.shadowBlur=0;
    if(!reduced){
      const count=inner?40:16;
      for(let j=0;j<count;j++){
        const angle=start+span*(j+.5)/count;
        const r=inner+(outer-inner)*(.42+.53*Math.sin(j*11)**2);
        flame(c,Math.cos(angle)*r,Math.sin(angle)*r,(inner?109:63)*Math.sin(Math.PI*u),angle+u*6);
      }
    }
    c.restore();
  }
}

export class BoarView extends SlimeView {
  private born?:number;
  private last?:{x:number;y:number};
  private phase=1;
  private burstAt=-Infinity;
  private stride=0;
  private motion?:{start:number;index:number;area:AreaShape};
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=(import.meta.env?.BASE_URL??"/")+"art/furnace-boar/poses.png";
      sheet.onerror=()=>{sheet=undefined;};
    }
  }
  override bodyHeight(){return 259;}
  override barOffset(){return 296;}
  override shadowScale(){return 3;}
  windup(start:number,id:string|undefined,area:AreaShape){
    const index=BOAR_MOVES.findIndex(m=>"boar."+m.id===id);
    if(index>=0)this.motion={start,index,area};
  }
  override draw(c:Ctx,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!sheet?.naturalWidth){super.draw(c,img,now);return;}
    this.born??=now;
    const age=now-this.born;
    const stun=this.stunLook(now);
    const phase=this.hp<=this.maxHp*.4?3:this.hp<=this.maxHp*.7?2:1;
    if(phase>this.phase && this.hp>0)this.burstAt=now;
    this.phase=phase;
    const dist=this.last?Math.hypot(this.x-this.last.x,this.y-this.last.y):0;
    this.last={x:this.x,y:this.y};
    let pose=0,lift=0,tilt=0,squash=.009*Math.sin(3*now);
    const death=this.deadAt===null?-1:now-this.deadAt;
    if(death>=0){
      delete this.motion;pose=death<.17?5:death<.48?10:11;
    }else if(stun||this.mode==="stunned"){
      delete this.motion;pose=10;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
    }else if(this.motion){
      const {area,start,index}=this.motion,move=BOAR_MOVES[index]!;
      const ms=(now-start)*1000-move.windupMs;
      const charge=clamp(1+ms/move.windupMs);
      const chase=area.shape==="rect"?rules.dashMs+rules.afterburnMs:0;
      if(ms<0){
        bossWarning(c,area,charge);
        pose=index===2?(charge<.45?1:4):index===0?4:index===3?5:charge<.36?1:8;
        tilt=(index===0||index===2?-.04:.04)*charge;
        squash=.04*charge;
      }else if(ms>=chase+move.recoveryMs)delete this.motion;
      else if(area.shape==="rect"){
        lane(c,area,ms);
        pose=ms<rules.dashMs?6+Math.floor(ms/95)%2:ms<chase?4:ms<chase+330?5:0;
        if(ms<rules.dashMs)lift=Math.abs(Math.sin(ms/95*Math.PI))*10;
      }else{
        if(ms<680)impact(c,area,ms/680);
        pose=ms<320?(index===0?5:9):ms<555?4:0;
        squash=.085*clamp(1-ms/235);
      }
    }else if(this.mode==="chase" && this.moving){
      if(dist<55)this.stride=(this.stride+dist/97)%1;
      pose=Math.floor(this.stride*4);
      lift=6*Math.sin(this.stride*tau)**2;
      tilt=.024*Math.sin(this.stride*tau);
    }
    const [sx,sy,w,h,px,py]=frames[pose]!;
    c.save();c.translate(this.x,this.y);
    const flare=death>=0?death:Math.min(age,now-this.burstAt);
    if(flare<1&&!reduced){
      c.save();c.globalAlpha=1-flare;
      for(let j=0;j<28;j++){
        c.fillStyle=j%2?"#ffdb5b":"#fb6630";c.beginPath();
        c.ellipse(Math.sin(7*j)*(112+110*flare),-22-flare*(100+(j*31)%240),4,10,j+flare*7,0,tau);c.fill();
      }
      c.restore();
    }
    if(death>=0)c.globalAlpha=clamp((1.1-death)*4);
    if(!reduced)c.translate(0,-lift);
    c.scale(this.faceRight?-.89:.89,.89);
    if(!reduced){c.rotate(tilt);c.scale(1+squash,1-squash);}
    if(!reduced&&now-this.hitAt<.055)c.filter="brightness(1.38)";
    c.drawImage(sheet,sx,sy,w,h,sx-px,sy-py,w,h);
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
