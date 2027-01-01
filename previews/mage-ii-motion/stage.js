import {cue,target,effects} from "./effects.mjs"
import {casts} from "./attack.mjs";
import {createRig,scale} from "./rig.mjs";
const get=id=>document.getElementById(id), TAU=2*Math.PI;
const base={grip:get("mageGrip"),face:get("face"),parts:get("parts")};
const sheets=[get("fire"),get("stone")];
let unarmed=false,reference=false;
const rig=createRig(sheets,base);
const {advance,poseFor,swap}=rig;
function paint(c,id,r){
  rig.hands.main=rig.hands.off=!unarmed;
  rig.paint(c,id,r);
}
export { advance, poseFor, paint, swap, scale };
{
const casting=!new URLSearchParams(location.search).has("walk")
const fxRoom=casting&&!new URLSearchParams(location.search).has("attack")
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches
let lights=fxRoom,outcome="hit"
const phases=[...document.querySelectorAll(".phase")]
const loop=1.65,lead=.22
if(casting){
  document.body.classList.add("casting")
  get("stage").textContent="04"
  document.querySelector("h1").textContent="โจมตีปกติ · ปิดเอฟเฟกต์"
}
if(fxRoom){
 document.body.classList.add("fx","dark")
 get("stage").textContent="05"
 document.querySelector("h1").textContent="โจมตีปกติ · ปล่อยพลังและกระทบเป้า"
}
const canvases=[...document.querySelectorAll("canvas")];
let showRig=false,actual=false,paused=false,slow=false,mode="demo",demoTime=0,mirror=1;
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
function castTime(){
  return mode==="once"?demoTime*1000:mode==="demo"?(demoTime-lead)*1000:0
}
function draw(){
  const night=document.body.classList.contains("dark");
  for(const [i,canvas] of canvases.entries()){
    if(casting&&!i)continue;
    const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
    const fit=Math.min(canvases[1].width/(fxRoom?1350:casting?855:750),h/537)
    const gameScale=scale*w/canvas.clientWidth
    const z=actual?(fxRoom?Math.min(fit,gameScale):gameScale):fit;
    const y=h/2+z*217;
    c.clearRect(0,0,w,h);
    c.save();c.translate(w/2,y);c.scale(z,z);
    c.fillStyle=night?"#fae9c647":"#aa753b50";
    c.fillRect(-w/z,-1,w*2/z,1.6);
    const dir=rig.face*mirror;
    for(let n=-50;n<=50;n++)c.fillRect(n*52-(mirror*rig.travel/scale)%52,1,1.6,9);
    if(fxRoom)c.translate(-254*dir,0)
    else if(casting&&!actual)c.translate(-36*dir,0)
    c.save();c.scale(1,.11);
    const shadow=c.createRadialGradient(0,0,8,0,0,184);
    shadow.addColorStop(0,night?"#000a":"#39231cc4");shadow.addColorStop(1,"#2d170800");
    c.fillStyle=shadow;c.fillRect(-188,-185,376,370);c.restore();
    c.scale(dir,1);
    const ms=castTime()
    const state=fxRoom?cue(i,ms,outcome):null
    let poseTime=casting?ms:null
    if(fxRoom){
      target(c,state,reduced,lights)
      if(outcome==="cancel"){
        const stop=state.release-120
        if(ms>stop)poseTime=Math.max(0,stop-(ms-stop)*1.45)
      }
    }
    rig.hands.main=rig.hands.off=!unarmed
    const r=poseFor(i,poseTime)
    if(casting){
      const {release,keys}=casts[i]
      const tag=phases[i-1],hit=ms>=release&&ms<release+95
      const armed=!unarmed&&!swap.off
      let label="พร้อม"
      if(ms>0&&ms<keys.at(-1)[0]){
        if(hit)label=i===2?"ปล่อยพลัง":"ปล่อยเวท"
        else if(ms>release)label="คืนท่า"
        else if(ms>=release-90)label=i===2?"ชกไปข้างหน้า":"ส่งแรง"
        else label=i===2?"ง้างหมัดขวา":armed?"ยกตำรา":"เตรียมท่า"
      }
      if(fxRoom&&ms>0){
        if(outcome==="cancel"&&ms>=release-120)label="ยกเลิก"
        else if(state.hit&&state.impact<230)label="กระทบเป้า"
        else if(state.impact>=0&&state.impact<230)label="พลาด"
        else if(state.elapsed>=95&&state.impact<0)label="กำลังพุ่ง"
      }
      if(tag.children[1].textContent!==label)tag.children[1].textContent=label
      const accent=fxRoom?state.hit&&state.impact<230:hit
      if(tag.dataset.hit!==String(accent))tag.dataset.hit=accent
    }
    if(reference&&i>0){
      const img=sheets[i-1],h=445,w=h*img.naturalWidth/img.naturalHeight;
      c.drawImage(img,-w/2,-h+8,w,h);
    }else{
      paint(c,i,r)
      if(lights&&state&&ms>0){
        const source=rig.origin(i,r)
        const launch=i===1&&state.elapsed>=0&&outcome!=="cancel"?rig.origin(i,poseFor(i,state.release)):source
        effects(c,state,source,launch,reduced)
      }
      if(showRig)inspect(c,r)
    }
    c.restore();
  }
  const prefix=fxRoom?(!lights?"ปิดแสง":outcome==="cancel"?"ยกเลิกก่อนปล่อย":outcome==="miss"?"พลาด":"โดนเป้า")+"　·　":""
  const txt=casting?prefix+(slow?"¼×":"1×")+"　"+Math.max(0,Math.round(castTime()))+" ms":reference?"ภาพต้นแบบ":paused?"หยุดภาพ":rig.moving?(rig.face*mirror>0?"เดินขวา":"เดินซ้าย"):"ยืน";
  if(get("status").textContent!==txt)get("status").textContent=txt;
}
function update(dt){
  if(casting){
    if(mode==="demo")demoTime=(demoTime+dt)%loop
    if(mode==="once")demoTime=Math.min(casts[2].keys.at(-1)[0]/1000,demoTime+dt)
    advance(dt,0);return
  }
  demoTime=(demoTime+dt)%9;
  const action=mode==="demo"?(demoTime<1.25?0:demoTime<4.46?1:demoTime<5.54?0:demoTime<8.6?-1:0):mode==="right"?1:mode==="left"?-1:0;
  advance(dt,action);
}
function refresh(){
  get("toggleFX").setAttribute("aria-pressed",lights)
  for(const el of document.querySelectorAll("[data-result]"))el.setAttribute("aria-pressed",el.dataset.result===outcome)
  for(const el of document.querySelectorAll("[data-play]"))el.classList.toggle("on",el.dataset.play===mode);
  for(const el of document.querySelectorAll("[data-swap]"))el.setAttribute("aria-pressed",swap[el.dataset.swap]);
  for(const [id,on] of Object.entries({ref:reference,empty:unarmed,actual,bones:showRig,slow,pause:paused,dark:document.body.classList.contains("dark")}))get(id).setAttribute("aria-pressed",on);
  get("pause").textContent=paused?"เล่นต่อ":"หยุดภาพ";
  function caption(id){
    if(unarmed&&!reference)return "· มือเปล่า"
    const main=id^Number(swap.main&&!reference),off=id^Number(swap.off&&!reference)
    return "· "+(main?"ถุงมือ":"คทา")+"และ"+(off?"ศิลา":"ตำรา")
  }
  get("firegear").textContent=caption(0);get("stonegear").textContent=caption(1);
  draw();
}
function play(name){
  mode=name;paused=false;if(name!=="idle")reference=false;
  if(casting)demoTime=0
  else if(name==="demo"){demoTime=0;mirror=1}
  if(name==="left"||name==="right"){mirror=1;rig.face=name==="right"?1:-1}
  update(0);refresh();
}
for(const el of document.querySelectorAll("[data-play]"))el.onclick=()=>play(el.dataset.play);
for(const el of document.querySelectorAll("[data-swap]"))el.onclick=()=>{
  reference=false;const k=el.dataset.swap;if(k==="main"||k==="off")unarmed=false;swap[k]=!swap[k];refresh()
};
get("toggleFX").onclick=()=>{lights=!lights;refresh()}
for(const el of document.querySelectorAll("[data-result]"))el.onclick=()=>{
  outcome=el.dataset.result;play(mode==="demo"?"demo":"once")
}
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
  if(casting){
    if(e.code==="KeyF")play("once")
    if(e.code in arrows){mirror=arrows[e.code]==="left"?-1:1;refresh()}
    if(e.code==="Space")get("pause").click()
    return
  }
  if(e.code in arrows){held.add(e.code);play(arrows[e.code])}
  if(e.code==="Space")get("pause").click()
});
window.addEventListener("keyup",e=>{
  if(held.delete(e.code))play(arrows[[...held].at(-1)]||"idle")
});
window.addEventListener("blur",()=>{if(held.size){held.clear();play("idle")}});
window.addEventListener("resize",()=>{resize();draw()});
Promise.all([...sheets,base.grip,base.face,base.parts].map(i=>i.decode()).concat(document.fonts.ready)).then(()=>{
  resize();refresh();
  if(location.hash==="#capture"){
    window.frame=dt=>{update(dt*(slow?.25:1));draw()};return;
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
