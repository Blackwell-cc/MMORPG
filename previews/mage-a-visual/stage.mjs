import {PLAYER} from "../../packages/shared/src/data/player.ts";
import * as studio from "../../packages/client/src/art/world/codex/archer/archer.mjs";
import {mageClock,carryWeight,magePose} from "../../packages/client/src/art/world/mage-motion.ts";
import {scale,charge,bolt} from "../../packages/client/src/art/world/codex/mage/mage.mjs";
import {MAGE_SPEED,MAGE_RELEASE_MS,MAGE_BASIC,MAGE_TIP} from "../../packages/shared/src/data/mage.ts";
import {costume,gem} from "./skin.mjs";
const $=id=>document.getElementById(id),canvas=$('stage'),c=canvas.getContext('2d'),img={};
const kit=studio.defaults.mage, clock=mageClock(MAGE_BASIC.moveId,1);
const arc=Math.PI*2;
let render,mode=0,flipped=1,compare=false,slow=false,paused=false,ms=0,last=performance.now();
const length=[12000,3700,4300,3800,3600];
const fx=document.createElement('canvas');fx.width=1440;fx.height=810;
const plate=document.createElement('canvas');plate.width=1440;plate.height=810;
function star(g,x,y,r,color){
  g.fillStyle=color;g.beginPath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4,s=i%2?r*.31:r;g.lineTo(x+s*Math.cos(a),y+s*Math.sin(a))}
  g.closePath();g.fill()
}
function text(g,t,x,y,h,color,align='left',font='Tahoma,system-ui,sans-serif'){
  g.save();g.fillStyle=color;g.textAlign=align;g.font='bold '+h+'px '+font;g.fillText(t,x,y);g.restore()
}
function bg(){
 const g=plate.getContext('2d'),grad=g.createRadialGradient(720,405,40,720,405,835);
 grad.addColorStop(0,'#fffcf3');grad.addColorStop(.68,'#fbefd5');grad.addColorStop(1,'#ebd2a6');g.fillStyle=grad;g.fillRect(0,0,1440,810);
 g.save();g.translate(720,502);g.strokeStyle='#aa76301a';g.lineWidth=1.4;
 for(const r of [334,353,359,446,455,562]){
  g.beginPath();g.arc(0,0,r,0,arc);g.stroke();
 }
 for(let i=0;i<64;i++){g.rotate(arc/64);g.beginPath();g.moveTo(358,0);g.lineTo(i%4?365:378,0);g.stroke();if(!(i%8))star(g,450,0,12,'#ae873c2a')}
 g.restore();
 for(const mirror of [1,-1]){
  g.save();if(mirror<0){g.translate(1440,0);g.scale(-1,1)}
  g.fillStyle='#af854b13';g.beginPath();g.moveTo(0,215);g.quadraticCurveTo(120,210,264,48);g.lineTo(0,0);g.fill();
  g.strokeStyle='#b98d4e55';g.beginPath();g.moveTo(0,229);g.quadraticCurveTo(139,219,275,58);g.stroke();
  for(let i=0;i<6;i++)star(g,88+i*58,290+Math.sin(i*23+mirror)*134,4+i%3*3,'#c8954f55');
  g.restore()
 }
 const floor=g.createLinearGradient(0,600,0,810);floor.addColorStop(0,'#f7e9c800');floor.addColorStop(.44,'#f7eacc');floor.addColorStop(1,'#e9d1a7');g.fillStyle=floor;g.fillRect(0,585,1440,225);
 g.fillStyle='#b78a433b';g.fillRect(0,690,1440,1);for(let i=0;i<1440;i+=30)g.fillRect(i,691,1,i%120?5:12);
 const bar=g.createLinearGradient(0,0,0,78);bar.addColorStop(0,'#23534a');bar.addColorStop(1,'#123936');
 g.fillStyle=bar;g.fillRect(0,0,1440,78);g.fillStyle='#d6a85b';g.fillRect(0,77,1440,2);
 star(g,45,38,17,'#ffd585');text(g,'UPCLASS ONLINE',78,48,25,'#ffe4ac','left','Georgia,serif');
 text(g,'MAGE',720,53,41,'#fff1cf','center','Georgia,serif');
 star(g,621,39,9,'#f7c573');star(g,819,39,9,'#f7c573');text(g,'CLASS  I     /     A',1394,48,23,'#ffdf9e','right','Georgia,serif')
}
function sample(t,m,direction=1){
 let action=m,moving=false,start=0,cast=-1,side=1,travel=0,age=t;
 if(!m){
   if(t<2100)action=1;
   else if(t<4500){action=2;start=2100}
   else if(t<5650){action=3;side=-1}
   else if(t<8050){action=2;side=-1;start=5650}
   else if(t<8430)action=3;
   else if(t<11300){action=4;cast=t<9740?t-8540:t-9840}
   else action=1;
 }else if(m===2){start=0}
 else if(m===3)side=t<950||t>=2850?1:-1;
 else if(m===4)cast=(t%1200)-130;
 if(action===2){
   moving=true;age=t-start;travel=age*PLAYER.walkSpeed/1000;
 }
 const carried=moving?carryWeight(0,true,m?1:age/1000):!m&&action===3?carryWeight(1,false,(t-(side<0?4500:8050))/1000):0;
 const motion={kit,moving,time:t,gait:'jog',walked:travel,carry:carried};
 const attack=cast>=0&&cast<clock.duration,phase=attack?cast*clock.rate:undefined;
 const pose=magePose(studio,motion,phase);
 return {action,pose,side:side*direction,phase,cast,motion}
}
function drawOne(x,y,s,state,old){
 const {pose,side,phase,cast,motion}=state;
 c.save();c.translate(x,y);c.scale(s,s);c.imageSmoothingQuality='high';c.lineJoin=c.lineCap='round';
 if(old)studio.actor(c,img,'mage',kit,0,0,1,side,true,{pose});
 else render(c,pose,kit,side);
 if(phase!==undefined){
   const g=fx.getContext("2d");g.resetTransform();g.clearRect(0,0,1440,810);g.translate(x,y);g.scale(s*side,s);charge(g,{...pose,crystal:gem(pose)},phase,false);
   if(cast>=MAGE_RELEASE_MS){
     const socket=gem(magePose(studio,motion,500)),d=(cast-MAGE_RELEASE_MS)*MAGE_SPEED/1000;
     g.scale(1/scale,1/scale);bolt(g,{x:socket.x*scale+d,y:socket.y*scale,d,angle:0},false);
   }
   c.save();c.resetTransform();c.drawImage(fx,0,0);c.restore()
 }
 c.restore()
}
function paint(t,m=mode,pair=compare,dir=flipped){
 c.drawImage(plate,0,0);
 const state=sample(t,m,dir),a=state.action;
 if(pair){
   c.fillStyle='#ab824553';c.fillRect(720,123,1,539);
   for(const j of [0,1]){
     c.save();c.beginPath();c.rect(j*720,80,720,646);c.clip();drawOne(360+j*720,688,1.06,state,!j);c.restore();
     text(c,j?'แบบ A':'แบบเดิม',360+j*720,126,23,'#886134','center')
   }
 }else {
   const seg=t=>Math.max(0,Math.min(1,t/2400));
   const offset=m===0?dir*(-202+404*(seg(t-2100)-seg(t-5650))):m===4?-180*dir:0;
   drawOne(720+offset,688,1.12,state,false);
 }
 c.save();
 c.font='bold 24px Tahoma,system-ui,sans-serif';
 const labels=['ยืน','เดิน','หัน','โจมตี'],w=158;
 labels.forEach((label,i)=>{
   const x=720+(i-1.5)*w,on=i+1===a;
   if(on){c.fillStyle='#16443c';c.beginPath();c.roundRect(x-72,732,144,52,26);c.fill();star(c,x-48,758,7,'#ffd38c')}
   text(c,label,x,767,24,on?'#fff5d5':'#8a6841','center')
 });
 c.restore()
}
function loop(now){
 if(!paused){ms=(ms+Math.min(80,now-last)*(slow?.5:1))%length[mode];paint(ms);$('scrub').value=ms}
 last=now;requestAnimationFrame(loop)
}
function update(){
 Array.from($('modes').children).forEach((v,i)=>v.setAttribute('aria-pressed',mode===i));
 for(const [key,val] of Object.entries({turn:flipped<0,compare,slow,pause:paused}))$(key).setAttribute('aria-pressed',val);
 $('pause').textContent=paused?'เล่นต่อ':'หยุดภาพ';$('scrub').max=length[mode];$('scrub').value=ms;paint(ms)
}
async function start(){
 await Promise.all(Object.entries(textures).map(async([k,url])=>{const im=new Image;im.src=url;await im.decode();img[k]=im}));
 img.tailor=studio.prepare(img,'robe');render=costume(img.approved,img.cloth,img.shadow);bg();
 Array.from($('modes').children).forEach((v,i)=>v.onclick=()=>{mode=i;ms=0;paused=false;update()});
 $('compare').onclick=()=>{compare=!compare;update()};$('slow').onclick=()=>{slow=!slow;update()};
 $('turn').onclick=()=>{flipped*=-1;update()};$('pause').onclick=()=>{paused=!paused;update()};
 $('scrub').oninput=e=>{ms=+e.target.value;paused=true;update()};
 update();window.review={paint,sample,gem,clock,scale,tip:MAGE_TIP,release:MAGE_RELEASE_MS};
 if(!location.hash.includes("capture"))requestAnimationFrame(loop)
}
start();
