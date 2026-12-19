// G5.63 • World pixel art. Only a room-confirmed contact opens a pod.
// The sprout belongs to the local shooter, even when two Archers share a target.
import { SHAFT } from "@upclass/shared/data/archer.ts";

type Ctx = CanvasRenderingContext2D;
type Point = {x:number;y:number};
export type SeedContact = Point & {remaining:number;own:boolean};
const TAU = Math.PI*2;

function glow(c:Ctx,r:number) {
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,"#f6ff94e8"); g.addColorStop(.47,"#36f96f85"); g.addColorStop(1,"#00e79c00");
  c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2);
}

// Pointed blades with an asymmetric fold and warm midrib.
function leaf(c:Ctx,angle:number,size:number) {
  c.save(); c.rotate(angle); c.scale(size,size);
  c.beginPath(); c.moveTo(0,0);
  c.bezierCurveTo(-.06,-.51,.69,-.43,1,-.19);
  c.bezierCurveTo(.7,-.13,.42,.4,0,0);
  c.fillStyle="#56e04c"; c.fill();
  c.lineWidth=.105; c.strokeStyle="#10472e"; c.stroke();
  c.beginPath(); c.moveTo(.02,0); c.quadraticCurveTo(.36,-.19,.9,-.18);
  c.quadraticCurveTo(.32,-.51,.02,0); c.fillStyle="#deff69"; c.fill();
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(.35,-.15,.8,-.17);
  c.lineWidth=.058; c.strokeStyle="#fffbd5"; c.stroke(); c.restore();
}

function kernel(c:Ctx,r:number) {
  c.beginPath(); c.ellipse(0,0,r*.84,r,0,0,TAU);
  c.lineWidth=r*.32; c.strokeStyle="#5a3918"; c.stroke(); c.fillStyle="#ffb636"; c.fill();
  c.beginPath(); c.ellipse(-r*.17,-r*.23,r*.41,r*.5,.5,0,TAU);
  c.fillStyle="#fffcd1"; c.fill();
}

export function seedDraw(c:Ctx,u:number,calm:boolean) {
  const k=Math.max(0,Math.min(1,u));
  c.save(); c.translate(SHAFT*.88,0); c.globalAlpha*=k;
  glow(c,10+26*k);
  for(const side of [-1,1]){
    c.save(); c.scale(1,side);
    leaf(c,2.7-(calm?0:.43*(1-k)),8+11*k); c.restore();
  }
  kernel(c,4+3*k); c.restore();
}

export function seedFlight(c:Ctx,distance:number,age:number,calm:boolean) {
  const n=Math.min(distance+SHAFT,calm ? 83 : 155);
  glow(c,37);
  const tail=c.createLinearGradient(-n,0,0,0);
  tail.addColorStop(0,"#22fda400"); tail.addColorStop(.65,"#00f799bc"); tail.addColorStop(1,"#dcff75");
  c.fillStyle=tail; c.beginPath(); c.moveTo(7,0);
  c.quadraticCurveTo(-18,-21,-n,-6); c.lineTo(-n,6);
  c.quadraticCurveTo(-18,21,7,0); c.fill();
  for(const side of [-1,1]) {
    c.save(); c.scale(1,side);
    const curl=calm?0:Math.sin(age*19)*6;
    c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(-n*.36,28+curl,-n*.54,-12,-n,11);
    c.lineWidth=3; c.strokeStyle="#bffd51"; c.stroke();
    leaf(c,2.83,28);
    if(!calm) {
      c.translate(-n*.66,14+curl*.5);
      leaf(c,age*12+side,10);
    }
    c.restore();
  }
  c.fillStyle="#fffddd"; c.beginPath(); c.moveTo(13,0); c.lineTo(-13,-9);
  c.lineTo(-8,-2); c.lineTo(-n*.89,0); c.lineTo(-8,2); c.lineTo(-13,9); c.fill();
  c.save(); c.translate(-15,0); kernel(c,5); c.restore();
}

export class SeedArt {
  private petals:(Point & {at:number;from?:Point})[]=[];
  private sprouts=new Map<string,{at:number;end:number}>();
  get active(){ return this.petals.length>0 || this.sprouts.size>0; }

  consume(id:string){ this.sprouts.delete(id); }
  clearMarks(){ this.sprouts.clear(); }

  impact(id:string, p:Point|undefined, seed:SeedContact, now:number, side:boolean) {
    if(p) this.petals.push({...p,at:now,...(side ? {from:{x:seed.x,y:seed.y-30}} : {})});
    if(!seed.own) return;
    if(seed.remaining<=0) this.sprouts.delete(id);
    else this.sprouts.set(id,{at:now,end:now+seed.remaining/1000});
  }

  draw(c:Ctx,now:number,calm:boolean,position:(id:string)=>Point|undefined) {
    this.petals=this.petals.filter(f=>now-f.at<.5);
    for(const f of this.petals){
      const t=Math.max(0,(now-f.at)*2), k=1-(1-t)**3;
      c.save(); c.translate(f.x,f.y);
      c.globalAlpha*=1-t*t;
      if(f.from && !calm) {
        const x=f.from.x-f.x,y=f.from.y-f.y;
        c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x*.52,y*.5-24,0,0);
        c.lineWidth=7*(1-t); c.strokeStyle="#22ca65"; c.stroke();
        c.lineWidth=3*(1-t); c.strokeStyle="#fcff91"; c.stroke();
      }
      const size=f.from ? .68 : 1;
      c.scale(size,size); glow(c,calm ? 42 : 57+22*k);
      if(!calm) for(let i=0;i<9;i++){
        const a=i*TAU/9+t*.63,r=k*(34+12*(i%3));
        c.save(); c.translate(Math.cos(a)*r,Math.sin(a)*r*.78-19*k);
        leaf(c,a+t*2,19*(1-t)+4); c.restore();
      }
      c.restore();
    }
    for(const [id,mark] of this.sprouts){
      const p=position(id);
      if(!p || mark.end<=now){this.sprouts.delete(id);continue;}
      const t=Math.max(0,now-mark.at);
      const size=calm ? 1 : 1+.23*Math.sin(Math.min(1,t/.3)*Math.PI);
      c.save(); c.translate(p.x-28,p.y+1);
      c.globalAlpha*=Math.min(1,(mark.end-now)*5);
      c.scale(size,size); glow(c,22);
      c.rotate(calm ? 0 : .09*Math.sin(t*8));
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-3,-6,1,-10);
      c.lineWidth=4; c.strokeStyle="#123e2c"; c.stroke();
      c.translate(0,-7); leaf(c,-.48,16); leaf(c,-2.39,15);
      c.translate(0,7); kernel(c,7); c.restore();
    }
  }
}
