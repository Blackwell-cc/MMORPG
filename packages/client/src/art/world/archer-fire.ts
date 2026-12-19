// Fire is drawn in world pixels. Damage, affected actors and expiry come from the room.
import { SHAFT } from "@upclass/shared/data/archer.ts";

type Ctx = CanvasRenderingContext2D;
type Point = {x:number; y:number};
export type FireContact = Point & {casterId:string;remaining:number};
const TAU = Math.PI*2;

function halo(c:Ctx, r:number, hot:string) {
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,hot); g.addColorStop(.47,"#ff511c66"); g.addColorStop(1,"#ff290000");
  c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2);
}

function flame(c:Ctx, x:number,y:number,k:number,a:number) {
  c.save(); c.translate(x,y); c.rotate(a); c.scale(k,k);
  c.beginPath(); c.moveTo(0,12);
  c.bezierCurveTo(-16,9,-11,-4,-6,-8); c.quadraticCurveTo(-6,-2,-4,0);
  c.quadraticCurveTo(1,-7,-2,-18); c.quadraticCurveTo(9,-12,7,-2);
  c.lineTo(10,-6); c.quadraticCurveTo(14,9,0,12);
  c.lineWidth=3; c.strokeStyle="#83170a"; c.stroke();
  c.fillStyle="#ff5213"; c.fill();
  c.beginPath(); c.moveTo(0,10); c.quadraticCurveTo(-9,7,1,-7);
  c.quadraticCurveTo(9,7,0,10); c.fillStyle="#fff490"; c.fill();
  c.restore();
}

export function fireDraw(c:Ctx, u:number, calm:boolean) {
  const k=Math.max(0,Math.min(1,u));
  c.save(); c.globalAlpha*=k; c.translate(SHAFT*.86,0);
  halo(c,12+27*k,"#fff598");
  c.strokeStyle="#ffec85"; c.lineWidth=2.5;
  c.beginPath(); c.moveTo(-SHAFT*.65,0); c.lineTo(7,0); c.stroke();
  if (!calm) for (let i=0;i<6;i++) {
    const a=i*TAU/6+u*2, r=32*(1-k)+5;
    c.fillStyle="#ff8a1a"; c.fillRect(Math.cos(a)*r, Math.sin(a)*r,4,4);
  }
  c.restore();
}

export function fireFlight(c:Ctx, distance:number, age:number, calm:boolean) {
  const length=Math.min(calm ? 108 : 192, distance+SHAFT);
  halo(c,39,"#fffcae");
  const glow=c.createLinearGradient(-length,0,0,0);
  glow.addColorStop(0,"#ca160000"); glow.addColorStop(.6,"#ff4117da"); glow.addColorStop(1,"#ffba1f");
  for(const side of [-1,1]) {
    const wave=calm ? 0 : Math.sin(age*46+side)*5;
    c.save(); c.scale(1,side);
    c.beginPath(); c.moveTo(9,0); c.quadraticCurveTo(-20,32,-length*.75,16+wave);
    c.lineTo(-length*.48,11); c.lineTo(-length,2+wave); c.lineTo(0,-5);
    c.fillStyle=glow; c.fill();
    c.beginPath(); c.moveTo(10,0); c.lineTo(-24,14); c.lineTo(-15,6);
    c.quadraticCurveTo(-length*.6,10+wave,-length*.89,0);
    c.fillStyle="#ffce38"; c.fill();
    c.restore();
  }
  c.fillStyle="#ffffcc"; c.beginPath(); c.moveTo(11,0); c.lineTo(-19,-7);
  c.lineTo(-14,-2); c.lineTo(-length*.85,0); c.lineTo(-14,2); c.lineTo(-19,7); c.fill();
  if (!calm) for(let i=0;i<12;i++) {
    const u=(age*2.8+i*.37)%1;
    c.fillStyle=i%2 ? "#fff687" : "#ff7420";
    c.fillRect(-length*u,Math.sin(i*18+age*6)*(12+u*14),7-4*u,3);
  }
}

type Spark = Point & {at:number; from?:Point};
export class FireArt {
  private sparks:Spark[]=[];
  private marks=new Map<string,{id:string; end:number}>();
  get active() { return this.sparks.length>0 || this.marks.size>0; }

  impact(id:string, point:Point, fire:FireContact, now:number, secondary:boolean) {
    const key=fire.casterId+"/"+id;
    this.sparks.push({...point,at:now,from:secondary ? {x:fire.x,y:fire.y-32} : undefined});
    if (fire.remaining>0) this.marks.set(key,{id,end:now+fire.remaining/1000});
    else this.marks.delete(key);
  }

  draw(c:Ctx,now:number,calm:boolean,position:(id:string)=>Point|undefined) {
    this.sparks=this.sparks.filter(s=>now-s.at<.38);
    for (const s of this.sparks) {
      const u=Math.max(0,(now-s.at)/.38);
      c.save(); c.translate(s.x,s.y);
      c.globalAlpha*=1-u;
      if (s.from && u<.72) {
        const dx=s.from.x-s.x,dy=s.from.y-s.y;
        c.lineCap="round"; c.beginPath(); c.moveTo(dx,dy);
        c.quadraticCurveTo(dx*.5,dy*.5-(calm?0:33),0,0);
        for (const [w,col] of [[14,"#f83e0aa8"],[6,"#ff881b"],[2,"#fff78b"]] as const) {
          c.lineWidth=w; c.strokeStyle=col; c.stroke();
        }
      }
      const r=(s.from ? 53 : 96)*(1-(1-u)**3);
      halo(c,r+29,"#ffdf60e6");
      c.save(); c.scale(1,.64);
      c.beginPath(); c.arc(0,0,r,0,TAU);
      c.lineWidth=7; c.strokeStyle="#fc370abb"; c.stroke();
      c.lineWidth=2.7; c.strokeStyle="#fff3aa"; c.stroke(); c.restore();
      if (!calm) for(let i=0;i<10;i++) {
        const a=i*TAU/10+u*.32, k=i%2 ? .75:1;
        c.save(); c.translate(Math.cos(a)*r*k,Math.sin(a)*r*k*.7-u*26); c.rotate(a);
        c.fillStyle=i%2 ? "#fff49c":"#ff6b16";
        c.beginPath(); c.moveTo(18*(1-u),0); c.lineTo(-8,4); c.lineTo(-5,-4); c.fill(); c.restore();
      }
      c.restore();
    }
    // Multiple archers can brand the same monster. Display a single flame on its flank.
    const drawn=new Set<string>();
    for (const [key,m] of this.marks) {
      const p=position(m.id);
      if (!p || m.end<=now) { this.marks.delete(key); continue; }
      if (drawn.has(m.id)) continue;
      drawn.add(m.id);
      const pulse=calm ? 0 : Math.sin(now*10);
      c.save(); c.translate(p.x+25,p.y+5);
      c.globalAlpha*=Math.min(1,(m.end-now)*5);
      halo(c,23,"#ffdc37"); flame(c,0,0,.82+pulse*.055,pulse*.095); c.restore();
    }
  }
}
