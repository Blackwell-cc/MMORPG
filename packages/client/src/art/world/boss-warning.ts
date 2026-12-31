import type {AreaShape} from "@upclass/shared";
import {toDemo} from "./units.ts";
type Ctx=CanvasRenderingContext2D;
const tau=2*Math.PI;

// Draw from the exact locked server geometry, including the safe center and the second spore.
export function bossWarning(c:Ctx,a:AreaShape,charge:number){
  const u=Math.max(0,Math.min(1,charge));
  for(const p of a.shape==="circle"&&a.second?[a,a.second]:[a]){
    c.save();c.translate(toDemo(p.x),toDemo(p.y));
    c.lineJoin=c.lineCap="round";
    c.lineWidth=2.4;c.strokeStyle="#ffedaa";c.shadowColor="#ff8036";c.shadowBlur=7;
    c.beginPath();
    if(a.shape==="rect"){
      c.rotate(a.angle);
      const l=toDemo(a.length),w=toDemo(a.width);
      c.roundRect(0,-w/2,l,w,Math.min(12,l/3));
      const g=c.createLinearGradient(0,0,l,0);
      g.addColorStop(0,"#ffbf505a");g.addColorStop(u,"#ff993e70");
      g.addColorStop(Math.min(1,u+.06),"#ffd77929");g.addColorStop(1,"#ffbb541e");
      c.fillStyle=g;c.fill();c.stroke();
      c.clip();c.shadowBlur=0;
      c.beginPath();c.moveTo(l*u,-w/2);c.lineTo(l*u,w/2);c.stroke();
      for(let x=16;x<l;x+=35){
        c.strokeStyle=x<l*u?"#fff6bd":"#fff6bd77";
        c.beginPath();c.moveTo(x-9,-9);c.lineTo(x,0);c.lineTo(x-9,9);c.stroke();
      }
    }else{
      const r=toDemo(a.radius),inner=a.shape==="circle"?toDemo(a.innerRadius??0):0;
      if(a.shape==="cone"){
        c.rotate(a.angle);c.moveTo(0,0);c.arc(0,0,r,-a.spread/2,a.spread/2);c.closePath();
      }else{
        c.arc(0,0,r,0,tau);
        if(inner){c.moveTo(inner,0);c.arc(0,0,inner,0,tau,true);}
      }
      const g=c.createRadialGradient(0,0,inner,0,0,r);
      g.addColorStop(0,"#ffd37623");g.addColorStop(.84,"#ff933139");g.addColorStop(1,"#ffb65766");
      c.fillStyle=g;c.fill("evenodd");c.stroke();
      c.clip("evenodd");c.shadowBlur=0;
      c.strokeStyle="#fff4b4bd";c.lineWidth=3;
      c.beginPath();c.arc(0,0,inner+(r-inner)*u,0,tau);c.stroke();
      if(a.shape==="circle"&&!inner){
        for(let j=0;j<8;j++){
          c.rotate(tau/8);c.fillStyle="#fff7bbbc";c.beginPath();
          c.ellipse(0,-r+14,3,7,.42,0,tau);c.fill();
        }
      }
    }
    c.restore();
  }
}
