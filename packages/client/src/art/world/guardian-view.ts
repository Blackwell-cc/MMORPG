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

export function guardianCircles(c:Ctx,a:Circle,progress:number,impact=false){
  for(const point of a.second?[a,a.second]:[a]){
    c.save();c.translate(toDemo(point.x),toDemo(point.y));
    const outer=toDemo(a.radius),inner=toDemo(a.innerRadius??0);
    const ring=(radius:number)=>{
      c.beginPath();c.arc(0,0,radius,0,2*Math.PI);
      if(inner){c.moveTo(inner,0);c.arc(0,0,inner,0,2*Math.PI,true)}
    };
    ring(outer);
    c.lineWidth=3;c.strokeStyle=impact?"#ffed93":"#ff9b73";
    c.fillStyle=impact?"#ffb52c6e":"#d8444452";c.fill("evenodd");c.stroke();
    ring(inner+(outer-inner)*Math.min(1,progress));
    c.fillStyle="#ff634636";c.fill("evenodd");c.restore();
  }
}
export class GuardianView extends SlimeView{
  private born?:number;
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
    let pose=this.moving?Math.floor(now*5)%2:0;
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
        if(hit>=0&&hit<.52){
          c.save();c.globalAlpha=1-hit/.52;
          if(area.shape==="circle")guardianCircles(c,area,hit/.52,true);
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
    c.translate(0,this.moving?4*Math.sin(now*15):2*Math.sin(now*3));
    if(now-this.hitAt<.06)c.filter="brightness(1.55)";
    c.drawImage(sheet,sx,sy,w,h,sx-px,sy-py,w,h);
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
