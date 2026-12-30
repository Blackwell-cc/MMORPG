import { at,RAD,solve } from "../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import {dress} from "../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs";
import {evaluate} from "../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs";
import {scale,profiles,locomotion} from "../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs";
import {StrideLean,leanStride} from "../../packages/client/src/art/world/stride-lean.ts";

const get=id=>document.getElementById(id), TAU=2*Math.PI;
const base={face:get("face"),parts:get("parts")};
const sheets=[get("wolf"),get("lion")];
// Texture regions in the original alpha atlases. Every item has its own attachment.
const atlas=[
 {head:[22,6,421,401],body:[478,48,310,350],shoulder:[824,71,409,291],
  upper:[109,428,203,370],fore:[515,450,195,331],hand:[927,466,269,271],
  thigh:[96,825,219,393],shin:[460,814,261,288],boot:[483,1067,260,154],axe:[781,851,470,316]},
 {head:[15,14,387,335],body:[405,34,274,314],shoulder:[725,58,314,252],cape:[1050,46,387,288],
  upper:[78,370,235,309],fore:[452,376,170,302],hand:[779,380,221,280],shield:[1105,349,278,355],
  thigh:[72,710,187,331],shin:[415,698,175,262],boot:[410,923,207,133],sword:[658,701,383,368],skirt:[1060,748,375,261]}
];
let unarmed=false,reference=false;
const swap={body:false,legs:false,main:false,off:false};
const stride=profiles.jog.stride*scale;
function between(a,b,u){return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,a:a.a+(b.a-a.a)*u}}
function takeoff(a,b,t){
  const u=t*t*(3-2*t),pose={...b};
  for(const k of ["root","chest","neck","head"])pose[k]=between(a[k],b[k],u);
  for(const k of ["near","far"]){
    const h=between(a[k].hip,b[k].hip,u),f=between(a[k].ankle,b[k].ankle,u);
    pose[k]=solve({x:h.x+29,y:h.y,near:[f.x,f.y,f.a]}).near;
  }
  for(const k of ["left","right"]){
    const arm=pose[k]={};
    for(const part of ["shoulder","elbow","hand"])arm[part]=between(a[k][part],b[k][part],u);
  }
  return pose;
}
const lean=new StrideLean();
let t=0,elapsed=0,travel=0,phase=.47,face=1,moving=false,previous=evaluate("idle",0),start,weight=0;
// Set both feet out, drop the pelvis and bring the chest over the lead leg.
// The grounded pose takes over from the normal jog only between strides.
function wolfGuard(idle){
  const guard=solve({y:-117,lean:8,nod:-5,near:[-87,-23,0],far:[103,-25,0]});
  // Mirror the outward bend of the other leg about the pelvis.
  const outside=solve({x:-1,y:-116,far:[87,-23,0]}).far;
  for(const j of ["hip","knee"])guard.near[j]={x:-outside[j].x,y:outside[j].y,a:180-outside[j].a};
  const rise=-10+idle.chest.y-idle.root.y;
  for(const joint of [guard.chest,guard.neck,guard.head,guard.right.shoulder,guard.left.shoulder])joint.y+=rise;
  guard.right.shoulder.x-=22;
  guard.right.shoulder.y+=13;
  guard.left.shoulder.x+=1;
  guard.left.shoulder.y+=5;
  return guard;
}
function blendGuard(from,to,t){
  const r=takeoff(from,to,t);
  const u=t*t*(3-2*t);
  // Project the turning knee as the boot pivots from open guard into stride.
  const near=r.near;
  near.knee=between(from.near.knee,to.near.knee,u);
  near.ankle=between(from.near.ankle,to.near.ankle,u);
  for(const [p,q] of [[near.hip,near.knee],[near.knee,near.ankle]])p.a=Math.atan2(q.y-p.y,q.x-p.x)/RAD;
  return r;
}
let wolfPose=wolfGuard(previous),wolfStart;
let carry=0;
function advance(dt,direction,distance=dt*220){
  const run=!!direction;
  t+=dt;
  if(run!==moving){elapsed=0;start=previous;wolfStart=wolfPose;if(run)phase=.47}
  moving=run;
  // A reversible wrist turn, even if the player taps a direction twice.
  carry=Math.max(0,Math.min(1,carry+(run?1:-1)*dt/.16));
  if(run){
    face=direction;
    phase=(phase+distance/stride)%1;
    travel+=face*distance;
    previous=locomotion("jog",phase*stride);
    wolfPose=elapsed<.12?blendGuard(wolfStart,previous,elapsed/.12):previous;
    if(elapsed<.092)previous=takeoff(start,previous,elapsed/.092);
  }else{
    previous=evaluate("idle",elapsed*1000);
    const rest=wolfGuard(previous);
    wolfPose=wolfStart&&elapsed<.15?blendGuard(wolfStart,rest,elapsed/.15):rest;
  }
  weight=lean.sample(t,moving);
  elapsed+=dt;
}
// Keep the common neck, hips, knees, shoulder sockets and foot targets.
// Class-specific arm angles are solved from the same two bone lengths.
function poseFor(id){
  const r=leanStride(id===1?wolfPose:previous,"warrior",phase,weight);
  if(id===0)return r;
  const q=phase*TAU, step=id===1?carry:(moving?Math.min(elapsed/.095,1):0);
  const drive=Math.cos(q-.14)*step,follow=Math.cos(q-.52)*step;
  function arm(j,a,b,w){
    const shoulder={...j.shoulder,a:a+r.chest.a*.65};
    if(id===1&&j===r.right.shoulder)shoulder.y+=15*step;
    const elbow=at(shoulder,50,0,b-shoulder.a);
    const hand=at(elbow,47,0,w-b);
    return {shoulder,elbow,hand};
  }
  // Ease the elbows in for the run. Hand angles here are shaft angles
  // in character space, so mirroring the entire rig preserves the grip.
  const ready=id===1?1-step:0;
  return {...r,
    right:id===1?arm(r.right,129+7*ready+8*drive,110+18*ready+12*follow,14*ready+(1-ready)*(-3+3*follow)):
      arm(r.right,126+16*drive,100+19*follow,34-12*step+5*follow),
    left:id===1?arm(r.left,46-6*ready-11*drive,31-13*follow,-5-9*ready+2*follow):
      arm(r.left,68-10*drive,19-11*follow,-7-4*follow)};
}
function pivot(c,j,angle,paint){
  c.save();c.translate(j.x,j.y);c.rotate(angle*RAD);paint();c.restore();
}
function cloth(c,path,col,border="#311a24",w=3){
  const p=new Path2D(path);if(col){c.fillStyle=col;c.fill(p)}
  if(w){c.lineWidth=w;c.strokeStyle=border;c.stroke(p)}
}
function fade(c,x,y,x1,y1,colors){
  const g=c.createLinearGradient(x,y,x1,y1);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
// The effect sampler and renderer use the same wrist and blade transforms.
export function axeMount(id,b,far,motion){
  const roll=motion?.roll??carry;
  const turn=far?(motion?.offTurn??1):-Math.cos(Math.PI*roll);
  const angle=motion?b.hand.a:(id===1?b.hand.a*Math.abs(turn):-16*turn);
  return {angle,turn,width:(turn<0?-1:1)*Math.max(.12,Math.abs(turn)),offset:far?0:-14*roll,size:.97};
}
export function swordPitch(id,b,motion){
  const pitch=motion||id===2?b.hand.a:29;
  const clearance=Math.asin(Math.min(1,(-b.hand.y-12)/226))/RAD;
  return Math.min(pitch,clearance);
}
function paint(c,id,r){
  if(!id){dress(c,base,r,0);return}
  const side=id-1,kit=k=>side ^ Number(swap[k]),armor=kit("body"),legs=kit("legs");
  const motion=r.attack;
  const trail=motion?.trail??(moving?Math.sin(phase*TAU-.8)*6:Math.sin(t*2)*1.3);
  function part(i,name,...dst){c.drawImage(sheets[i],...atlas[i][name],...dst)}
  function leg(b,far){
    pivot(c,b.hip,b.hip.a-90,()=>part(legs,"thigh",-36,-19,72,110));
    pivot(c,b.knee,b.knee.a-90,()=>{
      part(legs,"shin",-39,-19,78,92);
    });
    pivot(c,b.ankle,b.ankle.a,()=>{
      // A rounded tongue under the instep closes the gap at extreme ankle pitch.
      c.fillStyle=legs?"#46393a":"#472415";c.beginPath();c.ellipse(-2,-9,24,20,0,0,TAU);c.fill();
      if(id===1&&!far&&!moving)c.scale(-1,1);
      part(legs,"boot",-34,-29,far?99:89,53);
    });
  }
  function sleeve(b,far){
    pivot(c,b.shoulder,b.shoulder.a-90,()=>{
      if(far)c.scale(-1,1);
      c.rotate((armor?-22:-12)*RAD);
      part(armor,"upper",armor?-33:-27,-16,armor?66:54,84);
    });
    if(far||!motion?.raised)forearm(b,far);
  }
  function forearm(b,far){
    pivot(c,b.elbow,b.elbow.a-90,()=>{
      if(far)c.scale(-1,1);
      c.rotate((armor?-6:0)*RAD);
      // The sword glove includes the wrist plate. Stop the bracer
      // beneath its gold rim to avoid rendering the same cuff twice.
      if(armor&&!far&&!unarmed&&kit("main")){
        c.beginPath();c.rect(-27,-14,54,33);c.clip();
      }
      part(armor,"fore",-27,-14,54,71);
    });
  }
  function fist(b,far){
    pivot(c,b.hand,(b.elbow.a-90)*.45,()=>{
      if(far)c.scale(-1,1);
      part(armor,"hand",-29,-33,58,60);
    });
  }
  function axe(b,far){
    // The near wrist rolls over as the blade turns forward.
    const {angle:a,turn,width,offset,size}=axeMount(id,b,far,motion);
    const back=id===1&&!far&&turn>0;
    pivot(c,b.hand,a,()=>{
      c.save();
      // Keep a visible steel edge when the blade passes edge-on.
      c.scale(width,1);
      if(!armor&&!back)cloth(c,"M-23 -12 Q-13 -27 4 -19 L18 -10 L15 12 L-16 14Z","#c67146");
      if(!far)c.translate(offset,0);
      c.scale(size,size);
      c.drawImage(sheets[0],781,851,260,316,-56,-114,102,218);
      c.drawImage(sheets[0],1036,851,215,316,43,-114,144,218);
      c.restore();
      if(armor)return;
      if(back){
        // Keep the grip centered on the shaft. The thumb folds behind it
        // and only the knuckles wrap over the visible edge.
        // Let the wrist follow the forearm without moving the grip.
        const tilt=Math.min(.43,Math.max(0,Math.sin((b.elbow.a-90-a)*RAD)*.6));
        c.transform(1,0,-tilt,1,0,0);
        const tone=fade(c,-4,-21,2,20,["#ffe2b4","#ffbd84","#ec915d","#ae5438"]);
        cloth(c,"M-14 -17 Q-3 -25 13 -18 L20 -7 Q24 1 20 9 Q17 16 11 15 Q7 21 0 18 Q-6 22 -12 17 Q-20 18 -22 9 Q-24 1 -19 -8Z",tone,"#421f1c",3);
        cloth(c,"M-18 -4 Q-13 -16 -6 -17 L8 -16 Q10 -12 4 -9 L-9 -6Z","#ffd2a0",null,0);
        cloth(c,"M-12 16 Q-15 11 -12 6 M0 17 Q-3 11 -1 5 M11 14 Q9 9 11 4",null,"#8d412c",1.8);
        cloth(c,"M-19 6 Q-18 4 -16 5 M-10 4 Q-9 2 -6 3 M1 3 Q3 1 5 2 M12 1 Q14 0 15 1",null,"#f8b87f",1.9);
        return;
      }
      if(turn<0)c.scale(-1,1);
      const skin=fade(c,0,-18,0,21,["#ffe4b5","#ffbd87","#e38959","#ab5135"]);
      cloth(c,"M-21 -6 Q-26 8 -19 14 Q-10 22 7 20 Q23 17 21 2 Q20 -5 15 -4 Q11 -8 6 -6 Q1 -10 -5 -7 L-10 -8Z",skin);
      cloth(c,"M-10 -5 Q-5 6 -12 16 M1 -5 Q7 9 -2 18 M12 -3 Q17 8 9 18",null,"#a55138",1.7);
      cloth(c,"M-20 -12 Q-9 -28 9 -18 Q22 -14 18 -3 Q15 6 6 4 L-3 -3 Q-5 8 -16 8",skin,"#53261e",2.3);
      cloth(c,"M-12 -14 Q-1 -22 10 -13 L4 -12 Q-1 -15 -12 -10Z","#ffe3af",null,0);
    });
    if(armor)fist(b,far);
  }
  function weapon(b,far){
    if(unarmed){fist(b,far);return}
    const metal=kit(far?"off":"main");
    if(!metal)return axe(b,far);
    if(!far){
      // Same downward, inward cut as Warrior. Mirror the art at the
      // handle, then rotate the 45-degree blade to the wrist's pitch.
      pivot(c,b.hand,swordPitch(id,b,motion),()=>{
        // Extend the wrapped grip along the blade axis. Reuse the
        // original pommel without stretching the blade or crossguard.
        function swordSection(x,from,to){
          c.save();
          c.beginPath();c.rect(from,-90,to-from,180);c.clip();
          c.translate(x,0);c.rotate(-45*RAD);c.scale(-1,1);
          part(1,"sword",-166,-29,198,191);
          c.restore();
        }
        cloth(c,"M-47 -8 H10 V11 H-47Z",fade(c,0,-8,0,11,["#442329","#b17a57","#6c4437","#331d21"]),"#28141b",3);
        for(let x=-40;x<-3;x+=9)cloth(c,"M"+x+" -8 l5 18",null,"#371c23",2);
        swordSection(-26,-75,-35);
        swordSection(0,0,260);
        if(!armor)part(0,"hand",-28,-32,56,58);
      });
      // The painted glove leans 5 degrees off vertical. Align its cuff
      // to the arm and keep the fingers centered on the existing grip.
      if(armor)pivot(c,b.hand,b.elbow.a-90+5,()=>{
        part(1,"hand",-28,-43,56,64);
      });
      return;
    }
    fist(b,far);
    pivot(c,b.hand,b.hand.a,()=>part(1,"shield",-59,-109,161,199));
  }
  c.save();c.lineCap=c.lineJoin="round";
  if(armor)pivot(c,r.chest,r.chest.a-13+weight*13+trail*.54+(motion?Math.max(0,-r.chest.a)*1.45:0),()=>part(1,"cape",-252,-126,282,228));
  else pivot(c,r.chest,r.chest.a+weight*19+trail+(motion?Math.max(0,-r.chest.a)*2.5:0),()=>{
    cloth(c,"M-32 -6 Q-126 11 -146 109 L-106 81 L-113 110 Q-65 87 -16 11Z",fade(c,-116,32,-95,94,["#5f1524","#ae3330","#721823","#441323"]));
    cloth(c,"M-34 0 Q-109 28 -135 94 L-101 63 L-97 72Z","#c34536",null,0);
  });
  leg(r.far,true); leg(r.near,false);
  sleeve(r.left,true);
  if(armor)pivot(c,r.left.shoulder,0,()=>{c.scale(-1,1);part(1,"shoulder",-44,-28,82,65)});
  if(!armor||motion)weapon(r.left,true);
  pivot(c,r.chest,r.chest.a,()=>{
    if(armor)part(1,"skirt",-83,-17,181,81);
    else pivot(c,{x:12,y:0},trail+weight*15,()=>{
      cloth(c,"M-20 -17 L27 -16 Q20 44 -10 97 L-10 71 L-28 92 Q-12 57 -20 -17Z",fade(c,-21,8,21,30,["#6a1c25","#db4831","#992424","#681323"]));
      cloth(c,"M-11 1 L10 5 L-5 61Z","#e15635",null,0);
      cloth(c,"M7 24 L20 4 L0 72Z","#671c22",null,0);
    });
    part(armor,"body",-72,-135,151,155);
  });
  if(armor&&!motion)weapon(r.left,true);
  if(armor&&motion&&motion.turn>0){
    // The cape folds across the rear shoulder as the sword arm comes forward.
    pivot(c,r.chest,r.chest.a,()=>{
      c.globalAlpha=Math.min(1,motion.turn/28);
      cloth(c,"M-74 -98 Q-65 -126 -24 -116 L-40 -73 Q-56 -60 -72 -60Z",fade(c,-70,-100,-42,-78,["#142556","#3458ac","#111a4a"]),"#291c2b",2);
      cloth(c,"M-72 -92 Q-66 -113 -37 -111 L-42 -105 Q-62 -105 -72 -86Z","#e4a448",null,0);
    });
  }
  sleeve(r.right,false);
  pivot(c,r.right.shoulder,r.chest.a*.65,()=>{
    if(armor)part(1,"shoulder",-46,-35,94,76);
    else part(0,"shoulder",-112,-72,153,98);
  });
  pivot(c,r.neck,r.neck.a,()=>{
    if(id===1){
      pivot(c,{x:-74,y:-51},-14+weight*19+trail,()=>{
        cloth(c,"M-82 -9 Q-114 -2 -112 31 Q-108 13 -87 14 L-92 17 Q-76 17 -74 -1Z","#823b23");
        for(let k=4;k>=0;k--) {
          const x=-k*19; c.save();c.translate(x,0);
          cloth(c,"M-14 -5 Q-4 -17 12 -5 L18 4 Q1 16 -14 -5Z",fade(c,1,-11,1,10,["#5f2619","#b54a25","#9b361f","#43212a"]));
          cloth(c,"M-10 -6 Q0 -15 11 -3 Q2 -7 -6 -3Z","#eb9159",null,0);
          c.restore();
        }
        cloth(c,"M-85 -10 L-73 -9 L-70 7 L-82 10Z","#e7a144");
      });
    }
    part(side,"head",-122,-184,239,201);
  });
  if(motion?.raised)forearm(r.right,false);
  weapon(r.right,false);
  c.restore();
}
export { advance, poseFor, paint, swap, scale };
if(!document.body.hasAttribute("data-attack")){
const canvases=[...document.querySelectorAll("canvas")];
let showRig=false,actual=false,paused=false,slow=false,mode=location.hash==="#capture"?"demo":"idle",demoTime=0,mirror=1;
function inspect(c,r){
  c.lineWidth=3;c.strokeStyle="#173434";c.fillStyle="#5ffff1";
  for(const chain of [[r.near.ankle,r.near.knee,r.near.hip,r.root,r.far.hip,r.far.knee,r.far.ankle],
        [r.root,r.chest,r.neck,r.head],[r.left.hand,r.left.elbow,r.left.shoulder,r.neck,r.right.shoulder,r.right.elbow,r.right.hand]]){
    c.beginPath();for(const p of chain)c.lineTo(p.x,p.y);
    c.lineWidth=6;c.stroke();c.lineWidth=2;c.strokeStyle="#5ffff1";c.stroke();c.strokeStyle="#173434";
    for(const p of chain){c.beginPath();c.arc(p.x,p.y,6,0,TAU);c.fill();c.stroke()}
  }
}
function resize(){
  for(const canvas of canvases){
    canvas.width=Math.round(canvas.clientWidth*Math.max(1.6,Math.min(devicePixelRatio,2)));
    canvas.height=Math.round(canvas.clientHeight*Math.max(1.6,Math.min(devicePixelRatio,2)));
  }
}
function draw(){
  const night=document.body.classList.contains("dark");
  for(const [i,canvas] of canvases.entries()){
    const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
    const z=actual?scale*canvas.width/canvas.clientWidth:Math.min(w/657,h/536);
    const y=h/2+z*217;
    c.clearRect(0,0,w,h);
    c.save();c.translate(w/2,y);c.scale(z,z);
    c.fillStyle=night?"#fae9c647":"#aa753b50";
    c.fillRect(-w/z,-1,w*2/z,1.6);
    const dir=face*mirror;
    for(let n=-50;n<=50;n++)c.fillRect(n*52-(mirror*travel/scale)%52,1,1.6,9);
    c.save();c.scale(1,.11);
    const shadow=c.createRadialGradient(0,0,8,0,0,184);
    shadow.addColorStop(0,night?"#000a":"#39231cc4");shadow.addColorStop(1,"#2d170800");
    c.fillStyle=shadow;c.fillRect(-188,-185,376,370);c.restore();
    c.scale(dir,1);
    const r=poseFor(i);
    if(reference&&i===1){
      const img=get("wolfRef"),h=445,w=h*img.naturalWidth/img.naturalHeight;
      c.drawImage(img,-w/2,-h+8,w,h);
    }else{paint(c,i,r);if(showRig)inspect(c,r)}
    c.restore();
  }
  const txt=reference?"ต้นแบบ Berserker":paused?"หยุดภาพ":moving?(face*mirror>0?"เดินขวา":"เดินซ้าย"):"ยืน";
  if(get("status").textContent!==txt)get("status").textContent=txt;
}
function update(dt){
  demoTime=(demoTime+dt)%9;
  const action=mode==="demo"?(demoTime<1.25?0:demoTime<4.46?1:demoTime<5.54?0:demoTime<8.6?-1:0):mode==="right"?1:mode==="left"?-1:0;
  advance(dt,action);
}
function refresh(){
  for(const el of document.querySelectorAll("[data-play]"))el.classList.toggle("on",el.dataset.play===mode);
  for(const el of document.querySelectorAll("[data-swap]"))el.setAttribute("aria-pressed",swap[el.dataset.swap]);
  for(const [id,on] of Object.entries({ref:reference,empty:unarmed,actual,bones:showRig,slow,pause:paused,dark:document.body.classList.contains("dark")}))get(id).setAttribute("aria-pressed",on);
  get("pause").textContent=paused?"เล่นต่อ":"หยุดภาพ";
  function caption(id){
    if(unarmed&&(!reference||id===1))return "· มือเปล่า";
    const live=!reference||id===1;
    const sword=id^Number(swap.main&&live),shield=id^Number(swap.off&&live);
    if(!sword&&!shield)return "· ขวานคู่";
    return "· "+(sword?"ดาบใหญ่":"ขวาน")+"และ"+(shield?"โล่":"ขวาน")
  }
  get("wolfgear").textContent=caption(0);get("liongear").textContent=caption(1);
  draw();
}
function play(name){
  mode=name;paused=false;if(name!=="idle")reference=false;
  if(name==="demo"){demoTime=0;mirror=1}
  if(name==="left"||name==="right"){mirror=1;face=name==="right"?1:-1}
  update(0);refresh();
}
for(const el of document.querySelectorAll("[data-play]"))el.onclick=()=>play(el.dataset.play);
for(const el of document.querySelectorAll("[data-swap]"))el.onclick=()=>{
  reference=false;const k=el.dataset.swap;if(k==="main"||k==="off")unarmed=false;swap[k]=!swap[k];refresh()
};
get("ref").onclick=()=>{reference=!reference;if(reference){showRig=false;play("idle")}refresh()};
get("empty").onclick=()=>{reference=false;unarmed=!unarmed;refresh()};
get("reset").onclick=()=>{unarmed=reference=false;for(const k in swap)swap[k]=false;refresh()};
get("actual").onclick=()=>{actual=!actual;document.body.classList.toggle("actual",actual);resize();refresh()};
get("dark").onclick=()=>{document.body.classList.toggle("dark");refresh()};
get("bones").onclick=()=>{reference=false;showRig=!showRig;refresh()};
get("pause").onclick=()=>{paused=!paused;refresh()};
get("slow").onclick=()=>{slow=!slow;refresh()};
get("turn").onclick=()=>{mirror*=-1;refresh()};
get("step").onclick=()=>{paused=true;update(1/30);refresh()};
const arrows={KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"};
const held=new Set();
window.addEventListener("keydown",e=>{
  if(e.code in arrows||e.code==="Space")e.preventDefault();
  if(e.repeat)return;
  if(e.code in arrows){held.add(e.code);play(arrows[e.code])}
  if(e.code==="Space")get("pause").click()
});
window.addEventListener("keyup",e=>{
  if(held.delete(e.code))play(arrows[[...held].at(-1)]||"idle")
});
window.addEventListener("blur",()=>{if(held.size){held.clear();play("idle")}});
window.addEventListener("resize",()=>{resize();draw()});
Promise.all([...sheets,base.face,base.parts,get("wolfRef")].map(i=>i.decode()).concat(document.fonts.ready)).then(()=>{
  resize();refresh();
  if(location.hash==="#capture"){
    window.frame=dt=>{update(dt);draw()};return;
  }
  let last=performance.now();
  function tick(stamp){
    const dt=Math.max(0,Math.min(.08,(stamp-last)/1000));last=stamp;
    if(!paused){update(dt*(slow?.25:1));draw()}
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
});

}
