import { DAGGERS as D, SHADOW_SPLASH, type KnifeMove } from "@upclass/shared/data/assassin.ts";
import { UNIT } from "./units.ts";
type Ctx=CanvasRenderingContext2D;
const tau=Math.PI*2;
const clamp=(x:number)=>Math.max(0,Math.min(x,1));
const palettes={
  wind:["#048fac","#54f5ee","#d6ffb0"],
  poison:["#135950","#64f89d","#e1ff65"],
  dark:["#341252","#af64ff","#ff538a"],
} as const;

function glow(c:Ctx,x:number,y:number,r:number,color:string) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+"af");g.addColorStop(.48,color+"56");g.addColorStop(1,color+"00");
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function shard(c:Ctx,x:number,y:number,a:number,size:number,color:string) {
  c.save();c.translate(x,y);c.rotate(a);
  c.fillStyle=color;c.beginPath();c.moveTo(-size,0);c.lineTo(0,-size*.27);c.lineTo(size,0);c.lineTo(0,size*.27);c.fill();
  c.restore();
}
// Both halves use the same helix, clipped in depth so it wraps the hands.
function cyclone(c:Ctx,front:boolean,ms:number,r:number,hit:number,calm:boolean) {
  const n=5, turn=calm?0:ms*.0148;
  for(let i=0;i<n;i++) {
    const phase=turn+tau*i/n;
    const rad=r*(.8+.17*i/(n-1));
    const h=98*i/n;
    const path=(u:number)=>{
      const a=phase-u*3.9;
      return {x:rad*Math.cos(a)*(1-u*.21),y:rad*.39*Math.sin(a)-h-14-u*32,z:Math.sin(a)};
    };
    const segments: {x:number;y:number;weight:number}[][]=[];
    let segment:typeof segments[number] | undefined;
    for(let j=0;j<=56;j++){
      const u=j/56,p=path(u);
      if((p.z>=0)!==front){segment=undefined;continue;}
      if(!segment){segment=[];segments.push(segment);}
      segment.push({x:p.x,y:p.y,weight:Math.sin(Math.PI*u)*(1-u*.6)});
    }
    const ribbon=(w:number,col:string,offset:number)=>{
      c.fillStyle=col;c.beginPath();
      for(const strip of segments){
        c.moveTo(strip[0]!.x,strip[0]!.y+offset);
        for(const p of strip)c.lineTo(p.x,p.y+offset+w*p.weight);
        for(let j=strip.length-1;j>=0;j--){
          const p=strip[j]!;
          c.lineTo(p.x,p.y+offset-w*p.weight);
        }
        c.closePath();
      }
      c.fill();
    };
    c.save();
    if(front)c.globalAlpha*=.74;
    ribbon(17+hit*5,"#008ace55",3);
    ribbon(11+hit*4,i%2?"#73ffc599":"#32e8ffb0",0);
    ribbon(4+hit*2,"#edffff",-2);
    ribbon(1.7,"#beffb5",13);
    c.restore();
    const tip=path(.065);
    if((tip.z>=0)===front){
      glow(c,tip.x,tip.y,23,"#61ffed");
      shard(c,tip.x,tip.y,Math.atan2(.39*Math.cos(phase),-Math.sin(phase)),15,"#ffffff");
    }
  }
  if(calm)return;
  for(let i=0;i<42;i++){
    const a=turn*.72+i*2.4;
    if((Math.sin(a)>=0)!==front)continue;
    const u=(i*.37+ms/780)%1, radius=r*(.55+u*.5);
    shard(c,radius*Math.cos(a),radius*.37*Math.sin(a)-u*146,a+1.3,2+5*Math.sin(u*Math.PI),i%2?"#cfff9a":"#d5ffff");
  }
}

// A flat cut with two opposed leading edges, separated into front and back halves.
function sweep(c:Ctx,phase:number,r:number,front:boolean,venom:boolean,power:number){
  const colors=venom?["#2363249a","#6dff32","#dfff86"]:["#009bdf95","#3dfbe8","#dbfffc"];
  c.save();c.translate(0,-34);c.scale(1,venom?.34:.71);
  for(let hand=0;hand<(venom?1:2);hand++){
    const end=phase+hand*Math.PI;
    for(const [w,col] of [[27,colors[0]!],[15,colors[1]!],[7,colors[2]!],[2,"#ffffff"]] as const){
      c.fillStyle=col;c.beginPath();
      for(let i=0;i<=80;i++){
        const u=i<=40?i/40:(80-i)/40;
        const a=end-u*(venom?3.05:2.68);
        const radius=r*(1-.18*u*u)-(i>40?w*power*Math.sin(Math.PI*u)**.55:0);
        const y=Math.sin(a)*radius;
        c.lineTo(Math.cos(a)*radius,front?Math.max(y,0):Math.min(y,0));
      }
      c.closePath();c.fill();
    }
    if((Math.sin(end)>=0)===front){
      const x=Math.cos(end)*r,y=Math.sin(end)*r;
      glow(c,x,y,24,colors[1]!);
      shard(c,x,y,end+1.57,17,"#ffffff");
    }
  }
  c.restore();
}

function twinSlash(c:Ctx,m:KnifeMove,ms:number,r:number,front:boolean,calm:boolean) {
  for(const b of m.beats){
    const age=ms-b.atMs;
    if(age< -150 || age>=150)continue;
    const u=(age+150)/300;
    c.save();
    c.globalAlpha*=Math.sin(u*Math.PI)**.65;
    const radius=r*(calm?1:.42+.58*(1-(1-clamp(u*2))**2));
    sweep(c,calm?.45:tau*u,radius,front,false,1.15);
    if(!calm && age>=0){
      c.globalAlpha*=1-age/150;
      c.scale(1,.88);
      for(let i=0;i<16;i++){
        const a=tau*i/16+.1;
        if((Math.sin(a)>0)===front)shard(c,Math.cos(a)*(r+age*.14),Math.sin(a)*(r+age*.14)-15,a,9,i%2?"#efffff":"#66ffd1");
      }
    }
    c.restore();
  }
}

// Split the persistent speed buff at the character's depth.
export function windOrbit(c:Ctx,now:number,front:boolean,calm:boolean){
  c.save();
  for(let i=0;i<3;i++){
    const head=i*tau/3+(calm?.3:now*4.3);
    for(let j=0;j<15;j++){
      const a=head-j*.079;
      if((Math.sin(a)>=0)!==front)continue;
      const x=49*Math.cos(a),y=18*Math.sin(a)-38+8*Math.cos(a*2);
      c.globalAlpha=(1-j/15)*.93;
      if(!j)glow(c,x,y,16,"#60ffcf");
      shard(c,x,y,Math.atan2(18*Math.cos(a)-16*Math.sin(2*a),-49*Math.sin(a)),j?5:11,j?"#59ffd6":"#f2ffcf");
    }
  }
  c.restore();
}

function rise(c:Ctx,t:number,front:boolean,calm:boolean){
  c.save();
  c.globalAlpha*=Math.sin(Math.PI*t);
  for(let i=0;i<(calm?6:14);i++){
    const a=i*2.4+(calm?0:t*.9);
    if((Math.sin(a)>0)!==front)continue;
    const x=44*Math.cos(a),y=19*Math.sin(a);
    const h=(calm?45:t*147)*(1+i%4*.12);
    const beam=c.createLinearGradient(x,y,x,y-h);
    beam.addColorStop(0,"#a2ffdd00");beam.addColorStop(.3,"#4bffc882");beam.addColorStop(1,"#eeffff00");
    c.fillStyle=beam;c.fillRect(x-4,y-h,8,h);
    shard(c,x,y-h*.74,-1.46,9,i%2?"#8bffe7":"#eeffb0");
  }
  c.restore();
}

export function technique(c:Ctx,m:KnifeMove,ms:number,angle:number,front:boolean,calm:boolean){
  if(ms<=0||ms>=m.durationMs)return;
  const [edge,light,spark]=palettes[m.element],id=m.moveId;
  const t=ms/m.durationMs, r=(id===D.lunge.id?SHADOW_SPLASH:m.beats[0]!.reach||80)/UNIT;
  const hit=Math.max(...m.beats.map(b=>clamp(1-Math.abs(ms-b.atMs)/120)));
  const scale=.55+.45*clamp(ms/135);
  c.save();
  c.globalAlpha*=clamp(ms/78)*clamp((m.durationMs-ms)/148)*(calm?.66:1);
  if(!front){
    c.save();c.scale(scale,.48*scale);
    glow(c,0,0,Math.min(92,r),edge);
    for(const radius of [34,53,58]){
      c.beginPath();c.arc(0,0,radius,0,tau);
      c.lineWidth=radius===53?2:1;c.strokeStyle=radius===53?light:spark;c.stroke();
    }
    c.rotate(calm?0:t*1.8);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      c.beginPath();c.arc(0,0,50,0,.64);c.lineWidth=4;c.strokeStyle=edge;c.stroke();
      c.lineWidth=1.6;c.strokeStyle=light;c.stroke();
      c.beginPath();c.moveTo(40,0);c.lineTo(28,27);c.lineTo(0,40);
      c.strokeStyle=spark;c.lineWidth=1;c.stroke();
      shard(c,50,0,0,i%2?6:12,"#ffffff");
    }
    c.restore();
  }
  if(m.element==="wind"){
    if(id===D.step.id)rise(c,t,front,calm);
    else if(id===D.spin.id)twinSlash(c,m,ms,r,front,calm);
    else cyclone(c,front,ms,r*scale,hit,calm);
  } else if(id===D.venom.id){
    const u=clamp((ms-m.beats[0]!.atMs+95)/262);
    if(u>0 && u<1){
      c.save();
      c.globalAlpha*=Math.sin(Math.PI*u)**.55;
      const side=Math.cos(angle)<0?-1:1;
      c.translate(.13*r*Math.cos(angle),.56*r*Math.sin(angle));
      c.scale(side,1);
      sweep(c,calm?2.25:-.5+3.2*clamp(u*1.55),r,front,true,1.7);
      if(front && !calm)for(let i=0;i<19;i++){
        const x=(2*i/18-1)*r,y=-34+Math.sin(i*3.7)*u*40;
        shard(c,x,y,.05,3+5*u,i%2?spark:light);
      }
      c.restore();
    }
  }
  if(front && m.element==="dark") shadowCuts(c,m,ms,angle,r,calm);
  c.restore();
}

export function statusGlyph(c:Ctx,x:number,y:number,mark:boolean,age:number,remaining:number){
  c.save();c.translate(x,y+2*Math.sin(age*4));
  c.globalAlpha*=clamp(remaining*4);
  const color=mark?"#df75ff":"#a6fd60";
  glow(c,0,0,17,color);
  if(mark){
    c.fillStyle="#351743";c.strokeStyle=color;c.lineWidth=1.7;
    c.beginPath();c.moveTo(0,-10);c.lineTo(8,0);c.lineTo(0,10);c.lineTo(-8,0);c.closePath();c.fill();c.stroke();
    for(const a of [-.75,.75])shard(c,0,0,a,8,"#ffd4fa");
  }else{
    c.fillStyle="#baff64";c.strokeStyle="#133427";c.lineWidth=2.3;
    c.beginPath();c.moveTo(-6,5);c.bezierCurveTo(-16,1,-12,-12,0,-12);
    c.bezierCurveTo(12,-12,16,1,6,5);c.lineTo(6,10);c.lineTo(-6,10);c.closePath();c.fill();c.stroke();
    c.fillStyle="#102f24";
    for(const sign of [-1,1]){
      c.beginPath();c.ellipse(4.8*sign,-1,3.35,3.05,-sign*.25,0,tau);c.fill();
      c.fillRect(2*sign-.7,6,1.5,4);
    }
    c.beginPath();c.moveTo(0,1);c.lineTo(2,4);c.lineTo(-2,4);c.fill();
  }
  c.restore();
}

// Spawn two independent smoke blooms. No travel streak between the endpoints.
export function blinkSmoke(c:Ctx,ms:number,arrival:boolean,calm:boolean){
  const t=clamp(ms/(arrival?380:520)), rise=1-(1-t)**3;
  c.save();
  c.globalAlpha*=1-t;
  c.translate(0,-24);
  if(!calm){
    for(let i=0;i<13;i++){
      const a=i*2.4, d=(20+9*(i%4))*rise;
      const x=d*Math.cos(a), y=.58*d*Math.sin(a)-rise*(12+11*(i%5));
      const radius=15+rise*(i%3+1)*7;
      const g=c.createRadialGradient(x,y,0,x,y,radius);
      g.addColorStop(0,arrival?"#35205fdb":"#170d32f0");
      g.addColorStop(.61,i%2?"#32174797":"#65289096");g.addColorStop(1,"#31135700");
      c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
  }
  const n=calm?3:10;
  for(let i=0;i<n;i++){
    const a=i*tau/n, x=(calm?25:50*rise)*Math.cos(a);
    shard(c,x,Math.sin(a)*20-30*rise,-1.3,4+10*(1-t),i%2?"#dfb6ff":"#ff5793");
  }
  if(t<.48){
    c.globalAlpha*=1-t/.48;
    glow(c,0,-18,60,"#bf53ff");
    c.translate(0,-26);c.rotate(-1.34);c.scale(1,.28);
    shard(c,0,0,0,77,"#b948f9");
    shard(c,0,0,0,59,"#fff6ff");
  }
  c.restore();
}

// Shards start at the marked monster. This event is only sent on consumption.
export function breakShadow(c:Ctx,x:number,y:number,t:number,calm:boolean){
  const e=1-(1-t)**2;
  c.save();c.translate(x,y-31);
  c.globalAlpha*=clamp((1-t)*2);
  glow(c,0,0,78-34*t,"#ff2574");
  c.save();c.globalAlpha*=1-e;
  shard(c,0,0,-.9,94,"#fff1fe");shard(c,0,0,.65,81,"#ff99ed");
  c.restore();
  for(let i=0;i<(calm?6:18);i++){
    const a=i*2.4, radius=(9+e*(65+i%5*14))*(calm?.54:1);
    c.save();c.rotate(a);
    c.strokeStyle=i%2?"#ff8db8":"#e6aeff";c.lineWidth=1.6;
    c.beginPath();c.moveTo(radius*.4,0);c.lineTo(radius*.65,4);c.lineTo(radius*.8,-2);c.lineTo(radius,0);c.stroke();
    c.translate(radius,0);c.rotate(e*(i%3-1)*2);
    shard(c,0,0,.18,10+i%3*3,"#441254");
    shard(c,-2,0,.18,8+i%3*3,i%2?"#fc377f":"#c771ff");
    shard(c,0,-1,.18,5,"#fff6ff");c.restore();
  }
  c.restore();
}

function shadowCuts(c:Ctx,m:KnifeMove,ms:number,angle:number,r:number,calm:boolean){
  const night=m.moveId===D.night.id, cross=m.moveId===D.cross.id;
  const last=m.beats.at(-1)!.atMs;
  if(night){
    c.save();c.translate(0,-33);c.scale(1,.68);
    const aura=c.createRadialGradient(0,0,r*.24,0,0,r*1.14);
    aura.addColorStop(0,"#22093b00");aura.addColorStop(.65,"#23033188");aura.addColorStop(1,"#9a27c500");
    c.fillStyle=aura;c.fillRect(-r*1.2,-r*1.2,r*2.4,r*2.4);
    if(!calm)for(let i=0;i<16;i++){
      const a=tau*i/16+ms*.005;
      shard(c,r*Math.cos(a),r*Math.sin(a),a+1.38,7+i%4*3,i%3?"#e063ff":"#ff4d87");
    }
    c.restore();
  }
  for(const [i,b] of m.beats.entries()){
    const age=ms-b.atMs, finisher=night && b.atMs===last;
    const life=cross ? 465 : finisher ? 230 : night ? 156 : 235;
    if(age< -65 || age>=life)continue;
    const draw=clamp((age+65)/88), fade=clamp(1-age/life);
    const arc=night ? [-.6,.72,-1.08,.31,-.8][i]! : i%2?.8:-.8;
    const x=night?0:Math.cos(angle)*r*.52,y=(night?0:Math.sin(angle)*r*.52)-32;
    const width=night?r*(finisher?1.53:1.24):cross?r*1.26:r*1.1;
    const bend=night?(i%2?27:-27):cross?0:-21;
    c.save();c.translate(x,y);c.rotate((cross?0:angle)+arc);c.scale(i%2?-1:1,1);
    c.globalAlpha*=fade*clamp(draw*2);
    const tip=width*(2*draw-1);
    const height=finisher?1.65:cross?1.24:1;
    for(const [weight,color] of [[32,"#2f0042cd"],[23,"#7822cedb"],[13,i%2?"#ff307b":"#d854ff"],[7,"#ff9cde"],[3.5,"#fffaff"]] as const){
      const h=height*weight*(.35+.65*fade);
      c.fillStyle=color;c.beginPath();c.moveTo(-width,0);
      c.quadraticCurveTo(0,bend-h,tip,0);c.quadraticCurveTo(0,bend+h,-width,0);c.fill();
    }
    if(!calm){
      glow(c,tip,0,27,finisher?"#ff3388":"#d957ff");
      for(let j=0;j<9;j++){
        const v=j/9, offset=(j%2?1:-1)*(12+(1-fade)*32);
        shard(c,(2*v-1)*width,offset+2*bend*v*(1-v),.04,5+j%3*5,"#f6cdff");
      }
    }
    c.restore();
    if(finisher && age>=0){
      c.save();c.globalAlpha*=fade;
      c.save();c.translate(0,-29);c.scale(1,.62);
      const radius=r*(.76+.45*(1-fade));
      for(let j=0;j<6;j++){
        c.rotate(tau/6);
        c.beginPath();c.arc(0,0,radius,.05,.91);
        c.lineWidth=10;c.strokeStyle="#8d27ed99";c.stroke();
        c.lineWidth=4;c.strokeStyle="#ff458d";c.stroke();
        c.lineWidth=1.6;c.strokeStyle="#fff4ff";c.stroke();
      }
      c.restore();
      glow(c,0,-28,88,"#ff447e");
      for(let j=0;j<12;j++){
        const a=j*tau/12+.1, d=r*(1-fade*.66);
        shard(c,Math.cos(a)*d,.58*Math.sin(a)*d-28,a,18*fade,"#fff2fe");
      }
      c.restore();
    }
  }
}
