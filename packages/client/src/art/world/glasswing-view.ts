import type { AreaShape } from "@upclass/shared";
import { WASP_MOVES, WASP_COMBAT, crossOther } from "@upclass/shared/data/glasswing.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type Ctx=CanvasRenderingContext2D;
type Lane=Extract<AreaShape,{shape:"rect"}>;
const tau=Math.PI*2, clamp=(v:number)=>Math.max(0,Math.min(1,v));
let sheet:HTMLImageElement|undefined;

// Approved B in the transparent lineup. The cuts follow the overlap under
// the leaf collar. Each wing pivots at its root, independently of the thorax.
const upper="M1018 245 L1042 193 L1103 100 L1222 4 H1280 L1228 187 L1136 240 L1074 265 L1084 251 L1034 269 L1035 244 Z";
const front="M1075 265 L1136 240 L1228 187 L1280 79 L1445 58 L1427 181 L1298 288 L1172 294 L1141 316 L1149 322 L1091 334 L1053 309 Z";
const lower="M1091 334 L1149 322 L1230 293 L1302 288 L1400 301 L1369 361 L1221 400 L1104 348 Z";
let parts:{wing:Path2D[];body:Path2D}|undefined;
function masks(){
  if(!parts){
    const wing=[upper,lower,front].map(s=>new Path2D(s));
    const body=new Path2D();
    body.rect(760,0,680,350);body.rect(760,350,510,344);
    for(const piece of wing)body.addPath(piece);
    parts={wing,body};
  }
  return parts;
}
function renderWasp(c:Ctx,phase:number,fold:number){
  const {body,wing}=masks();
  for(const [i,p] of wing.entries()){
    const px=[1029,1091,1055][i]!,py=[258,338,312][i]!;
    const stroke=Math.sin(phase-i*.62);
    c.save();c.translate(px,py);
    c.rotate((i===0?-.12:.04)+stroke*(.25+.06*i)+fold*.52);
    c.scale(1-.14*stroke**2,1-.31*stroke**2);
    c.translate(-px,-py);c.clip(p);
    c.drawImage(sheet!,0,0);
    c.restore();
  }
  c.save();c.clip(body,"evenodd");c.drawImage(sheet!,0,0);c.restore();
}

function lane(c:Ctx,line:Lane,p:number,rebound:boolean,cross:boolean){
  c.save();c.translate(toDemo(line.x),toDemo(line.y));c.rotate(line.angle);
  const l=toDemo(line.length),w=toDemo(line.width);
  c.lineCap=c.lineJoin="round";
  const ink=rebound?"#ffcf66":"#71fff0";
  c.shadowColor=ink;c.shadowBlur=9;
  c.beginPath();c.roundRect(0,-w/2,l,w,12);
  c.fillStyle=ink+"31";c.fill();c.strokeStyle=p>.82?"#fff3b6":"#ccfff8";c.lineWidth=2;c.stroke();
  c.clip();
  c.fillStyle=ink+"42";
  if(cross){
    c.fillRect(0,-w/2,l*p/2,w);c.fillRect(l*(1-p/2),-w/2,l*p/2,w);
  }else c.fillRect(0,-w/2,l*p,w);
  c.lineWidth=2.6;
  for(let x=16;x<l-6;x+=32){
    const sign=cross && x>l/2?-1:1;
    c.strokeStyle=(cross?Math.min(x,l-x)*2:x)<l*p?"#ffffdf":"#d9fff9b0";
    c.beginPath();c.moveTo(x,-7);c.lineTo(x+sign*8,0);c.lineTo(x,7);c.stroke();
  }
  c.restore();
}
function blade(c:Ctx,a:Lane,t:number){
  const l=toDemo(a.length),r=toDemo(a.width)/2;
  c.save();c.translate(toDemo(a.x),toDemo(a.y));c.rotate(a.angle);
  c.globalAlpha*=1-t*t;
  c.shadowColor="#53ffd9";c.shadowBlur=12;
  for(const sign of [-1,1]){
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l/2,sign*r*2*(1-t),l,0);
    c.quadraticCurveTo(l/2,sign*r*.65*(1-t),0,0);
    c.fillStyle="#93ffeab5";c.fill();c.lineWidth=2;c.strokeStyle="#eeffed";c.stroke();
  }
  c.restore();
}
function leaves(c:Ctx,x:number,y:number,t:number,r:number){
  c.save();c.translate(x,y);c.globalAlpha*=1-t;
  for(let j=0;j<21;j++){
    const a=j*2.4+t*.88, d=(.2+t*.8)*r*(1-.07*(j%4));
    c.beginPath();c.ellipse(d*Math.cos(a),.75*d*Math.sin(a)-50*t*(1-t),7,2.2,a+t*4,0,tau);
    c.fillStyle=["#ffdc75","#efffd7","#76ffe0"][j%3]!;c.fill();
  }
  c.restore();
}

export class GlasswingView extends SlimeView {
  private born?:number;
  private cast?:{at:number;index:number;area:AreaShape};
  private reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=new URL("../../../../../previews/hollowwood-mini/options.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 136;}
  override barOffset(){return 163;}
  override shadowScale(){return 1.34;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=WASP_MOVES.findIndex(m=>"glasswing."+m.id===id);
    if(index>=0)this.cast={at,index,area};
  }
  override draw(c:Ctx,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!sheet?.naturalWidth){super.draw(c,img,now);return;}
    this.born??=now;
    const age=now-this.born, stun=this.stunLook(now);
    const fall=this.deadAt===null?0:clamp((now-this.deadAt)/1.1);
    let lift=8+Math.sin(now*5)*4, pitch=this.moving?.18:Math.sin(now*3)*.035;
    let fold=0,push=0,phase=now*39,glow=0;
    if(this.deadAt!==null || stun || this.mode==="stunned"){
      delete this.cast;
      phase=0;fold=1;lift=-13-fall*19;pitch=-.22-fall*.8;
      if(fall)leaves(c,this.x,this.y-47,fall,112);
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
    }else if(this.cast){
      const {at,index,area}=this.cast,m=WASP_MOVES[index]!;
      const ms=(now-at)*1000,hit=ms-m.windupMs,t=clamp(ms/m.windupMs);
      const dash=index>=2?WASP_COMBAT.dashMs:0;
      if(hit<0){
        lift+=t*9;push=-10*t;glow=t;
        phase+=ms*.018;
        if(area.shape==="rect"){
          lane(c,area,t,index===3,index===1);
          if(index===1){
            lane(c,crossOther(area),t,false,true);
            fold=-.55*t;pitch=-.14*t;
          }else pitch=.38*t;
        }else if(area.shape==="cone"){
          c.save();c.translate(toDemo(area.x),toDemo(area.y));
          c.beginPath();c.moveTo(0,0);c.arc(0,0,toDemo(area.radius),area.angle-area.spread/2,area.angle+area.spread/2);
          c.closePath();c.lineJoin="round";c.fillStyle="#ffdd8044";c.fill();
          c.strokeStyle="#ffeeb5";c.lineWidth=2;c.stroke();c.restore();
        }
      }else if(hit>=dash+m.recoveryMs)delete this.cast;
      else if(index===1 && area.shape==="rect"){
        const u=clamp(hit/510);
        blade(c,area,u);blade(c,crossOther(area),u);
        leaves(c,toDemo(area.x+area.length/2*Math.cos(area.angle)),toDemo(area.y+area.length/2*Math.sin(area.angle)),u,117);
        fold=.62*(1-u);
      }else if(area.shape==="rect"){
        const f=clamp(hit/dash), fade=clamp((hit-dash)/360);
        pitch=.68*(1-fade);fold=.7*(1-fade);
        c.save();c.translate(toDemo(area.x),toDemo(area.y));c.rotate(area.angle);
        const end=toDemo(area.length)*f;
        c.globalAlpha*=1-fade;c.lineCap="round";
        for(let j=-4;j<=4;j++){
          c.beginPath();c.moveTo(Math.max(0,end-145+Math.abs(j)*17),j*7);
          c.quadraticCurveTo(end*.87,j*9,end,j*2);
          c.lineWidth=j===0?6:2;c.strokeStyle=j%2?"#82ffe4b0":"#fff7ccdc";c.stroke();
        }
        c.restore();
        if(f===1)leaves(c,this.x,this.y-18,fade,65);
      }else{
        const u=clamp(hit/360);
        push=22*Math.sin(Math.PI*u);pitch=.42*Math.sin(Math.PI*u);
      }
    }else if(age<.95){
      lift+=28*(1-age);leaves(c,this.x,this.y-48,age,97);
    }
    c.save();c.globalAlpha*=1-fall;
    const sign=this.faceRight?1:-1;
    c.translate(this.x,this.y-68);
    if(!this.reduced){
      c.translate(push*sign-5*Math.cos(this.knockAngle)*clamp(1-(now-this.hitAt)/.12),-lift);
      c.rotate(pitch*sign);
    }
    c.scale(-sign*.203,.203);c.translate(-1054,-361);
    if(glow>.4){c.shadowColor="#fff29d";c.shadowBlur=glow*10;}
    if(now-this.hitAt<.065)c.filter="brightness(1.55)";
    renderWasp(c,this.reduced?0:phase,fold);
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
