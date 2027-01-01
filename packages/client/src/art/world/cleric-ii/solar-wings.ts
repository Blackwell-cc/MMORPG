import type {LightFx} from "@upclass/shared/data/cleric.ts";
import {WINGS} from "@upclass/shared/data/cleric-ii.ts";
import {feather,flare,glow,seal,star} from "../cleric-runes.ts";

type C=CanvasRenderingContext2D;
type Point={x:number;y:number};
const tau=Math.PI*2;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const warm="#ffc433", pale="#fffadc";

// Each flight feather has its own swept tip, golden rim, pearl vane and spine.
// Draw the longest primaries first, then overlap them with shorter coverts.
function plume(c:C,x:number,y:number,dx:number,dy:number,w:number,inner:boolean){
  c.save(); c.translate(x,y); c.rotate(Math.atan2(dy,dx));
  const l=Math.hypot(dx,dy);
  const g=c.createLinearGradient(0,0,l,0);
  g.addColorStop(0,inner?"#fffce8":"#de6b07");
  g.addColorStop(.32,inner?"#fff4b3":"#ffbe18");
  g.addColorStop(.76,"#fffde5"); g.addColorStop(1,"#fffdfb");
  c.fillStyle=g;c.lineWidth=inner?1.2:2;c.strokeStyle=inner?"#ffbd35":"#ff950b";
  c.beginPath();c.moveTo(0,-w*.5);
  c.bezierCurveTo(l*.2,-w*1.44,l*.68,-w*.6,l,-w*.98);
  c.bezierCurveTo(l*.6,w*.44,l*.23,w*.93,0,w*.35);
  c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(1,0);c.quadraticCurveTo(l*.54,-w*.05,l,-w*.98);
  c.strokeStyle="#fffff6";c.lineWidth=1.8;c.stroke();
  c.restore();
}
function fan(c:C,age:number,low:boolean){
  const flex=low?0:Math.sin(age*.019)*.12;
  c.save();c.rotate(flex);
  for(let i=0;i<8;i++){
    const u=i/7;
    const x=-13+24*Math.sin(u*Math.PI),y=54*(1-u)+4;
    plume(c,x,y,-139+75*u,58-76*u+flex*80*(1-u),14-4*u,false);
  }
  for(let i=0;i<6;i++){
    const u=i/5;
    plume(c,7,4+u*32,-56-u*30,-12+u*56,11,true);
  }
  c.lineCap="round";c.beginPath();c.moveTo(-4,0);
  c.bezierCurveTo(37,42,-39,80,-145,109);
  c.strokeStyle="#ffac12";c.lineWidth=7;c.stroke();
  c.strokeStyle=pale;c.lineWidth=3.5;c.stroke();
  c.restore();
}
export function wingFlight(c:C,e:Extract<LightFx,{kind:"ray"}>,age:number,low:boolean){
  const p=WINGS.path,d=Math.min(e.length,p.shaft+age*p.speed/1000);
  const from=e.start??e.origin,t=clamp(age/110),ease=1-(1-t)**3;
  const x=e.origin.x*(1-ease)+(from.x+d*e.dx)*ease;
  const y=e.origin.y*(1-ease)+(from.y+d*e.dy-32)*ease;
  c.save();
  c.translate(x,y);c.rotate(Math.atan2(e.dy,e.dx));
  const k=(e.echo ? .91:1)*(.22+.78*ease);
  c.scale(k,k);
  c.globalAlpha*=low ? .72:1;
  const tail=Math.min(310,55+d*.68);
  const beam=c.createLinearGradient(-tail,0,24,0);
  beam.addColorStop(0,"#ff9e0000");beam.addColorStop(.65,"#ffbc20a8");beam.addColorStop(1,pale);
  c.fillStyle=beam;
  c.beginPath();c.moveTo(-tail,-13);c.lineTo(25,0);c.lineTo(-tail,13);c.closePath();c.fill();
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign);
    if(!low){
      glow(c,-50,47,154,warm,62);
      for(let j=0;j<4;j++){
        c.strokeStyle=beam;c.lineWidth=j===0?3:1.6;
        const v=23+j*23+Math.sin(age*.02+j)*5;
        c.beginPath(); c.moveTo(-tail,v);
        c.bezierCurveTo(-156,v-18,-68,v+45,5,0);c.stroke();
      }
      for(let j=0;j<8;j++){
        const u=(age/340+j*.381966)%1;
        const tx=-48-u*tail,ty=26+((j*31)%85)+Math.sin(j+age*.02)*11;
        c.save();c.globalAlpha*=Math.sin(Math.PI*u);
        if(j%3===0)feather(c,tx,ty,24,7,Math.PI-u,"light");
        else star(c,tx,ty,3+j%4,pale);
        c.restore();
      }
    }
    fan(c,age,low);
    c.restore();
  }
  glow(c,0,0,65,warm);
  c.fillStyle="#fff8bc";c.strokeStyle="#ed8207";c.lineWidth=2;
  c.beginPath();c.moveTo(36,0);c.lineTo(-3,13);c.lineTo(-39,0);c.lineTo(-3,-13);c.closePath();
  c.fill();c.stroke();flare(c,0,0,20,"light");
  c.restore();
}

export function wingCast(c:C,p:Point,age:number,ms:number,front:boolean,low:boolean){
  const u=clamp(age/ms),out=clamp(1-(age-ms)/325);
  c.save();c.translate(p.x,p.y);c.globalAlpha*=out*clamp(age/70);
  if(!front){
    const k=(1-(1-u)**3)*.55+.48;
    c.scale(k,k); seal(c,"light",116,low?0:age/1050,true);
    c.scale(1,.48);
    for(let i=0;i<12;i++){
      const a=i*tau/12+(low?0:age/380);
      star(c,Math.cos(a)*107,Math.sin(a)*107,i%3===0?10:5,pale);
    }
  }else if(!low){
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let j=0;j<5;j++){
        const v=(age/460+j*.382)%1;
        c.save();c.globalAlpha*=Math.sin(Math.PI*v);
        feather(c,48+j*9+v*12,-8-v*107,15+10*u,7,-1.1+.42*v,"light");c.restore();
      }
      c.restore();
    }
  }
  c.restore();
}

export function wingHit(c:C,p:Point,age:number,low:boolean) {
  if(age>=460)return;
  const t=age/460,r=1-(1-t)**3;
  c.save();c.translate(p.x,p.y);c.globalAlpha*=(1-t)**1.4;
  glow(c,0,0,75,warm,62);
  c.strokeStyle=pale;c.lineWidth=3-2*t;
  c.beginPath();c.arc(0,0,13+34*r,0,tau);c.stroke();
  if(!low)for(let j=0;j<8;j++){
    c.rotate(tau/8);
    if(j%2)feather(c,r*24,0,27,6,.3+r*.6,"light");
    else star(c,r*53,0,8,pale);
  }
  flare(c,0,0,27*(1-t),"light");
  c.restore();
}
export function fullFaith(c:C,p:Point,now:number,front:boolean,low:boolean){
  for(let j=0;j<5;j++){
    const a=(low?0:now/560)+tau*j/5,y=Math.sin(a);
    if((y>=0)!==front)continue;
    const x=p.x+Math.cos(a)*60,b=p.y-35+y*20;
    glow(c,x,b,19,warm);feather(c,x,b,21,7,-1.2+Math.sin(a)*.45,"light");
    star(c,x,b,5,pale);
  }
}
