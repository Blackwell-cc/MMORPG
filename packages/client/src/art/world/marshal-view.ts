import type { AreaShape } from "@upclass/shared";
import { MARSHAL_MOVES, MILL_WAVE, waveBand } from "@upclass/shared/data/mill-marshal.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type C=CanvasRenderingContext2D;
const tau=Math.PI*2,clamp=(n:number)=>Math.max(0,Math.min(1,n));
let sheet:HTMLImageElement|undefined;

// Filtered air impact, through the normal combat mixer.
export function millGust(a:AudioContext,out:AudioNode,volume:number,wave:boolean){
  const duration=wave?.93:.31,t=a.currentTime;
  const sound=a.createBuffer(1,Math.ceil(a.sampleRate*duration),a.sampleRate);
  const data=sound.getChannelData(0);
  for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
  const src=a.createBufferSource(),filter=a.createBiquadFilter(),amp=a.createGain();
  src.buffer=sound;filter.type="bandpass";filter.Q.value=.85;
  filter.frequency.setValueAtTime(wave?300:1400,t);
  filter.frequency.exponentialRampToValueAtTime(wave?1200:210,t+duration);
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.26*volume,t+.025);
  amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(amp).connect(out);src.start(t);
}

function arc(c:C,r:number,start:number,end:number,color:string|CanvasGradient,w:number){
  c.beginPath();c.arc(0,0,r,start,end);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function chaff(c:C,x:number,y:number,r:number,t:number){
  c.save();c.globalAlpha*=1-t;
  for(let i=0;i<23;i++){
    const a=i*2.4+t*.7,d=r*(.37+.09*(i%7))*Math.sqrt(t);
    c.save();c.translate(x+Math.cos(a)*d,y+Math.sin(a)*.62*d-4*t*(1-t)*(17+9*(i%5)));
    c.rotate(a+t*5);c.fillStyle=i%3?"#ffd975":"#fff9ce";
    c.beginPath();c.ellipse(0,0,3+i%4,1.8,0,0,tau);c.fill();c.restore();
  }
  c.restore();
}
function ground(c:C,a:AreaShape,t:number,hit:number,low:boolean){
  c.save();c.translate(toDemo(a.x),toDemo(a.y));
  c.lineCap="round";c.lineJoin="round";c.shadowBlur=8;c.shadowColor="#5cffcf";
  if(a.shape==="circle"){
    const inner=toDemo(a.innerRadius??0),outer=toDemo(a.radius);
    if(hit<0){
      // The central disc is deliberately untouched: it is safe.
      arc(c,(inner+outer)/2,0,tau,"#51f1c124",outer-inner);
      for(const r of [inner,outer])arc(c,r,0,tau,"#83ffe6",2.4);
      arc(c,outer,-tau/4,t*tau-tau/4,"#fff2a5",4.5);
      for(let i=0;i<16;i++){
        c.rotate(tau/16);
        const r=inner+17+(outer-inner-35)*(low?.5:t);
        c.beginPath();c.moveTo(-7,r-6);c.lineTo(0,r);c.lineTo(7,r-6);
        c.strokeStyle="#fff9be";c.lineWidth=2.5;c.stroke();
      }
    }else{
      const band=waveBand(hit),r=toDemo(band.radius),lo=toDemo(band.innerRadius);
      c.globalAlpha*=1-clamp((hit-MILL_WAVE.travelMs)/190);
      const grad=c.createRadialGradient(0,0,lo,0,0,r);
      grad.addColorStop(0,"#b8ffe900");grad.addColorStop(.58,"#42edbb70");
      grad.addColorStop(.91,"#fffabece");grad.addColorStop(1,"#b9ffeb22");
      arc(c,(r+lo)/2,0,tau,grad,r-lo);
      arc(c,r,0,tau,"#dffff9",3);arc(c,lo,0,tau,"#6affd5",2);
      for(let i=0;i<16;i++){
        const a0=tau*i/16+(low?0:hit*.002);
        arc(c,r-10-8*(i%4),a0,a0+.26,i%2?"#fff4a6":"#edfffc",3+i%3);
      }
    }
  }else if(a.shape==="rect"){
    const length=toDemo(a.length),w=toDemo(a.width);
    c.rotate(a.angle);
    if(hit<0){
      const g=c.createLinearGradient(0,-w/2,0,w/2);
      g.addColorStop(0,"#aeffe51b");g.addColorStop(.5,"#6cebd762");g.addColorStop(1,"#aeffe51b");
      c.fillStyle=g;c.strokeStyle="#91ffe1";c.lineWidth=2.4;
      c.beginPath();c.roundRect(0,-w/2,length,w,14);c.fill();c.stroke();
      c.beginPath();c.moveTo(t*length,-w*.44);c.lineTo(t*length,w*.44);
      c.strokeStyle="#fff5bd";c.lineWidth=3;c.stroke();
      for(let i=1;i<6;i++){
        const x=length*i/6;
        c.beginPath();c.moveTo(x-14,-17);c.lineTo(x,0);c.lineTo(x-14,17);
        c.strokeStyle=i/6<t?"#ffe398":"#d4fff5";c.stroke();
      }
    }else{
      const u=clamp(hit/300);
      c.globalAlpha*=1-u;
      c.beginPath();c.roundRect(0,-w/2,length,w,12);c.clip();
      c.fillStyle="#39efb655";c.fill();
      for(let j=0;j<11;j++){
        const y=(j-5)*w/12;
        c.beginPath();c.moveTo(0,y);c.bezierCurveTo(length*.2,y-27,length*.68,y+28,length,y);
        c.strokeStyle=j%3?"#dbfff3":"#fff6ac";c.lineWidth=(1-u)*(j%3?4:9);c.stroke();
      }
      for(let j=0;j<5;j++){
        c.save();c.translate(length*((j+u)/5),0);c.scale(.29,1);
        arc(c,w*.43,0,tau,"#e7fff5",5);c.restore();
      }
    }
  }else if(a.shape==="cone"){
    c.rotate(a.angle);
    const r=toDemo(a.radius),h=a.spread/2;
    c.globalAlpha*=1-clamp(hit/300);
    c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-h,h);c.closePath();
    c.fillStyle="#ffa73839";c.fill();c.strokeStyle="#ffe38a";c.lineWidth=2;c.stroke();
    arc(c,r*(.28+.72*t),-h,h,"#fff8c3",hit<0?2:12);
  }
  c.restore();
}

export class MarshalView extends SlimeView {
  private cast?:{at:number;index:number;area:AreaShape};
  private last?:{x:number;y:number;at:number};
  private travel=0;
  private rotor=0;
  private born?:number;
  private low=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=new URL("../../../../../previews/windmill-mini/marshal-rig.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 239;}
  override barOffset(){return 265;}
  override shadowScale(){return 2.25;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=MARSHAL_MOVES.findIndex(m=>"marshal."+m.id===id);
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
    const dt=this.last?Math.min(.08,now-this.last.at):0;
    this.last={x:this.x,y:this.y,at:now};
    const d=Math.hypot(dx,dy),motion=this.low?0:1;
    let charge=0,strike=0,slam=0,lift=0,active=-1;
    if(down){
      delete this.cast;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
      if(fall)chaff(c,this.x,this.y-38,158,clamp(fall*1.4));
    }else if(this.cast){
      const {at,index,area}=this.cast,def=MARSHAL_MOVES[index]!;
      const ms=(now-at)*1000,t=clamp(ms/def.windupMs),hit=ms-def.windupMs;
      if(hit>=def.recoveryMs+(def.shape==="circle"?def.travelMs:0))delete this.cast;
      else{
        ground(c,area,t,hit,this.low);
        active=index;
        charge=hit<0?t:1-clamp(hit/520);
        const load=clamp(t*1.8)*(1-clamp((t-.89)/.11));
        if(def.shape==="circle"){
          lift=load*motion;slam=motion*Math.sin(Math.PI*Math.sqrt(clamp(hit/540)));
          if(hit>=0 && hit<460)chaff(c,this.x,this.y,154,hit/460);
        }else{
          strike=motion*(clamp((t-.89)/.11)*(1-clamp(hit/def.recoveryMs))-load*.39);
        }
      }
    }else if(age<.66)chaff(c,this.x,this.y,133,age/.66);

    const walk=this.moving && !down && !this.cast && d>0 && d<42;
    if(walk)this.travel+=d;
    this.rotor=(this.rotor+dt*(down?.13:1.1+charge*10)*motion)%tau;
    const phase=this.travel/96;
    const bob=motion*(walk?4*Math.cos(phase*tau*2):2*Math.sin(now*3.7));
    const shift=slam*17-lift*10+bob+(down?16:0)+fall*95;
    c.save();c.translate(this.x,this.y);c.scale(sign,1);c.globalAlpha*=1-fall*fall;
    if(fall){c.beginPath();c.rect(-210,-340,420,348);c.clip();}
    if(now-this.hitAt<.08)c.filter="brightness(1.48)";
    for(const dir of [-1,1]){
      const t=(phase+(dir<0?.5:0))%1;
      const plant=walk?motion*(t<.5?.25-t:t-.75)*96:0;
      const x=dir*47+(walk?sign*dx/d*plant:0);
      const y=(walk?dy/d*plant-25*motion*Math.max(0,-Math.sin(t*tau)):0)+fall*50;
      c.save();c.translate(x,y);c.rotate((x-dir*47)*.006);
      c.drawImage(tex,dir<0?816:1210,645,305,370,-42,-97+shift*.42,84,100-shift*.42);
      c.restore();
    }
    c.translate(0,shift);c.rotate(fall*.43+strike*.046);
    // The hub is the pivot, not the image centre. Blades rotate behind the roof.
    c.save();c.translate(0,-177);c.scale(1,.83);c.rotate(this.rotor);
    c.drawImage(tex,807,0,625,574,-96,-85,190,174);c.restore();
    c.drawImage(tex,166,0,530,583,-94,-216,166,182);
    for(const dir of [-1,1]){
      const working=(active===1?-1:1)===dir;
      const reach=working?strike:0;
      const sway=walk?motion*dir*10*Math.sin(phase*tau):0;
      const x=dir*(83+lift*11)-reach*dir*22+reach*36;
      const y=-101+slam*41-lift*73+reach*15+sway;
      c.save();c.translate(x,y);c.rotate(dir*(lift*.47-.08+fall*.85));
      const scale=(dir<0?.88:1)*(1+reach*.35+slam*.14);
      c.scale(scale,scale);
      if(active===3 || working && active>=0){
        c.shadowColor="#59ffda";c.shadowBlur=charge*26;
      }
      if(dir<0)c.drawImage(tex,30,644,350,335,-58,-55,116,111);
      else c.drawImage(tex,438,646,360,373,-57,-61,114,118);
      if(charge>0 && (working || active===3)){
        c.translate(dir<0?-22:12,dir<0?17:12);
        c.rotate(this.rotor*2);
        for(let i=0;i<4;i++){
          c.rotate(tau/4);arc(c,(dir<0?19:26)+charge*10,0,1.04,"#c3fff2",2+charge);
        }
      }
      c.restore();
    }
    c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
