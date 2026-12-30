import type {AreaShape} from "@upclass/shared";
import {GUARDIAN_MOVES} from "@upclass/shared/data/guardian.ts";
import type {WorldImages} from "./assets.ts";
import {SlimeView} from "./slime.ts";
import {paintBreak} from "./monster-break.ts";
import {toDemo} from "./units.ts";

type Ctx=CanvasRenderingContext2D;
type Circle=Extract<AreaShape,{shape:"circle"}>;
let sheet:HTMLImageElement|undefined;
// Use the approved pose pivots and action cuts from the Hollowwood board.
const cells=[
 [0,0,354,346,179,311,1.01],[355,0,368,346,538,301,1.04],[728,0,349,346,903,301,1.04],[1079,0,369,346,1292,300,1.1],
 [0,364,350,332,179,659,1.04],[351,364,379,332,541,654,1.05],[731,364,356,332,907,660,1.06],[1088,358,360,338,1264,660,1.18],
 [0,722,356,364,185,1023,1.04],[357,722,375,364,537,1018,1.07],[732,722,351,364,898,1020,1.02],[1084,722,364,364,1266,1015,.96]] as const;
function actionPose(i:number,d:number){
 if(d>=0){
  if(i===1||i===2)return d<.31?3:d<.47?4:d<.63?1:0;
  if(i===4)return d<.35?5:d<.62?1:0;
  return d<.54?8:d<.94?4:d<1.15?1:0
 }
 if(i<3)return d<-.53?1:2;
 if(i===3)return d<-.69?4:d<-.35?5:6;
 if(i===4)return d<-.88?6:5;
 return d< -1.64?4:d< -1.26?5:d<-.92?6:7;
}

const tau=2*Math.PI;
const reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Draw from the exact locked server geometry, including the safe center and the second spore.
function warning(c:Ctx,a:AreaShape,charge:number){
  const u=Math.max(0,Math.min(1,charge));
  for(const p of a.shape==="circle"&&a.second?[a,a.second]:[a]){
    c.save();c.translate(toDemo(p.x),toDemo(p.y));
    c.lineJoin=c.lineCap="round";
    c.lineWidth=2.4;c.strokeStyle="#ffedaa";c.shadowColor="#ff8036";c.shadowBlur=7;
    c.beginPath();
    if(a.shape==="rect"){
      c.rotate(a.angle);
      const l=toDemo(a.length),w=toDemo(a.width);
      c.roundRect(0,-w/2,l,w,Math.min(12,l/3));
      const g=c.createLinearGradient(0,0,l,0);
      g.addColorStop(0,"#ffbf505a");g.addColorStop(u,"#ff993e70");
      g.addColorStop(Math.min(1,u+.06),"#ffd77929");g.addColorStop(1,"#ffbb541e");
      c.fillStyle=g;c.fill();c.stroke();
      c.clip();c.shadowBlur=0;
      c.beginPath();c.moveTo(l*u,-w/2);c.lineTo(l*u,w/2);c.stroke();
      for(let x=16;x<l;x+=35){
        c.strokeStyle=x<l*u?"#fff6bd":"#fff6bd77";
        c.beginPath();c.moveTo(x-9,-9);c.lineTo(x,0);c.lineTo(x-9,9);c.stroke();
      }
    }else{
      const r=toDemo(a.radius),inner=a.shape==="circle"?toDemo(a.innerRadius??0):0;
      if(a.shape==="cone"){
        c.rotate(a.angle);c.moveTo(0,0);c.arc(0,0,r,-a.spread/2,a.spread/2);c.closePath();
      }else{
        c.arc(0,0,r,0,tau);
        if(inner){c.moveTo(inner,0);c.arc(0,0,inner,0,tau,true);}
      }
      const g=c.createRadialGradient(0,0,inner,0,0,r);
      g.addColorStop(0,"#ffd37623");g.addColorStop(.84,"#ff933139");g.addColorStop(1,"#ffb65766");
      c.fillStyle=g;c.fill("evenodd");c.stroke();
      c.clip("evenodd");c.shadowBlur=0;
      c.strokeStyle="#fff4b4bd";c.lineWidth=3;
      c.beginPath();c.arc(0,0,inner+(r-inner)*u,0,tau);c.stroke();
      if(a.shape==="circle"&&!inner){
        for(let j=0;j<8;j++){
          c.rotate(tau/8);c.fillStyle="#fff7bbbc";c.beginPath();
          c.ellipse(0,-r+14,3,7,.42,0,tau);c.fill();
        }
      }
    }
    c.restore();
  }
}

function bloom(c:Ctx,a:Circle,u:number,ultimate:boolean){
  for(const p of a.second?[a,a.second]:[a]){
    c.save();c.translate(toDemo(p.x),toDemo(p.y));
    const r=toDemo(a.radius),inner=toDemo(a.innerRadius??0);
    const n=ultimate?24:12;
    c.lineWidth=4;c.strokeStyle="#ffefa8";c.shadowColor="#ffa430";c.shadowBlur=8;
    for(let j=0;j<3;j++){
      const t=Math.max(0,Math.min(1,1.55*u-j*.24));
      if(t>0){c.beginPath();c.arc(0,0,inner+(r-inner)*Math.sqrt(t),0,tau);c.stroke();}
    }
    if(!reduced)for(let j=0;j<n;j++){
      const angle=j*tau/n,d=inner+(r-inner)*(.56+.36*Math.sin(j*17)**2);
      const x=d*Math.cos(angle),y=d*Math.sin(angle),h=(ultimate?125:58)*Math.sin(Math.PI*u)*(.65+.35*Math.sin(j)**2);
      c.save();c.translate(x,y);c.shadowBlur=0;
      c.strokeStyle="#63311b";c.lineWidth=3;c.fillStyle=j%2?"#e29a45":"#b56a35";
      c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(4,-h*.5,-13,-h);
      c.quadraticCurveTo(12,-h*.63,10,0);c.closePath();c.fill();c.stroke();
      c.fillStyle=j%2?"#ffec89":"#d3e767";c.beginPath();c.ellipse(8,-h-14*u,4,9,j+u*5,0,tau);c.fill();
      c.restore();
    }
    c.restore();
  }
}

// Split the raised-fist pose at the two root joints. The hip remains attached
// while each planted foot counters horizontal travel, then lifts on the return.
function stride(c:Ctx,img:HTMLImageElement,cycle:number,travelX:number,travelY:number){
  const [sx,sy,w,h,px,py]=cells[1];
  const draw=()=>c.drawImage(img,sx,sy,w,h,sx-px,sy-py,w,h);
  const sway=Math.sin(cycle*tau),rise=6*sway*sway;
  for(const side of [-1,1]){
    const t=(cycle+(side===1?.5:0))%1;
    const lift=t<.5?0:Math.sin((t-.5)*tau)**2*20;
    const shift=t<.5?.25-t:-.25*Math.cos((t-.5)*tau);
    c.save();
    const pivot=-68;
    c.translate(0,pivot);
    c.transform(1,0,shift*travelX/68,1+(shift*travelY-lift)/68,0,0);
    c.translate(0,-pivot);
    c.beginPath();c.rect(side<0?-180:0,pivot,180,90);c.clip();draw();c.restore();
  }
  c.save();c.translate(5*sway,-rise);c.rotate(.035*sway);
  c.beginPath();c.rect(-200,-320,400,266);c.clip();draw();c.restore();
}
export class GuardianView extends SlimeView{
  private born?:number;
  private last?:{x:number;y:number};
  private cycle=0;
  private phase=1;
  private flare=-Infinity;
  private motion?:{start:number;index:number;area:AreaShape};
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet&&typeof Image!=="undefined"){
      sheet=new Image();sheet.src=(import.meta.env?.BASE_URL??"/")+"art/guardian/poses.webp";
      sheet.onerror=()=>{sheet=undefined};
    }
  }
  override bodyHeight(){return 280}
  override barOffset(){return 297}
  override shadowScale(){return 2.8}
  windup(start:number,id:string|undefined,area:AreaShape){
    const index=GUARDIAN_MOVES.findIndex(m=>"guardian."+m.id===id);
    if(index>=0)this.motion={start,index,area};
  }
  override draw(c:Ctx,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!sheet?.naturalWidth)return;
    this.born??=now;
    const age=now-this.born,stun=this.stunLook(now);
    let pose=0;
    const phase=this.hp<=this.maxHp*.4?3:this.hp<=this.maxHp*.7?2:1;
    if(phase>this.phase && this.hp>0)this.flare=now;
    this.phase=phase;
    const dx=this.x-(this.last?.x??this.x),dy=this.y-(this.last?.y??this.y);
    const dist=Math.hypot(dx,dy);
    this.last={x:this.x,y:this.y};
    const walk=this.mode==="chase" && !this.motion && !stun && this.deadAt===null && !reduced;
    if(walk && dist<60)this.cycle=(this.cycle+dist/94)%1;
    const flare=now-this.flare;
    if(flare<.88 && this.hp>0){
      c.save();c.translate(this.x,this.y);c.globalAlpha=1-flare/.88;
      c.strokeStyle="#ffdf81";c.lineWidth=4;
      c.beginPath();c.ellipse(0,0,100+145*flare,34+58*flare,0,0,tau);c.stroke();
      if(!reduced)for(let j=0;j<20;j++){
        c.fillStyle=j%2?"#e4e963":"#ffc045";c.beginPath();
        c.ellipse(Math.cos(j*2.4)*(100+80*flare),-flare*(220+j*6),5,12,j+6*flare,0,tau);c.fill();
      }
      c.restore();
    }
    const death=this.deadAt===null?-1:now-this.deadAt;
    if(death>=0){pose=death<.26?9:death<.58?10:death<.84?8:11;delete this.motion;}
    else if(stun||this.mode==="stunned"){
      pose=stun&&now-this.hitAt<.14?9:10;delete this.motion;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
    }else if(this.motion){
      const {index,start,area}=this.motion,move=GUARDIAN_MOVES[index]!;
      const hit=now-start-move.windupMs/1000;
      if(hit>=move.recoveryMs/1000)delete this.motion;
      else{
        pose=actionPose(index+1,hit);
        if(hit<0)warning(c,area,1+hit*1000/move.windupMs);
        if(hit>=0&&hit<.52){
          c.save();c.globalAlpha=1-hit/.52;
          if(area.shape==="circle")bloom(c,area,hit/.52,index===4);
          else{
            c.translate(toDemo(area.x),toDemo(area.y));c.rotate("angle" in area?area.angle:0);
            c.fillStyle="#ffd86c";c.strokeStyle="#723d1d";c.lineWidth=5;
            for(let j=0;j<9;j++){
              const t=j/8;
              const x=area.shape==="rect"?toDemo(area.length)*t:toDemo(area.radius)*.7;
              const y=area.shape==="rect"?Math.sin(18*j)*28:(t-.5)*110;
              c.beginPath();c.moveTo(x-12,y);c.lineTo(x+26,y-55*Math.sin((hit+.04)*5));c.lineTo(x+12,y+8);
              c.closePath();c.stroke();c.fill();
            }
          }
          c.restore();
        }
      }
    }
    const [sx,sy,w,h,px,py,scale]=cells[pose]!;
    c.save();c.translate(this.x,this.y);
    if(age<1||death>=0){
      const u=death>=0?death:age;c.save();c.globalAlpha=Math.max(0,1-u);
      for(let i=0;i<30;i++){
        c.fillStyle=i%2?"#ffe68c":"#a0e849";c.beginPath();
        c.ellipse(Math.sin(4*i+u)*u*190,-90-(i*31%160)*u,8,3,i+u*5,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    if(death>=0)c.globalAlpha=Math.min(1,Math.max(0,(1.1-death)*4));
    const k=.94*scale;
    c.scale(this.faceRight?-k:k,k);
    if(age<.6){c.beginPath();c.rect(-250,-440,500,480);c.clip();c.translate(0,300*(1-age/.6)**3)}
    if(!walk&&!reduced)c.translate(0,2*Math.sin(now*3));
    if(now-this.hitAt<.06)c.filter="brightness(1.55)";
    if(walk)stride(c,sheet,this.cycle,-Math.abs(Math.cos(this.facingAngle))*94/k,Math.sin(this.facingAngle)*94/k);
    else c.drawImage(sheet,sx,sy,w,h,sx-px,sy-py,w,h);
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
