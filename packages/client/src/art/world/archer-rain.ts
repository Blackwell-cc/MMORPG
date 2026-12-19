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

// Soft light pools have transparent edges. They mark individual landings, never
// the perimeter of the damage area. Draw the heat behind actors and sparks above.
function heat(c:Ctx, x:number, y:number, w:number, h:number, hot:boolean) {
  c.save();
  c.translate(x,y);
  c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,hot ? "#fff9ad" : "#ff761cc4");
  g.addColorStop(.26,hot ? "#ffb119d9" : "#ff510ba9");
  g.addColorStop(.62,hot ? "#ff4b1263" : "#d72c1361");
  g.addColorStop(1,"#bc170800");
  c.fillStyle=g;
  c.fillRect(-1,-1,2,2);
  c.restore();
}

// A hooked tongue of fire with a shorter, pale core.
function flame(c:Ctx, height:number, curl:number) {
  c.save();
  c.scale(height,height);
  const g=c.createLinearGradient(0,0,0,-1);
  g.addColorStop(0,"#ff9505ed");
  g.addColorStop(.45,"#ff5b05ed");
  g.addColorStop(1,"#ff460512");
  c.fillStyle=g;
  c.beginPath(); c.moveTo(-.24,0);
  c.bezierCurveTo(-.43,-.21,-.13,-.34,-.26,-.61);
  c.quadraticCurveTo(-.09,-.54,-.08,-.40);
  c.bezierCurveTo(.13,-.68,curl-.16,-.79,curl,-1.17);
  c.bezierCurveTo(curl-.07,-.76,.38,-.44,.21,-.28);
  c.quadraticCurveTo(.35,-.37,.32,-.54);
  c.bezierCurveTo(.49,-.2,.28,.15,-.24,0); c.fill();
  c.fillStyle="#ffdc48";
  c.beginPath(); c.moveTo(-.17,0);
  c.bezierCurveTo(-.24,-.17,.04,-.22,curl*.32,-.63);
  c.bezierCurveTo(.14,-.36,.34,-.08,.09,0); c.fill();
  c.fillStyle="#fff9bb";
  c.beginPath(); c.moveTo(-.11,0); c.lineTo(.03,-.29); c.lineTo(.1,0); c.fill();
  c.restore();
}

const fallMs=300;
const afterglowMs=460;

export function drawRain(c:Ctx, shot:StormFlight, now:number, calm:boolean, ground:boolean) {
  const elapsed=(now-shot.start)*1000;
  const first=elapsed-shot.flightMs;
  const last=first-FIRE_RAIN.intervalMs*(FIRE_RAIN.waves-1);
  if(last>=afterglowMs) return false;
  if(elapsed<0) return true;
  c.save(); c.translate(shot.x,shot.y);
  if(ground){
    c.save();
    c.globalAlpha*=clamp(elapsed/180)*clamp(1-last/afterglowMs)*(calm ? .33:.56);
    heat(c,0,0,radius*1.07,radius,false);
    // Low, drifting pockets of heat follow the fall, not a circular reticle.
    for(let i=0;i<6;i++){
      const a=i*2.4, t=calm?0:elapsed*.004;
      const d=radius*(.4+.23*Math.sin(i*4.7+t*.32));
      heat(c,d*Math.cos(a),d*Math.sin(a),98+12*Math.sin(a+t),67,false);
    }
    c.restore();
  } else if(!calm && elapsed<230){
    const u=elapsed/230, dx=shot.bow.x-shot.x, dy=shot.bow.y-shot.y;
    c.save(); c.globalAlpha*=clamp((1-u)*5);
    arrow(c,dx*(1-u*.72),dy-345*u+75*u*u,Math.atan2(-345+150*u,-dx*.72),50+u*152,1.2);
    c.restore();
  }

  const side=shot.x<shot.bow.x ? -1:1;
  for(let wave=0;wave<FIRE_RAIN.waves;wave++){
    const phase=first-wave*FIRE_RAIN.intervalMs;
    if(phase< -fallMs || phase>=afterglowMs)continue;
    const finale=wave===FIRE_RAIN.waves-1;
    const impact=clamp(phase/afterglowMs);
    const count=calm?5:finale?15:11+wave*2;
    for(let i=0;i<count;i++){
      // Rotate and widen the pattern on each beat. All arrow tips touch down
      // at the time of the server hit, even when the frame rate drops.
      const angle=i*2.4+wave*.95;
      const d=radius*(.78+wave*.055)*Math.sqrt(i/(count-1));
      const x=d*Math.cos(angle), y=d*Math.sin(angle);
      const fall=clamp(1+phase/(fallMs-i%4*12));
      const size=(i===0?1.22:.84+.14*Math.sin(i*13))*(finale?1.16:1);
      c.save();
      c.translate(x,y);
      if(ground){
        c.globalAlpha*=fall*fall*(1-impact)*(calm ? .46:.9);
        heat(c,0,0,(28+impact*34)*size,(16+impact*25)*size,true);
        if(phase>=0 && !calm){
          const sway=Math.sin(angle+impact*6);
          const height=(48+12*sway)*size*(.58+.42*Math.sin(Math.PI*clamp(impact*2+.06)))*(1-impact*.65);
          heat(c,0,-height*.34,45*size,height*1.12,false);
          c.transform(1,0,-.14*sway,1,0,0);
          flame(c,height,.25*sway);
        }
      } else if(phase<0){
        const tilt=side*(.19+wave*.085);
        const height=(calm?52:320+i%3*25)*(1-fall*fall);
        c.globalAlpha*=clamp(fall*4);
        arrow(c,-height*tilt,-height,Math.atan2(1,tilt),calm?50:88+fall*58,size);
      } else {
        // Brief contact over the actors, followed by airborne embers.
        c.globalAlpha*=(1-impact)**1.5;
        if(impact<.42){
          const r=(calm?13:41*size)*(1-impact/.42);
          heat(c,0,0,r,r,true);
        }
        if(!calm){
          for(let j=0;j<3;j++){
            const theta=angle+j*TAU/3;
            const u=1-(1-impact)**2;
            c.save(); c.translate(Math.cos(theta)*u*46,-u*(34+j*21)+impact*impact*23);
            c.rotate(Math.cos(theta)*.7);
            c.fillStyle=j===0?"#fffacb":"#ffb931";
            c.beginPath(); c.moveTo(0,-7); c.lineTo(2.6,0); c.lineTo(0,5); c.lineTo(-2.6,0); c.fill();
            c.restore();
          }
        }
      }
      c.restore();
    }
  }
  c.restore();
  return true;
}
