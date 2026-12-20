import type { HitEvent } from "@upclass/shared";
import { PULSE } from "@upclass/shared/data/archer.ts";

export type PulseStep = NonNullable<HitEvent["hunterPulse"]>;
type Context = CanvasRenderingContext2D;
type Hero = {id:string; x:number; y:number};

// Local feedback only. A new cast replaces the previous cue, never queues stale gains.
export class HunterPulseArt {
  private cue?: PulseStep & {at:number; lane:number};

  confirm(step:PulseStep, now:number) {
    this.cue = {...step,at:now,lane:0};
  }

  draw(c:Context, now:number, calm:boolean, hero:Hero, font:string, numbers:boolean, lane:number) {
    const step = this.cue;
    if (!step) return;
    const full = step.count === step.every;
    const t = Math.max(0,(now-step.at)/(full ? 1.22 : .78));
    if (step.casterId !== hero.id || t >= 1) {
      this.cue = undefined;
      return;
    }
    step.lane = Math.max(step.lane,lane);
    c.save();
    c.translate(hero.x,hero.y);
    c.globalAlpha *= Math.min(1,t*16,(1-t)*4);
    c.lineJoin = c.lineCap = "round";
    if (full) drawWings(c,t,calm);
    c.translate(0,step.lane + (calm ? 0 : 6*(1-t)**6));
    const text = full ? PULSE.name + (numbers ? step.mp ? "  MP +"+step.mp : "  MP เต็ม" : "") : "";
    c.font = "700 16px "+font;
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.lineWidth = 4;
    c.strokeStyle = "#0a2537";
    const left = full ? -c.measureText(text).width/2+17 : 0;
    if (full) {
      c.strokeText(text,left,0);
      c.fillStyle = "#fff0ac";
      c.fillText(PULSE.name,left,0);
      c.fillStyle = "#87fbff";
      c.fillText(text.slice(PULSE.name.length),left+c.measureText(PULSE.name).width,0);
    }
    // A short heartbeat and one notch per qualifying shot, readable without damage numbers.
    c.translate(full ? left-22 : -step.every*6-12,0);
    c.beginPath();
    c.moveTo(-12,0); c.lineTo(-5,0); c.lineTo(-1,-8); c.lineTo(3,6); c.lineTo(6,0); c.lineTo(12,0);
    c.lineWidth=5; c.stroke();
    c.lineWidth=2.2; c.strokeStyle="#71fff0"; c.stroke();
    if (!full) for(let i=0;i<step.every;i++) {
      const x=24+12*i;
      const h=i===step.count-1 && !calm ? 6+4*(1-t)**5 : 6;
      c.beginPath();
      c.moveTo(x,-h); c.lineTo(x+4,0); c.lineTo(x,h); c.lineTo(x-4,0); c.closePath();
      c.lineWidth=2; c.strokeStyle=i<step.count?"#0c353d":"#9bcbc7"; c.stroke();
      c.fillStyle=i<step.count ? i===step.every-2?"#ffda74":"#77fff1" : "#132938"; c.fill();
    }
    c.restore();
  }
}

// Two gold-edged fletchings lift from the feet, leaving the face and bow unobstructed.
function drawWings(c:Context,t:number,calm:boolean) {
  c.save();
  const lift = calm ? .75 : 1-(1-t)**5;
  c.globalAlpha *= Math.min(1, (1-t)*1.8);
  const r=calm?58:36+32*lift;
  const halo = c.createRadialGradient(0,0,0,0,0,r);
  halo.addColorStop(0,"#acfff786"); halo.addColorStop(.52,"#07e7ee65"); halo.addColorStop(1,"#10aaff00");
  c.save(); c.scale(1,.28); c.fillStyle=halo; c.fillRect(-r,-r,2*r,2*r); c.restore();
  for(const side of [-1,1]) {
    c.save(); c.scale(side,1);
    const fill = c.createLinearGradient(12,0,65,-52);
    fill.addColorStop(0,"#00bdc60a"); fill.addColorStop(.52,"#38fbefbf"); fill.addColorStop(1,"#ffffbd");
    c.fillStyle=fill;
    for(let i=0;i<3;i++) {
      const tipX=49+10*i+4*lift, tipY=-(68-i*19)*lift;
      c.beginPath();
      c.moveTo(6,5);
      c.quadraticCurveTo(36,3+i*3,tipX,tipY);
      c.quadraticCurveTo(tipX-1,15+i*2,6,5);
      c.fill();
      c.beginPath(); c.moveTo(tipX,tipY);
      c.quadraticCurveTo(tipX-2,tipY*.53,tipX-12,tipY*.33);
      c.lineWidth=1.8; c.strokeStyle=i===1?"#ffda7d":"#dafff3"; c.stroke();
    }
    if(!calm) for(let i=0;i<5;i++) {
      const rise=Math.min(1,t*1.4+.055*i);
      const x=34+i*9+Math.sin(6*rise+i)*7, y=-80*rise+(i%3)*9;
      const s=3*Math.sin(Math.PI*rise);
      c.beginPath(); c.moveTo(x,y-s*2); c.lineTo(x+s,y); c.lineTo(x,y+s*2); c.lineTo(x-s,y);
      c.fillStyle=i%2?"#ffdf85":"#aaffff"; c.fill();
    }
    c.restore();
  }
  c.restore();
}
