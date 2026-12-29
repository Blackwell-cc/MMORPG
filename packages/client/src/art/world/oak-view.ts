import type { AreaShape } from "@upclass/shared";
import { OAK_MOVES } from "@upclass/shared/data/oakheart.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

let sheet:HTMLImageElement|undefined;
type Ctx=CanvasRenderingContext2D;
export class OakView extends SlimeView {
  private born?:number;
  private motion?:{start:number;index:number;area:AreaShape};
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=(import.meta.env?.BASE_URL??"/")+"art/oakheart/king.webp";
      sheet.onerror=()=>{sheet=undefined;};
    }
  }
  override bodyHeight(){return 149;}
  override barOffset(){return 177;}
  override shadowScale(){return 2.1;}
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
    let row=this.moving?2:1,frame=now*(row===2?11.43:6)%12;
    if(this.deadAt!==null){row=9;frame=(now-this.deadAt)*10.2;delete this.motion;}
    else if(stunned || this.mode==="stunned"){
      row=8;frame=now*8%12;delete this.motion;
      if(stunned)paintBreak(c,this.x,this.y,this.bodyHeight(),stunned,"back");
    }else if(this.motion){
      const {index,start,area}=this.motion,m=OAK_MOVES[index]!;
      const elapsed=(now-start)*1000,hit=elapsed-m.windupMs;
      row=index+3;
      frame=hit<0?7*elapsed/m.windupMs:7+hit*5/m.recoveryMs;
      if(hit>=m.recoveryMs)delete this.motion;
      else if(hit>=0)this.wake(c,area,hit/550,index);
    }else if(age<.94){row=0;frame=age*11.76;}
    else if(now-this.hitAt<.42){row=7;frame=(now-this.hitAt)*22;}
    c.save();
    c.translate(this.x,this.y);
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
    c.scale(this.faceRight?1.16:-1.16,1.16);
    if(now-this.hitAt<.05)c.filter="brightness(1.5)";
    c.drawImage(sheet,Math.min(11,Math.max(0,Math.floor(frame)))*256,row*224,256,224,-128,-186.67,256,224);
    c.restore();
    if(stunned)paintBreak(c,this.x,this.y,this.bodyHeight(),stunned,"front");
  }
  private wake(c:Ctx,a:AreaShape,p:number,i:number){
    if(p>=1)return;
    c.save();
    c.translate(toDemo(a.x),toDemo(a.y));
    c.globalAlpha=1-p;
    c.lineCap="round";
    c.strokeStyle=i===1?"#d8f578":"#88fff9";
    c.lineWidth=6*(1-p)+1;
    if(a.shape==="rect"){
      c.rotate(a.angle);
      for(const sign of [-1,1]){
        c.beginPath();c.moveTo(0,sign*32);
        c.quadraticCurveTo(180,sign*(30+55*p),toDemo(a.length),sign*38);c.stroke();
      }
    }else{
      const r=toDemo(a.radius);
      const offset=a.shape==="cone"?a.angle-a.spread/2:0;
      const sweep=a.shape==="cone"?a.spread:2*Math.PI;
      c.beginPath();c.arc(0,0,r*(.55+.52*Math.sqrt(p)),offset,offset+sweep);c.stroke();
      for(let n=0;n<18;n++){
        const t=offset+sweep*n/18, x=r*Math.cos(t)*(.6+.45*p), y=r*Math.sin(t)*(.6+.45*p);
        const height=Math.sin(Math.PI*p)*(i===3?95:44)*(1+.25*Math.sin(9*n));
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+6,y-height*.5,x+18*Math.cos(t),y-height);
        c.strokeStyle=n%3===0?"#fff6ae":i===1?"#aa6c2c":"#5ddffc";c.stroke();
      }
    }
    c.restore();
  }
}
