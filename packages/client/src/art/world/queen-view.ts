import type {AreaShape} from "@upclass/shared";
import {QUEEN_MOVES} from "@upclass/shared/data/queen.ts";
import type {WorldImages} from "./assets.ts";
import {SlimeView} from "./slime.ts";
import {paintBreak} from "./monster-break.ts";
import {UNIT,toDemo} from "./units.ts";
import {createQueenRig,type QueenMotion} from "./queen-rig.mjs";

let sheet:HTMLImageElement|undefined;
export class QueenView extends SlimeView{
  private renderQueen?:ReturnType<typeof createQueenRig>;
  private scene?:{i:number;start:number};
  private cast?:QueenMotion;
  private phase=1;
  private transition=0;
  private stride={x:0,y:0,dx:0,dy:0,stepAt:-1000,stride:0};

  constructor(id:string,type:string){
    super(id,type);
    if(!sheet&&typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=(import.meta.env?.BASE_URL??"/")+"art/queen/queen.png";
      sheet.onerror=()=>{sheet=undefined};
    }
  }
  override bodyHeight(){return toDemo(375)}
  override barOffset(){return toDemo(403)}
  override shadowScale(){return 3}
  windup(start:number,id:string|undefined,area:AreaShape){
    if(area.shape!=="circle" || !area.queen)return;
    const {index,angle,length,marks}=area.queen;
    const move=QUEEN_MOVES[index];
    if(!move||id!=="queen."+move.id)return;
    const at=start*1000+move.windupMs;
    this.cast={i:[1,2,3,5,7][index]!,x:area.x,y:area.y,a:angle,marks,length,traveled:0,
      start:start*1000,at,end:at+move.recoveryMs+(move.id==="glide"?move.dashMs:0)};
    delete this.scene;
  }
  override draw(c:CanvasRenderingContext2D,_img:WorldImages,now:number){
    if(this.hidden||!sheet?.naturalWidth)return;
    const t=now*1000,stun=this.stunLook(now);
    const x=this.x*UNIT,y=this.y*UNIT,b=this.stride;
    if(!this.renderQueen){
      this.renderQueen=createQueenRig(sheet);
      if(!this.cast&&this.hp===this.maxHp)this.scene={i:0,start:t};
      b.x=x;b.y=y;
    }
    const dx=x-b.x,dy=y-b.y,step=Math.hypot(dx,dy);
    if(this.moving && !this.cast && step>0 && step<60){
      b.stride+=step;b.dx=dx/step;b.dy=dy/step;b.stepAt=t;
    }
    b.x=x;b.y=y;
    const phase=this.hp<=this.maxHp*.4?3:this.hp<=this.maxHp*.7?2:1;
    if(phase>this.phase)this.transition=phase===3?6:4;
    if(phase<this.phase){delete this.scene;delete this.cast;this.transition=0;}
    this.phase=phase;
    if(this.cast&&t>=this.cast.end)delete this.cast;
    if(this.deadAt!==null){
      this.scene={i:9,start:this.deadAt*1000};delete this.cast;
    }else if(stun||this.mode==="stunned"){
      if(this.scene?.i!==8)this.scene={i:8,start:t};
      delete this.cast;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
    }else if(!this.cast){
      if(this.transition){
        this.scene={i:this.transition,start:t};this.transition=0;
      }else if(this.scene&&(this.scene.i===8||t-this.scene.start>3500))delete this.scene;
    }
    if(this.cast?.i===3){
      const a=this.cast;
      a.traveled=Math.min(a.length,Math.max(0,(x-a.x)*Math.cos(a.a)+(y-a.y)*Math.sin(a.a)));
    }
    c.save();c.scale(1/UNIT,1/UNIT);
    const recent=now-this.hitAt;
    if(recent<.06)c.filter="brightness(1.55)";
    this.renderQueen(c,b,t,this.scene,this.cast,this.faceRight,recent<.15?Math.sin(recent*42)*5:0);
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
