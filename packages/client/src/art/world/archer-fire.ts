// Fire is drawn in world pixels. Damage, affected actors and expiry come from the room.
import { EMBER, FIRE_BRAND, SHAFT } from "@upclass/shared/data/archer.ts";

type Ctx = CanvasRenderingContext2D;
type Point = {x:number; y:number};
export type FireContact = Point & {casterId:string;remaining:number;finisher?:boolean};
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

type Burst = Point & {at:number};
const BLAST_SECONDS=.56;

// One world-space blast per arrow. Keep the footprint centred on the server's
// impact point even when the target dies or moves out of the ring.
function explosion(c:Ctx,u:number,calm:boolean) {
  // Authoring space includes the core, shock front and fragments. Scale all of them together.
  const radius=210;
  c.save();
  c.scale(FIRE_BRAND.radius/radius,FIRE_BRAND.radius/radius);
  const expansion=1-(1-Math.min(1,u*1.72))**3;
  const r=radius*(calm ? 1 : .13+.87*expansion);
  const fade=Math.min(1,(1-u)*1.8);
  c.globalAlpha*=fade*(calm ? .6 : 1);
  // A transparent rim leaves the pack and its damage numbers legible.
  const wave=c.createRadialGradient(0,0,0,0,0,r);
  wave.addColorStop(0,"#ff6e130d");
  wave.addColorStop(.74,"#ff34173b");
  wave.addColorStop(.94,"#ff5718aa");
  wave.addColorStop(1,"#ffda4500");
  c.fillStyle=wave; c.fillRect(-r,-r,r*2,r*2);
  c.beginPath(); c.arc(0,0,r,0,TAU);
  c.strokeStyle="#b8230abe"; c.lineWidth=10-6*u; c.stroke();
  c.strokeStyle="#fff69d"; c.lineWidth=4-3*u; c.stroke();
  if (!calm) {
    // Broken crescents and a fast outward fan of hot fragments.
    for (let i=0;i<9;i++) {
      const a=i*TAU/9+.17;
      c.beginPath(); c.arc(0,0,r*(.82+.04*(i%3)),a,a+.32);
      c.strokeStyle=i%2 ? "#ff841b" : "#fff39b"; c.lineWidth=6*(1-u); c.stroke();
    }
    for(let i=0;i<29;i++) {
      const a=i*2.39996, k=.57+(i*13%29)*.015, d=r*k;
      const lift=(68+12*(i%6))*4*u*(1-u);
      c.save(); c.translate(Math.cos(a)*d,Math.sin(a)*d-lift); c.rotate(a+u*.65);
      const w=(1-u)*(i%3===0?7:4);
      c.fillStyle=i%3===0?"#ff5315":"#ffdc4b";
      c.beginPath(); c.moveTo(2*w,0); c.lineTo(-w,w);
      c.lineTo(-7*w,0); c.lineTo(-w,-w); c.fill();
      c.fillStyle="#fffcd0"; c.fillRect(-w,-w*.42,2*w,w*.84); c.restore();
    }
  }
  // Lift the heart of the explosion from the ground, then break it into flames.
  c.translate(0,-30-(calm?0:46*u));
  const heat=calm ? .56 : Math.max(0,1-u*1.17);
  halo(c,35+99*heat,"#ffed8deb");
  if (!calm) {
    // A jagged front and rising tongues of fire break the symmetry of the shock wave.
    c.save();
    c.globalAlpha*=Math.max(0,1-u*u*1.52);
    const reach=radius*(.22+.78*expansion);
    for(const [k,colour] of [[1,"#e63509"],[.84,"#ff8a12"],[.56,"#fff27c"]] as const) {
      c.beginPath();
      for(let i=0;i<18;i++){
        const a=i*TAU/18+.13, d=reach*k*(.6+.36*((i*7)%11)/10);
        const x=Math.cos(a),y=Math.sin(a);
        const base=reach*k*.24;
        if(!i) c.moveTo(base*x,base*y);
        c.quadraticCurveTo(x*d*.43-y*14,y*d*.38+x*14,x*d,y*d*.81);
        c.quadraticCurveTo(x*d*.46-y*6,y*d*.42+x*6,Math.cos(a+TAU/18)*base,Math.sin(a+TAU/18)*base);
      }
      c.closePath(); c.fillStyle=colour; c.fill();
    }
    c.restore();
    for (let i=0;i<9;i++) {
      const a=i*2.4, d=expansion*(49+((i*7)%5)*13);
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.54-u*(i%4)*22;
      flame(c,x,y,(2.2+2.6*heat)*(1-u),Math.cos(a)*(.8-u*.55));
    }
  }
  const core=24+82*heat;
  const bloom=c.createRadialGradient(0,0,0,0,0,core);
  bloom.addColorStop(0,"#ffffed"); bloom.addColorStop(.32,"#fff7ac");
  bloom.addColorStop(.53,"#ffb22c"); bloom.addColorStop(.8,"#ff491890"); bloom.addColorStop(1,"#ff310000");
  c.fillStyle=bloom; c.fillRect(-core,-core,core*2,core*2);
  c.restore();
}

export class FireArt {
  private blasts:Burst[]=[];
  private sparks:Burst[]=[];
  private marks=new Map<string,{id:string; end:number}>();
  get active() { return this.blasts.length>0 || this.sparks.length>0 || this.marks.size>0; }

  impact(id:string, point:Point|undefined, fire:FireContact, now:number, secondary:boolean) {
    const key=fire.casterId+"/"+id;
    if (!secondary && !fire.finisher) this.blasts.push({x:fire.x,y:fire.y,at:now});
    if (secondary && point) this.sparks.push({...point,at:now});
    if (fire.remaining>0) this.marks.set(key,{id,end:now+fire.remaining/1000});
    else this.marks.delete(key);
  }

  draw(c:Ctx,now:number,calm:boolean,position:(id:string)=>Point|undefined) {
    this.blasts=this.blasts.filter(b=>now-b.at<BLAST_SECONDS);
    for(const b of this.blasts){
      c.save(); c.translate(b.x,b.y);
      explosion(c,Math.max(0,(now-b.at)/BLAST_SECONDS),calm);
      c.restore();
    }
    this.sparks=this.sparks.filter(s=>now-s.at<.28);
    for (const s of this.sparks) {
      const u=Math.max(0,(now-s.at)/.28);
      c.save(); c.translate(s.x,s.y); c.globalAlpha*=1-u;
      halo(c,50,"#ffdf60dc");
      if(!calm){
        c.rotate(.33); c.fillStyle="#fffec2";
        for(let i=0;i<4;i++){
          c.rotate(TAU/4); c.beginPath(); c.moveTo(0,-6);
          c.lineTo(44*(1-u),0); c.lineTo(0,6); c.fill();
        }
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

// These overlays use the world's actor coordinates, like the damage numbers.
// A confirmed hit ignites its own victim. The archer gets one cue for the cast.
export class EmberArt {
  private flares:Burst[]=[];
  private cue?:{action:string; at:number; percent:number};

  ignite(action:string, percent:number, self:boolean, x:number, y:number, now:number) {
    this.flares.push({x,y,at:now});
    if(self && this.cue?.action!==action) this.cue={action,percent,at:now};
  }

  draw(c:Ctx, now:number, calm:boolean) {
    if(!this.flares.length) return;
    this.flares=this.flares.filter(f=>now-f.at<.58);
    for(const f of this.flares){
      const u=Math.max(0,(now-f.at)/.58);
      const lift=calm?0:1-(1-u)**3;
      c.save();
      c.translate(f.x,f.y-14-16*lift);
      c.globalAlpha*=Math.min(1,(1-u)*2.4);
      halo(c,calm?23:38,"#ffc536c9");
      if(!calm){
        // Bright split sparks rise from the flanks, clear of the monster's bar.
        for(const side of [-1,1]){
          c.save(); c.scale(side,1);
          for(let i=0;i<3;i++){
            const d=lift*(44-7*i);
            c.save(); c.translate(5+d,-lift*(14+14*i)+12*u*u);
            c.rotate(.31+i*.18);
            c.beginPath(); c.moveTo(0,-9); c.lineTo(3,0); c.lineTo(-3,13); c.lineTo(-3,0);
            c.fillStyle=i===1?"#fff9b9":"#ffb21f"; c.fill(); c.restore();
          }
          c.restore();
        }
      }
      // A golden split flame reads differently from the small red brand mark.
      const k=calm?1:1.1+Math.sin(Math.PI*Math.min(1,u*2))*.43;
      c.scale(k,k);
      c.beginPath(); c.moveTo(0,15);
      c.bezierCurveTo(-21,5,-13,-2,-17,-13);
      c.quadraticCurveTo(-8,-10,-7,-3);
      c.bezierCurveTo(-11,-15,2,-16,-2,-26);
      c.quadraticCurveTo(10,-18,6,-4);
      c.quadraticCurveTo(13,-6,16,-15);
      c.bezierCurveTo(19,-4,15,9,0,15);
      c.lineJoin="round"; c.lineWidth=3; c.strokeStyle="#912709"; c.stroke();
      c.fillStyle="#ff7815"; c.fill();
      c.lineWidth=1.6; c.strokeStyle="#ffe473"; c.stroke();
      c.beginPath(); c.moveTo(0,12); c.quadraticCurveTo(-11,6,1,-13);
      c.quadraticCurveTo(1,-3,6,-3); c.quadraticCurveTo(10,4,0,12);
      c.fillStyle="#fffbd0"; c.fill();
      c.restore();
    }
  }

  caption(c:Ctx, now:number, calm:boolean, actor:Point, font:string, numbers:boolean) {
    if(!this.cue) return;
    const u=Math.max(0,(now-this.cue.at)/1.05);
    if(u>=1){ this.cue=undefined; return; }
    c.save();
    c.translate(actor.x,actor.y+23+(calm?0:10*(1-u)**3));
    c.globalAlpha*=Math.min(1,(1-u)*4);
    c.font="700 16px "+font;
    c.textAlign="left"; c.textBaseline="middle"; c.lineJoin="round";
    const name=EMBER.name;
    const pct=numbers ? " +"+this.cue.percent+"%" : "";
    const x=10-c.measureText(name+pct).width/2;
    c.save(); c.translate(x-15,0); halo(c,22,"#ffba52b5");
    flame(c,0,0,calm ? .84 : .88+.18*Math.sin(u*TAU),0); c.restore();
    c.lineWidth=4.5; c.strokeStyle="#492013";
    c.strokeText(name+pct,x,0);
    c.fillStyle="#fff3b3"; c.fillText(name,x,0);
    c.fillStyle="#ffb431"; c.fillText(pct,x+c.measureText(name).width,0);
    c.restore();
    return 54;
  }
}
