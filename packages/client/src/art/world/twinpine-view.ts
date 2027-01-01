import type {AreaShape} from "@upclass/shared";
import {PINE_MOVES} from "@upclass/shared/data/twinpine.ts";
import type {WorldImages} from "./assets.ts";
import {SlimeView} from "./slime.ts";
import {paintBreak} from "./monster-break.ts";
import {toDemo} from "./units.ts";

type C=CanvasRenderingContext2D;
const tau=2*Math.PI,unit=(n:number)=>Math.max(0,Math.min(1,n));
let atlas:HTMLImageElement|undefined;
let parts:Path2D[]|undefined;

// Trace only the approved first character. Cache cutouts once, animate around the
// roots where the two cones tuck behind the ruff and the feet join the hips.
const cuts=[
 "M0 0H355V276L337 274L317 262L305 210Q265 211 261 298L256 346L278 379L298 405L268 427L234 426L259 460L223 470L196 492H0Z",
 "M355 0H721V510L528 493L505 461L538 427L540 374L498 331L490 290L463 260L423 237L352 189Z",
 "M119 560L222 467L258 461L235 650L204 709H0V560Z",
 "M395 641L472 564L528 593L620 616V714H425Z",
];
function sprites(){
  if(parts)return parts;
  const paths=cuts.map(v=>new Path2D(v)),body=new Path2D();
  body.rect(0,0,721,716);
  for(const path of paths)body.addPath(path);
  parts=[...paths,body];
  return parts;
}
function disk(c:C,x:number,y:number,r:number,color:string){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function shower(c:C,x:number,y:number,t:number,r:number,n=19){
  if(t>=1)return;
  c.save();c.translate(x,y);c.globalAlpha*=1-t*t;c.lineCap="round";
  for(let j=0;j<n;j++){
    const a=j*2.4,l=(.35+(j%5)*.16)*r*Math.sqrt(t),dx=l*Math.cos(a),dy=l*Math.sin(a)*.7-45*t*(1-t);
    c.strokeStyle=["#fff4af","#ffac35","#ff6636"][j%3]!;
    c.lineWidth=2+(j%3);c.beginPath();c.moveTo(dx*.82,dy*.82);c.lineTo(dx,dy);c.stroke();
  }
  c.restore();
}
function mark(c:C,a:AreaShape,t:number,hit:number,second:boolean){
  if(a.shape==="rect")return;
  if(a.shape!=="circle" && a.shape!=="cone")return;
  const r=toDemo(a.radius),arc=a.shape==="circle"?tau:a.spread,round=a.shape==="circle";
  const from=round?-Math.PI/2:a.angle-arc/2;
  c.save();c.translate(toDemo(a.x),toDemo(a.y));c.lineCap="round";c.lineJoin="round";
  const gold=second?"#ffe48a":"#ff9958";
  if(hit<0){
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,"#ffb64015");g.addColorStop(.78,"#ff993730");g.addColorStop(1,"#ffab554f");
    c.beginPath();if(!round)c.moveTo(0,0);c.arc(0,0,r,from,from+arc);c.closePath();
    c.fillStyle=g;c.fill();c.shadowColor=gold;c.shadowBlur=8;
    c.strokeStyle=gold;c.lineWidth=2.8;c.stroke();
    c.strokeStyle="#fff6c3";c.lineWidth=3.6;c.beginPath();c.arc(0,0,r,from,from+arc*t);c.stroke();
    c.shadowBlur=0;c.lineWidth=1.8;c.strokeStyle="#fff3c984";
    c.beginPath();c.arc(0,0,r*(.18+.79*t),from,from+arc);c.stroke();
    if(round){
      c.rotate(t*tau*.33);
      for(let j=0;j<8;j++){
        c.rotate(tau/8);c.beginPath();c.moveTo(0,r-7);c.lineTo(-4,r-15);c.lineTo(4,r-15);c.closePath();
        c.fillStyle="#fff0ad";c.fill();
      }
    }
  }else{
    const u=unit(hit/390);c.globalAlpha*=1-u;
    c.shadowColor="#ff6520";c.shadowBlur=10;
    for(let j=0;j<4;j++){
      const reach=r*(.94-.13*j)*(.54+.46*Math.sin(Math.sqrt(u)*Math.PI/2));
      c.lineWidth=12-2*j;c.strokeStyle=["#ff5b2a","#fff7ae","#ffab29","#fff3a4"][j]!;
      const turn=second?-1:1,tip=unit(u*2+.34-j*.06);
      c.beginPath();c.arc(0,0,reach,from+(turn<0?arc:0),from+(turn<0?arc:0)+turn*arc*(round?1:tip),turn<0);c.stroke();
    }
    if(round){
      disk(c,0,0,r*(1-u)*.68,"#ffac487d");
      shower(c,0,0,u,r*1.3,26);
    }else for(let j=0;j<7;j++){
      const a=from+arc*(j+.5)/7;shower(c,Math.cos(a)*r*.7,Math.sin(a)*r*.7,u,35,5);
    }
  }
  c.restore();
}
function lob(c:C,x:number,y:number,a:AreaShape,t:number){
  const dx=toDemo(a.x)-x,dy=toDemo(a.y)-y;
  c.save();
  for(let i=8;i>=0;i--){
    const f=Math.max(0,t-i*.019);
    disk(c,x+dx*f,y+dy*f-360*f*(1-f),10-i,"#ffac4088");
  }
  c.translate(x+t*dx,y+t*dy-360*t*(1-t));c.rotate(t*7);
  c.shadowColor="#ff6921";c.shadowBlur=16;
  c.fillStyle="#ffbb32";c.beginPath();c.ellipse(0,0,14,20,0,0,tau);c.fill();
  c.shadowBlur=0;
  for(let j=0;j<4;j++)for(let i=-1;i<=1;i++){
    const px=i*(j===3?5:8),py=11-8*j-Math.abs(i)*2;
    disk(c,px,py,5.6,"#712615");disk(c,px,py-2,4.6,"#ed6924");disk(c,px-1,py-4,2.8,"#ffe27a");
  }
  c.restore();
}
export class TwinpineView extends SlimeView {
  private born?:number;
  private last?:[number,number];
  private stride=0;
  private cast?:{at:number;index:number;area:AreaShape};
  private reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!atlas && typeof Image!=="undefined"){
      atlas=new Image();
      atlas.src=new URL("../../../../../previews/forest-stairs-mini/options.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 232;}
  override barOffset(){return 248;}
  override shadowScale(){return 1.75;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=PINE_MOVES.findIndex(m=>"twinpine."+m.id===id);
    if(index>=0)this.cast={at,index,area};
  }
  override draw(c:C,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!atlas?.complete || !atlas.naturalWidth){super.draw(c,img,now);return;}
    this.born??=now;
    const age=now-this.born,fall=this.deadAt===null?0:unit((now-this.deadAt)/1.12),stun=this.stunLook(now);
    const down=!!stun || this.mode==="stunned" || this.deadAt!==null;
    if(this.last)this.stride+=Math.min(24,Math.hypot(this.x-this.last[0],this.y-this.last[1]))*tau/98;
    this.last=[this.x,this.y];
    const run=!down && this.moving && !this.reduced;
    const gait=run?Math.sin(this.stride):0,hop=run?Math.max(0,gait)*13:0;
    let lift=hop,lean=0,push=0,charge=0,lash=0,side=-1;
    if(down){
      delete this.cast;lean=-.12-fall*.8;lift=-12-fall*14;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
      if(fall)shower(c,this.x,this.y-68,unit(fall*1.35),148,36);
    }else if(this.cast){
      const {at,index,area}=this.cast,m=PINE_MOVES[index]!,ms=(now-at)*1000;
      const hit=ms-m.windupMs,t=unit(ms/m.windupMs),u=unit(hit/m.recoveryMs);
      side=index===2 || index===4?1:0;
      if(hit>=m.recoveryMs)delete this.cast;
      else{
        mark(c,area,t,hit,side===1);
        charge=hit<0?t:1-u;
        lash=Math.sin(Math.PI*Math.sqrt(u));
        lean=-charge*.08+lash*.21;push=lash*(index===0?28:12);
        lift+=-charge*7+lash*14;
        if(index>=3 && hit<0 && t>.25)lob(c,this.x+(side===0?-56:56)*(this.faceRight?1:-1),this.y-184,area,(t-.25)/.75);
      }
    }else if(age<.83){
      shower(c,this.x,this.y-40,age/.83,138,26);
      lift+=Math.sin(age/.83*Math.PI)*19;
    }
    const pieces=sprites(),sign=this.faceRight?1:-1;
    c.save();c.globalAlpha*=1-fall;
    c.translate(this.x,this.y);
    if(!this.reduced){
      c.translate(sign*push-6*Math.cos(this.knockAngle)*unit(1-(now-this.hitAt)/.115),-lift);
      c.rotate(sign*(lean+.032*gait));
    }
    c.scale(.337*sign,.337);c.translate(-350,-693);
    if(now-this.hitAt<.075)c.filter="brightness(1.65)";
    const part=(i:number,x:number,y:number,angle:number,dx=0,dy=0)=>{
      c.save();c.translate(x+dx,y+dy);
      if(!this.reduced)c.rotate(angle);
      c.translate(-x,-y);c.clip(pieces[i]!,i===4?"evenodd":"nonzero");
      c.drawImage(atlas!,0,0,721,716,0,0,721,716);c.restore();
    };
    for(let j=0;j<2;j++){
      const dir=j===0?-1:1,active=side===j;
      const angle=down?dir*.29:Math.sin(now*3.1+j*1.5)*.047+dir*(.06*gait+(active?charge*.22-lash*.78:0));
      c.save();
      if(active && charge>.1){c.shadowColor="#ff9324";c.shadowBlur=charge*18;}
      part(j,j?457:254,452,angle);
      c.restore();
    }
    // The leg roots are covered by the belly as the paws alternate.
    c.fillStyle="#822f1c";c.beginPath();c.ellipse(315,535,162,62,-.14,0,tau);c.fill();
    for(let i=0;i<2;i++){
      const dir=i===0?-1:1;
      part(i+2,i?451:197,583,dir*gait*.22,dir*gait*23,-Math.max(0,dir*gait)*30);
    }
    part(4,345,557,down?.08:Math.sin(now*3.4)*.012,0,down?13:5*Math.sin(now*3.4)+6*gait);
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
