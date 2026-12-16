import {loadElements,drawElement,drawFieldElements} from './element-map.mjs';
import './element-map.css';
export const paintMapElements=(dots,world)=>drawFieldElements(dots,world,state);
export function paintRadarElement(c,id,x,y){
  const m=state?.monsters.get(id);
  if(m?.hp)drawElement(c,m.element,x,y,15);
}
import atlasURL from '../monster-scale-v1/concepts.png?url';
import {draw as glade} from '../meadow-motion-v2/glade.mjs';
import {draw as forest} from '../meadow-motion-v2/forest.mjs';
import {draw as shell} from '../meadow-motion-v2/shell.mjs';
import {drawStun} from '../youngleaf-break/stun.mjs';
import {breakFX} from '../youngleaf-break/break-fx.mjs';

const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rigs=[glade,glade,forest,shell,shell,forest],frames=[];
const anchors=[[262,423,349],[233,434,338],[256,440,229],[276,401,334],[257,442,359],[252,461,437]];
const warriorHeight=445*.228;
const height=m=>warriorHeight*(m.i===2?.77:m.scale);
let state,received;
export function setFrame(frame){state=frame;received=performance.now()}
const now=()=>state.serverTime+Math.min(66,performance.now()-received);
export async function loadArt(){
  const img=new Image();img.src=atlasURL;await Promise.all([img.decode(),loadElements()]);
  for(let i=0;i<6;i++){
    const cell=document.createElement('canvas');cell.width=cell.height=512;
    cell.getContext('2d').drawImage(img,i%3*512,Math.floor(i/3)*512,512,512,0,0,512,512);
    frames.push(cell);
  }
}
function pose(m,t){
  if(m.deadAt)return ['death',Math.min((t-m.deadAt)/760,1)];
  if(m.attackAt){
    const left=m.attackAt-t,wind=m.attackAt-m.windupAt;
    if(left<=116)return ['attack',.55*(1-Math.max(0,left)/116)];
    return ['windup',Math.min(1,(t-m.windupAt)/(wind-116))];
  }
  const elapsed=t-m.recoverAt;
  if(elapsed<115)return ['attack',.55+.45*elapsed/115];
  if(elapsed<295)return ['recover',(elapsed-115)/180];
  if(t-m.hitAt<205)return ['hurt',(t-m.hitAt)/205];
  return m.moving?['move',t/590%1]:['idle',(t/2220+m.i*.31)%1];
}
export function paintMonster(c,v){
  const m=state?.monsters.get(v.id);
  if(!m)return;
  const t=now(),[x,y,h]=anchors[m.i],k=warriorHeight*m.scale/h,draw=rigs[m.i];
  const stunned=m.hp>0&&m.until>t&&m.breakAt>0;
  const [kind,u]=pose(m,t);
  const lunge=kind==='attack'&&!calm?21*Math.sin(u*Math.PI):0;
  const right=Math.cos(m.facing)>0;
  c.save();c.translate(v.x+lunge*Math.cos(m.facing),v.y+lunge*Math.sin(m.facing));
  function burst(layer){
    // No idle shield artwork. Only paint after the room confirms a break.
    if(!stunned)return;
    const z=Math.max(.75,height(m)/95);
    c.save();c.translate(0,-height(m)*.52);c.scale(z,z);
    breakFX(c,(t-m.breakAt)/1000,(m.until-m.breakAt)/1000,0,layer,calm);
    c.restore();
  }
  burst('back');
  c.save();c.scale((m.i<3)===right?-k:k,k);c.translate(-x,-y);
  if(stunned)drawStun(c,frames[m.i],m.typeId,(t-m.breakAt)/(m.until-m.breakAt),draw,calm);
  else draw(c,frames[m.i],m.typeId,kind,u);
  c.restore();burst('front');c.restore();
}
function rect(c,x,y,w,h,r,fill){
  if(w<=0)return;
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
export function paintHealth(c,v,zoom){
  const m=state?.monsters.get(v.id);
  if(!m?.hp)return;
  const t=now(),stun=m.until>t,top=height(m);
  c.save();
  // Keep the break title and the Warrior's overhead plate clear in melee.
  c.translate(v.x,stun?v.y+31+36/zoom:v.y-top-10);
  c.scale(1/zoom,1/zoom);
  const w=v.targeted?88:72;
  c.textAlign='center';c.textBaseline='bottom';c.lineJoin='round';
  c.font='bold 12px Tahoma,sans-serif';
  const title=stun?'+'+m.bonus+'%  ·  '+((m.until-t)/1000).toFixed(1)+' วิ':'Lv.'+m.level+' '+m.name;
  const offset=10;
  drawElement(c,m.element,-c.measureText(title).width/2-2,-25,17);
  c.strokeStyle='#20201d';c.lineWidth=3;c.strokeText(title,offset,-16);
  c.fillStyle=stun||v.targeted?'#ffe79d':'#fff6db';c.fillText(title,offset,-16);
  rect(c,-w/2-2,-15,w+4,16,4,v.targeted?'#ecd08c':'#242123');
  rect(c,-w/2-1,-14,w+2,14,3,'#252128');
  rect(c,-w/2,-13,w,6,2,'#592f31');
  rect(c,-w/2,-13,w*m.hp/m.maxHp,6,2,'#f06456');
  rect(c,-w/2,-13,w*m.hp/m.maxHp,2,1,'#ff9b7d');
  rect(c,-w/2,-5,w,4,1.5,'#45454a');
  rect(c,-w/2,-5,w*m.shield/m.maxShield,4,1.5,'#bcbec1');
  c.restore();
}
