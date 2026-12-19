import { forestArt } from "@upclass/shared/data/forest-monsters.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { calmNow,paintBreak } from "./monster-break.ts";
import { WARRIOR_HEIGHT_DEMO } from "./youngleaf-view.ts";

export const forestAtlasUrl = new URL("../../../../../data/Monster/hollowwood-shapes/field-review/atlas.png",import.meta.url).href;
let atlas: HTMLImageElement|undefined;
export class ForestView extends SlimeView {
  private readonly art;
  constructor(id:string,typeId:string) {
    super(id,typeId);
    this.art=forestArt.get(typeId)!;
    this.burst=true;
    if(!atlas && typeof Image!=="undefined"){
      atlas=new Image();
      atlas.src=forestAtlasUrl;
    }
  }
  override bodyHeight(){return WARRIOR_HEIGHT_DEMO*this.art.ratio;}
  override barOffset(){return this.bodyHeight()+24;}
  override tick(now:number){
    const result=super.tick(now);
    if(this.deadAt!==null && now-this.deadAt>.48)this.hidden=true;
    return result;
  }
  override lift(){return 0;}
  override shadowScale(){return this.bodyHeight()/60;}
  protected override respawn(){super.respawn();this.burst=true;}
  startStrike(now:number,elapsed:number,wind:number,id=""){
    this.clock.onAction(id,(now-elapsed)*1000,(now-elapsed+wind)*1000);
  }
  override draw(c:CanvasRenderingContext2D,_img:WorldImages,now:number){
    if(this.hidden||!atlas?.naturalWidth)return;
    const a=this.art,[sx,sy,sw,sh]=a.xywh;
    const h=this.bodyHeight(),w=h*sw/sh;
    const [pose,u]=this.clock.pose(now*1000);
    const stun=this.deadAt===null?this.stunLook(now):undefined;
    const dying=this.deadAt===null?0:Math.min(1,(now-this.deadAt)/.48);
    const calm=calmNow();
    const step=this.moving&&!calm?Math.sin(now*15):0;
    const flight=a.key==="longwing-hornet";
    const jump=pose==="attack"&&!calm&&!stun?Math.sin(Math.PI*u):0;
    const lift=flight?12+(calm?0:Math.sin(now*6)*4):Math.abs(step)*3;
    c.save();
    c.translate(this.x+Math.cos(this.facingAngle)*jump*16,this.y+Math.sin(this.facingAngle)*jump*16);
    if(stun)paintBreak(c,0,0,h,stun,"back");
    c.save();
    c.translate(0,-h/2-lift-(a.area==="leap"||a.area==="circle"?jump*15:0)+dying*h*.35);
    const right=a.key==="thorn-chestnut";
    c.scale(this.faceRight===right?1:-1,1);
    const roll=a.area==="roll"&&this.mode==="windup";
    c.rotate(stun?-.32:dying?-.86*dying:roll&&!calm?-u*Math.PI*2:step*.065-jump*.25);
    if(!calm&&!stun)c.scale(1,1+.02*Math.sin(now*4));
    c.globalAlpha*=1-dying;
    if(a.key==="log-grub"&&this.mode==="idle"&&!this.targeted&&!stun)c.globalAlpha*=.72;
    if(now-this.hitAt<.05)c.filter="brightness(2.2)";
    c.drawImage(atlas,sx,sy,sw,sh,-w/2,-h/2,w,h);
    c.restore();
    if(stun)paintBreak(c,0,0,h,stun,"front");
    c.restore();
  }
}
