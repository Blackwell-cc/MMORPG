import type { AreaShape } from "@upclass/shared";
import { COBRA_MOVES, ROOTS, leafFan, rootBand } from "@upclass/shared/data/amber-cobra.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type C=CanvasRenderingContext2D;
const tau=Math.PI*2,clamp=(n:number)=>Math.max(0,Math.min(1,n));
let sheet:HTMLImageElement|undefined;

function maple(c:C,x:number,y:number,r:number,angle:number,fill:string){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
  c.fillStyle=fill;c.strokeStyle="#8d290d";c.lineWidth=.075;
  c.beginPath();c.moveTo(0,-1.35);
  for(const side of [1,-1]){
    const v=[[.28,-.5],[.78,-.84],[.64,-.12],[1,-.16],[.63,.52],[.18,.54],[0,.85]];
    for(const [a,b] of (side===1?v:v.reverse()))c.lineTo(side*a!,b!);
  }
  c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(0,.9);c.lineTo(0,-.86);
  c.strokeStyle="#fff6a2";c.stroke();c.restore();
}
function scatter(c:C,x:number,y:number,t:number){
  c.save();c.globalAlpha*=1-t;
  for(let i=0;i<17;i++){
    const a=i*2.4+t,d=(78+17*(i%6))*Math.sqrt(t);
    maple(c,x+d*Math.cos(a),y+.48*d*Math.sin(a)-220*t*(1-t),5+i%5,a+t*6,i%2?"#f46610":"#ffb420");
  }
  c.restore();
}
function sector(c:C,r:number,start:number,h:number){
  c.beginPath();c.arc(0,0,r,-h,h);
  if(start)c.arc(0,0,start,h,-h,true);
  else c.lineTo(0,0);
  c.closePath();
}
function ground(c:C,area:AreaShape,index:number,t:number,hit:number,low:boolean){
  if(area.shape!=="cone")return;
  c.save();c.translate(toDemo(area.x),toDemo(area.y));c.rotate(area.angle);
  c.lineJoin=c.lineCap="round";
  const h=area.spread/2,r=toDemo(area.radius);
  const ring=index===2,live=hit>=0;
  const part=ring?rootBand(hit):undefined;
  const outer=live&&part?toDemo(part.radius):r;
  const inner=ring?toDemo(live?part!.innerRadius:ROOTS.inner):0;
  const progress=live?clamp((hit-(ring?ROOTS.travelMs:0))/300):0;
  c.globalAlpha*=1-progress;
  c.shadowColor=ring?"#cbff61":"#ffac38";
  c.shadowBlur=low?0:9;
  for(const lane of index===1?leafFan(area):[area]){
    c.save();c.rotate(lane.angle-area.angle);
    sector(c,outer,inner,h);
    c.fillStyle=ring?(live?"#a3e34175":"#b4eb5d30"):(live?"#ffa01c85":"#ff8d483f");
    c.strokeStyle=ring?"#e3ff95":"#ffe5aa";c.lineWidth=2.3;
    c.fill();c.stroke();
    if(!live){
      const sweep=ring?r-(r-inner)*t:r*t;
      c.beginPath();c.arc(0,0,sweep,-h,h);
      c.lineWidth=3;c.strokeStyle="#fffad0";c.stroke();
    }
    c.shadowBlur=0;
    if(ring){
      // Keep the two tips separate. This is the same missing sector the server uses.
      const mid=live?(outer+inner)*.5:r-8;
      for(let k=0;k<2;k++){
        c.beginPath();
        for(let i=0;i<=100;i++){
          const a=-h+2*h*i/100,rr=mid+Math.cos(i*1.06+k*Math.PI)*6;
          c.lineTo(rr*Math.cos(a),rr*Math.sin(a));
        }
        c.lineWidth=live?13:6;c.strokeStyle=k?"#497123":"#76442b";c.stroke();
        c.lineWidth=live?4:2;c.strokeStyle=k?"#c4ef58":"#ffc064";c.stroke();
      }
      const n=Math.floor(mid/10);
      for(let i=0;i<n;i++){
        c.save();c.rotate(-h+2*h*(i+.5)/n);c.translate(mid,0);
        c.beginPath();c.moveTo(0,-7);c.quadraticCurveTo(-7,3,live?-32:-13,8);
        c.lineTo(0,7);c.closePath();c.fillStyle=live?"#fff395":"#d8ff87";c.fill();
        c.strokeStyle="#526828";c.lineWidth=1.6;c.stroke();c.restore();
      }
      if(!live)for(const side of [-1,1]){
        c.save();c.rotate(side*h);maple(c,mid,0,16,side*.7,"#ff6221");c.restore();
      }
    }else{
      sector(c,outer,inner,h);c.clip();
      const n=low?4:index===1?12:5;
      for(let i=0;i<n;i++){
        const a=Math.sin(i*7.5)*h*.78,dist=r*(.14+.84*((i*.618+(live?progress*.9:t*.42))%1));
        c.save();c.rotate(a);
        c.beginPath();c.moveTo(dist*.55,0);c.lineTo(dist,0);
        c.lineWidth=live?5:1.5;c.strokeStyle=live?"#fff4ac":"#ffe5a3ad";c.stroke();
        maple(c,dist,0,live?13:7,1.57+(low?0:t*2),i%2?"#ff5313":"#ffb928");c.restore();
      }
    }
    c.restore();
  }
  c.restore();
}
export class CobraView extends SlimeView {
  private cast?:{at:number;index:number;area:AreaShape};
  private last?:{x:number;y:number};
  private travel=0;
  private born?:number;
  private low=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=new URL("../../../../../previews/amber-mini/cobra-rig.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 249;}
  override barOffset(){return 282;}
  override shadowScale(){return 2.25;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=COBRA_MOVES.findIndex(m=>"cobra."+m.id===id);
    if(index>=0)this.cast={at,index,area};
  }
  override draw(c:C,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!sheet?.complete || !sheet.naturalWidth){super.draw(c,img,now);return;}
    const tex=sheet,sign=this.faceRight?1:-1;
    this.born??=now;
    const age=now-this.born,fall=this.deadAt===null?0:clamp((now-this.deadAt)/1.2);
    const stun=this.stunLook(now),down=!!stun || this.mode==="stunned" || this.deadAt!==null;
    const dx=this.last?this.x-this.last.x:0,dy=this.last?this.y-this.last.y:0;
    this.last={x:this.x,y:this.y};
    const d=Math.hypot(dx,dy),motion=this.low?0:1;
    if(this.moving && !down && d<50)this.travel+=d;
    const phase=this.travel/29,walk=this.moving && !down && d<50;
    let fan=0,root=0,snap=0,load=0;
    if(down){
      delete this.cast;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
      if(fall)scatter(c,this.x,this.y-95,clamp(fall*1.35));
    }else if(this.cast){
      const {at,index,area}=this.cast,def=COBRA_MOVES[index]!;
      const ms=(now-at)*1000,t=clamp(ms/def.windupMs),hit=ms-def.windupMs;
      const travel=def.id==="roots"?def.travelMs:0;
      if(hit>=def.recoveryMs+travel)delete this.cast;
      else{
        ground(c,area,index,t,hit,this.low);
        load=Math.sin(Math.PI/2*t)*(1-clamp((hit-travel)/def.recoveryMs));
        if(index===1)fan=load;
        if(index===2)root=load;
        snap=motion*(clamp((t-.88)/.12)*(1-clamp(hit/410)));
        if(hit>=0 && hit<440)scatter(c,this.x,this.y-115,hit/440);
      }
    }else if(age<.75)scatter(c,this.x,this.y-63,age/.75);
    const recoil=motion*(load-snap);
    const sway=motion*(walk?13*Math.sin(phase):5*Math.sin(now*2.4));
    const bounce=motion*(walk?4*Math.cos(phase*2):3*Math.sin(now*3.1));
    const sink=(down?42:0)+fall*104+snap*25+root*13-bounce-10*fan;
    const headX=sway+snap*40-recoil*12,headY=-184+sink;
    c.save();c.translate(this.x,this.y);c.scale(sign,1);c.globalAlpha*=1-fall*fall;
    if(fall){c.beginPath();c.rect(-200,-320,400,328);c.clip();}
    if(now-this.hitAt<.08)c.filter="brightness(1.48)";
    // Each coil shifts opposite the head as the snake transfers weight.
    c.save();c.translate(-sway*.45,-38);c.rotate(-.085*root+.02*sway/10);
    c.scale(1-.13*root+(walk?.045*Math.cos(phase):0),1+.15*root);
    c.drawImage(tex,530,603,724,525,-99,-101,219,151);c.restore();
    c.save();c.translate(headX,headY);c.rotate(sway*.006+fall*.55);
    const spread=1+fan*.29-.13*root-.16*snap-(down?.25:0);
    c.scale(spread,1+.12*fan);
    if(load){c.shadowBlur=load*19;c.shadowColor=root?"#caff5e":"#ff8a21";}
    c.drawImage(tex,10,0,678,529,-110,-76,220,159);
    c.restore();
    // Anchor the lower neck at the coils. The upper end tracks the head.
    const anchor=-sway*.25,span= -30-headY;
    c.save();c.translate(anchor,-30);c.rotate(Math.atan2(headX-anchor,span));
    c.drawImage(tex,125,531,324,716,-48,-Math.hypot(span,headX-anchor)-3,87,Math.hypot(span,headX-anchor)+8);
    c.restore();
    c.save();c.translate(headX+8,headY+2);c.rotate(.08+fall*.9-snap*.18);
    c.scale(1+.19*snap,1+.19*snap);
    c.drawImage(tex,716,14,468,485,-48,-49,96,99);
    if(load>0){
      c.globalCompositeOperation="lighter";c.globalAlpha*=load*.64;
      for(const x of [-20,20]){
        const g=c.createRadialGradient(x,4,0,x,4,10);g.addColorStop(0,"#eeff67");g.addColorStop(1,"#aaff0000");
        c.fillStyle=g;c.fillRect(x-10,-6,20,20);
      }
    }
    c.restore();c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
