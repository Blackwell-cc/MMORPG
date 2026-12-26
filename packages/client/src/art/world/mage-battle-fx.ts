// Paints in world pixels. Shapes are seeded by their index so they stay stable
// across frames and clients, even when the renderer skips a frame.
import { FIRE_BALL, FLAME_PILLAR } from "@upclass/shared/data/mage-541.ts";
import { fireSeal, pillarGround, pillarFlames } from "./mage-fire.ts";
type Ctx = CanvasRenderingContext2D;
type Point = {x:number;y:number};
const tau = Math.PI*2;
const palette = {
  fire:["#fff4ae","#ffad3e","#e4360e","#43150e"],
  ice:["#edfaff","#70e4ff","#3486ef","#123b70"],
  lightning:["#fffaff","#acaaff","#6754f3","#272461"],
  earth:["#ffe9bd","#dc9a54","#a45522","#492414"],
  spirit:["#ffd9ff","#f488f6","#9b3ce1","#361759"],
  shield:["#e5ffff","#67ddff","#267fe8","#124472"],
  haste:["#ffebab","#7fe9a0","#358752","#184023"],
  power:["#ffe1ff","#f885dc","#973beb","#402062"],
  slow:["#d5ffff","#5ff7eb","#447beb","#15394d"],
  reveal:["#fff0b0","#ffd257","#67cb78","#614020"],
} as const;
type Element = keyof typeof palette;
type Color = typeof palette[Element];
const unit=(n:number)=>Math.min(1,Math.max(0,n));
const noise=(i:number)=>Math.sin(i*127.1+9.4)*.5+.5;
const blend=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

function stroke(c:Ctx,points:Point[],color:string,width:number) {
  c.beginPath();
  points.forEach((p,i)=>i ? c.lineTo(p.x,p.y) : c.moveTo(p.x,p.y));
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}
function poly(c:Ctx,points:Point[],color:string) {
  c.beginPath();
  points.forEach((p,i)=>i ? c.lineTo(p.x,p.y) : c.moveTo(p.x,p.y));
  c.closePath();
  c.fillStyle=color;
  c.fill();
}
function glow(c:Ctx,x:number,y:number,r:number,colors:Color) {
  if(r<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,colors[0]);
  g.addColorStop(.22,colors[1]);
  g.addColorStop(.54,colors[2]+"a0");
  g.addColorStop(1,colors[3]+"00");
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
}
function ellipse(c:Ctx,x:number,y:number,r:number,h:number,color:string,width=2,start=0,end=tau) {
  c.beginPath();
  c.ellipse(x,y,Math.max(.1,r),Math.max(.1,h),0,start,end);
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}
function crystal(c:Ctx,x:number,y:number,h:number,w:number,t:number,colors:Color) {
  const peak={x:x+w*t,y:y-h};
  const base={x,y};
  poly(c,[{x:x-w,y:y-4},peak,{x:x+w,y:y-5},base],colors[3]);
  poly(c,[peak,{x:x+w,y:y-5},base],colors[2]);
  poly(c,[{x:x-w,y:y-4},peak,base],colors[1]);
  stroke(c,[{x:x-w*.7,y:y-h*.25},peak,{x:x+w*.5,y:y-h*.24}],colors[0],1.8);
}
function arc(c:Ctx,a:Point,b:Point,seed:number,colors:Color,width:number) {
  const points=[a];
  const angle=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2;
  const d=Math.hypot(b.x-a.x,b.y-a.y);
  for(let k=1;k<9;k++){
    const p=blend(a,b,k/9), offset=(noise(k+seed)*2-1)*Math.min(d*.14,24);
    points.push({x:p.x+Math.cos(angle)*offset,y:p.y+Math.sin(angle)*offset});
  }
  points.push(b);
  stroke(c,points,colors[2]+"78",width+11);
  stroke(c,points,colors[1],width+3);
  stroke(c,points,colors[0],width);
}
function runes(c:Ctx,p:Point,r:number,time:number,colors:Color) {
  ellipse(c,p.x,p.y,r,r*.34,colors[1],2);
  ellipse(c,p.x,p.y,r*.82,r*.28,colors[2],2);
  for(let i=0;i<10;i++){
    const a=i*tau/10+time;
    const x=p.x+Math.cos(a)*r*.9,y=p.y+Math.sin(a)*r*.3;
    stroke(c,[{x:x-3,y},{x,y:y-3},{x:x+3,y},{x,y:y+3},{x:x-3,y}],colors[0],1.4);
  }
}
function burst(c:Ctx,p:Point,r:number,u:number,colors:Color,count:number) {
  c.save();
  c.globalAlpha=1-u;
  glow(c,p.x,p.y-14,r*(.55+u*.48),colors);
  ellipse(c,p.x,p.y,r*(.25+u),r*(.08+u*.34),colors[1],3.5);
  for(let i=0;i<count;i++){
    const a=i*tau/count+noise(i)*.23,v=r*(.31+noise(i+14)*.75)*u;
    const x=p.x+Math.cos(a)*v,y=p.y-12+Math.sin(a)*v*.55-32*Math.sin(u*Math.PI);
    stroke(c,[{x:x-Math.cos(a)*8,y:y-Math.sin(a)*4},{x,y}],i%3===0?colors[0]:colors[1],2+noise(i)*2);
  }
  c.restore();
}
function fireball(c:Ctx,source:Point,target:Point,u:number,size:number,colors:Color) {
  const point=blend(source,target,u);
  const a=Math.atan2(target.y-source.y,target.x-source.x);
  for(let i=9;i>=1;i--){
    const x=point.x-Math.cos(a)*i*size*.3,y=point.y-Math.sin(a)*i*size*.3+Math.sin(i*2+u*20)*i;
    c.globalAlpha=1-i*.085;
    glow(c,x,y,size*(1-i*.058),colors);
  }
  c.globalAlpha=1;
  glow(c,point.x,point.y,size,colors);
}
function utility(c:Ctx,key:Element,p:Point,u:number,seconds:number,colors:Color,radius:number) {
  const bloom=Math.min(1,u*4);
  switch(key) {
    case "shield":
      ellipse(c,p.x,p.y-30,31*bloom,44*bloom,colors[2],9);
      ellipse(c,p.x,p.y-30,30*bloom,43*bloom,colors[1],3);
      for(let i=0;i<3;i++) {
        const a=seconds*5+i*tau/3;
        glow(c,p.x+Math.cos(a)*30,p.y-30+Math.sin(a)*41,9,colors);
      }
      break;
    case "haste":
      for(let i=0;i<3;i++) {
        const a=seconds*8+i*tau/3;
        ellipse(c,p.x,p.y-12-i*17,38*bloom,11*bloom,i===0?colors[0]:colors[1],3,a,a+2.4);
      }
      break;
    case "power":
      glow(c,p.x,p.y-30,34*bloom,colors);
      for(let i=0;i<6;i++) {
        const t=(seconds*1.5+i/6)%1;
        const x=p.x+Math.cos(i*tau/6)*33*bloom;
        crystal(c,x,p.y-t*87,9+t*16,4,.6,colors);
      }
      break;
    case "slow":

      for(let i=0;i<6;i++) {
        const a=i*tau/6;
        const x=p.x+Math.cos(a)*radius*.88*bloom,y=p.y+Math.sin(a)*radius*.3*bloom;
        crystal(c,x,y,15+Math.sin(seconds*4+i)*5,7,.3,colors);
      }
      break;
    case "reveal":

      glow(c,p.x,p.y-68,36*bloom,colors);
      ellipse(c,p.x,p.y-68,24*bloom,11*bloom,colors[0],3);
      ellipse(c,p.x,p.y-68,7*bloom,9*bloom,colors[2],4);
      break;
  }
}

// As in Warrior ground strikes, the ground plane passes beneath the characters.
export function paintMageGround(c:Ctx,id:string,origin:Point,target:Point,elapsed:number,
  impact:number,radius:number,beats:readonly number[],reduced:boolean) {
  if(id===FIRE_BALL || id===FLAME_PILLAR) {
    fireSeal(c,origin,elapsed,impact,reduced,true);
    if(id===FLAME_PILLAR) pillarGround(c,target,elapsed,impact,radius,beats,reduced);
    return;
  }
  const [,key,stage]=id.split(".");
  if(!key || !Object.hasOwn(palette,key) || elapsed<0)return;
  const element=key as Element, colors=palette[element], after=elapsed-impact;
  c.save();
  if(after<0) {
    const t=unit(elapsed/impact);
    c.globalAlpha=.25+t*.65;
    runes(c,origin,16+t*30,reduced ? 0 : t*2,colors);
    if(stage==="advanced" || key==="earth"){
      c.globalAlpha=.62;
      runes(c,target,radius*(.36+t*.63),reduced ? 0 : -t*.8,colors);
    }
  } else if(key==="slow" || key==="reveal") {
    const duration=key==="slow"?4100:1250;
    if(after<duration) {
      const t=unit(after/340);
      c.globalAlpha=Math.min(.9,(duration-after)/420);
      runes(c,origin,key==="slow"?radius*t:radius*(.16+.84*unit(after/duration)),reduced?0:after/1400,colors);
    }
  } else if(stage==="advanced" || key==="earth" || key==="fire") {
    const t=unit(after/850);
    const tail=after-((beats.at(-1) ?? impact)-(beats[0] ?? impact));
    if(tail<850) {
      c.globalAlpha=.75*unit(1-tail/850);
      const r=radius*(.54+t*.46);
      ellipse(c,target.x,target.y,r,r*.34,colors[2],6);
      ellipse(c,target.x,target.y,r,r*.34,colors[1],2);
      if(key==="earth") for(let i=0;i<10;i++){
        const a=i*tau/10;
        stroke(c,[target,{x:target.x+Math.cos(a+.2)*r*.56,y:target.y+Math.sin(a+.2)*r*.18},
          {x:target.x+Math.cos(a)*r,y:target.y+Math.sin(a)*r*.34}],colors[2],2.8);
      }
    }
  }
  c.restore();
}

export function paintMageCast(c:Ctx,id:string,source:Point,origin:Point,target:Point,
  elapsed:number,impact:number,radius:number,beats:readonly number[],rank:number,reduced:boolean) {
  if (id===FLAME_PILLAR) return pillarFlames(c,target,elapsed,radius,beats,reduced);
  const [,key,stage]=id.split(".");
  if(!key || !Object.hasOwn(palette,key) || elapsed<0)return;
  const element=key as Element, colors=palette[element];
  const advanced=stage==="advanced";
  const tier=stage==="3"?1.45:stage==="2"?1.17:1;
  const cast=uPhase(elapsed,impact);
  c.save();
  c.lineCap="round";
  if(elapsed<impact) {
    if(!reduced) {
      c.globalAlpha=.9;
      glow(c,source.x,source.y,12+cast*19,colors);

    }
  } else if(!stage) {
    const duration=element==="slow"?4200:element==="reveal"?1250:1700;
    const age=elapsed-impact;
    if(age<duration){
      c.globalAlpha=Math.min(.9,1-age/duration);
      utility(c,element,origin,unit(age/650),age/1000,colors,Math.min(radius,260));
    }
  }
  if(stage && !advanced && !reduced && elapsed<impact) {
    const u=unit((cast-.24)/.76);
    if(cast>.24) switch(element) {
      case "fire": fireball(c,source,target,u,24*tier,colors); break;
      case "ice":
        for(let i=0;i<12;i++){
          const f=(i+1)/12;
          const rise=unit((u-f+.13)*9);
          if(!rise)continue;
          const p=blend(origin,target,f);
          crystal(c,p.x,p.y,Math.max(1,(18+i*3)*rise*tier),9+i*.55,.5,colors);
        }
        break;
      case "lightning": arc(c,source,blend(source,target,u),Math.floor(elapsed/46)*9,colors,2*tier); break;
      case "earth": break;
      case "spirit":{
        const p=blend(source,target,u);
        glow(c,p.x,p.y,27*tier,colors);
        for(let i=0;i<3;i++) {
          const a=u*17+i*tau/3;
          ellipse(c,p.x,p.y,22*tier,12*tier,colors[1],2,a,a+1.6);
        }
        break;
      }
    }
  }
  if(advanced) {
    for(const [i,beat] of beats.entries()){
      const when=impact+(beat-(beats[0] ?? beat));
      const age=elapsed-when, p={x:target.x+(i?Math.cos(i*3.3)*radius*.42:0),y:target.y+(i?Math.sin(i*3.3)*radius*.19:0)};
      if(age < -340 || age>740)continue;
      c.globalAlpha=age<0?.85:1-unit(age/740);
      const u=unit((age+340)/340);
      const r=radius*(rank===10?1:.82);
      switch(element) {
        case "fire":
          if(age<0 && !reduced) fireball(c,{x:p.x-155,y:p.y-260},p,u,rank===10?59:31,colors);
          if(age>=0)burst(c,p,r,unit(age/740),colors,rank===10?35:18);
          break;
        case "ice":

          for(let k=0;k<12;k++){
            const x=p.x+(noise(k+i*12)-.5)*r*1.8;
            const y=p.y+Math.sin(k*2)*r*.28;
            crystal(c,x,y-(age<0?(1-u)*130:0),28+noise(k+4)*24,8,.36,colors);
          }
          break;
        case "lightning":

          if(age>-45 && age<310) {
            for(let k=0;k<5;k++){
              const x=p.x+(noise(k+i*5)-.5)*r*1.55;
              arc(c,{x:p.x+(x-p.x)*.28,y:p.y-195},{x,y:p.y+Math.sin(k*2.5)*r*.32},k*11+i*4,colors,k===0?5:2);
            }
          }
          break;
        case "earth":
          if(age>=0) rockBurst(c,p,r,unit(age/740),colors,11);
          break;
      }
    }
  }
  c.restore();
}

function uPhase(elapsed:number,impact:number) {
  return unit(elapsed/Math.max(1,impact));
}
function rockBurst(c:Ctx,p:Point,r:number,u:number,colors:Color,count:number) {
  burst(c,p,r,u,colors,count*2);
  for(let i=0;i<count;i++){
    const a=i*tau/count;
    const x=p.x+Math.cos(a)*r*(.19+noise(i)*.62)*u;
    const y=p.y+Math.sin(a)*r*.32*u;
    const height=(21+noise(i+14)*59)*Math.sin(Math.PI*Math.max(.02,u));
    crystal(c,x,y,height,8+noise(i)*9,Math.cos(a),colors);
    stroke(c,[p,{x:(p.x+x)/2+8,y:(p.y+y)/2-6},{x,y}],colors[2],2);
  }
}

export function paintMageImpact(c:Ctx,id:string,p:Point,from:Point,age:number,radius:number) {
  const [,key,stage]=id.split(".");
  if(age<0 || age>=580 || !key || !Object.hasOwn(palette,key)) return;
  const colors=palette[key as Element], u=age/580;
  const r=Math.max(33,Math.min(110,radius));
  c.save();
  c.globalAlpha=1-u;
  switch(key) {
    case "fire": {
      burst(c,p,stage==="advanced"?r*.58:r,u,colors,stage==="3"?28:17);
      for(let i=0;i<(stage==="3"?12:7);i++) {
        const a=i*2.4;
        const x=p.x+Math.cos(a)*r*(.18+u*.52), y=p.y+Math.sin(a)*r*.29-26-u*46;
        glow(c,x,y,(18+noise(i)*24)*(1-u*.48),colors);
        if(u>.24){
          c.save();
          c.globalAlpha=.42*(1-u);
          c.fillStyle=colors[3];
          c.beginPath();
          c.ellipse(x,y-10,12+u*13,6+u*10,0,0,tau);
          c.fill();
          c.restore();
        }
      }
      break;
    }
    case "ice":
      burst(c,p,43,u,colors,9);
      for(let i=0;i<6;i++) crystal(c,p.x+(i-2.5)*12,p.y+Math.abs(i-2.5)*4,Math.sin(Math.PI*u)*(22+i*5),7,.35,colors);
      break;
    case "lightning":
      if(u<.48)arc(c,from,{x:p.x,y:p.y-19},Math.floor(age/45),colors,stage==="3"?5:2);
      burst(c,p,42,u,colors,13);
      break;
    case "earth": rockBurst(c,p,r,u,colors,stage==="3"?11:7); break;
    case "spirit":
      burst(c,p,stage==="3"?r:44,u,colors,16);
      ellipse(c,p.x,p.y-19,10+r*.65*u,12+r*.48*u,colors[0],3);
      break;
  }
  c.restore();
}

export function paintMageStatus(c:Ctx,status:string,p:Point,age:number,remaining:number) {
  c.save();
  c.globalAlpha=Math.min(.85,remaining/260);
  switch(status) {
    case "freeze":
      for(let i=0;i<5;i++) crystal(c,p.x+(i-2)*10,p.y+3,46+noise(i)*17,9,(i-2)*.24,palette.ice);
      ellipse(c,p.x,p.y,33,11,palette.ice[0],2);
      break;
    case "chill":
      ellipse(c,p.x,p.y,26,8,palette.ice[1],2);
      for(let i=0;i<4;i++) glow(c,p.x+(i-1.5)*13,p.y-9-(age*.037+i*11)%32,5,palette.ice);
      break;
    case "burn":
      for(let i=0;i<5;i++) {
        const t=(age*.0022+i*.2)%1;
        glow(c,p.x+(i-2)*7+Math.sin(t*6+i)*4,p.y-7-t*35,10*(1-t)+3,palette.fire);
      }
      break;
    case "shock":
      arc(c,{x:p.x-15,y:p.y-32},{x:p.x+16,y:p.y-9},Math.floor(age/95),palette.lightning,1.5);
      break;
    case "stagger": case "stun":
      for(let i=0;i<3;i++) {
        const a=age*.008+i*tau/3;
        glow(c,p.x+Math.cos(a)*23,p.y-54+Math.sin(a)*7,7,palette.earth);
      }
      break;
  }
  c.restore();
}
