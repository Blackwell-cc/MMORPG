import type { AreaShape } from "@upclass/shared";
import { BELL_MOVES, bellLanes } from "@upclass/shared/data/bell-bison.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { paintBreak } from "./monster-break.ts";
import { toDemo } from "./units.ts";

type C=CanvasRenderingContext2D;
const tau=2*Math.PI, sat=(t:number)=>Math.max(0,Math.min(1,t));
let atlas:HTMLImageElement|undefined;

// Short, inharmonic bronze impact routed through the existing combat bus.
export function ringBell(audio:AudioContext,out:AudioNode,volume:number){
  const t=audio.currentTime;
  for(const [i,hz] of [472,1187,1951,2698].entries()){
    const tone=audio.createOscillator(),g=audio.createGain(),end=t+.82-i*.14;
    tone.frequency.value=hz;
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(.065*volume/(1+i),t+.006);
    g.gain.exponentialRampToValueAtTime(.00001,end);
    tone.connect(g).connect(out);tone.start(t);tone.stop(end);
  }
}
function shards(c:C,x:number,y:number,t:number,r:number){
  c.save();c.globalAlpha*=1-t*t;
  for(let j=0;j<20;j++){
    const a=j*2.4,d=r*(.42+.55*(j%5)/4)*Math.sqrt(t);
    c.save();c.translate(x+d*Math.cos(a),y+d*Math.sin(a)*.52-4*t*(1-t)*(22+12*(j%5)));
    c.rotate(a+t*6);
    const k=2+j%6;
    c.fillStyle=j%3?"#b54727":"#fba845";c.fillRect(-k,-k,k*2,k*1.6);
    c.fillStyle="#ffe693";c.fillRect(-k,-k,k*2,1.7);c.restore();
  }
  c.restore();
}
function warn(c:C,a:AreaShape,t:number,hit:number,heavy:boolean){
  if(a.shape!=="cone" && a.shape!=="rect")return;
  const x=toDemo(a.x),y=toDemo(a.y);
  c.save();c.translate(x,y);c.lineJoin="round";c.lineCap="round";
  const u=sat(hit/(heavy?480:330));
  if(hit>=0)c.globalAlpha*=1-u;
  if(a.shape==="cone"){
    c.rotate(a.angle);
    const r=toDemo(a.radius),h=a.spread/2;
    const grad=c.createRadialGradient(0,0,0,0,0,r);
    grad.addColorStop(0,"#ffcc620d");grad.addColorStop(.76,"#ff9d4149");grad.addColorStop(1,"#ffdf6d1a");
    c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-h,h);c.closePath();c.fillStyle=grad;c.fill();
    c.shadowBlur=10;c.shadowColor="#ff7b36";c.lineWidth=2;c.strokeStyle="#ffbd6d";c.stroke();
    c.beginPath();c.arc(0,0,r,-h,-h+2*h*t);c.lineWidth=3.6;c.strokeStyle="#fff8be";c.stroke();
    if(hit<0){
      c.beginPath();c.arc(0,0,r*(.26+.74*t),-h,h);c.lineWidth=1.8;c.strokeStyle="#fcffcebb";c.stroke();
    }else{
      for(let j=0;j<3;j++){
        c.beginPath();c.arc(0,0,r*(.93-.105*j),-h+u*h,h);
        c.strokeStyle=["#ff7426","#ffe36c","#fffbe6"][j]!;
        c.lineWidth=(heavy?19:10)*(1-u)/(1+.7*j);c.stroke();
      }
    }
  }else{
    const len=toDemo(a.length),w=toDemo(a.width);
    // All three rects share a single path, so overlap does not darken the origin.
    const outline=new Path2D();
    for(const l of bellLanes(a)){
      const strip=new Path2D();strip.roundRect(0,-w/2,len,w,8);
      outline.addPath(strip,new DOMMatrix().rotate(l.angle*180/Math.PI));
    }
    c.fillStyle="#ffb75938";c.fill(outline);
    for(const l of bellLanes(a)){
      c.save();c.rotate(l.angle);c.shadowBlur=8;c.shadowColor="#ff853b";
      c.beginPath();c.roundRect(0,-w/2,len,w,8);c.strokeStyle="#ffc777";c.lineWidth=2;c.stroke();
      c.beginPath();c.moveTo(0,0);
      for(let i=1;i<=24;i++)c.lineTo(i*len/24,Math.sin(i*17)*w*.10);
      c.lineWidth=5;c.strokeStyle="#87351f99";c.stroke();c.lineWidth=2;c.strokeStyle="#ffdf6a";c.stroke();
      if(hit<0){
        c.beginPath();c.moveTo(len*t,-w*.47);c.lineTo(len*t,w*.47);
        c.lineWidth=4;c.strokeStyle="#fffac1";c.stroke();
      }else{
        for(let j=0;j<11;j++){
          const dx=(j+.65)*len/11,dy=Math.sin(j*17)*w*.2;
          const h=(22+9*(j%4))*Math.sin(Math.PI*Math.sqrt(sat(u*1.35+.06-j*.014)));
          if(h<=0)continue;
          c.save();c.translate(dx,dy);c.rotate(-l.angle);
          // Layered sandstone with a lit fracture and a short, grounded shadow.
          c.shadowBlur=0;
          c.beginPath();c.ellipse(0,3,23,6,0,0,tau);c.fillStyle="#5623189c";c.fill();
          c.scale(j%2?-1:1,1);
          c.beginPath();c.moveTo(-19,2);c.lineTo(-16,-h*.65);c.lineTo(-6,-h);
          c.lineTo(10,-h*.93);c.lineTo(14,-h*.52);c.lineTo(19,2);c.lineTo(-3,5);c.closePath();
          c.fillStyle="#85351f";c.fill();c.lineWidth=2.2;c.strokeStyle="#56221d";c.stroke();
          c.beginPath();c.moveTo(-16,-h*.65);c.lineTo(2,-h*.72);c.lineTo(-3,4);c.lineTo(-18,2);
          c.fillStyle="#d46337";c.fill();
          c.beginPath();c.moveTo(-16,-h*.65);c.lineTo(-6,-h);c.lineTo(10,-h*.93);c.lineTo(2,-h*.72);
          c.fillStyle="#ffb862";c.fill();
          c.beginPath();c.moveTo(-18,-h*.27);c.lineTo(-9,-h*.42);c.lineTo(-5,-h*.35);
          c.lineTo(0,-h*.52);c.lineTo(13,-h*.57);c.strokeStyle="#ffdf77";c.lineWidth=2;c.stroke();
          for(let k=0;k<4;k++){
            c.fillStyle=k%2?"#ffdf82":"#e97938";
            c.fillRect((k%2?1:-1)*(14+k*3),-h*(.45+.22*k),4,3);
          }
          c.restore();
        }
      }
      c.restore();
    }
  }
  c.restore();
  if(hit>=0 && heavy)shards(c,x,y,u,150);
}

export class BellView extends SlimeView {
  private cast?:{at:number;index:number;area:AreaShape};
  private born?:number;
  private last?:[number,number];
  private distance=0;
  private reduced=typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(id:string,type:string){
    super(id,type);
    if(!atlas && typeof Image!=="undefined"){
      atlas=new Image();
      atlas.src=new URL("../../../../../previews/caravan-mini/bell-rig.png",import.meta.url).href;
    }
  }
  override bodyHeight(){return 232;}
  override barOffset(){return 258;}
  override shadowScale(){return 2.45;}
  windup(at:number,id:string|undefined,area:AreaShape){
    const index=BELL_MOVES.findIndex(m=>"bell."+m.id===id);
    if(index>=0)this.cast={at,index,area};
  }
  override draw(c:C,img:WorldImages,now:number){
    if(this.hidden)return;
    if(!atlas?.complete || !atlas.naturalWidth){super.draw(c,img,now);return;}
    const tex=atlas;
    this.born??=now;
    const age=now-this.born,fall=this.deadAt===null?0:sat((now-this.deadAt)/1.2);
    const stun=this.stunLook(now),down=!!stun||this.mode==="stunned"||this.deadAt!==null;
    let lift=0,bow=0,turn=0,slam=0;
    if(down){
      delete this.cast;
      if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"back");
      if(fall)shards(c,this.x,this.y-18,sat(fall*1.7),168);
    }else if(this.cast){
      const {at,index,area}=this.cast,move=BELL_MOVES[index]!;
      const elapsed=(now-at)*1000,t=sat(elapsed/move.windupMs),hit=elapsed-move.windupMs;
      if(hit>=move.recoveryMs)delete this.cast;
      else{
        warn(c,area,t,hit,index!==0);
        const u=sat(hit/move.recoveryMs);
        const weight=sat(t*1.65)*(1-sat((t-.89)/.11));
        slam=Math.sin(Math.PI*Math.sqrt(u))*(1-u);
        if(index===2)lift=weight;
        else if(index===1)turn=weight-1.45*slam;
        else bow=weight-1.2*slam;
      }
    }else if(age<.72)shards(c,this.x,this.y,age/.72,138);

    const sign=this.faceRight?1:-1,dx=this.last?this.x-this.last[0]:0,dy=this.last?this.y-this.last[1]:0;
    const step=Math.hypot(dx,dy);
    this.last=[this.x,this.y];
    const walking=this.moving && !down && !this.cast && step>0 && step<48;
    if(walking)this.distance+=step;
    const stride=96,phase=this.distance/stride;
    const motion=this.reduced?0:1;
    lift*=motion;turn*=motion;bow*=motion;slam*=motion;
    const breath=motion*(walking?4*Math.cos(phase*2*tau):2*Math.sin(now*3.4));
    const sink=breath+slam*13+(down?16:0)+fall*77;
    c.save();c.translate(this.x,this.y);c.scale(sign,1);c.globalAlpha*=1-fall*fall;
    if(fall){c.beginPath();c.rect(-210,-330,420,339);c.clip();}
    if(now-this.hitAt<.08)c.filter="brightness(1.48)";
    // Atlas parts use local pivots; forelegs lift in unison during the stomp.
    function leg(i:number,baseX:number,baseY:number,front:boolean){
      const f=(phase+([0,.5,.5,0][i]??0))%1;
      const swing=f>.5?Math.sin((f-.5)*tau):0;
      const plant=walking?motion*(f<=.5?.25-f:f-.75)*stride:0;
      const footX=baseX+(walking?sign*dx/step*plant:0)+(front?lift*15:0);
      const footY=baseY+(walking?dy/step*plant-swing*25*motion:0)-(front?lift*57:0)+fall*55;
      const topX=baseX+10,topY=baseY-99+sink-(front?lift*29:0);
      const len=Math.hypot(footX-topX,footY-topY);
      c.save();c.translate(topX,topY);c.rotate(Math.atan2(topX-footX,footY-topY));
      c.drawImage(tex,[27,275,525,776][i]!,598,[240,239,238,235][i]!,400,-35,-22,74,len+25);c.restore();
    }
    leg(1,-55,-12,false);leg(3,94,-12,true);
    c.save();c.translate(-92,-116+sink);c.rotate(.21+motion*.29*Math.sin(now*4));
    c.drawImage(tex,1315,610,205,384,-50,-7,53,99);c.restore();
    leg(0,-98,0,false);leg(2,26,0,true);
    c.save();c.translate(0,-126+sink-24*lift);c.rotate(-.26*lift+.1*fall+.035*turn);
    c.drawImage(tex,723,0,710,588,-132,-108,249,202);
    c.save();c.translate(57-24*turn-8*bow,4+10*bow+11*Math.abs(turn)+(down?18:0));
    c.rotate(.21*turn+.16*bow+(down?.22:0)-.08*lift);
    c.drawImage(tex,35,6,636,570,-91,-84,197,172);c.restore();
    c.translate(35,50);c.rotate(motion*(.09*Math.sin(now*4)+.5*turn+.48*lift-.6*slam));
    c.drawImage(tex,1050,660,220,254,-23,-6,46,53);
    c.restore();c.restore();
    if(stun)paintBreak(c,this.x,this.y,this.bodyHeight(),stun,"front");
  }
}
