import { effects,recoil } from "./effects.js";
import { paint,swap,scale } from "./stage.js";
import { strike,duration } from "./strike.js";
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const views=all("canvas"),range=$("input");
let f=0,speed=1,playing=true,mirror=false,actual=false,repeat=true;
let fx=true,reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const labels=[
 [[1,"ตั้งท่า"],[15,"ง้างขวานซ้าย"],[24,"Ⅰ　สับซ้าย"],[37,"เหวี่ยงขวานขวา"],[52,"Ⅱ　สับขวา"],[79,"ยกขวานคู่"],[84,"ทิ้งน้ำหนัก"],[100,"Ⅲ　สับคู่"],[128,"คืนท่า"]],
 [[1,"ตั้งท่า"],[29,"ง้างดาบ"],[44,"Ⅰ　ฟันเฉียงลง"],[68,"ย่อเข่าเก็บแรง"],[86,"Ⅱ　กวาดย้อนขึ้น"],[114,"ยกดาบเหนือหัว"],[120,"ทิ้งน้ำหนัก"],[143,"Ⅲ　ผ่าลงเต็มแรง"],[168,"คืนท่า"]]
];
function size(){
 for(const c of views){c.width=Math.round(c.clientWidth*2);c.height=Math.round(c.clientHeight*2)}
 draw();
}
function draw(){
 views.forEach((canvas,i)=>{
   const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
   const z=actual?scale*2:Math.min(w/1050,h/Math.max(785,548/(.88-110/h))),dir=mirror?-1:1;
   const y=h*.88,x=w*.5-dir*92*z;
   c.clearRect(0,0,w,h);c.save();c.translate(x,y);c.scale(dir*z,z);
   const mode=$("#mode").value,cancel=mode==="cancel",stop=i?20:10;
   const pose=cancel?Math.max(0,Math.min(f,2*stop-f)):f;
   if(fx&&!reduced&&mode==="hit")recoil(c,i+1,f);
   const floor=c.createLinearGradient(0,-86,0,100);
   floor.addColorStop(0,"#14121f00");floor.addColorStop(1,"#0a0914bd");
   c.fillStyle=floor;c.fillRect(-w/z,-86,2*w/z,220);
   c.fillStyle="#fff2cd16";
   for(const v of [-40,-16,19,72])c.fillRect(-w/z,v,w*2/z,1.5);
   const r=strike(i+1,pose);
   c.save();c.translate(r.root.x*.64,1);c.scale(1,.105);
   const shadow=c.createRadialGradient(0,0,12,0,0,192);shadow.addColorStop(0,"#070612b8");shadow.addColorStop(1,"#07061200");
   c.fillStyle=shadow;c.fillRect(-200,-200,400,400);c.restore();
   if(fx&&!cancel)effects(c,i+1,f,mode,reduced,false);
   paint(c,i+1,r);
   if(fx&&!cancel)effects(c,i+1,f,mode,reduced,true);
   c.restore();
   const text=cancel&&f>=stop?(pose?"ยกเลิก":"ตั้งท่า"):labels[i].find(([end])=>f<end)?.[1]??"ตั้งท่า",el=canvas.nextElementSibling;
   if(text!==el.textContent)el.textContent=text;
 });
 range.value=Math.floor(f);$("#count").textContent=String(Math.floor(f)).padStart(3,"0")+" / "+duration;
}
function ui(){
 $("#play").textContent=playing?"หยุดภาพ":"เล่นต่อ";
 for(const [id,on] of Object.entries({mirror,repeat,actual,fx,reduced}))$("#"+id).setAttribute("aria-pressed",on);
 for(const el of all("[data-speed]"))el.setAttribute("aria-pressed",speed===+el.dataset.speed);
 for(const el of all("[data-swap]"))el.setAttribute("aria-pressed",swap[el.dataset.swap]);
 draw();
}
function seek(n){playing=false;f=Math.min(duration,Math.max(0,n));ui()}
range.oninput=()=>seek(+range.value);
$("#play").onclick=()=>{if(f>=duration)f=0;playing=!playing;ui()};
$("#prev").onclick=()=>seek(Math.floor(f)-1);
$("#next").onclick=()=>seek(Math.floor(f)+1);
$("#restart").onclick=()=>{f=0;playing=true;ui()};
$("#mode").onchange=ui;
$("#fx").onclick=()=>{fx=!fx;ui()};
$("#reduced").onclick=()=>{reduced=!reduced;ui()};
$("#mirror").onclick=()=>{mirror=!mirror;ui()};
$("#actual").onclick=()=>{actual=!actual;ui()};
$("#repeat").onclick=()=>{repeat=!repeat;ui()};
$("#reset").onclick=()=>{swap.body=swap.legs=false;ui()};
for(const el of all("[data-f]"))el.onclick=()=>seek(+el.dataset.f);
for(const el of all("[data-speed]"))el.onclick=()=>{speed=+el.dataset.speed;ui()};
for(const el of all("[data-swap]"))el.onclick=()=>{const k=el.dataset.swap;swap[k]=!swap[k];ui()};
window.onkeydown=e=>{
 if(e.target.tagName==="SELECT")return;
 const id={Space:"play",ArrowLeft:"prev",ArrowRight:"next"}[e.code];
 if(id){e.preventDefault();if(!e.repeat||id!=="play")$("#"+id).click()}
};
Promise.all([$("#wolf").decode(),$("#lion").decode(),document.fonts.ready]).then(()=>{
 window.onresize=size;size();ui();
 if(location.hash==="#capture"){
   window.seekFrame=n=>{f=n;draw()};
   return;
 }
 let then=performance.now();
 function step(now){
   const dt=Math.min(64,now-then);then=now;
   if(playing){
     f+=dt*.06*speed;
     if(f>=duration){if(repeat)f%=duration;else{f=duration;playing=false;ui()}}
     draw();
   }
   requestAnimationFrame(step);
 }
 requestAnimationFrame(step);
});
