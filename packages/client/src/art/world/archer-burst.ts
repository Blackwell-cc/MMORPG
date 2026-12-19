// G5.57 • The death hit anchors a blast. Only reported secondary hits get a flash.
// Scene coordinates are in demo units. Paths below are authored in world pixels.
import { FIRE_BURST, burstDurationMs } from "@upclass/shared/data/archer.ts";
import { windSeal } from "./archer-wind.ts";
import { UNIT } from "./units.ts";

type Ctx = CanvasRenderingContext2D;
type Flash = {x:number;y:number;at:number};
const TAU = Math.PI*2;
const ease = (x:number) => 1-(1-Math.min(1,x))**3;

function light(c:Ctx,r:number,core:string,edge:string) {
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,core); g.addColorStop(.46,edge); g.addColorStop(1,"#ff360000");
  c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2);
}

function spark(c:Ctx,x:number,y:number,angle:number,w:number,length:number,hot:boolean) {
  c.save(); c.translate(x,y); c.rotate(angle);
  c.beginPath(); c.moveTo(-length,0); c.lineTo(-w,-w); c.lineTo(w*1.6,0); c.lineTo(-w,w);
  c.fillStyle=hot?"#ffd235":"#f54211"; c.fill();
  c.fillStyle=hot?"#fffde0":"#ffbc39"; c.fillRect(-w,-w*.5,w*1.4,w);
  c.restore();
}

// A curled flame with a separate bright inner tongue. The tip leans with the plume.
function tongue(c:Ctx,x:number,y:number,len:number,w:number,tilt:number,flip:boolean) {
  c.save(); c.translate(x,y); c.rotate(tilt); c.scale(flip?-w:w,len);
  c.beginPath(); c.moveTo(0,0);
  c.bezierCurveTo(-.63,-.09,-.57,-.36,-.72,-.57);
  c.quadraticCurveTo(-.47,-.54,-.27,-.39);
  c.bezierCurveTo(-.46,-.73,.09,-.67,-.08,-1);
  c.bezierCurveTo(.5,-.78,.01,-.54,.31,-.48);
  c.quadraticCurveTo(.46,-.54,.55,-.67);
  c.bezierCurveTo(.63,-.34,.72,-.12,0,0);
  c.fillStyle="#d83212"; c.fill();
  c.scale(.86,.89); c.fillStyle="#ff8610"; c.fill();
  c.beginPath(); c.moveTo(0,-.02);
  c.quadraticCurveTo(-.47,-.19,-.29,-.45);
  c.quadraticCurveTo(-.2,-.34,-.1,-.32);
  c.quadraticCurveTo(-.17,-.55,.08,-.78);
  c.bezierCurveTo(.03,-.48,.78,-.34,0,-.02);
  c.fillStyle="#ffdf38"; c.fill();
  c.scale(.6,.67); c.fillStyle="#fffbd5"; c.fill(); c.restore();
}

export function drawFireBuff(c:Ctx,ms:number,calm:boolean,casting:boolean,rank:number) {
  const t=(burstDurationMs(rank)-ms)/1000;
  if (!casting && t<.6) windSeal(c,t,false,calm,true);
  c.save(); c.globalAlpha*=Math.min(1,ms/430)*(casting ? .48 : 1);
  c.save(); c.scale(1,.37); light(c,63,"#ffbb573a","#ff49084c"); c.restore();
  for(const side of [-1,1]){
    c.save(); c.scale(side,1);
    for(let i=0;i<3;i++){
      const u=calm ? .34 : (t*1.52+i/3)%1;
      const x=31+i*7, y=-u*37+5;
      spark(c,x,y,-1.35,2.8*(1-u),12*(1-u),i!==1);
    }
    c.restore();
  }
  c.restore();
}

const LIFE=1.04;

// Three comet tails follow one tilted path. Split at the sides of the
// ellipse, not at the tip of each comet, so a tail never pops across the bow.
export function fireOrbit(c:Ctx, ms:number, calm:boolean, front:boolean, rank:number) {
  if (!(ms>0)) return;
  const t=Math.max(0,(burstDurationMs(rank)-ms)/1000);
  const spin=calm ? .38 : .38+t*TAU/2.8;
  const flare=calm ? 0 : Math.sin(Math.PI*Math.min(1,t/.78));
  const rx=84+16*flare, ry=23+6*flare;
  const cy=-39-9*flare;
  c.save();
  c.globalAlpha*=Math.min(1,ms/350)*(front?1:.88);
  for (let i=0;i<3;i++) {
    const a=spin+i*TAU/3;
    const sin=Math.sin(a), cos=Math.cos(a);
    const span=calm ? .42 : 1.39;
    // Draw in small tapered sections. The near arc crosses the shins, well below the face.
    for(let j=12;j>0;j--) {
      const b=a-span*j/12, end=b+span/12;
      if ((Math.sin((b+end)*.5)>=0)!==front) continue;
      const k=1-(j-.5)/12;
      const x=rx*Math.cos(b), y=cy+ry*Math.sin(b);
      c.beginPath(); c.moveTo(x,y); c.lineTo(rx*Math.cos(end),cy+ry*Math.sin(end));
      c.lineCap="round";
      c.lineWidth=(3+8*k)*(1+.24*flare);
      c.strokeStyle=`rgba(255,65,6,${k*.72})`; c.stroke();
      c.lineWidth=1+3*k; c.strokeStyle=`rgba(255,209,74,${k*.98})`; c.stroke();
      if(!calm && j%3===0) {
        const u=(t*1.16+j*.42+i*.17)%1;
        spark(c,x+Math.cos(b)*7,y-u*23,-1.23,3.2*(1-u),9*(1-u),j%2===0);
      }
    }
    if ((sin>=0)!==front) continue;
    c.save();
    c.translate(rx*cos,cy+ry*sin);
    const size=1+.14*sin+.22*flare;
    c.scale(size,size);
    light(c,34,"#ffffa8","#ff6412aa");
    const flicker=calm ? 0 : Math.sin(14*t+5*i);
    tongue(c,0,9,32+flicker*3,19,.48*sin+.09*flicker,cos>0);
    light(c,10,"#fffff7","#ffdf5a91");
    c.restore();
  }
  c.restore();
}

export class BurstArt {
  private blasts:Flash[]=[];
  private hits:Flash[]=[];
  ignite(x:number,y:number,at:number){
    this.blasts.push({x,y,at});
    if(this.blasts.length>10) this.blasts.shift();
  }
  contact(x:number,y:number,at:number){
    this.hits.push({x,y,at});
    if(this.hits.length>30) this.hits.shift();
  }

  ground(c:Ctx,now:number,calm:boolean){
    if(!this.blasts.length) return;
    this.blasts=this.blasts.filter(b=>now-b.at<LIFE);
    for(const f of this.blasts) {
      const t=Math.max(0,now-f.at);
      const u=t/LIFE, expand=calm?1:ease(t/.32);
      c.save(); c.translate(f.x,f.y); c.scale(1/UNIT,1/UNIT);
      c.globalAlpha*=Math.min(1,(1-u)*1.75)*(calm ? .58 : 1);
      c.save(); c.scale(1,.82);
      light(c,FIRE_BURST.radius*(.35+.8*expand),"#ff9325ca","#ff39137d");
      c.restore();
      // Asymmetric scorch lobes spread across the path. No circle at the range limit.
      for(let i=0;i<13;i++){
        const a=i*2.39996, r=FIRE_BURST.radius*expand*(.44+(i*7%13)*.034);
        const x=r*Math.cos(a), y=.88*r*Math.sin(a);
        c.save(); c.translate(x,y); c.rotate(a); c.scale(1,.48);
        light(c,60*(1-.28*u),"#ffaf14bb","#ff2c1270");
        c.restore();
        if(calm) continue;
        const k=1-u;
        spark(c,x,y,a,7*k,Math.min(80,r)*k,true);
        tongue(c,x,y,(22+i%5*8)*k*(.8+.2*Math.sin(i+21*t)),21*k,.4*Math.cos(a),i%2===0);
      }
      c.restore();
    }
  }

  draw(c:Ctx,now:number,calm:boolean){
    if(!this.blasts.length && !this.hits.length) return;
    this.blasts=this.blasts.filter(b=>now-b.at<LIFE);
    for(const f of this.blasts){
      const t=Math.max(0,now-f.at), u=t/LIFE;
      c.save(); c.translate(f.x,f.y); c.scale(1/UNIT,1/UNIT);
      // Bright ignition, then a rising fan. Leave nameplates and drops in front.
      if(t<.74){
        const v=t/.74, surge=calm ? .66 : ease(t/.18)*(1-v*v);
        c.save(); c.translate(0,calm?-16:-8-40*v*v);
        c.globalAlpha*=Math.min(1,(1-v)*2.8)*(calm ? .76 : 1);
        light(c,86+55*surge,"#fff9ae","#ff670cad");
        for(const i of [-3,3,-2,2,-1,1,0]){
          const side=i<0?-1:1;
          const h=168-21*Math.abs(i)+(i%2)*11;
          tongue(c,i*6,12,(.27+.78*surge)*h,(38+29*surge)*(1-.11*Math.abs(i)),i*.4+side*.07,i>0);
        }
        c.save(); c.translate(0,-23); c.scale(1,.8);
        light(c,63,"#ffffed","#ffec5bd6"); c.restore();
        if(!calm && t<.28){
          const k=1-t/.28;
          c.globalAlpha*=k; c.translate(0,-21);
          for(let i=0;i<8;i++) spark(c,0,0,i*TAU/8+.15,k*15,(i%2?82:178)*(.6+surge),true);
        }
        c.restore();
      }
      if(!calm){
        // Ballistic shards, followed by drifting cinders at staggered heights.
        for(let i=0;i<32;i++){
          const a=i*2.39996, k=(i*13%31)/31;
          const v=Math.min(1,u*(1.02+.56*k));
          if(v>=1) continue;
          const r=(.52+.55*k)*FIRE_BURST.radius*ease(v);
          const x=Math.cos(a)*r, y=Math.sin(a)*r*.72-(46+95*k)*4*v*(1-v);
          const dx=Math.cos(a)*(1-v)**2, dy=Math.sin(a)*.72*(1-v)**2-(1-2*v)*.81;
          spark(c,x,y,Math.atan2(dy,dx),(3+4*k)*(1-v),5+47*(1-v)**4,i%4!==1);
        }
      }
      c.restore();
    }
    this.hits=this.hits.filter(h=>now-h.at<.42);
    for(const f of this.hits){
      const u=Math.max(0,(now-f.at)/.42);
      c.save(); c.translate(f.x,f.y-18); c.scale(1/UNIT,1/UNIT);
      c.globalAlpha*=Math.min(1,(1-u)*2);
      light(c,46,"#ffffc1","#ff720c99");
      if(!calm) for(let i=0;i<6;i++){
        const a=i*TAU/6+.25, d=8+28*ease(u);
        spark(c,Math.cos(a)*d,Math.sin(a)*d,a,5*(1-u),23*(1-u),true);
      }
      c.restore();
    }
  }
}
