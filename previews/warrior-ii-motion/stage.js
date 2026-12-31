import {createRig,scale} from "../../packages/client/src/art/world/warrior-ii/rig.mjs";
const get=id=>document.getElementById(id), TAU=2*Math.PI;
const base={face:get("face"),parts:get("parts")};
const sheets=[get("wolf"),get("lion")];
let unarmed=false,reference=false;
const rig=createRig(sheets,base);
const {advance,poseFor,swap}=rig;
function paint(c,id,r){
  rig.hands.main=rig.hands.off=!unarmed;
  rig.paint(c,id,r);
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
    const dir=rig.face*mirror;
    for(let n=-50;n<=50;n++)c.fillRect(n*52-(mirror*rig.travel/scale)%52,1,1.6,9);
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
  const txt=reference?"ต้นแบบ Berserker":paused?"หยุดภาพ":rig.moving?(rig.face*mirror>0?"เดินขวา":"เดินซ้าย"):"ยืน";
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
  if(name==="left"||name==="right"){mirror=1;rig.face=name==="right"?1:-1}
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
