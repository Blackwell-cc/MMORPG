import type { HitEvent } from "@upclass/shared";
import { DEW } from "@upclass/shared/data/archer.ts";

export type DewGain = NonNullable<HitEvent["dew"]>;
type Ctx = CanvasRenderingContext2D;
type Actor = { id:string; x:number; y:number };
const lifetime=1.45;

function glow(c:Ctx, radius:number, tint:string) {
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,tint+"dc");
  g.addColorStop(.42,tint+"66");
  g.addColorStop(1,tint+"00");
  c.fillStyle=g;
  c.fillRect(-radius,-radius,radius*2,radius*2);
}

function emblem(c:Ctx,hp:boolean,size:number) {
  c.save();
  c.scale(size,size);
  const g=c.createLinearGradient(0,-10,0,10);
  g.addColorStop(0,"#ffffff");
  g.addColorStop(.38,hp?"#eaff86":"#acfffe");
  g.addColorStop(1,hp?"#44df67":"#3588ff");
  c.fillStyle=g;
  c.lineJoin="round";
  c.lineWidth=3;
  c.strokeStyle=hp?"#196236":"#164581";
  c.beginPath();
  if(hp){
    c.moveTo(-3,-9); c.lineTo(3,-9); c.lineTo(3,-3); c.lineTo(9,-3);
    c.lineTo(9,3); c.lineTo(3,3); c.lineTo(3,9); c.lineTo(-3,9);
    c.lineTo(-3,3); c.lineTo(-9,3); c.lineTo(-9,-3); c.lineTo(-3,-3);
  }else{
    c.moveTo(0,-11);
    c.bezierCurveTo(-3,-5,-8,-3,-8,2);
    c.bezierCurveTo(-8,12,8,12,8,2);
    c.bezierCurveTo(8,-3,3,-5,0,-11);
  }
  c.closePath(); c.stroke(); c.fill();
  c.fillStyle="#fff";
  c.beginPath(); c.ellipse(hp?-1:-3,hp?-5:0,1.3,2.4,.32,0,Math.PI*2); c.fill();
  c.restore();
}

function sprout(c:Ctx,t:number,calm:boolean) {
  c.save();
  const f=calm?1:1-(1-Math.min(1,t*4))**3;
  c.scale(.6+.4*f,.34);
  glow(c,86,"#38efac");
  c.restore();
  for(const side of [-1,1]){
    c.save(); c.scale(side,1);
    c.translate(12,1);
    for(let i=0;i<(calm?1:3);i++){
      c.save();
      c.rotate(.17-.42*i-.17*f);
      const length=(47-i*5)*(.36+.64*f);
      c.scale(length/42,f);
      const g=c.createLinearGradient(0,0,42,0);
      g.addColorStop(0,"#0e8e7299"); g.addColorStop(.72,"#8fff7c"); g.addColorStop(1,"#fffcb8");
      c.fillStyle=g;
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(19,-16,42,-6);
      c.quadraticCurveTo(21,7,0,0); c.fill();
      c.strokeStyle="#faffc9"; c.lineWidth=1.1;
      c.beginPath(); c.moveTo(3,0); c.quadraticCurveTo(18,-5,40,-6); c.stroke();
      c.restore();
    }
    c.restore();
  }
}

// Follow the caster during movement. Each resource has its own silhouette and
// rises only if the server actually restored it, even when the other is full.
function rise(c:Ctx,hp:boolean,t:number,calm:boolean) {
  const tint=hp?"#95ff48":"#4bcaff";
  c.save();
  if(hp) c.scale(-1,1);
  const u=calm ? .54 : 1-(1-t)**2;
  const x=32+29*Math.sin(u*2.48), y=-11-100*u;
  if(!calm){
    const g=c.createLinearGradient(0,-3,0,y);
    g.addColorStop(0,tint+"00"); g.addColorStop(.65,tint+"af"); g.addColorStop(1,"#ffffff");
    c.fillStyle=g;
    c.beginPath(); c.moveTo(20,0);
    c.quadraticCurveTo(x+17,y*.28,x,y);
    c.quadraticCurveTo(x+5,y*.38,20,0); c.fill();
    for(let i=0;i<5;i++){
      const p=(t*1.2+i*.2)%1;
      const r=(i%2?6:3)*Math.sin(Math.PI*p);
      c.save();
      c.translate(41+21*Math.sin(Math.PI*p)+(i%2?10:-9),-3-107*p);
      glow(c,r*3,tint);
      c.fillStyle="#fff";
      c.beginPath(); c.moveTo(0,-r*1.5); c.lineTo(r*.5,0); c.lineTo(0,r*1.5); c.lineTo(-r*.5,0); c.fill();
      c.restore();
    }
  }
  c.translate(x,y);
  glow(c,26,tint);
  emblem(c,hp,calm?1:1.1+.2*Math.sin(t*Math.PI));
  c.restore();
}

export class DewArt {
  private readonly pulses=new Map<string,DewGain & {at:number; belowBars?:boolean}>();

  restore(gain:DewGain, now:number) {
    this.pulses.set(gain.casterId,{...gain,at:now});
  }

  draw(c:Ctx,now:number,calm:boolean,actors:ReadonlyMap<string,Actor & {life:{kind:string};disconnected?:boolean}>,ground:boolean) {
    for(const [id,gain] of this.pulses){
      const actor=actors.get(id);
      const t=Math.max(0,(now-gain.at)/lifetime);
      if(!actor || actor.disconnected || actor.life.kind!=="alive" || t>=1){
        this.pulses.delete(id);
        continue;
      }
      c.save();
      c.translate(actor.x,actor.y);
      c.globalAlpha*=Math.min(1,t*12,(1-t)*2.9);
      if(ground) sprout(c,t,calm);
      else {
        if(gain.hp) rise(c,true,t,calm);
        if(gain.mp) rise(c,false,t,calm);
      }
      c.restore();
    }
  }

  caption(c:Ctx,now:number,calm:boolean,local:Actor,font:string,numbers:boolean, crowded:boolean) {
    const gain=this.pulses.get(local.id);
    if(!gain) return;
    const t=Math.max(0,(now-gain.at)/lifetime);
    if(t>=1) return;
    c.save();
    // Keep the first clear lane for the pulse, even if a chasing mob moves away.
    gain.belowBars ||= crowded;
    c.translate(local.x,local.y+(gain.belowBars?88:24)+(calm?0:8*(1-t)**4));
    c.globalAlpha*=Math.min(1,t*16,(1-t)*5);
    c.font="700 16px "+font;
    c.textBaseline="middle"; c.textAlign="center"; c.lineJoin="round";
    c.strokeStyle="#0d2731"; c.lineWidth=4.5;
    c.fillStyle="#ffffce";
    c.strokeText(DEW.name,0,0); c.fillText(DEW.name,0,0);
    if(numbers){
      c.textAlign="left";
      const hp=gain.hp?"HP +"+gain.hp:"HP เต็ม";
      const mp=gain.mp?"MP +"+gain.mp:"MP เต็ม";
      const w=c.measureText(hp).width;
      const left=-(w+12+c.measureText(mp).width)/2;
      c.strokeText(hp,left,22); c.strokeText(mp,left+w+12,22);
      c.fillStyle=gain.hp?"#afff6c":"#c2e8c0"; c.fillText(hp,left,22);
      c.fillStyle=gain.mp?"#7beaff":"#bddbe5"; c.fillText(mp,left+w+12,22);
    }
    c.restore();
    return (gain.belowBars ? 88 : 24) + (numbers ? 52 : 30);
  }
}
