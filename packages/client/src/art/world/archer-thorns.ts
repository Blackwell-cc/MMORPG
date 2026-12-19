// G5.64 • Each stem joins the locked monster to one server-confirmed victim.
// Points stay fixed in world pixels, including when the first hit kills the lock.
import type { HitEvent } from "@upclass/shared";
import { SHAFT } from "@upclass/shared/data/archer.ts";
import { UNIT } from "./units.ts";

type Ctx = CanvasRenderingContext2D;
export type ThornContact = NonNullable<HitEvent["thorns"]>;
type Bloom = ThornContact & {at:number; index:number};
const TAU=Math.PI*2;
const sat=(x:number)=>Math.min(1,Math.max(0,x));
const rise=(t:number)=>1-(1-sat(t))**3;

function halo(c:Ctx,r:number,hot=false) {
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,hot?"#fffac2ef":"#f2ffb7e8");
  g.addColorStop(.36,hot?"#ff9b39aa":"#a7fb288c");
  g.addColorStop(1,hot?"#ff445000":"#02eeb000");
  c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2);
}

// A curled, fluted spike with a pale edge, a dark underside and a hooked barb.
function spike(c:Ctx,len:number,w:number,rose=false) {
  c.beginPath(); c.moveTo(-3,w*.55);
  c.quadraticCurveTo(len*.18,-w*.85,len*.51,-w*.7);
  c.lineTo(len*.44,-w*1.25);
  c.quadraticCurveTo(len*.66,-w*.64,len,-w*.96);
  c.quadraticCurveTo(len*.69,-w*.18,len*.52,w*.04);
  c.lineTo(len*.37,w*.73); c.lineTo(len*.4,w*.23); c.lineTo(0,w);
  c.closePath(); c.fillStyle=rose?"#ad2459":"#057451"; c.fill();
  c.lineWidth=1.8; c.strokeStyle=rose?"#64163d":"#063d36"; c.stroke();
  c.beginPath(); c.moveTo(0,w*.46);
  c.quadraticCurveTo(len*.32,-w*.61,len*.54,-w*.58);
  c.lineTo(len*.47,-w*1.14); c.lineTo(len*.65,-w*.64);
  c.lineTo(len,-w*.96); c.quadraticCurveTo(len*.37,-w*.02,0,w*.46);
  c.fillStyle=rose?"#ff6080":"#97ed39"; c.fill();
  c.beginPath(); c.moveTo(len*.15,w*.21);
  c.quadraticCurveTo(len*.48,-w*.59,len,-w*.96);
  c.lineTo(len*.7,-w*.43); c.closePath(); c.fillStyle="#fffba0"; c.fill();
}

function dart(c:Ctx,size:number) {
  c.save(); c.scale(size,size); halo(c,35);
  for(const side of [-1,1]){
    c.save(); c.scale(1,side); c.translate(-12,0); c.rotate(2.82);
    spike(c,28,7); c.restore();
  }
  c.translate(-22,3); spike(c,36,7,true);
  c.beginPath(); c.moveTo(17,-4); c.lineTo(-21,-7); c.lineTo(-41,0); c.lineTo(-22,-2);
  c.fillStyle="#fffac1"; c.fill(); c.restore();
}

export function thornDraw(c:Ctx,u:number) {
  c.save(); c.translate(SHAFT*.94,0); c.globalAlpha*=sat(u*2);
  dart(c,.5+.5*sat(u)); c.restore();
}

export function thornFlight(c:Ctx,distance:number,age:number,calm:boolean) {
  const n=Math.min(distance+SHAFT,calm?85:172);
  const g=c.createLinearGradient(-n,0,0,0);
  g.addColorStop(0,"#00c78400"); g.addColorStop(.58,"#53ed6fc4"); g.addColorStop(1,"#fff293");
  for(const side of [-1,1]){
    c.save(); c.scale(1,side);
    const y=calm ? 12 : 14+5*Math.sin(age*23);
    c.beginPath(); c.moveTo(-n,y);
    c.bezierCurveTo(-n*.64,-y*2,-n*.33,y*2,-4,-6);
    c.lineWidth=8; c.strokeStyle=g; c.stroke();
    if(!calm){
      c.translate(-n*.36,y*.55); c.rotate(2.82);
      spike(c,27,5);
    }
    c.restore();
  }
  c.fillStyle=g; c.beginPath(); c.moveTo(-n,0); c.lineTo(-9,-8); c.lineTo(-9,8); c.fill();
  dart(c,1.18);
}

// Grow a hooked briar along a quadratic arc. The last segment ends exactly at the hit.
function stem(c:Ctx,f:Bloom,t:number,calm:boolean) {
  const dx=f.tx-f.x,dy=f.ty-f.y,d=Math.hypot(dx,dy);
  if(d<4) return;
  const k=calm?1:rise((t+.018)/.145);
  const bend=(f.index%2?1:-1)*Math.min(39,d*.26);
  const w=(f.combo?14:8)*(1-.68*sat((t-.22)/.42));
  c.save(); c.translate(f.x,f.y-14); c.rotate(Math.atan2(dy,dx));
  c.lineCap="round";
  c.beginPath(); c.moveTo(0,0);
  c.quadraticCurveTo(d*k*.5,bend*k,d*k,2*bend*k*(1-k));
  for(const [width,color] of [[w+4,"#073e34"],[w,"#10864c"],[w*.53,"#94e738"],[w*.17,"#fff7ab"]] as const){
    c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  const count=f.combo?5:2;
  for(let i=1;i<=count;i++){
    const u=i/(count+1);
    if(u>=k) break;
    c.save(); c.translate(u*d,2*bend*u*(1-u));
    c.rotate(Math.atan2(2*bend*(1-2*u),d)); c.scale(1,i%2?1:-1);
    c.rotate(-.78); spike(c,Math.min(d*.31,w*(1.42+i*.095)),w*.47);
    c.restore();
  }
  c.translate(k*d,2*bend*k*(1-k)); c.rotate(.13); spike(c,w*1.5,w*.53,f.combo);
  c.restore();
}

function rosette(c:Ctx,t:number,calm:boolean) {
  const k=calm?1:rise(t/.14)*(1+.12*Math.sin(sat(t/.29)*Math.PI));
  c.save(); c.scale(k,k*.79); c.rotate(calm?0:.31*rise(t/.48));
  halo(c,71,true);
  for(let i=0;i<7;i++){
    c.rotate(TAU/7);
    c.beginPath(); c.moveTo(1,0);
    c.bezierCurveTo(6,-14,21,-14,30,-7); c.lineTo(38,-5);
    c.quadraticCurveTo(25,15,1,0);
    c.fillStyle="#c52459"; c.fill(); c.strokeStyle="#761c45"; c.lineWidth=2; c.stroke();
    c.beginPath(); c.moveTo(4,-1); c.quadraticCurveTo(18,-18,37,-5);
    c.lineTo(13,1); c.fillStyle="#ff7591"; c.fill();
    c.beginPath(); c.moveTo(23,-9); c.lineTo(38,-5); c.lineTo(26,-3); c.fillStyle="#ffefae"; c.fill();
  }
  halo(c,21,true);
  c.fillStyle="#fffbd5"; c.beginPath();
  for(let i=0;i<16;i++){
    const a=i*TAU/16,r=i%2?6:i%4?14:23;
    c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  c.closePath(); c.fill(); c.restore();
}

function spray(c:Ctx,t:number,combo:boolean){
  const n=combo?23:8;
  for(let i=0;i<n;i++){
    const u=sat((t-.014*(i%5))/.66);
    if(!u || u>=1) continue;
    const a=i*2.4, d=(combo?85:42)*(1+(i%4)*.26)*rise(u);
    c.save(); c.globalAlpha*=1-u*u;
    c.translate(Math.cos(a)*d,Math.sin(a)*d*.65-145*u*(1-u));
    c.rotate(a+u*(i%2?4:-4)); const r=(1-u*.68)*(i%3===0?12:6);
    c.beginPath(); c.moveTo(-r,0); c.quadraticCurveTo(0,-r,r,0);
    c.quadraticCurveTo(-r*.27,r*.8,-r,0); c.fillStyle=i%3===0&&combo?"#ff8490":i%2?"#caff52":"#fffaba";
    c.fill(); c.restore();
  }
}

export class ThornArt {
  private hits:Bloom[]=[];
  get active(){return this.hits.length>0;}
  impact(contact:ThornContact,index:number,now:number) {
    this.hits.push({...contact,index,at:now});
  }
  ground(c:Ctx,now:number,calm:boolean){
    if(!this.active) return;
    c.save(); c.scale(1/UNIT,1/UNIT);
    for(const f of this.hits){
      const t=now-f.at;
      if(t<0 || t>=.64) continue;
      c.save(); c.globalAlpha*=1-sat((t-.28)/.36);
      c.translate(f.tx,f.ty-4); c.scale(1,.54);
      halo(c,f.index===0&&f.combo?129:74);
      c.restore();
      if(f.index!==0){
        c.save(); c.globalAlpha*=1-sat((t-.26)/.38);
        stem(c,f,t,calm); c.restore();
      }
    }
    c.restore();
  }

  draw(c:Ctx,now:number,calm:boolean) {
    if(!this.active) return;
    this.hits=this.hits.filter(f=>now-f.at<.78);
    for(const f of this.hits){
      const t=now-f.at, main=f.index===0;
      if(t<0) continue;
      if(f.combo && !main && !calm && t<.39) {
        // A pulse follows each confirmed stem, separate from the first impact.
        const u=rise(t/.39),dx=f.tx-f.x,dy=f.ty-f.y;
        const d=Math.hypot(dx,dy);
        const bend=(f.index%2?1:-1)*Math.min(39,d*.26);
        c.save(); c.translate(f.x,f.y-14); c.rotate(Math.atan2(dy,dx));
        c.globalAlpha*=1-sat((t-.21)/.18);
        c.translate(d*u,2*bend*u*(1-u)); halo(c,31);
        c.fillStyle="#fffeab"; c.beginPath(); c.moveTo(11,0); c.lineTo(-7,-4);
        c.lineTo(-Math.min(u*d,45),0); c.lineTo(-7,4); c.fill(); c.restore();
      }
      const k=calm ? 1 : rise((t+.015)/(main ? .14 : .19));
      const fade=1-sat((t-(f.combo ? .31 : .19))/.34);
      c.save(); c.translate(f.tx,f.ty-18);
      c.save(); c.globalAlpha*=fade;
      const count=main?(f.combo?11:6):(f.combo?5:3);
      const extent=main?(f.combo?104:57):(f.combo?63:37);
      const scale=k*(calm ? .78 : 1)*(1-.24*(1-fade));
      c.scale(scale,scale);
      halo(c,main&&f.combo?82:49);
      for(let i=0;i<count;i++){
        c.save();
        const a=main ? TAU*i/count+.21 : -Math.PI*.91+2.8*i/(count-1);
        const r=extent*(.74+(i*7%5)*.076);
        c.scale(1,main ? .77 : 1); c.rotate(a);
        spike(c,r,r*.165,!main&&f.combo&&i===2);
        if(f.combo && !calm && i%2===0 && t<.43){
          const flash=1-sat((t-.13)/.30);
          c.translate(r,-r*.16); c.globalAlpha*=flash;
          halo(c,17);
          c.fillStyle="#fffbc6"; c.beginPath();
          c.moveTo(17*flash,0); c.lineTo(2,2); c.lineTo(0,7); c.lineTo(-2,2);
          c.lineTo(-18,0); c.lineTo(-2,-2); c.lineTo(0,-7); c.lineTo(2,-2); c.fill();
        }
        c.restore();
      }
      if(main&&f.combo) rosette(c,t,calm);
      else halo(c,24,true);
      c.restore();
      if(main && !calm) spray(c,t,f.combo);
      c.restore();
    }
  }
}
