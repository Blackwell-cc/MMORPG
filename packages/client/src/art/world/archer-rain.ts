import { FIRE_RAIN } from "@upclass/shared/data/archer.ts";
import type { StormFlight } from "./archer-wind.ts";

type Ctx=CanvasRenderingContext2D;
const TAU=Math.PI*2;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const radius=FIRE_RAIN.radius;

// Local +x is the point of the arrow. All positions use the server's world scale.
function arrow(c:Ctx,x:number,y:number,a:number,length:number,k:number) {
  c.save(); c.translate(x,y); c.rotate(a); c.scale(k,k);
  const glow=c.createRadialGradient(-15,0,0,-15,0,28);
  glow.addColorStop(0,"#ffe284ec"); glow.addColorStop(.36,"#ff691598"); glow.addColorStop(1,"#ff220000");
  c.fillStyle=glow; c.fillRect(-43,-28,56,56);
  const trail=c.createLinearGradient(-length,0,0,0);
  trail.addColorStop(0,"#ff340000"); trail.addColorStop(.52,"#ff37199c"); trail.addColorStop(1,"#ffb61b");
  c.fillStyle=trail;
  c.beginPath(); c.moveTo(-length,0); c.lineTo(-10,-9); c.lineTo(0,0); c.lineTo(-10,9); c.fill();
  c.fillStyle="#ff9623";
  for(const side of [-1,1]){
    c.beginPath(); c.moveTo(-length*.39,0); c.lineTo(-length*.55,side*8);
    c.lineTo(-length*.71,side*9); c.lineTo(-length*.58,0); c.fill();
    c.fillStyle="#ffdc5a";
  }
  c.fillStyle="#c5290d";
  c.beginPath(); c.moveTo(6,0); c.lineTo(-22,-11); c.lineTo(-16,0); c.lineTo(-22,11); c.fill();
  c.fillStyle="#fff5a7";
  c.beginPath(); c.moveTo(2,0); c.lineTo(-18,-7); c.lineTo(-13,-2);
  c.lineTo(-length*.8,0); c.lineTo(-13,2); c.lineTo(-18,7); c.fill();
  c.restore();
}

function ring(c:Ctx, r:number, width:number, col:string) {
  c.beginPath(); c.arc(0,0,r,0,TAU);
  c.strokeStyle=col; c.lineWidth=width; c.stroke();
}

// Draw the reticle under monsters and the falling arrows in front.
// Two staggered fans share the same landing point and server beat times.
export function drawRain(c:Ctx, shot:StormFlight, now:number, calm:boolean, ground:boolean) {
  const elapsed=(now-shot.start)*1000;
  const first=elapsed-shot.flightMs;
  const last=first-FIRE_RAIN.intervalMs*(FIRE_RAIN.waves-1);
  if(last>290) return false;
  if(elapsed<0) return true;
  c.save(); c.translate(shot.x,shot.y);
  const alpha=clamp((290-last)/290);
  c.globalAlpha*=alpha;
  if(ground){
    c.save(); c.globalAlpha*=clamp(elapsed/110);
    const fill=c.createRadialGradient(0,0,0,0,0,radius);
    fill.addColorStop(0,"#ff461315"); fill.addColorStop(.78,"#f235141f"); fill.addColorStop(1,"#ff670a60");
    c.fillStyle=fill; c.beginPath(); c.arc(0,0,radius,0,TAU); c.fill();
    ring(c,radius,5,"#b1270c"); ring(c,radius,2,"#ffcf5f");
    c.rotate(calm?0:elapsed*.00085);
    c.setLineDash([33,14]); ring(c,radius-9,3,"#ffe187"); c.setLineDash([]);
    for(let i=0;i<8;i++){
      c.rotate(TAU/8); c.fillStyle="#ffc445";
      c.beginPath(); c.moveTo(radius-26,0); c.lineTo(radius-9,-6);
      c.lineTo(radius+1,0); c.lineTo(radius-9,6); c.fill();
    }
    c.restore();
  } else if(!calm && elapsed<230){
    // Launch from the bow grip into a rising arc before the two fans descend.
    const u=elapsed/230, dx=shot.bow.x-shot.x, dy=shot.bow.y-shot.y;
    c.save(); c.globalAlpha*=clamp((1-u)*5);
    arrow(c,dx*(1-u*.72),dy-345*u+75*u*u,Math.atan2(-345+150*u,-dx*.72),50+u*152,1.2);
    c.restore();
  }

  const side=shot.x<shot.bow.x ? -1:1;
  for(let wave=0;wave<FIRE_RAIN.waves;wave++){
    const phase=first-wave*FIRE_RAIN.intervalMs;
    if(phase< -260 || phase>290)continue;
    const fall=clamp(1+phase/260);
    const impact=clamp(phase/290);
    if(ground && phase>=0){
      c.save(); c.globalAlpha*=(1-impact)**2;
      ring(c,calm?radius*.8:radius*(1-(1-impact)**3),9,"#ff6816");
      ring(c,calm?radius*.8:radius*(1-(1-impact)**3),3,"#fff0a4");
      c.restore();
    }
    const count=calm?5:13;
    for(let i=0;i<count;i++){
      const angle=i*2.4+wave*.95;
      const d=radius*.85*Math.sqrt(i/(count-1));
      const x=d*Math.cos(angle), y=d*Math.sin(angle);
      c.save();
      if(ground){
        c.translate(x,y); c.scale(1,.52); c.globalAlpha*=fall*(1-impact);
        ring(c,9+impact*17,3,"#ffbb35");
      } else if(phase<0){
        const tilt=side*(.26+wave*.09);
        const height=(calm?52:295+i%3*25)*(1-fall*fall);
        c.globalAlpha*=clamp(fall*4);
        arrow(c,x-height*tilt,y-height,Math.atan2(1,tilt),calm?50:90+fall*55,i===0?1.2:.88);
      } else {
        c.translate(x,y); c.globalAlpha*=(1-impact)**1.5;
        const flare=calm?11:(i===0?38:23)*(1-impact);
        const glow=c.createRadialGradient(0,0,0,0,0,flare+1);
        glow.addColorStop(0,"#fffccc"); glow.addColorStop(.4,"#ffac1d"); glow.addColorStop(1,"#ff320000");
        c.fillStyle=glow; c.fillRect(-flare,-flare,2*flare,2*flare);
        if(!calm){
          c.fillStyle="#fff7b8";
          for(let j=0;j<3;j++){
            const theta=angle+j*TAU/3;
            c.save(); c.translate(Math.cos(theta)*impact*45,-impact*(36+j*18));
            c.rotate(theta); c.fillRect(-2,-7,4,14); c.restore();
          }
        }
      }
      c.restore();
    }
  }
  c.restore();
  return true;
}
