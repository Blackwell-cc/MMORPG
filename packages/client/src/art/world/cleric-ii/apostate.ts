import type { LightFx,LightPoint as Point } from "@upclass/shared/data/cleric.ts";
import {clamp,out,glow,flare,star,path,ring,line,ribbon,tau,type C} from "../cleric-runes.ts";
const rose="#ff2b68", ice="#e1caff", plum="#48104b", violet="#9942ff", ash="#fff3d6";
const {sin,cos,PI}=Math;
function eye(c:C,x:number,y:number,k:number,open:number){
  c.save();c.translate(x,y);c.scale(k,k);
  c.beginPath();c.moveTo(-18,0);c.quadraticCurveTo(0,-20*open,18,0);c.quadraticCurveTo(0,20*open,-18,0);
  c.fillStyle="#210927";c.fill();line(c,"#ffad89",2);
  if(open>.4){
    c.scale(1,open);
    glow(c,0,0,11,rose);path(c,"#ffdf8c",0,-9,5,0,0,9,-5,0);path(c,plum,0,-8,2,0,0,8,-2,0);
  }
  c.restore();
}
export function sinMark(c:C,m:Point,n:number,ms:number,low:boolean){
  c.save();c.translate(m.x,m.y-57);
  const ready=n===3, k=ready&&!low?1.04+.055*sin(ms/124):.9;
  c.scale(k,k);c.globalAlpha*=clamp(ms/320);
  glow(c,0,0,27,ready?rose:violet,19);
  path(c,"#260b32",0,-16,19,0,0,15,-19,0);line(c,ready?"#ffad7e":"#d590ff",1.6);
  eye(c,0,-1,.86,ready?1:n===2?.54:.14);
  for(let j=0;j<3;j++){
    const x=(j-1)*10;
    path(c,j<n?"#ffedb6":"#50223c",x,8,x+4,12,x,17,x-4,12);line(c,rose,1);
  }
  if(ready){star(c,-20,0,4,ash);star(c,20,0,4,ash)}
  c.restore();
}
function ghost(c:C,x:number,y:number,angle:number,k:number){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
  glow(c,-8,0,37,violet);
  c.beginPath();c.moveTo(-42,-8);
  c.bezierCurveTo(-19,-5,-21,-21,1,-16);c.bezierCurveTo(22,-11,20,13,1,16);
  c.bezierCurveTo(-20,19,-24,6,-40,14);c.quadraticCurveTo(-34,6,-23,2);c.closePath();
  c.fillStyle="#381052";c.fill();line(c,"#c397ff",2.4);
  path(c,ice,7,-11,4,-2,-6,-9,1,-8);path(c,ice,7,11,4,2,-6,9,1,8);
  star(c,9,0,3,rose);
  c.restore();
}
function chain(c:C,from:Point,to:Point,progress:number,low:boolean){
  const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
  c.save();c.translate(from.x,from.y);c.rotate(Math.atan2(dy,dx));
  const dist=len*progress;
  c.beginPath();c.moveTo(0,0);c.lineTo(dist,0);line(c,"#371829",5);
  for(let i=0;i<dist;i+=low?16:10){
    c.beginPath();c.ellipse(i,0,8,i%20===0?4:1.6,0,0,tau);
    line(c,"#301a37",4);line(c,i%20===0?"#ffc263":"#fee5ad",1.8);
  }
  flare(c,dist,0,7,"earth");c.restore();
}
function circle(c:C,r:number,phase:number,f:number){
  c.save();c.scale(1,.47);
  glow(c,0,0,r*1.2,plum);
  for(const d of [r,r-6,r*.65])ring(c,d,1.8,d===r?rose:"#f881ee");
  c.save();c.rotate(phase);
  for(let j=0;j<12;j++){
    c.rotate(tau/12);
    path(c,"#6c0a46b0",0,-r*.97,9,-r*.8,0,-r*.67,-9,-r*.8);line(c,"#ffb1cc",1.4);
    c.beginPath();c.moveTo(0,-r*.66);c.lineTo(r*.56,r*.33);line(c,"#ffa9ff99",1.3);
    if(j%3===0)star(c,0,-r*.82,7,ash);
  }
  c.restore();
  const a=tau*f-PI/2;
  ring(c,r+4,5,rose,-PI/2,a);ring(c,r+4,2,ash,-PI/2,a);
  if(f<1)flare(c,(r+4)*cos(a),(r+4)*sin(a),14,"dark");
  c.restore();
}
function ritual(c:C,age:number,ms:number,big:boolean,front:boolean,low:boolean){
  const f=clamp(age/ms),fade=clamp((age-ms)/380),phase=low?0:age/590;
  const r=(big?145:94)*(.42+.58*out(age/300)+fade*.17);
  c.globalAlpha*=clamp(age/80)*(1-fade);
  if(!front){
    circle(c,r,-phase,f);
    const g=c.createLinearGradient(0,0,0,-125);
    g.addColorStop(0,"#ff246e98");g.addColorStop(.68,"#ce48eb53");g.addColorStop(1,"#be2ef000");
    c.fillStyle=g;
    for(let i=-3;i<=3;i++)c.fillRect(i*18,0,6,-out(f*2)*(88+36*cos(i*3+phase)));
  }
  const n=low?6:16;
  for(let j=0;j<n;j++){
    const a=tau*j/n+phase*1.7;
    if((sin(a)>0)!==front)continue;
    const u=low ? .45:(age/820+j*.618)%1;
    const x=cos(a)*r*(.89-.6*u),y=sin(a)*r*.4-103*u;
    c.save();c.globalAlpha*=sin(u*PI);
    path(c,rose,x,y-8,x+3,y,x,y+13,x-3,y);
    star(c,x,y,4,ash);c.restore();
  }
}
function moon(c:C,age:number,low:boolean){
  const t=clamp(age/4000),end=clamp((age-4000)/650);
  c.globalAlpha*=(1-end)*out(age/350);
  circle(c,294,low?0:-age/2000,t);
  const y=-135-69*out(age/780)+95*out(end);
  c.translate(0,y);
  const r=(66+t*25)*(1-.9*out(end));
  glow(c,0,0,r*2.6,rose);
  const g=c.createRadialGradient(-16,-30,0,0,0,r);
  g.addColorStop(0,"#540734");g.addColorStop(.68,"#c0063c");g.addColorStop(.9,"#ff3650");g.addColorStop(1,"#fff1ac");
  c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=g;c.fill();
  c.save();c.clip();
  for(let j=0;j<17;j++) {
    const a=j*2.399;
    c.beginPath();c.ellipse(.69*r*cos(a),.72*r*sin(a),r*(.08+.04*(j%4)),r*.076,a,0,tau);
    c.fillStyle="#59083040";c.fill();
  }
  c.restore();
  ring(c,r+6,1.5,"#ffe1b1");eye(c,0,0,r/27,clamp(.12+t*1.2));
  for(const d of [-1,1]){
    const x=d*r*.82;
    chain(c,{x,y:r*.54},{x:d*208,y:-y+21},out(age/670),low);
    if(!low)for(let i=0;i<4;i++){
      const a=age*.0015+i*1.4;
      ring(c,r+14+5*i,2,i%2?rose:ash,a,a+.84);
    }
  }
}
function aura(c:C,age:number,pact:boolean,front:boolean,low:boolean,broken:boolean){
  const phase=low?0:age/473;
  if(!front){
    if(pact){
      c.save();c.translate(0,-55);c.rotate(-phase*.55);
      ring(c,48,2,rose);ring(c,45,1,ice);
      for(let i=0;i<8;i++){c.rotate(PI/4);star(c,48,0,5,ash)}
      c.restore();
    }else if(!broken){
      c.save();c.translate(0,-43);c.scale(1,1.2);ring(c,52,2.6,violet);ring(c,48,1,ice);
      glow(c,0,0,60,plum);c.restore();
    }
  }
  for(let j=0;j<6;j++){
    const a=phase+tau*j/6;
    if((sin(a)>0)!==front)continue;
    const x=55*cos(a),y=-31+18*sin(a)-9*cos(2*a);
    if(pact){
      path(c,"#bd084b",x,y-13,x+5,y,x,y+7,x-5,y);line(c,"#ffbbbd",1.4);
      star(c,x,y,3,ash);
    }else if(!broken)eye(c,x,y,.55,1);
    else star(c,x,y,4,violet);
  }
}
export function apostateArt(c:C,e:LightFx,age:number,front:boolean,low:boolean,actor?:Point,socket?:Point,target?:Point){
  const k=e.id.slice(7),ult=k==="bloodmoon",grave=k==="grave",tick=k==="guilt";
  const p=e.kind==="cast"||e.kind==="drain"?actor:e.kind==="aid"?target??e.point:"point" in e?e.point:undefined;
  if(!p)return;
  const lamp=socket??{x:actor?.x??p.x,y:(actor?.y??p.y)-50};
  const phase=low?0:age/490;
  c.save();c.translate(p.x,p.y);
  if(low)c.globalAlpha*=.72;
  if(e.kind==="cast"){
    ritual(c,age,e.ms,ult,front,low);
  }else if(e.kind==="aid"){
    if(e.seconds)aura(c,age,k==="pact",front,low,!e.value);
    if(front && age<870 && e.bonus!=="sync"){
      const message=k==="pact"?"พันธสัญญาโลหิต":k==="delirium"?"โล่ +"+e.value:
        (e.value?"HP +"+e.value:"")+(e.bonus?" "+e.bonus:"");
      if(message){
        c.globalAlpha*=clamp((870-age)/360);
        c.textAlign="center";c.font="bold 15px Tahoma, sans-serif";c.strokeStyle="#20091f";c.lineWidth=3;
        c.fillStyle=e.seconds?"#ffcfef":"#9fffee";
        c.strokeText(message,0,-92-age/29);c.fillText(message,0,-92-age/29);
      }
    }
  }else if(e.kind==="drain" && front){
    for(const [i,src] of e.sources.entries()){
      const t=clamp((age-i*17)/585);
      if(t===0||t===1)continue;
      const at=(v:number):[number,number]=>[src.x-p.x+(lamp.x-src.x)*v,src.y-p.y+(lamp.y-src.y)*v-(64+i%3*24)*sin(v*PI)];
      const [x,y]=at(t),[ax,ay]=at(t+.01);
      c.save();c.globalAlpha*=clamp((1-t)*5);
      if(!low)ribbon(c,"dark",7,u=>at(Math.max(0,t-.46*(1-u))),16);
      ghost(c,x,y,Math.atan2(ay-y,ax-x),.75);
      c.restore();
    }
    if(age>450&&age<925)flare(c,lamp.x-p.x,lamp.y-p.y,21*sin((age-450)*PI/475),"dark");
  }else if(e.kind==="pulse"){
    if(ult&&e.index===0&&!front){
      // Keep the pulse on the ground when the moon rises.
      c.save();moon(c,age,low);c.restore();
    }
    const last=ult&&e.index===4,t=clamp(age/(last?1050:860));
    if(t<1){
      c.globalAlpha*=clamp((1-t)*2);
      if(!front){
        glow(c,0,0,e.size,plum,e.size*.53);
        if(grave){
          for(let j=0;j<6;j++){
            const a=tau*j/6;
            chain(c,{x:0,y:0},{x:cos(a)*205,y:sin(a)*96},sin(PI*out(t*.69)),low);
          }
        }else{
          c.save();c.scale(1,.5);
          ring(c,4+e.size*out(t),last?10:4,rose);ring(c,e.size*out(t),2,ice);
          ring(c,.83*e.size*out(t),2,violet);c.restore();
          if(last)flare(c,0,-22,86*sin(PI*t),"dark");
        }
      }
      if(k==="wail"&&front){
        const x=lamp.x-p.x,y=lamp.y-p.y;
        const f=out(t*1.8);
        for(const d of [-1,0,1]){
          const at=(v:number):[number,number]=>[x*(1-v)-Math.sign(x)*72*v,y*(1-v)-37*v+d*90*sin(v*2.1)];
          ribbon(c,"dark",low?5:10,u=>at(f*u));
          const [gx,gy]=at(f);
          ghost(c,gx,gy,x>0?PI:0,1.07);
        }
      }
      if(ult&&!low)for(let j=0;j<18;j++){
        const a=tau*j/18+e.index*.27;
        if((sin(a)>0)!==front)continue;
        const x=cos(a)*e.size*out(t),y=sin(a)*e.size*.52*out(t);
        path(c,"#ff195f8f",x-5,y,x,y-(last?210:70)*sin(PI*t),x+5,y);
        star(c,x,y,8,ash);
      }
    }
  }else if(e.kind==="strike"&&front){
    const t=clamp(age/(grave?940:500)),f=out(t);
    c.globalAlpha*=1-t*t;
    if(grave){
      for(const d of [-1,1]){
        const x=d*26;
        path(c,"#422338",x-12,24,x-8,-18*f,x+3,-44*f,x+11,18);
        line(c,"#ff9354",2);
        path(c,"#ac6339",x+3,-44*f,x+2,18,x+10,16);
        chain(c,{x:d*36,y:22},{x:-d*24,y:-15},out(t*3),low);
      }
    }else if(tick){
      if(!low)star(c,0,0,8*(1-t),rose);
    }else{
      flare(c,0,0,(e.stacks?36:17)*(1-t),"dark");
      if(e.stacks)for(let j=0;j<10;j++){
        const a=j*tau/10+phase,x=cos(a)*f*65,y=sin(a)*f*60;
        path(c,j%2?rose:ice,x,y-9,x+4,y,x,y+5,x-4,y);
      }
    }
  }
  c.restore();
}
