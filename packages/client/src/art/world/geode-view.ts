import type { AreaShape } from "@upclass/shared";
import { GEODE_MOVES, RIDGES, ridgeRows } from "@upclass/shared/data/crystal-geode.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type C=CanvasRenderingContext2D;
const tau=Math.PI*2,clamp=(n:number)=>Math.max(0,Math.min(1,n));
let sheet:HTMLImageElement|undefined;

// Cut facets stay readable at field zoom without particle textures.
function shard(c:C,x:number,y:number,size:number,angle:number,ice:boolean){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  c.beginPath();c.moveTo(0,-1.6);c.lineTo(.47,-.35);c.lineTo(.32,.8);
  c.lineTo(-.28,.75);c.lineTo(-.5,-.32);c.closePath();
  c.fillStyle=ice?"#24bbe7":"#9854fa";c.fill();
  c.strokeStyle=ice?"#bcffff":"#f8d5ff";c.lineWidth=.085;c.stroke();
  c.beginPath();c.moveTo(0,-1.57);c.lineTo(.12,-.25);c.lineTo(-.47,-.31);
  c.fillStyle="#ffffffdc";c.fill();
  c.beginPath();c.moveTo(.12,-.25);c.lineTo(.45,-.34);c.lineTo(.29,.77);c.lineTo(-.26,.7);
  c.fillStyle=ice?"#3858bc":"#491e9f";c.fill();c.restore();
}
function burst(c:C,x:number,y:number,t:number,low:boolean){
  c.save();c.globalAlpha*=1-t;
  for(let i=0;i<(low?5:18);i++){
    const a=i*2.4,d=(55+17*(i%6))*Math.sqrt(t);
    shard(c,x+d*Math.cos(a),y+.47*d*Math.sin(a)-310*t*(1-t),5+i%6,a+t*4,i%3===0);
  }
  c.restore();
}
function ground(c:C,area:AreaShape,index:number,t:number,hit:number,low:boolean){
  c.save();c.translate(toDemo(area.x),toDemo(area.y));
  c.lineJoin=c.lineCap="round";
  if(area.shape==="rect"){
    // A front edge advances separately in each row. The clear strip is never lit.
    for(const [i,row] of ridgeRows(area).entries()){
      const dt=hit-i*RIDGES.stepMs;
      if(dt>=410)continue;
      const length=toDemo(row.length),w=toDemo(row.width);
      const progress=clamp(dt/410),f=clamp((hit+RIDGES.windupMs)/(RIDGES.windupMs+i*RIDGES.stepMs));
      c.save();c.translate(toDemo(row.x-area.x),toDemo(row.y-area.y));c.rotate(row.angle);
      c.globalAlpha*=(1-progress*progress)*(.48+.52*f);
      c.shadowColor="#68faff";c.shadowBlur=low?0:10;
      c.beginPath();c.roundRect(0,-w/2,length,w,11);
      c.fillStyle=dt<0?"#5be7ff2f":"#acfbff99";c.strokeStyle="#a0faff";c.lineWidth=2;
      c.fill();c.stroke();c.shadowBlur=0;
      c.beginPath();c.moveTo(length*f,-w/2+9);c.lineTo(length*f,w/2-9);
      c.strokeStyle="#edffff";c.lineWidth=3;c.stroke();
      for(let k=0;k<3;k++){
        c.beginPath();
        for(let j=0;j<=12;j++){
          const x=length*(.2+.3*k)+Math.sin(j*4+k)*9;
          c.lineTo(x,w*(j/12-.5));
        }
        c.strokeStyle=dt<0?"#9cfaffae":"#4032a3";c.lineWidth=dt<0?1.4:5;c.stroke();
      }
      for(let j=0;j<(low?6:12);j++){
        const x=length*(.19+.31*(j%3)),y=w*((j+.5)/(low?6:12)-.5);
        const h=dt<0?5+3*f:(14+j%5*3)*clamp(dt/65+.22);
        c.save();c.translate(x,y);c.rotate(-row.angle);
        shard(c,0,-h*.6,h,Math.sin(j*5)*.43,j%3!==0);c.restore();
      }
      c.restore();
    }
  }else if(area.shape==="cone" && hit<400){
    const h=area.spread/2,r=toDemo(area.radius),p=clamp(hit/400);
    const heavy=index===1;
    c.rotate(area.angle);c.globalAlpha*=1-p;
    c.shadowColor=heavy?"#e395ff":"#ff9f25";c.shadowBlur=low?0:12;
    c.beginPath();c.arc(0,0,r,-h,h);c.lineTo(0,0);c.closePath();
    c.fillStyle=heavy?(hit<0?"#bc77ff38":"#df9fff88"):"#ffb34542";
    c.strokeStyle=heavy?"#f1c2ff":"#ffe9a3";c.lineWidth=2.5;c.fill();c.stroke();
    c.beginPath();c.arc(0,0,r*(hit<0?t:.42+.57*Math.sqrt(p)),-h,h);
    c.strokeStyle="#fff4ff";c.lineWidth=hit<0?3:12*(1-p);c.stroke();c.shadowBlur=0;
    if(heavy)for(let i=0;i<(low?5:13);i++){
      const a=h*Math.sin(i*2.4)*.88;
      c.save();c.rotate(a);
      const d=r*(hit<0?.95-.49*((t*1.6+i*.61)%1):.4+.48*Math.sqrt(p));
      c.beginPath();c.moveTo(d*.7,0);c.lineTo(d,0);
      c.strokeStyle="#fce4ffa8";c.lineWidth=hit<0?1.5:6;c.stroke();
      shard(c,d,0,hit<0?6:14,1.57,i%4===0);c.restore();
    }
  }
  c.restore();
}
export class GeodeView extends SlimeView {
  private cast?:{at:number;index:number;area:AreaShape};
  private last?:{x:number;y:number};
  private travel=0;
  private born?:number;
  private low=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=new URL("../../../../../previews/crystal-mini/geode-rig.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 215;}
  override barOffset(){return 260;}
  override shadowScale(){return 2.25;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=GEODE_MOVES.findIndex(m=>"geode."+m.id===id);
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
    const d=Math.hypot(dx,dy),walk=this.moving && !down && d<50;
    if(walk)this.travel+=d;
    const phase=this.travel/16,amplitude=this.low?.32:1;
    let lift=0,slam=0,pinch=0,brace=0,pulse=0;
    if(down){
      delete this.cast;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
      if(fall)burst(c,this.x,this.y-90,clamp(fall*1.32),this.low);
    }else if(this.cast){
      const {at,index,area}=this.cast,def=GEODE_MOVES[index]!;
      const ms=(now-at)*1000,t=clamp(ms/def.windupMs),hit=ms-def.windupMs;
      const travel=def.id==="ridges"?def.travelMs:0;
      if(hit>=def.recoveryMs+travel)delete this.cast;
      else{
        ground(c,area,index,t,hit,this.low);
        const load=Math.sin(Math.PI/2*t)*(1-clamp((hit-travel)/def.recoveryMs));
        if(index===1){
          lift=load*(1-clamp((hit+185)/185)**2);
          slam=clamp((hit+165)/165)**2*(1-clamp(hit/490));
          if(hit>=0 && hit<445)burst(c,this.x+sign*22,this.y-34,hit/445,this.low);
        }else if(index===2){
          brace=load;
          if(hit>=0)pulse=1-clamp((hit-Math.min(2,Math.floor(hit/RIDGES.stepMs))*RIDGES.stepMs)/320);
        }else pinch=clamp((hit+125)/125)*(1-clamp(hit/280));
      }
    }else if(age<.8)burst(c,this.x,this.y-62,age/.8,this.low);
    const sway=amplitude*(walk?6*Math.sin(phase):2*Math.sin(now*2.4));
    const drop=(down?22:0)+fall*85+slam*14+brace*9-12*pulse-8*lift;
    const bodyY=-88+drop+amplitude*(walk?4*Math.cos(phase*2):3*Math.sin(now*3.1));
    c.save();c.translate(this.x,this.y);c.scale(sign,1);c.globalAlpha*=1-fall*fall;
    if(fall){c.beginPath();c.rect(-210,-330,420,335);c.clip();}
    if(now-this.hitAt<.08)c.filter="brightness(1.42)";
    // Six articulated legs. Tripods alternate, planted feet counter the body's travel.
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const cycle=phase+(i+(side===1?1:0))*Math.PI;
      const step=walk?Math.cos(cycle)*amplitude:0;
      const rise=walk?Math.max(0,Math.sin(cycle))*14*amplitude:0;
      const hipX=sway+side*(46-4*i),hipY=bodyY+15+i*7;
      const footX=side*(127-i*30+brace*9)+sign*step*dx/Math.max(.1,d)*16;
      const footY=-40+i*23-rise+step*dy/Math.max(.1,d)*12+fall*80;
      c.save();c.translate(hipX,hipY);c.scale(side,1);
      c.rotate(Math.atan2(footY-hipY,side*(footX-hipX))-1.038);
      const length=Math.hypot(footX-hipX,footY-hipY);
      c.drawImage(tex,713,675,472,550,-length*.145,-length*.145,length*.89,length*1.037);c.restore();
    }
    c.save();c.translate(sway,bodyY);c.rotate(.075*lift-.08*slam+sway*.003);
    if(brace){c.shadowBlur=brace*18;c.shadowColor="#77f9ff";}
    c.drawImage(tex,10,50,640,508,-90,-80,180,143);c.restore();
    // Elbows bridge the socket and the rotating base of each pincer.
    for(const big of [true,false]){
      const ax=sway+(big?-56:53),ay=bodyY+20;
      const x=big?-113+slam*47+brace*9:102+pinch*29;
      const y=bodyY+(big?8-lift*39+slam*25:6-19*pinch-17*slam)+sway*(big?1:-1);
      c.save();c.translate(ax,ay);c.rotate(Math.atan2(y-ay,x-ax));
      c.beginPath();c.ellipse(Math.hypot(y-ay,x-ax)*.5,0,Math.hypot(y-ay,x-ax)*.5+12,17,0,0,tau);c.clip();
      c.drawImage(tex,725,685,220,194,-16,-23,Math.hypot(y-ay,x-ax)+32,46);
      c.restore();c.save();c.translate(x,y);
      if(big){
        c.rotate(-.32-.74*lift+1.78*slam+.16*brace+.013*sway+.43*fall);
        if(lift){c.shadowBlur=19*lift;c.shadowColor="#e49aff";}
        c.drawImage(tex,657,20,563,583,-22,-121,139,144);
      }else{
        c.rotate(-.52-1.49*pinch+.19*brace-.018*sway);
        c.drawImage(tex,35,694,565,491,-78,-14,92,80);
      }
      c.restore();
    }
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
