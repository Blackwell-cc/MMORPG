import { GUST_MOVE } from "@upclass/shared/data/assassin.ts";
import { UNIT } from "./units.ts";

type Ctx = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const reach = GUST_MOVE.beats[0]!.reach / UNIT;
const clamp = (t:number) => Math.min(1, Math.max(0,t));

export function gustRing(c:Ctx, x:number, y:number, ms:number, calm:boolean) {
  if (ms <= 0 || ms >= GUST_MOVE.durationMs) return;
  const charge = clamp(ms / 110);
  const size = calm ? 1 : 1 - .42*(1-charge)**2;
  c.save();
  c.translate(x,y);
  c.scale(size, size*.49);
  c.globalAlpha *= charge * clamp((GUST_MOVE.durationMs-ms)/215);
  const aura = c.createRadialGradient(0,0,0,0,0,66);
  aura.addColorStop(0,"#47ffca12");
  aura.addColorStop(.68,"#189aec60");
  aura.addColorStop(.8,"#4cffe674");
  aura.addColorStop(1,"#30fff000");
  c.fillStyle=aura;
  c.fillRect(-66,-66,132,132);
  if(!calm)c.rotate(ms*.0019);
  const stroke=(r:number, w:number, color:string, end=tau)=>{
    c.beginPath(); c.arc(0,0,r,0,end);
    c.lineWidth=w; c.strokeStyle=color; c.stroke();
  };
  stroke(53,4,"#008cac");
  stroke(53,1.65,"#edffff");
  stroke(40,1.4,"#9cffdb");
  for(let i=0;i<8;i++){
    c.rotate(tau/8);
    stroke(57,1.5,"#57ebff",.52);
    c.fillStyle=i%2?"#a8ffda":"#ffffff";
    c.beginPath(); c.moveTo(60,0); c.lineTo(48,3.8); c.lineTo(35,0); c.lineTo(48,-3.8); c.fill();
    // Three swept vanes, repeated in the gaps between the compass points.
    c.beginPath(); c.moveTo(42,8);
    c.quadraticCurveTo(45,14,34,26); c.quadraticCurveTo(41,13,42,8);
    c.fill();
    c.beginPath(); c.moveTo(34,-4); c.quadraticCurveTo(38,16,11,23);
    c.quadraticCurveTo(33,13,34,-4); c.fill();
  }
  c.restore();
}

// The two crescents sweep in opposite directions. Only the server awards hits.
export function gustFan(c:Ctx, ms:number, angle:number, calm:boolean) {
  for (const [i,beat] of GUST_MOVE.beats.entries()) {
    const t = (ms-beat.atMs+60)/292;
    if (t<=0 || t>=1) continue;
    const front = 1-(1-clamp(t*2.4))**2;
    const fade = clamp((1-t)*1.75);
    const radius = reach*(.56+.44*front+.08*t);
    const width = GUST_MOVE.spread;
    c.save();
    c.translate(0,-31);
    c.scale(1,.70);
    c.rotate(angle);
    c.scale(1,i===0?-1:1);
    c.globalAlpha *= fade * (calm?.68:1);
    const stripe=(offset:number,thickness:number,color:string)=>{
      c.beginPath();
      for (let j=0;j<=56;j++){
        const u=j<=28?j/28:(56-j)/28;
        const a=width*(front*u-.5);
        const r=radius+offset-(j>28?Math.sin(Math.PI*u)*thickness*front:0);
        c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
      }
      c.closePath(); c.fillStyle=color; c.fill();
    };
    stripe(4,36,"#00dfff3d");
    stripe(1,24,"#129edead");
    stripe(0,15,"#2bf4ee");
    stripe(0,8,"#afffd9");
    stripe(-1,3.5,"#ffffff");
    stripe(7,1.9,"#bffff4");
    stripe(-22,2.5,"#72fbff");
    if(!calm)for(let j=0;j<14;j++){
      const u=(j*.618)%1;
      if (u>front) continue;
      const a=width*(u-.5)+t*.27;
      const r=radius+(12+j%4*6)*t-9;
      c.save(); c.rotate(a); c.translate(r,0);
      c.fillStyle=j%2?"#c3ffdb":"#ffffff";
      c.beginPath();c.moveTo(0,-9*fade);c.lineTo(1.8,0);c.lineTo(0,6);c.lineTo(-1.8,0);c.fill();
      c.restore();
    }
    c.restore();
  }
}
