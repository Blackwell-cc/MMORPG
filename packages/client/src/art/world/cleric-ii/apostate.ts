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
    if(!pact&&!broken){
      c.save();c.translate(0,-43);c.scale(1,1.2);ring(c,52,2.6,violet);ring(c,48,1,ice);
      glow(c,0,0,60,plum);c.restore();
    }
  }
  for(let j=0;j<6;j++){
    const a=phase+tau*j/6;
    if((sin(a)>0)!==front)continue;
    const x=55*cos(a),y=-31+18*sin(a)-9*cos(2*a);
    if(pact){
      const trail=(u:number):[number,number]=>{
        const b=a-.60*(1-u);
        return [55*cos(b),-31+18*sin(b)-9*cos(2*b)];
      };
      if(!low)ribbon(c,"dark",4,trail,9);
      c.save();c.translate(x,y);c.rotate(.36*sin(a));
      glow(c,0,0,16,"#ff1942");
      path(c,"#960a32",0,-12,5,-2,3,5,0,9,-4,3,-5,-3);line(c,"#ff9580",1.4);
      path(c,"#ff4151",0,-10,0,6,-4,-3);
      star(c,1,-3,2.7,ash);c.restore();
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
    c.save();ritual(c,age,e.ms,ult,front,low);c.restore();
    if(front&&target){
      if(k==="wail")scream(c,e,p,lamp,target,age,low);
      if(k==="harvest"){
        const dx=target.x-p.x,dy=target.y-p.y-28;
        c.globalAlpha*=clamp((e.ms+420-age)/190);
        if(age<e.ms)ribbon(c,"dark",6,u=>[dx+(lamp.x-target.x)*u,dy+(lamp.y-target.y+28)*u-24*sin(u*PI)],16);
      }
    }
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
      if(target)c.translate(target.x-p.x,target.y-p.y-5);
      if(t<.48)for(const d of [-1,1])chain(c,{x:d*36,y:6},{x:-d*24,y:-9},sin(PI*t/.48),low);
    }else if(tick){
      if(!low)star(c,0,0,8*(1-t),rose);
    }else{
      if(k==="harvest"){
        if(target)c.translate(target.x-p.x,target.y-p.y-28);
        quarry(c,age,false,low);
      }
      flare(c,0,0,(e.stacks?36:17)*(1-t),"dark");
      if(e.stacks)for(let j=0;j<10;j++){
        const a=j*tau/10+phase,x=cos(a)*f*65,y=sin(a)*f*60;
        path(c,j%2?rose:ice,x,y-9,x+4,y,x,y+5,x-4,y);
      }
    }
  }
  c.restore();
}
// A separate, upright face on each curving flame. The centre skull leads the two wisps.
const launch=new WeakMap<LightFx,Point>();
function scream(c:C,e:Extract<LightFx,{kind:"cast"}>,actor:Point,lamp:Point,m:Point,age:number,low:boolean){
  const ms=Math.max(1,e.ms);
  if(age>=ms+90)return;
  let origin=launch.get(e);
  if(!origin)launch.set(e,origin={...lamp});
  const dx=m.x-origin.x,dy=m.y-29-origin.y;
  const side=dx<0?-1:1;
  c.save();c.translate(origin.x-actor.x,origin.y-actor.y);
  for(const i of [-1,1,0]){
    const f=clamp((age/ms-.08*Math.abs(i))/.96);
    if(!f)continue;
    const point=(u:number):[number,number]=>{
      const wave=sin(PI*u);
      return [dx*u+side*(15+i*20)*wave,dy*u+wave*((low?38:61)*i-24+sin(7*u+i*2)*10)];
    };
    const [x,y]=point(f),[px,py]=point(f-.018);
    c.save();c.globalAlpha*=clamp((ms+80-age)/95);
    // Rapid acceleration, ember filaments and flickering torn flame tips.
    const tail=clamp(f-.67);
    for(const [w,col] of [[22,"#87062eab"],[13,"#ff183f"],[5,"#ffb38f"]] as const){
      c.beginPath();c.lineCap="round";
      for(let j=0;j<=14;j++){
        const [a,b]=point(tail+(f-tail)*j/14);
        if(j===0)c.moveTo(a,b);else c.lineTo(a,b);
      }
      line(c,col,w*(i?.72:1));
    }
    if(!low)for(let j=1;j<7;j++){
      if(f<.08*j)break;
      const [a,b]=point(f-.08*j);
      star(c,a,b+sin(2*j+age/40)*14,3,ash);
    }
    c.translate(x,y);c.scale(side,1);
    c.rotate(.55*Math.atan2(y-py,Math.abs(x-px)));
    const k=(i?.84:1.18)*(.5+.5*out(4*f))*(1-.5*out((age-ms)/90));
    c.scale(k,k);
    glow(c,0,0,46,"#ff163b");
    const flick=low?0:5*sin(age/38+i);
    c.beginPath();c.moveTo(-3,-14);
    c.bezierCurveTo(17,-17,23,6,12,10);
    c.lineTo(11,17);c.lineTo(6,14);c.lineTo(3,19);c.lineTo(-1,14);c.lineTo(-6,17);
    c.bezierCurveTo(-11,7,-24,17,-31,7+flick);
    c.quadraticCurveTo(-20,10,-18,4);
    c.quadraticCurveTo(-31,-2,-33,-15-flick);
    c.quadraticCurveTo(-27,-7,-16,-8);
    c.lineTo(-20,-21+flick);c.quadraticCurveTo(-9,-13,-3,-14);
    c.fillStyle="#d50937";c.fill();line(c,"#55071d",4);line(c,"#ff6741",2);
    c.beginPath();c.ellipse(2,0,12.5,12,0,0,tau);c.fillStyle="#ffe0a9";c.fill();
    path(c,ash,-9,4,13,4,9,15,6,12,3,16,1,12,-4,14);
    path(c,"#6e0323",-10,-5,2,0,-1,6,-7,4);
    path(c,"#6e0323",14,-6,5,0,8,5,12,3);
    path(c,"#740a25",3,4,6,9,1,9);
    star(c,-4,1,2.5,rose);star(c,10,0,2,rose);
    c.restore();
  }
  c.restore();
}

// The large gold diamond stays on the chosen monster. Smaller violet brackets
// only appear on confirmed hits, even if an enemy moved during the cast.
export function harvestLock(c:C,m:Point,age:number,ms:number,low:boolean){
  c.save();c.translate(m.x,m.y-28);c.globalAlpha*=clamp((ms+640-age)/260);
  quarry(c,age,true,low);
  c.restore();
}
function quarry(c:C,age:number,main:boolean,low:boolean){
  c.save();
  const r=main?36:27,col=main?"#ffcf5e":"#ed8eff";
  c.lineJoin="round";
  for(let i=0;i<4;i++){
    c.rotate(PI/2);c.beginPath();
    c.moveTo(r-11,-r);c.lineTo(r-3,-r);c.lineTo(r,-r+3);c.lineTo(r,-r+12);
    line(c,"#310a39",6);line(c,col,3);
  }
  if(main){
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      path(c,"#ffcb58",r+11,-9,r-2,0,r+11,9);line(c,"#410d31",2);
      c.restore();
    }
    c.translate(0,low?-r:-r-4*sin(age/90));
    path(c,"#4c1134",0,-22,15,-9,0,7,-15,-9);line(c,"#27052e",6);line(c,col,3);
    path(c,ash,-8,-12,0,-7,8,-12,0,0);
  }
  c.restore();
}
