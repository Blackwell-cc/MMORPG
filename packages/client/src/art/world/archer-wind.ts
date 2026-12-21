import { ARCHER_SEED, ARCHER_BRAND, STORM, WING_TIME, ARCHER_PIERCE, ARCHER_VOLLEY, PIERCE_PATH, SHAFT } from "@upclass/shared/data/archer.ts";
import { durationS, paintCast, sealAngle } from "./codex/warrior-v99g/warrior-play-v99f/cast.mjs";
import { TAU, clamp, ease } from "./codex/warrior-v99g/warrior-play-v99f/ink.mjs";

type Ctx = CanvasRenderingContext2D;
const white = "#fffaff", lilac = "#e3caff", violet = "#af6aff";

function bloom(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.save();
  c.translate(x,y);
  c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color); g.addColorStop(1,"#8c39ff00");
  c.fillStyle=g; c.fillRect(-1,-1,2,2);
  c.restore();
}

function star(c: Ctx, x: number, y: number, size: number) {
  c.save(); c.translate(x,y); c.scale(size,size);
  c.beginPath();
  c.moveTo(0,-1); c.quadraticCurveTo(.09,-.12,.75,0);
  c.quadraticCurveTo(.09,.12,0,1); c.quadraticCurveTo(-.09,.12,-.75,0);
  c.quadraticCurveTo(-.09,-.12,0,-1);
  c.fillStyle=white; c.fill(); c.restore();
}

// The ground pass sits behind the actor, so the bow and target remain readable.
export function wingGust(c: Ctx, remainingMs: number, calm: boolean, moving: boolean, shooting: boolean) {
  const t = Math.max(0, (WING_TIME.durationMs - remainingMs)/1000);
  const fade = ease(remainingMs/320);
  const open = calm ? 1 : ease(t/.26);
  const pulse = calm ? 0 : Math.sin(t * (moving ? 9 : 5));
  const flare = calm ? 0 : open * (1-ease((t-.36)/.54));
  if (!shooting && t < .6) windSeal(c,t,false,calm);
  c.save();
  c.globalAlpha *= fade * open;
  // A low pair of wind currents follow the moving feet for the full buff.
  c.save();
  c.scale(1,.42);
  c.rotate(calm ? 0 : -t*2.5);
  for (let i=0; i<2; i++) {
    c.rotate(Math.PI);
    const radius=72+flare*13;
    c.beginPath(); c.arc(0,0,radius,0,2.2);
    c.strokeStyle="#9b6dffbb"; c.lineWidth=7; c.stroke();
    c.strokeStyle="#fffaffee"; c.lineWidth=2.5; c.stroke();
    // The low violet orbit stays distinct beneath the higher fire wisps.
    c.save(); c.translate(radius,0); c.rotate(calm ? 0 : t*2.5);
    c.scale(1,2.38);
    bloom(c,0,0,21,21,"#cb96ff");
    star(c,0,0,11+flare*3);
    c.restore();
  }
  c.restore();
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    c.translate(14,-57+2*pulse);
    c.rotate(.38*(1-open)-.19*flare-.055*pulse);
    const size = .78 + .36*flare + (moving ? .08 : 0);
    c.scale(size,size);
    bloom(c,36,-15,57,42,"#9e4dffbb");
    const plume = c.createLinearGradient(8,8,69,-36);
    plume.addColorStop(0,"#8749e0b0"); plume.addColorStop(.62,"#c697fff5"); plume.addColorStop(1,white);
    // Taper the four primaries individually and let the tips lag behind the leading edge.
    for(let j=3; j>=0; j--) {
      c.save(); c.rotate(j*(.236+.025*flare));
      const span = 84-j*10;
      c.beginPath(); c.moveTo(0,7);
      c.bezierCurveTo(15,-25,49-j*5,-9,span,-49+j*3);
      c.bezierCurveTo(span-10,-16,35,-2,0,15);
      c.closePath();
      c.fillStyle=plume; c.fill();
      c.lineJoin="round"; c.strokeStyle="#6638c5"; c.lineWidth=3.6; c.stroke();
      c.strokeStyle=white; c.lineWidth=1.65; c.stroke();
      c.restore();
    }
    c.beginPath(); c.moveTo(6,4); c.quadraticCurveTo(33,-18,55,-15);
    c.quadraticCurveTo(33,-10,6,14); c.fillStyle="#fff9e8"; c.fill();
    star(c,46,-13,7+3*flare);
    if (!calm) for(let j=0;j<4;j++) {
      const u = (j*.25+t*(moving?1.27:.72))%1;
      star(c,38+54*u,-15-42*u+9*Math.sin(j*5+t*3),Math.sin(Math.PI*u)*5);
    }
    c.restore();
  }
  c.restore();
}

// Use the actual V99g compass and its counter-rotating bands. Tint only its
// isolated pixels so neither the floor nor another class's seal changes colour.
let stamp: Ctx | undefined;
export function windSeal(c: Ctx, t: number, pierce: boolean, calm: boolean, fire=false, seed=false) {
  const move=seed ? ARCHER_SEED : fire ? ARCHER_BRAND : pierce ? ARCHER_PIERCE : ARCHER_VOLLEY;
  const release=move.beats[0]!.atMs/1000;
  const tail=move.durationMs/1000-release;
  if (t<0 || t>=move.durationMs/1000) return;
  if (!stamp) {
    const layer=document.createElement("canvas");
    layer.width=512; layer.height=288;
    stamp=layer.getContext("2d")!;
    stamp.setTransform(2,0,0,2,256,144);
  }
  const g=stamp;
  g.clearRect(-128,-72,256,144);
  // Fit V99g's tail to the recovery of this skill, with no residual ring on a basic.
  const clock=t<=release ? t : release+(t-release)*durationS/tail;
  paintCast(g,clock,{x:0,y:0,contactS:release},calm);
  g.save();
  g.globalCompositeOperation="source-in";
  const tint=g.createLinearGradient(-45,-57,35,57);
  tint.addColorStop(0,seed ? "#22a960" : fire ? "#d41c09" : "#9341ff"); tint.addColorStop(.21,seed ? "#efffa4" : fire ? "#fff38a" : white);
  tint.addColorStop(.49,seed ? "#6df98a" : fire ? "#ff6c0f" : "#ad71ff"); tint.addColorStop(.68,seed ? "#fffad4" : fire ? "#ffdb70" : "#fbf4ff");
  tint.addColorStop(1,seed ? "#03ce84" : fire ? "#f62d00" : "#a353ff");
  g.fillStyle=tint; g.fillRect(-128,-72,256,144);
  g.restore();

  const alpha=ease(t/.095)*(1-ease((t-release-.08)/(tail-.08)));
  const burst=calm ? 0 : ease((t-release+.07)/.09)*(1-ease((t-release)/.21));
  const k=seed ? .93 : fire ? 1 : pierce ? 1.08 : .81;
  c.save(); c.scale(k,k);
  c.globalAlpha*=pierce || fire || seed ? 1 : .79;
  if (fire) {
    c.save(); c.globalAlpha*=alpha; c.scale(1,.52);
    const glow=c.createRadialGradient(0,0,25,0,0,122);
    glow.addColorStop(0,"#f0440a36"); glow.addColorStop(.75,"#ff3d0bb8"); glow.addColorStop(1,"#fe260000");
    c.fillStyle=glow; c.fillRect(-122,-122,244,244); c.restore();
  } else if (seed) bloom(c,0,0,128,67,`rgba(12,238,115,${alpha*(.64+.25*burst)})`);
  else bloom(c,0,0,124,64,`rgba(116,48,239,${alpha*(.46+.32*burst)})`);
  c.drawImage(g.canvas,-128,-72,256,144);
  c.globalAlpha*=alpha;
  c.save(); c.scale(1,.53); c.rotate(sealAngle(clock,calm));
  for(let i=0;i<4;i++) {
    c.rotate(TAU/4);
    c.beginPath(); c.moveTo(47,-5);
    c.bezierCurveTo(68,8,64,46,9,60);
    c.quadraticCurveTo(51,40,47,-5);
    c.fillStyle=seed ? "#e3ff78" : fire ? "#ffad2a" : "#f5dcffdc"; c.fill();
    c.beginPath(); c.arc(0,0,106+burst*8,.09,1.13);
    c.strokeStyle=seed ? "#19dc74" : fire ? "#ff3800" : violet; c.lineWidth=fire ? 6 : 3; c.stroke();
    c.strokeStyle=white; c.lineWidth=1.3; c.stroke();
    star(c,96+burst*9,0,12);
  }
  c.restore();
  if(!calm) for(let i=0;i<10;i++){
    const u=(i*.373+t*1.7)%1, a=i*2.4+t*2.4;
    const x=Math.cos(a)*(85+burst*18), y=Math.sin(a)*43-65*u;
    c.save(); c.globalAlpha*=Math.sin(Math.PI*u);
    c.strokeStyle=seed ? "#95fc75" : fire ? "#ff7100" : lilac; c.lineWidth=fire ? 3 : 1.6;
    c.beginPath(); c.moveTo(x,y+8); c.lineTo(x+3,y-3); c.stroke();
    star(c,x+3,y-3,3+i%5); c.restore();
  }
  c.restore();
}

// Local to the current serving (after walking, aiming and mirroring the rig).
export function windDraw(c: Ctx, progress: number, calm: boolean) {
  const u=ease((progress-.29)/.67);
  if (!u) return;
  c.save();
  c.globalAlpha*=u*(calm ? .56 : 1);
  c.translate(SHAFT*.9,0);
  bloom(c,-6,0,36,13+u*15,"#ae64ffed");
  c.strokeStyle=white; c.lineWidth=2.4;
  c.beginPath(); c.moveTo(-SHAFT*.57,0); c.lineTo(10,0); c.stroke();
  if (!calm) for (const sign of [-1,1]) {
    c.save(); c.scale(1,sign);
    c.beginPath(); c.moveTo(-33,44-30*u);
    c.bezierCurveTo(-12,18+24*(1-u),1,19*(1-u),9,0);
    c.quadraticCurveTo(-14,20-20*u,-33,44-30*u);
    c.fillStyle=lilac; c.fill();
    for (let i=0;i<4;i++){
      const q=(i*.25+progress*1.5)%1;
      star(c,-q*30,Math.sin(q*2.8)*31*(1-.5*u),2+i);
    }
    c.restore();
  }
  star(c,2,0,7+13*u);
  c.restore();
}

// In the direction of flight, at the bow or the actual server-confirmed target.
export function windBurst(c: Ctx, t: number, launch: boolean, calm: boolean) {
  if (t<0 || t>=1) return;
  c.save();
  const u=1-(1-t)**3;
  c.globalAlpha*=(1-t)**1.45*(calm ? .55 : 1);
  bloom(c,0,0,launch ? 58 : 44,44,"#c084ffef");
  if (!calm) {
    const radius=(launch ? 60 : 47)*(.28+.72*u);
    c.beginPath();
    c.ellipse(u*10,0,radius*.4,radius,-.2,0,TAU);
    c.strokeStyle=violet; c.lineWidth=6*(1-t); c.stroke();
    c.strokeStyle=white; c.lineWidth=2.3*(1-t); c.stroke();
    for(let i=0;i<10;i++){
      const a=i*2.4, l=(.45+u)*radius*(.62+(i%3)*.26);
      const x=Math.cos(a)*l+u*20, y=Math.sin(a)*l;
      c.beginPath(); c.moveTo(.38*x,.38*y);
      c.lineTo(x+2,y-1); c.lineTo(x-2,y+1);
      c.fillStyle=i%2 ? white : lilac; c.fill();
      if(i%3===0) star(c,x,y,5);
    }
  }
  star(c,0,0,(launch ? 31 : 24)*(1-t));
  c.restore();
}

// World pixels, origin at the tip. The two swept wing tips describe the same
// transverse reach as the server. Only the trailing edge moves during fade.
export function windFlight(c: Ctx, length: number, age: number, fade: number, calm: boolean) {
  const half=PIERCE_PATH.halfWidth;
  const n=Math.min(length,calm ? 220 : 530);
  const head=Math.min(114,n);
  const beat=calm ? 0 : Math.sin(age*29);
  c.save();
  c.beginPath(); c.rect(-n,-half-5,n,2*half+10); c.clip();
  c.globalAlpha*=(1-fade)**1.6*(calm ? .75 : 1);
  const gradient=(a:string,b:string) => {
    const g=c.createLinearGradient(-n,0,0,0);
    g.addColorStop(0,"#8730fc00"); g.addColorStop(.53,a); g.addColorStop(1,b);
    return g;
  };
  const vapor=gradient("#8c39fb44","#bb8affbb");
  const satin=gradient("#bd83ff91","#faf2ff");
  const silver=gradient("#f6ddffd0","#ffffff");
  bloom(c,-n*.39,0,n*.67,half,"#8934f399");
  c.lineJoin="round"; c.lineCap="round";
  for(const side of [-1,1]){
    c.save(); c.scale(1,side);
    const phase=beat*side;
    // Two outer sails taper towards the archer, with a moving fold inside.
    c.beginPath(); c.moveTo(-n,0);
    c.bezierCurveTo(-n*.7,6,-n*.59,half*.94,-head*.88,half*.97);
    c.quadraticCurveTo(-head*.24,half*.41,0,0);
    c.closePath(); c.fillStyle=vapor; c.fill();
    c.beginPath(); c.moveTo(-n,5);
    c.bezierCurveTo(-n*.64,12+phase*18,-n*.56,half+phase*13,-head*.86,half*.92);
    c.bezierCurveTo(-n*.49,half*.59,-n*.63,phase*22,-n,5);
    c.fillStyle=satin; c.fill();
    c.beginPath(); c.moveTo(-n*.93,6);
    c.bezierCurveTo(-n*.55,half*(.57+phase*.17),-n*.4,-13,-head*.14,10);
    c.lineWidth=calm ? 2 : 4; c.strokeStyle=satin; c.stroke();
    if(!calm) {
      for(let i=0;i<9;i++) {
        const q=(i*.211+age*2.2+side*.12+1)%1;
        const y=10+(i%4)*13+Math.sin(q*6+i)*7;
        const x=-q*n;
        c.fillStyle=i%3 ? silver : satin;
        c.beginPath(); c.moveTo(x,y); c.lineTo(x-14-i*3,y+2); c.lineTo(x-6,y-2); c.fill();
        if(i%3===0) star(c,x,y,4+i*.65);
      }
    }
    c.restore();
  }
  c.beginPath(); c.moveTo(-n,0); c.lineTo(-head*.16,0);
  c.strokeStyle=vapor; c.lineWidth=27; c.stroke();
  c.strokeStyle=satin; c.lineWidth=13; c.stroke();
  c.strokeStyle=silver; c.lineWidth=5; c.stroke();

  // Faceted broadhead with a white cutting edge.
  c.scale(head/110,half/72);
  const facet=c.createLinearGradient(0,-72,0,72);
  facet.addColorStop(0,"#9a5bff"); facet.addColorStop(.34,"#8148ed");
  facet.addColorStop(.5,"#e5d8ff"); facet.addColorStop(.8,"#a86fff"); facet.addColorStop(1,"#5727bd");
  c.fillStyle=facet;
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-19,-42,-108,-72);
  c.lineTo(-65,-22); c.lineTo(-104,0); c.lineTo(-65,22);
  c.lineTo(-108,72); c.quadraticCurveTo(-19,42,0,0); c.closePath();
  c.fill(); c.strokeStyle=white; c.lineWidth=2.8; c.stroke();
  for(const dir of [-1,1]){
    c.save(); c.scale(1,dir);
    c.beginPath(); c.moveTo(-1,0); c.quadraticCurveTo(-18,38,-105,70);
    c.quadraticCurveTo(-57,38,-47,22); c.lineTo(-70,23); c.closePath();
    c.fillStyle=white; c.fill();
    c.beginPath(); c.moveTo(-32,16); c.lineTo(-84,53); c.lineTo(-54,23);
    c.fillStyle="#ca9cff"; c.fill(); c.restore();
  }
  c.beginPath(); c.moveTo(0,0); c.lineTo(-70,-11); c.lineTo(-120,0); c.lineTo(-70,11);
  c.fillStyle=white; c.fill();
  star(c,-33,0,18+beat*4); c.restore();
}

export interface StormFlight {
  bow:{x:number;y:number};
  start:number;
  x:number;
  y:number;
  flightMs:number;
}

function windHead(c:Ctx, x:number, y:number, angle:number, size:number) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(size,size);
  c.beginPath(); c.moveTo(1.25,0); c.lineTo(-1,-.7); c.lineTo(-.48,0); c.lineTo(-1,.7); c.closePath();
  c.lineWidth=.18; c.strokeStyle="#8d48ef"; c.stroke(); c.fillStyle=white; c.fill();
  c.beginPath(); c.moveTo(1.25,0); c.lineTo(-.48,0); c.lineTo(-1,.7); c.fillStyle="#adabff"; c.fill();
  c.restore();
}

// Back half is under the actors, front half rises over them. Both follow the same
// spiral, anchored to the server's impact point even after the locked target dies.
function spiral(c:Ctx, phase:number, radius:number, y:number, under:boolean, width:number) {
  const xAt=(a:number)=>radius*Math.cos(a);
  const yAt=(a:number,u:number)=>y+radius*.34*Math.sin(a)+65*(1-u);
  // The outside edge widens into the arrowhead, the tail thins to a wisp.
  c.beginPath();
  for (let i=0; i<=38; ++i) {
    const u=i/38, a=phase-(1-u)*4.65;
    const x=xAt(a), y=yAt(a,u);
    if (i===0 || (Math.sin(a)<0)!==under) c.moveTo(x,y);
    else c.lineTo(x,y);
  }
  c.lineWidth=width*1.6; c.strokeStyle="#944bff83"; c.stroke();
  c.lineWidth=width*.33; c.strokeStyle="#fbf6ffed"; c.stroke();
  c.beginPath();
  for (let i=0;i<=76;i++) {
    const u=1-Math.abs(38-i)/38, a=phase-(1-u)*4.65;
    const side=i>38 && (Math.sin(a)<0)===under ? 1 : 0;
    c.lineTo(xAt(a),yAt(a,u)+side*width*(.25+2*u)*Math.sin(Math.PI*u));
  }
  c.fillStyle="#e1cdffa1"; c.fill();
  if ((Math.sin(phase)<0)===under) {
    const x=xAt(phase), py=yAt(phase,1);
    bloom(c,x,py,39,34,"#c2aaffec");
    windHead(c,x,py,Math.atan2(radius*.34*Math.cos(phase)-14,-radius*Math.sin(phase)),width*1.75);
  }
}

// Tapered wisps curve into the eye at different distances. The brightest
// part of the current stays inside the pack instead of tracing its boundary.
function gust(c:Ctx, angle:number, length:number, width:number) {
  c.save();
  c.rotate(angle);
  c.scale(length,width);
  const g=c.createLinearGradient(-.22,0,1,0);
  g.addColorStop(0,"#8d5aff00");
  g.addColorStop(.36,"#b99affa3");
  g.addColorStop(.6,"#f6eeff97");
  g.addColorStop(1,"#9f6cff00");
  c.fillStyle=g;
  c.beginPath(); c.moveTo(-.22,.12);
  c.bezierCurveTo(.15,.29,.83,.1,1,-.89);
  c.bezierCurveTo(.94,.03,.42,.5,-.22,.12); c.fill();
  c.restore();
}

function leaf(c:Ctx, angle:number, size:number, tilt:number, gold:boolean) {
  c.save();
  c.rotate(angle);
  c.scale(size,size*tilt);
  c.beginPath(); c.moveTo(-1,0);
  c.quadraticCurveTo(-.36,-.86,1,-.16);
  c.quadraticCurveTo(.19,.79,-1,0);
  c.fillStyle=gold ? "#c79a40" : "#579443"; c.fill();
  c.strokeStyle="#355037cc"; c.lineWidth=.08; c.stroke();
  c.beginPath(); c.moveTo(-1,0);
  c.quadraticCurveTo(-.36,-.86,1,-.16);
  c.quadraticCurveTo(-.28,-.13,-1,0);
  c.fillStyle=gold ? "#ffdc73" : "#bce96e"; c.fill();
  c.beginPath(); c.moveTo(-1.3,.08); c.quadraticCurveTo(-.5,-.16,.62,-.14);
  c.strokeStyle="#fff1ac"; c.stroke();
  c.restore();
}

// Leaves spiral up with the shaft of wind, tumble, then scatter on the last hit.
function debris(c:Ctx, ms:number, spin:number, burst:number, under:boolean) {
  for(let i=0;i<18;i++){
    const a=i*2.4+spin*(.76+.07*(i%5));
    if((Math.sin(a)<0)!==under) continue;
    const lift=(ms/860+i*.618)%1;
    const h=lift*ease(ms/320);
    const r=STORM.radius*(.42+.36*Math.cos(i*7.12)**2+.29*burst);
    c.save();
    c.translate(Math.cos(a)*r,Math.sin(a)*r*(.84-.52*h)-h*188-20*burst);
    c.globalAlpha*=Math.min(1,Math.sin(lift*Math.PI)*3)*ease(ms/100);
    leaf(c,a+1.4+.6*Math.sin(a*2),9+i%6,.25+.85*Math.abs(Math.sin(a*1.7+i)),i%4===0);
    c.restore();
  }
}

export function drawTempest(c:Ctx,f:StormFlight,now:number,calm:boolean,under:boolean) {
  const elapsed=(now-f.start)*1000;
  const ms=elapsed-f.flightMs;
  const finish=ms-STORM.intervalMs*STORM.pulses;
  if (finish>=440) return false;
  if (elapsed<0) return true;
  c.save();
  c.translate(f.x,f.y);
  c.lineCap="round";
  const radius=STORM.radius;
  const fade=1-ease(finish/440);
  const pulse=ms<0 || finish>=0 ? 0 : (1-(ms%STORM.intervalMs)/STORM.intervalMs)**2;
  const spin=calm ? 0 : ms*.007;
  const burst=ease(finish/305);
  if (under) {
    c.save();
    c.globalAlpha*=fade*(ms<0 ? .48*elapsed/f.flightMs : .94);
    const r=radius*(.88+.12*ease(elapsed/f.flightMs));
    bloom(c,0,0,r*1.1,r,"#5923c9b8");
    for(let i=0;i<7;i++){
      const a=i*2.4+spin*.48;
      const d=r*(.32+.34*Math.sin(1.6*i)**2);
      bloom(c,Math.cos(a)*d,Math.sin(a)*d,r*.47,r*.37,"#b089ff65");
    }
    c.globalAlpha*=calm ? .26 : .54+.2*pulse;
    for(let i=0;i<4;i++){
      gust(c,spin*.91+i*1.61,r*(.93-.115*i),r*(.54+.1*(i%2)));
    }
    c.restore();
  } else if (ms<0) {
    const u=elapsed/f.flightMs;
    const dx=f.bow.x-f.x,dy=f.bow.y-f.y+28;
    const arc=calm ? 0 : Math.min(32,Math.hypot(dx,dy)*.085);
    c.translate(dx*(1-u),dy*(1-u)-28-4*arc*u*(1-u));
    c.rotate(Math.atan2(-dy-4*arc*(1-u),-dx));
    const length=Math.min(210,Math.max(SHAFT,Math.hypot(dx*u,dy*u+4*arc*u*(1-u))));
    windFlight(c,length,elapsed/1000,0,calm);
    windHead(c,0,0,0,16);
    c.restore();
    return true;
  }
  if (ms>=0) {
    c.globalAlpha*=fade;
    if (!calm) debris(c,ms,spin,burst,under);
    const growth=.46+.54*ease(ms/190);
    const swell=calm ? 1 : 1+.08*pulse;
    c.save(); c.globalAlpha*=1-ease(finish/190);
    for (let i=0;i<(calm ? 2 : 4);i++) {
      const radiusAtHeight=(57+31*i)*growth*swell*(1+.2*burst);
      spiral(c,spin+i*2.24,radiusAtHeight,-(58+47*i)*growth-35*burst,under,6+i);
    }
    c.restore();
    if (!under) {
      if (!calm) {
        for(let i=0;i<11;++i) {
          const u=(ms/570+i*.618)%1;
          const a=i*2.4+spin*.62;
          const r=33+u*119+60*burst;
          star(c,Math.cos(a)*r,Math.sin(a)*r*.47-u*208,Math.sin(Math.PI*u)*(4+i%7));
        }
      }
      bloom(c,0,-34,112,126,calm ? "#b786ff36" : "#ba83ff85");
      if (finish<0) {
        c.save(); c.globalAlpha*=calm ? .45 : .45+.55*pulse;
        star(c,0,-33,23+17*pulse); c.restore();
      } else {
        const r=15+burst*(radius-15);
        if (!calm) {
          c.save(); c.translate(0,-32); c.scale(1,.68);
          c.globalAlpha*=1-burst;
          for(let i=0;i<7;++i) {
            const a=spin*.43+i*2.4;
            const reach=r*(.72+.3*Math.sin(i*3.8)**2);
            gust(c,a,reach,reach*.66);
            windHead(c,Math.cos(a)*reach,Math.sin(a)*reach,a+.5,10);
          }
          c.restore();
        }
        bloom(c,0,-35,r,r,calm ? "#ccaaff88" : "#f3dfffdb");
        star(c,0,-38,calm ? 38 : 118*(1-burst)+19);
      }
    }
  }
  c.restore();
  return true;
}
