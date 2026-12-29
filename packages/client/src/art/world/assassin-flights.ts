import type { MageBoltEvent } from "@upclass/shared";
import { POISON_POOL, WIND_BLADE } from "@upclass/shared/data/assassin.ts";
import { UNIT } from "./units.ts";

type Ctx = CanvasRenderingContext2D;
type Flight = NonNullable<MageBoltEvent["knifeFlight"]>;
type Shot = { start:number; x:number; y:number; target:string; f:Flight };
const tau = 2*Math.PI;
const clamp = (u:number) => Math.max(0,Math.min(1,u));

function drop(c:Ctx,x:number,y:number,r:number,core:string,rim:string) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,core);g.addColorStop(.62,rim);g.addColorStop(1,"#54de4800");
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}

// Keep the pool in world space. Overlapping islands soften the perimeter.
function pool(c:Ctx,age:number,calm:boolean){
  const r=POISON_POOL.radius, bloom=calm?1:1-(1-clamp(age/205))**3;
  c.save();
  c.globalAlpha*=clamp((POISON_POOL.durationMs-age)/360);
  c.scale(.36+.64*bloom,.36+.64*bloom);
  drop(c,0,0,r*1.14,"#0f3628ea","#087435b0");
  for(let i=0;i<13;i++){
    const a=i*2.4, d=r*(.4+.34*((i*7)%13)/12);
    const x=Math.sin(a)*d,y=Math.cos(a)*d;
    drop(c,x,y,(.34+.09*Math.sin(i))*r,"#5bc13d90","#85ff4628");
  }
  const t=calm ? .5 : age/1150;
  for(let i=0;i<(calm?6:19);i++){
    const a=i*2.4, d=r*Math.sqrt((i+.5)/21);
    const x=d*Math.cos(a), y=d*Math.sin(a), u=(t+i*.337)%1;
    c.save();
    c.globalAlpha*=Math.sin(Math.PI*u);
    c.fillStyle="#214d20";c.strokeStyle="#a3fb55";c.lineWidth=1.7;
    c.beginPath();c.ellipse(x,y,5+12*u,1+3*u,-.12,0,Math.PI);c.stroke();
    const b=1.5+4*Math.sin(Math.PI*u);
    c.beginPath();c.arc(x,y-23*u,b,0,tau);c.fill();c.stroke();
    c.fillStyle="#efff9d";c.beginPath();c.arc(x-b*.32,y-23*u-b*.4,b*.38,0,tau);c.fill();
    c.restore();
  }
  c.restore();
}

function bottle(c:Ctx,u:number){
  c.rotate(u*tau+.4);
  drop(c,0,0,22,"#dbff9eaf","#70ff4b55");
  c.lineWidth=2.2;c.strokeStyle="#162138";c.fillStyle="#b9fff4";
  c.beginPath();c.moveTo(-4,-12);c.lineTo(-4,-7);c.bezierCurveTo(-22,13,22,13,4,-7);
  c.lineTo(4,-12);c.closePath();c.fill();c.stroke();
  c.fillStyle="#5fd402";c.beginPath();c.moveTo(-7,-2);c.lineTo(7,0);c.bezierCurveTo(9,10,-11,8,-7,-2);c.fill();
  c.fillStyle="#fff";c.fillRect(-5,-4,2,5);c.fillStyle="#ac6131";c.fillRect(-4,-16,8,5);c.strokeRect(-4,-16,8,5);
}

function splash(c:Ctx,u:number,calm:boolean){
  c.globalAlpha*=1-u;
  drop(c,0,-10,65,"#e4ff7fdb","#60f96055");
  if(calm)return;
  for(let i=0;i<19;i++){
    const a=i*2.4, d=(38+12*(i%6))*u;
    c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d*.66-Math.sin(u*Math.PI)*(30+i%4*17));
    c.rotate(a+u*4);c.fillStyle=i%3?"#a4ff4b":"#e9fff4";
    c.beginPath();c.ellipse(0,0,7,2.5,0,0,tau);c.fill();c.restore();
  }
}

function edge(c:Ctx,u:number,index:number,calm:boolean){
  const w=WIND_BLADE.halfWidth;
  c.scale(1,index?-1:1);
  c.globalAlpha*=clamp((1-u)*6)*(calm?.7:1);
  for(const [thick,color] of [[46,"#00baf84f"],[29,"#068ddcbc"],[20,"#31ffef"],[12,"#acffd2"],[5,"#ffffff"]] as const){
    c.fillStyle=color;c.beginPath();c.moveTo(-34,-w);c.quadraticCurveTo(35,0,-34,w);
    c.quadraticCurveTo(35-thick,2,-34,-w);c.fill();
  }
  if(!calm)for(let i=0;i<12;i++){
    const d=(u*1.8+i*.618)%1,y=w*Math.sin(4.7*i+.22*i);
    c.fillStyle=i%2?"#85ffdf":"#eaffff";c.beginPath();
    c.moveTo(-17-60*d,y);c.lineTo(-6-61*d,y+2);c.lineTo(-33-75*d,y);c.fill();
  }
}

function blade(c:Ctx,calm:boolean){
  const tail=c.createLinearGradient(-78,0,4,0);
  tail.addColorStop(0,"#56ff3900");tail.addColorStop(1,"#c0ff65");
  c.fillStyle=tail;c.beginPath();c.moveTo(-78,0);c.lineTo(0,-7);c.lineTo(0,7);c.fill();
  drop(c,2,0,calm?13:26,"#cfff73d0","#54ff5150");
  c.strokeStyle="#163238";c.lineWidth=2;c.fillStyle="#eeffcc";
  c.beginPath();c.moveTo(-6,-6);c.lineTo(23,0);c.lineTo(-6,6);c.closePath();c.fill();c.stroke();
  c.fillStyle="#4aa46b";c.beginPath();c.moveTo(-6,0);c.lineTo(22,0);c.lineTo(-6,5);c.fill();
  c.fillStyle="#2d1b28";c.fillRect(-19,-3,14,6);c.fillStyle="#ffe487";c.fillRect(-9,-9,4,18);
}

export class KnifeFlights {
  private shots:Shot[]=[];
  clear(){this.shots.length=0;}
  launch(e:MageBoltEvent,start:number){
    this.shots.push({x:e.x,y:e.y,target:e.targetId,start,f:e.knifeFlight!});
  }
  paint(c:Ctx,now:number,ground:boolean,calm:boolean,targets:ReadonlyMap<string,{wx:number;wy:number;alive:boolean}>){
    for(let i=this.shots.length-1;i>=0;i--){
      const {f,x,y,start,target}=this.shots[i]!;
      const elapsed=(now-start)*1000, age=elapsed-f.flightMs;
      if(age>=(f.kind==="mist"?POISON_POOL.durationMs:0)){this.shots.splice(i,1);continue;}
      if(elapsed<0 || (ground && (f.kind!=="mist" || age<0)))continue;
      c.save();c.scale(1/UNIT,1/UNIT);
      const u=clamp(elapsed/f.flightMs);
      if(f.kind==="mist" && age>=0){
        c.translate(f.x,f.y);
        if(ground)pool(c,age,calm);
        else if(age<390)splash(c,age/390,calm);
      }else{
        const lock=f.kind==="maze" ? targets.get(target) : undefined;
        const dx=(lock?.alive?lock.wx:f.x)-x, dy=(lock?.alive?lock.wy:f.y)-y;
        const a=Math.atan2(dy,dx), side=dx<0?-1:1;
        if(f.kind==="gust"){
          const d=Math.min(Math.hypot(dx,dy),WIND_BLADE.close+WIND_BLADE.speed*elapsed/1000);
          c.translate(x+Math.cos(a)*d,y+Math.sin(a)*d-33);c.rotate(a);edge(c,u,f.index,calm);
        }else{
          const arc=Math.sin(u*Math.PI);
          const z=f.kind==="mist" ? (1-u)*62+arc*79 : 32+(1-u)*26+arc*(f.index%2?-12:18);
          const offset=side*Math.min(38,Math.abs(dx)*.46);
          c.translate(x+dx*u+offset*(1-u),y+dy*u-z);
          if(f.kind==="mist")bottle(c,calm?0:u);
          else {
            const tilt=32-58+(f.index%2?-12:18)*Math.PI*Math.cos(Math.PI*u);
            c.rotate(Math.atan2(dy-tilt,dx-offset));blade(c,calm);
          }
        }
      }
      c.restore();
    }
  }
}
