import type { AreaShape } from "@upclass/shared";
import { DEW_COMBAT, DEW_MOVES } from "@upclass/shared/data/dewdrop.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type Ctx = CanvasRenderingContext2D;
const tau = Math.PI*2;
const clamp = (t:number)=>Math.min(1,Math.max(0,t));
let atlas:HTMLImageElement|undefined;

// The client draws the locked server area. Only the server moves the hit box.
function warning(c:Ctx,a:AreaShape,t:number) {
  if(a.shape==="ellipse")return;
  c.save();
  c.translate(toDemo(a.x),toDemo(a.y));
  c.lineCap=c.lineJoin="round";
  const edge=new Path2D(),fill=new Path2D();
  if(a.shape==="rect"){
    c.rotate(a.angle);
    const w=toDemo(a.width),l=toDemo(a.length);
    edge.roundRect(0,-w/2,l,w,Math.min(14,l/2));
    fill.roundRect(0,-w/2,l*t,w,Math.min(14,l*t/2));
    for(let x=18;x<l-6;x+=32){
      c.strokeStyle=x<l*t?"#fffbd5":"#cafff6aa";
      c.lineWidth=3;
      c.beginPath();c.moveTo(x,-8);c.lineTo(x+8,0);c.lineTo(x,8);c.stroke();
    }
  }else{
    const r=toDemo(a.radius);
    for(const [path,scale] of [[edge,1],[fill,t]] as const){
      if(a.shape==="circle")path.arc(0,0,r*scale,0,tau);
      else {
        path.moveTo(0,0);
        path.arc(0,0,r*scale,a.angle-a.spread/2,a.angle+a.spread/2);
        path.closePath();
      }
    }
  }
  c.shadowBlur=10;c.shadowColor="#61fff2";
  c.fillStyle="#51e9ce25";c.fill(edge);
  c.fillStyle="#96fcef3f";c.fill(fill);
  c.lineWidth=2.4;c.strokeStyle=t>.82?"#fff0a5":"#d2fff6";c.stroke(edge);
  c.lineWidth=1.5;c.strokeStyle="#ffffffbb";c.stroke(fill);
  c.restore();
}

// Staggered ballistic spray and two concentric crests from the contact point.
function splash(c:Ctx,x:number,y:number,r:number,t:number){
  if(t<0||t>=1)return;
  c.save();c.translate(x,y);
  c.globalAlpha*=1-t*t;
  for(const gap of [0,.18]){
    const f=clamp((t-gap)*1.7);
    c.beginPath();c.arc(0,0,r*(1-(1-f)**3),0,tau);
    c.lineWidth=(1-f)*10+1;c.strokeStyle=gap?"#edffff":"#6be8e2";c.stroke();
  }
  for(let j=0;j<28;j++){
    const a=j*2.4, f=clamp(t*1.25-(j%4)*.065),dist=r*(.34+.66*f)*(1-.055*(j%5));
    const h=(65+(j%6)*14)*4*f*(1-f);
    c.beginPath();
    c.ellipse(Math.cos(a)*dist,Math.sin(a)*dist-h,2+j%3,3+6*(1-f),a*.4,0,tau);
    c.fillStyle=["#85eaff","#f4ffff","#ade566","#fff4ce"][j%4]!;c.fill();
  }
  c.restore();
}

export class DewView extends SlimeView {
  private born?:number;
  private stride=0;
  private previous?:{x:number;y:number};
  private cast?:{at:number;index:number;area:AreaShape};
  private reduced=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!atlas && typeof Image!=="undefined"){
      atlas=new Image();
      atlas.src=new URL("../../../../../previews/meadow-miniboss/prince-v2.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 108;}
  override barOffset(){return 128;}
  override shadowScale(){return 1.6;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=DEW_MOVES.findIndex(m=>"dew."+m.id===id);
    if(index>=0)this.cast={at,index,area};
  }
  override draw(c:Ctx,images:WorldImages,now:number){
    if(this.hidden)return;
    if(!atlas?.naturalWidth){super.draw(c,images,now);return;}
    this.born??=now;
    const age=now-this.born, stun=this.stunLook(now);
    const fall=this.deadAt===null?0:clamp((now-this.deadAt)/1.1);
    const dist=this.previous?Math.hypot(this.x-this.previous.x,this.y-this.previous.y):0;
    this.previous={x:this.x,y:this.y};
    let lift=0, lean=0, squash=.024*Math.sin(now*4), push=0;
    if(stun||this.mode==="stunned"||this.deadAt!==null){
      delete this.cast;
      squash=fall?.72*fall:.22+.03*Math.sin(now*17);
      if(fall)splash(c,this.x,this.y,88,fall);
      if(stun)paintBreak(c,this.x,this.y,108,stun,"back");
    }else if(this.cast){
      const {at,index,area}=this.cast,move=DEW_MOVES[index]!;
      const ms=(now-at)*1000,hit=ms-move.windupMs;
      const dash=index===2?DEW_COMBAT.dashMs:0;
      if(hit<0){
        const t=clamp(ms/move.windupMs);
        warning(c,area,t);
        squash=t*.18;
        if(index===1){
          const jump=clamp((t-.48)/.52);
          lift=52*Math.sin(Math.PI*jump);
          squash-=.31*Math.sin(Math.PI*jump);
        }else{
          lean=-.16*t;push=-12*t;
        }
      }else if(hit>dash+move.recoveryMs)delete this.cast;
      else if(index===2 && area.shape==="rect"){
        if(hit<dash){
          const t=hit/dash;
          lean=.23;squash=.13;lift=8*Math.sin(Math.PI*t);
          c.save();c.translate(toDemo(area.x),toDemo(area.y));c.rotate(area.angle);
          const x=toDemo(area.length)*t;
          for(let j=0;j<16;j++){
            const s=(j%2?1:-1)*(12+(j*13)%22);
            c.beginPath();c.moveTo(x,s);c.lineTo(Math.max(0,x-35-j*7),s*1.25);
            c.strokeStyle=j%3?"#69f7e996":"#eeffffdf";c.lineWidth=2+j%3;c.lineCap="round";c.stroke();
          }
          c.restore();
        }else splash(c,this.x,this.y,60,(hit-dash)/570);
      }else{
        const t=clamp(hit/420);
        squash=.22*Math.cos(t*8)*(1-t);
        if(area.shape==="circle")splash(c,toDemo(area.x),toDemo(area.y),toDemo(area.radius),hit/750);
        if(area.shape==="cone"){
          push=19*Math.sin(Math.PI*t);
          c.save();c.translate(this.x,this.y);c.globalAlpha*=1-t;
          c.beginPath();c.arc(0,0,toDemo(area.radius)*(.45+.55*t),area.angle-area.spread/2,area.angle+area.spread/2);
          c.strokeStyle="#fff7b7";c.lineWidth=6;c.lineCap="round";c.stroke();c.restore();
        }
      }
    }else if(this.moving && this.mode==="chase"){
      this.stride=(this.stride+Math.min(dist,12)/42)%1;
      lift=17*Math.sin(Math.PI*this.stride)**2;
      squash=.12*Math.cos(tau*this.stride);
      lean=.08*Math.sin(tau*this.stride);
    }else if(age<1){
      splash(c,this.x,this.y,75,age);
      lift=28*Math.sin(Math.PI*age);squash=.15*Math.cos(age*tau);
    }
    const sign=this.faceRight?1:-1;
    c.save();
    c.globalAlpha*=1-fall;
    c.translate(this.x,this.y);
    if(!this.reduced){
      c.translate(sign*push-Math.cos(this.knockAngle)*4*clamp(1-(now-this.hitAt)/.14),-lift);
      c.rotate(lean*sign);c.scale(1+squash,1-squash);
    }
    c.scale(-sign,1);
    if(now-this.hitAt<.07)c.filter="brightness(1.5)";
    // Approved panel C. Spring lag on the flower and leaf brim, anchored at the feet.
    const lag=this.reduced?0:Math.sin(now*5)*1.3+lean*16;
    for(let i=0;i<18;i++){
      const top=Math.round(i*562/18),bottom=Math.round((i+1)*562/18);
      c.drawImage(atlas,1451,116+top,670,bottom-top,-64+lag*(1-i/18)**3,-108+top*108/562,128,(bottom-top)*108/562+.22);
    }
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,108,stun,"front");
  }
}
