import type { AreaShape } from "@upclass/shared";
import { LOTUS_MOVES, JETS, BLOOM, cheekLanes, lotusPetals } from "@upclass/shared/data/pollen-lotus.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type C=CanvasRenderingContext2D;
const tau=Math.PI*2,clamp=(n:number)=>Math.max(0,Math.min(1,n));
let sheet:HTMLImageElement|undefined;

function spray(c:C,x:number,y:number,t:number,low:boolean){
  c.save();c.globalAlpha*=1-t;
  for(let i=0;i<(low?7:26);i++){
    const a=i*2.4,d=(71+18*(i%6))*Math.sqrt(t);
    c.save();c.translate(x+Math.cos(a)*d,y+.52*Math.sin(a)*d-350*t*(1-t));
    c.rotate(a+4*t);c.beginPath();c.ellipse(0,0,3+i%3,6+i%6,0,0,tau);
    c.fillStyle=i%4?"#5de7fc":"#ffadc6";c.strokeStyle="#fffbe4";c.lineWidth=1.5;c.fill();c.stroke();c.restore();
  }
  c.restore();
}
function water(c:C,area:AreaShape,hit:number,low:boolean){
  c.save();c.lineCap=c.lineJoin="round";
  if(area.shape==="rect"){
    for(const [index,lane] of cheekLanes(area).entries()){
      const dt=hit-index*JETS.travelMs;
      if(dt>380)continue;
      const t=clamp((hit+JETS.windupMs)/(JETS.windupMs+index*JETS.travelMs));
      const live=dt>=0,u=clamp(dt/380),len=toDemo(lane.length),w=toDemo(lane.width);
      c.save();c.translate(toDemo(lane.x),toDemo(lane.y));c.rotate(lane.angle);
      c.globalAlpha*=(1-u*u)*(.68+.32*t);
      c.shadowBlur=low?0:10;c.shadowColor="#3feaff";
      c.beginPath();c.roundRect(0,-w/2,len,w,14);
      c.strokeStyle=index?"#ffe2bd":"#afffff";c.lineWidth=2.4;
      c.fillStyle=live?"#58eaff87":"#69ebff29";c.fill();c.stroke();
      c.shadowBlur=0;c.clip();
      const front=live?len:len*t;
      c.fillStyle=live?"#95faff7a":"#7fffee23";c.fillRect(0,-w/2,front,w);
      c.beginPath();c.moveTo(front,-w/2);c.lineTo(front,w/2);
      c.lineWidth=3;c.strokeStyle="#f5ffff";c.stroke();
      for(let j=0;j<(low?3:7);j++){
        const y=w*(j/(low?3:7)-.43),x=len*((j*.382+t*.54+u)%1);
        c.beginPath();
        for(let k=0;k<=22;k++){
          const p=k/22;
          c.lineTo(live?p*len:x-51+p*51,y+Math.sin(p*9+j-u*12)*6);
        }
        c.lineWidth=live?8:2;c.strokeStyle=j%2?"#ffffffc0":"#52f3ffdf";c.stroke();
        c.beginPath();c.arc(x,y,live?7:3,0,tau);c.fillStyle="#f4ffff";c.fill();
      }
      c.restore();
    }
  }else if(area.shape==="circle" && hit<550){
    const r=toDemo(area.radius),dt=clamp(hit/550),t=clamp(1+hit/BLOOM.windupMs);
    c.translate(toDemo(area.x),toDemo(area.y));c.globalAlpha*=1-dt*dt;
    c.shadowColor="#ff98cb";c.shadowBlur=low?0:8;
    // Single union path keeps overlapping petals from darkening the pool.
    const petals=lotusPetals(area);
    c.beginPath();c.arc(0,0,r,0,tau);
    for(const p of petals){
      c.save();c.rotate(p.angle);
      c.roundRect(0,-toDemo(p.width)/2,toDemo(p.length),toDemo(p.width),10);c.restore();
    }
    c.fillStyle=hit>=0?"#80eafa97":"#ffabcd42";c.fill();
    c.shadowBlur=0;
    for(const p of petals){
      const length=toDemo(p.length),w=toDemo(p.width);
      c.save();c.rotate(p.angle);c.beginPath();c.moveTo(r-2,-w/2);
      c.arcTo(length,-w/2,length,0,12);c.arcTo(length,w/2,r-2,w/2,12);c.lineTo(r-2,w/2);
      c.lineWidth=2.5;c.strokeStyle="#ffdfdc";c.stroke();
      const x=r+(length-r)*(hit>=0?Math.sqrt(dt):t);
      c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x-26,-26,x-49,0);c.quadraticCurveTo(x-26,26,x,0);
      c.fillStyle=hit>=0?"#f4ffff":"#ffd7df";c.fill();
      c.beginPath();c.moveTo(r,0);c.lineTo(x-10,0);c.strokeStyle=hit>=0?"#dcffff":"#ff99b7";c.lineWidth=hit>=0?9:2;c.stroke();c.restore();
    }
    for(const radius of [r,r*(hit>=0?dt:t)]){
      c.beginPath();c.arc(0,0,radius,0,tau);
      c.strokeStyle=hit>=0?"#d6ffff":"#fff4d5";c.lineWidth=hit>=0?6:2.5;c.stroke();
    }
    if(hit>=0)spray(c,0,0,dt,low);
  }else if(area.shape==="cone" && hit<240){
    c.translate(toDemo(area.x),toDemo(area.y));c.rotate(area.angle);
    c.globalAlpha*=1-clamp(hit/240);c.beginPath();c.moveTo(0,0);
    c.arc(0,0,toDemo(area.radius),-area.spread/2,area.spread/2);c.closePath();
    c.fillStyle=hit>=0?"#bdffff90":"#8ffaff38";c.fill();
    c.strokeStyle="#c7ffff";c.lineWidth=2;c.stroke();
  }
  c.restore();
}
export class LotusView extends SlimeView {
  private cast?:{at:number;index:number;area:AreaShape};
  private last?:{x:number;y:number};
  private travel=0;
  private born?:number;
  private low=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!sheet && typeof Image!=="undefined"){
      sheet=new Image();
      sheet.src=new URL("../../../../../previews/pollen-mini/lotus-rig.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 229;}
  private rise=0;
  override barOffset(){return 260+this.rise;}
  override lift(now:number){
    if(this.cast?.index!==2 || this.mode==="stunned" || this.deadAt!==null)return 0;
    const t=clamp(1+((now-this.cast.at)*1000-BLOOM.windupMs)/BLOOM.airMs);
    return 4*t*(1-t)*(this.low?24:72);
  }
  override shadowScale(){return 2.25;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=LOTUS_MOVES.findIndex(m=>"lotus."+m.id===id);
    if(index>=0)this.cast={at,index,area};
  }
  override draw(c:C,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!sheet?.complete || !sheet.naturalWidth){super.draw(c,img,now);return;}
    const tex=sheet,sign=this.faceRight?-1:1;
    this.born??=now;
    const age=now-this.born,fall=this.deadAt===null?0:clamp((now-this.deadAt)/1.2);
    const stun=this.stunLook(now),down=!!stun || this.mode==="stunned" || this.deadAt!==null;
    const dx=this.last?this.x-this.last.x:0,dy=this.last?this.y-this.last.y:0;
    this.last={x:this.x,y:this.y};
    const d=Math.hypot(dx,dy),walking=this.moving && !down && d<45 && !this.cast;
    if(walking)this.travel+=d;
    const phase=(this.travel%84)/84,hop=walking?Math.sin(Math.PI*phase):0;
    let charge=0,air=0,impact=0,thrust=0,near=0,far=0;
    if(down){
      delete this.cast;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
      if(fall)spray(c,this.x,this.y-90,clamp(fall*1.2),this.low);
    }else if(this.cast){
      const {at,index,area}=this.cast,def=LOTUS_MOVES[index]!;
      const ms=(now-at)*1000,hit=ms-def.windupMs;
      if(hit>def.recoveryMs+(def.id==="jets"?def.travelMs:0))delete this.cast;
      else{
        water(c,area,hit,this.low);
        if(def.id==="jets"){
          const puff=(t:number)=>clamp(1+t/900)*(1-clamp(t/170));
          const first=area.shape==="rect" && Math.cos(area.angle)>=0;
          far=puff(first?hit:hit-JETS.travelMs);near=puff(first?hit-JETS.travelMs:hit);
          thrust=clamp(1-Math.abs(hit)/180)+clamp(1-Math.abs(hit-JETS.travelMs)/180);
        }else if(def.id==="bloom"){
          const t=clamp(1+hit/BLOOM.airMs);
          charge=clamp(ms/950)*(1-clamp(t*5));
          air=4*t*(1-t);
          impact=hit<0?0:1-clamp(hit/360);
        }else thrust=clamp((hit+130)/130)*(1-clamp(hit/260));
      }
    }else if(age<.68)spray(c,this.x,this.y-45,age/.68,this.low);
    const motion=this.low?.34:1;
    const z=motion*hop*26+this.lift(now);
    this.rise=z+air*24;
    const tuck=charge*.19+impact*.28+(down?.24:0),stretch=hop*.09+air*.13;
    const breath=Math.sin(now*3.7)*motion;
    const y=-80+70*tuck-20*stretch+breath*2.4;
    c.save();c.translate(this.x,this.y-z+fall*88);c.scale(sign,1);c.globalAlpha*=1-fall*fall;
    if(fall){c.beginPath();c.rect(-210,-370,420,374);c.clip();}
    if(now-this.hitAt<.08)c.filter="brightness(1.45)";
    // Rear legs compress under the body, extend on takeoff, then fold for landing.
    for(const side of [-1,1]){
      c.save();c.translate(74*side,y+12);c.scale(side,1);
      c.rotate(-.38*(air+hop)*motion+.14*tuck);
      c.drawImage(tex,550,546,456,438,-47,-40,108,104+16*air-66*tuck);c.restore();
    }
    c.save();c.translate(6,y);c.scale(1+tuck*.3,1-tuck+stretch);
    c.drawImage(tex,9,60,503,413,-94,-78,188,144);c.restore();
    c.save();c.translate(8,y-79+54*tuck-10*stretch);c.rotate(.036*breath+.11*hop);
    c.scale(1+.16*charge+.14*impact,1-.2*charge+.12*air);
    if(charge){c.shadowColor="#ffb9e2";c.shadowBlur=18*charge;}
    c.drawImage(tex,1028,88,508,326,-77,-77,154,99);c.restore();
    for(const side of [-1,1]){
      c.save();c.translate(side*58,y+12);
      c.scale(side,1);c.rotate((hop*.38+air*.61)*motion-.18);
      c.drawImage(tex,44,560,434,414,-51,-23,95,94-65*tuck+15*air);c.restore();
    }
    // Each cheek expands independently. The far cheek sits behind the face.
    c.save();c.translate(-29-16*thrust,y-11+breath*1.6+6*thrust);c.rotate(-.07*air+.07*thrust+.33*fall);
    const sac=(x:number,size:number,power:number)=>{
      const w=size*(1+.61*power+.026*breath);
      c.save();if(power){c.shadowColor="#67ffff";c.shadowBlur=19*power;}
      c.drawImage(tex,1084,569,400,397,x-w/2,8-w/2,w,w);c.restore();
    };
    sac(-53,48,far);
    c.drawImage(tex,548,90,437,353,-59,-54,119,96);
    sac(53,61,near);
    c.restore();c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
