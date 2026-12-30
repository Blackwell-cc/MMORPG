import type { AreaShape } from "@upclass/shared";
import { OAK_COMBAT, OAK_MOVES } from "@upclass/shared/data/oakheart.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";
import { OAK_BODY_HEIGHT, OAK_SCALE } from "../../logic/oak-size.ts";

let sheet:HTMLImageElement|undefined;
type Ctx=CanvasRenderingContext2D;
export class OakView extends SlimeView {
  private born?:number;
  private step=0;
  private last?:{x:number;y:number};
  private phase=1;
  private flare=-Infinity;
  private reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  private motion?:{start:number;index:number;area:AreaShape};
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=(import.meta.env?.BASE_URL??"/")+"art/oakheart/king.webp";
      sheet.onerror=()=>{sheet=undefined;};
    }
  }
  override bodyHeight(){return OAK_BODY_HEIGHT;}
  override barOffset(){return 177*OAK_SCALE;}
  override shadowScale(){return 0;} // king.webp includes its own contact shadow.
  windup(start:number,id:string|undefined,area:AreaShape){
    const index=OAK_MOVES.findIndex(m=>"oak."+m.id===id);
    if(index>=0)this.motion={start,index,area};
  }
  override draw(c:Ctx,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!sheet?.naturalWidth){super.draw(c,img,now);return;}
    this.born??=now;
    const age=now-this.born;
    const stunned=this.stunLook(now);
    const phase=this.hp<=this.maxHp*.4?3:this.hp<=this.maxHp*.7?2:1;
    if(phase>this.phase && this.hp>0)this.flare=now;
    this.phase=phase;
    const step=this.last?Math.hypot(this.x-this.last.x,this.y-this.last.y):0;
    this.last={x:this.x,y:this.y};
    const walking=this.moving && !this.motion && !stunned && this.mode==="chase";
    if(walking && step<60)this.step=(this.step+step/69)%1;
    let row=walking?2:1,frame=walking?this.step*12:now*6%12;
    let lift=walking?Math.sin(this.step*Math.PI)**2*15:0;
    let squeeze=walking ? .09*Math.cos(this.step*Math.PI*2):0;
    const flash=now-this.flare;
    if(flash<1 && this.hp>0)this.phaseBurst(c,flash);
    if(this.deadAt!==null){row=9;frame=(now-this.deadAt)*10.2;delete this.motion;}
    else if(stunned || this.mode==="stunned"){
      row=8;frame=now*8%12;delete this.motion;
      if(stunned)paintBreak(c,this.x,this.y,this.bodyHeight(),stunned,"back");
    }else if(this.motion){
      const {index,start,area}=this.motion,m=OAK_MOVES[index]!;
      const elapsed=(now-start)*1000,hit=elapsed-m.windupMs;
      row=index+3;
      const charge=Math.max(0,Math.min(1,elapsed/m.windupMs));
      const roll=index===2?OAK_COMBAT.dashMs:0;
      frame=hit<0?7*charge:7+hit*5/(roll+m.recoveryMs);
      if(hit<0){
        this.telegraph(c,area,charge,index);
        squeeze=charge*charge*(index===2 ? .16:.09);
        if(index===1)lift=22*Math.sin(Math.PI*charge**3);
      }else if(hit>=roll+m.recoveryMs)delete this.motion;
      else if(index===2 && area.shape==="rect"){
        this.trailFoam(c,area,hit);
        if(hit<roll){squeeze=.12;frame=7+4*hit/roll;}
      }else{
        if(hit<200)squeeze=.13*(1-hit/200);
        this.wake(c,area,hit/(index===3?860:550),index);
      }
    }else if(age<.94){row=0;frame=age*11.76;}
    else if(now-this.hitAt<.42){row=7;frame=(now-this.hitAt)*22;}
    c.save();
    c.translate(this.x,this.y);
    c.scale(OAK_SCALE,OAK_SCALE);
    if(age<2.5 || this.deadAt!==null){
      const t=this.deadAt===null?age/2.5:now-this.deadAt;
      c.save();c.globalAlpha=Math.max(0,1-t);
      for(let j=0;j<22;j++){
        const x=Math.sin(j*5+t*3)*(85+40*t), y=-215+(t*255+j*37)%240;
        c.beginPath();c.ellipse(x,y,7,2.8,j+t*6,0,2*Math.PI);
        c.fillStyle=j%3===0?"#ffcc59":"#c7ec7a";c.fill();
      }
      c.restore();
    }
    if(!this.reduced){
      const recoil=Math.max(0,1-(now-this.hitAt)/.14);
      c.translate(-Math.cos(this.knockAngle)*5*recoil,-lift);
      c.scale(1+squeeze,1-squeeze);
    }
    c.scale(this.faceRight?1.16:-1.16,1.16);
    if(now-this.hitAt<.05)c.filter="brightness(1.5)";
    c.drawImage(sheet,Math.min(11,Math.max(0,Math.floor(frame)))*256,row*224,256,224,-128,-186.67,256,224);
    c.restore();
    if(stunned)paintBreak(c,this.x,this.y,this.bodyHeight(),stunned,"front");
  }
  private phaseBurst(c:Ctx,t:number){
    c.save();c.translate(this.x,this.y);
    c.scale(OAK_SCALE,OAK_SCALE);
    c.globalAlpha=.9*(1-t);c.strokeStyle="#fff9ae";c.lineWidth=3;
    c.beginPath();c.ellipse(0,0,62+98*t,24+43*t,0,0,Math.PI*2);c.stroke();
    if(!this.reduced)for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      c.fillStyle=j%2?"#cffa79":"#ffcd63";
      c.beginPath();c.ellipse((72+t*93)*Math.cos(a),34*Math.sin(a)-t*(115+48*Math.sin(5*a)),9,3,a+4*t,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  private telegraph(c:Ctx,a:AreaShape,p:number,index:number){
    if(a.shape==="ellipse")return;
    const tau=2*Math.PI;
    const hot=index===3, edge=hot?"#ffc76b":index===2?"#84f9f8":"#e4fa83";
    c.save();c.translate(toDemo(a.x),toDemo(a.y));
    c.lineCap="round";c.lineJoin="round";
    const path=new Path2D(),progress=new Path2D();
    if(a.shape==="rect"){
      c.rotate(a.angle);
      const len=toDemo(a.length),w=toDemo(a.width);
      path.roundRect(0,-w/2,len,w,Math.min(15,len/2));
      progress.roundRect(0,-w/2,len*p,w,Math.min(15,len*p/2));
    }else if(a.shape==="circle"||a.shape==="cone"){
      const r=toDemo(a.radius);
      const start=a.shape==="cone"?a.angle-a.spread/2:-Math.PI/2;
      const sweep=a.shape==="cone"?a.spread:tau;
      for(const [k,radius] of [[path,r],[progress,r*p]] as const){
        if(a.shape==="cone")k.moveTo(0,0);
        k.arc(0,0,radius,start,start+sweep);k.closePath();
      }
    }else{c.restore();return;}
    // The outer line stays at the server boundary. The inner wash is the charge clock.
    c.fillStyle=edge;c.globalAlpha=.12;c.fill(path);c.globalAlpha=.16;c.fill(progress);
    c.strokeStyle=edge;
    for(const width of [14,8,4,2]){
      c.globalAlpha=width===2 ? .86:.07;c.lineWidth=width;c.stroke(path);
    }
    c.strokeStyle="#ffffe3";c.lineWidth=2;c.globalAlpha=.5+.48*p;c.stroke(progress);
    if(a.shape==="rect"){
      const len=toDemo(a.length);
      for(let j=23;j<len-10;j+=40){
        c.globalAlpha=j<=len*p ? .96:.44;
        c.beginPath();c.moveTo(j-9,-10);c.lineTo(j+1,0);c.lineTo(j-9,10);c.stroke();
      }
    }else if(hot){
      c.fillStyle="#ffe09b";
      for(let i=0;i<12;i++){
        c.rotate(tau/12);c.beginPath();c.ellipse(0,-toDemo(a.radius)+11,3,7,.5,0,tau);c.fill();
      }
    }
    c.restore();
  }
  private trailFoam(c:Ctx,a:Extract<AreaShape,{shape:"rect"}>,hit:number){
    const age=hit/OAK_COMBAT.dashMs;
    if(age>1.8)return;
    c.save();c.translate(toDemo(a.x),toDemo(a.y));c.rotate(a.angle);c.lineCap="round";
    const len=toDemo(a.length),w=toDemo(a.width)*.5,head=Math.min(len,Math.hypot(this.x-toDemo(a.x),this.y-toDemo(a.y)));
    if(age<1){
      c.strokeStyle="#9afaf2";c.globalAlpha=.42;c.lineWidth=2;
      for(const sign of [-1,1]){c.beginPath();c.moveTo(head,sign*w);c.lineTo(len,sign*w);c.stroke();}
    }
    for(let n=0;n<14;n++){
      const start=Math.max(0,head-110-n*6),y=(n%2?1:-1)*w*(.9-n*.042);
      c.lineWidth=8-n*.4;c.strokeStyle=n%3?"#80eee4":"#fbffcd";
      c.globalAlpha=.45*Math.max(0,1-Math.max(0,age-1)*1.25);
      c.beginPath();c.moveTo(start,y*.55);c.quadraticCurveTo(head*.6+start*.4,y*1.4,head,y);c.stroke();
    }
    c.restore();
  }
  private wake(c:Ctx,a:AreaShape,p:number,i:number){
    if(p>=1)return;
    c.save();
    c.translate(toDemo(a.x),toDemo(a.y));
    c.globalAlpha=1-p;
    c.lineCap="round";
    c.strokeStyle=i===1?"#d8f578":"#88fff9";
    c.lineWidth=6*(1-p)+1;
    if(a.shape==="circle"||a.shape==="cone"){
      const r=toDemo(a.radius);
      if(i===3){
        const wave=c.createRadialGradient(0,0,0,0,0,r);
        wave.addColorStop(0,"#f7fc9d20");wave.addColorStop(.74,"#ffd55266");wave.addColorStop(1,"#f7c15600");
        c.fillStyle=wave;c.fillRect(-r,-r,2*r,2*r);
        c.strokeStyle="#fff4ac";
      }
      const offset=a.shape==="cone"?a.angle-a.spread/2:0;
      const sweep=a.shape==="cone"?a.spread:2*Math.PI;
      c.beginPath();c.arc(0,0,r*(.55+.52*Math.sqrt(p)),offset,offset+sweep);c.stroke();
      for(let n=0;n<18;n++){
        const t=offset+sweep*n/18, x=r*Math.cos(t)*(.6+.45*p), y=r*Math.sin(t)*(.6+.45*p);
        const height=Math.sin(Math.PI*p)*(i===3?83:44)*(1+.25*Math.sin(7*n));
        if(i===1||i===3){
          // Tapered roots carry a bud that opens on the second beat.
          c.save();c.translate(x,y);
          const bend=height*.32*Math.cos(t);
          c.fillStyle=i===1?"#7a4324":"#f89931";
          c.strokeStyle=i===1?"#efb861":"#fff0a7";
          c.lineWidth=1.6;c.beginPath();c.moveTo(-6,0);
          c.bezierCurveTo(-9,-height*.4,bend+9,-height*.7,bend,-height);
          c.bezierCurveTo(bend+18,-height*.6,0,-height*.4,6,0);
          c.closePath();c.fill();c.stroke();
          if(!this.reduced){
            c.translate(bend,-height);c.rotate(.65*Math.sin(n*7)+p*.9);
            for(const side of [-1,1]){
              c.scale(-1,1);
              const size=height*(side===1 ? .34:.23);
              c.fillStyle=i===1?"#b3ed5a":"#ffe46e";
              c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(0,-size*.72,size,-size);
              c.quadraticCurveTo(size*.76,0,0,0);c.fill();c.stroke();
            }
          }
          c.restore();continue;
        }
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+6,y-height*.5,x+18*Math.cos(t),y-height);
        c.strokeStyle=n%3===0?"#fff6ae":"#5ddffc";c.stroke();
      }
    }
    c.restore();
  }
}
