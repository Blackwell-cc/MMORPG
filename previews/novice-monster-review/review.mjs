import {draw,sets,skeleton as mageSkeleton} from '../../packages/client/src/art/world/codex/mage/mage.mjs';
import * as archer from '../../packages/client/src/art/world/codex/archer/archer.mjs';
import {evaluate} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import {locomotion,profiles,scale} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs';
import {poseAt} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs';
import {WARRIOR_BASIC_COMBO} from '../../packages/shared/src/data/warrior.ts';
import {ARCHER_BASIC} from '../../packages/shared/src/data/archer.ts';
import {MAGE_BASIC} from '../../packages/shared/src/data/mage.ts';
import {ITEM} from '../../packages/shared/src/data/items.ts';
import {noviceLayers,noviceReady} from '../../packages/client/src/art/world/novice-outfit.mjs';
import {outfitLayers,outfitReady} from '../../packages/client/src/art/world/outfit-layers.ts';
import {lookBits} from '../../packages/client/src/logic/warrior-look.ts';
import {hug} from '../../packages/client/src/art/world/meadow-hands.mjs';
const $=s=>document.querySelector(s),canvas=$('#actor'),ctx=canvas.getContext('2d');
const load=async src=>{const i=new Image();i.src=src;await i.decode();return i};
const img={};
for(const [k,path] of Object.entries({face:'/art/v62/warrior/idle.png',parts:'/art/v99g/rig.png',shield:'/art/v93-extra/azure-wolf-shield.png',travelerShield:'/art/v93-extra/traveler-shield.png'})){
 try{img[k]=await load(path)}catch{if(k!=='travelerShield')throw Error('Missing '+path)}
}
const art={archer:await load(new URL('../archer-stills-v1/a.png',import.meta.url)),hunter:await load(new URL('../archer-a-rig/hunter.png',import.meta.url)),mantles:await load(new URL('../archer-a-rig/mantles.png',import.meta.url))};
art.tailor=archer.prepare(art,'forest');
const world={idle:img.face,rig:img.parts,wolfShield:img.shield,travelerShield:img.travelerShield};
let playing=true,last=performance.now(),ms=0;
function config(){return Object.fromEntries(['role','pose','top','legs','side','weapons'].map(k=>[k,$('#'+k).value]))}
function period(s){return s.pose==='attack'?(s.role==='mage'?MAGE_BASIC.durationMs:s.role==='archer'?ARCHER_BASIC.durationMs:WARRIOR_BASIC_COMBO.reduce((v,m)=>v+m.durationMs,0)):s.pose==='idle'?3700:1200}
function paint(){
 const s=config(),T=period(s),t=ms%T,acting=s.pose==='attack',moving=['walk','jog'].includes(s.pose),side=+s.side;
 const gear={body:s.top==='b'?'top.novice-b-shirt':s.top==='03'?ITEM.travelerOutfit:undefined,legs:s.legs==='b'?'bottom.novice-b-pants':s.legs==='03'?ITEM.travelerPants:undefined};
 if(s.weapons==='real'){
  if(s.role==='mage'){gear['right-hand']=ITEM.leafStaff;gear['left-hand']=ITEM.puffcapBook}
  else if(s.role==='archer')gear['left-hand']=ITEM.acornBow;
  else{gear['right-hand']=ITEM.travelerSword;gear['left-hand']=ITEM.travelerShield}
 }
 const bits=lookBits(gear),layers=noviceLayers(outfitLayers(world,bits),bits,true);
 ctx.clearRect(0,0,960,1120);ctx.fillStyle='#fbefd4';ctx.fillRect(0,0,960,1120);
 if(!noviceReady(bits,true)||!outfitReady(bits))return false;
 const gait=s.pose==='jog'?'jog':'walk',walked=t/1200*profiles[gait].stride*scale;
 const kit={...(s.role==='mage'?sets().mage:s.role==='archer'?archer.defaults.archer:sets().warrior),head:'none'};
 if(s.weapons==='none'){kit['right-hand']='none';kit['left-hand']='none'}
 const pics={...img,outfit03:layers};
 if(s.role==='archer'){
  const state={kit,hero:{x:0,y:0,side},targets:[],moving,time:t,gait,walked,cast:acting?{start:0,angle:0}:undefined};
  const key=acting?(t<ARCHER_BASIC.beats[0].atMs?t/ARCHER_BASIC.beats[0].atMs*444:444+(t-ARCHER_BASIC.beats[0].atMs)/(ARCHER_BASIC.durationMs-ARCHER_BASIC.beats[0].atMs)*356):0;
  const r=archer.skeleton(state,key);
  archer.actor(ctx,{...art,...pics},'archer',kit,480,1060,2,side,false,{pose:r});
 }else{
  let r;
  if(s.role==='mage'){
   r=mageSkeleton({kit,moving,time:t,gait,walked,cast:acting},acting?t*1.2:0);
   if(layers?.book)hug(r);
  }else if(acting){
   let left=t,index=0;while(left>WARRIOR_BASIC_COMBO[index].durationMs&&index<2){left-=WARRIOR_BASIC_COMBO[index].durationMs;index++}
   const move=WARRIOR_BASIC_COMBO[index];r=poseAt({kind:'basic',combo:index,move},left);
  }else r=moving?locomotion(gait,walked):evaluate('idle',t);
  draw(ctx,pics,s.role==='mage'?'mage':'warrior',kit,r,480,1060,2,side);
 }
 $('#frameText').textContent=Math.round(t)+' ms';
 if(playing)$('#frame').value=Math.round(t/T*1000);
 $('#status').textContent='ชิ้นภาพพร้อม';$('#status').className='ready';
 return true;
}
$('#play').onclick=()=>{playing=!playing;$('#play').textContent=playing?'หยุดภาพ':'เล่นท่า'};
$('#frame').oninput=()=>{playing=false;$('#play').textContent='เล่นท่า';ms=period(config())*$('#frame').value/1000;paint()};
for(const el of document.querySelectorAll('select'))el.onchange=()=>paint();
$('#reset').onclick=()=>{for(const k of ['role','pose','top','legs','side','weapons'])$('#'+k).selectedIndex=0;ms=0;paint()};
$('#before').href=new URL('../../coord/novice-monster-proof/before.png',import.meta.url);
$('#proof').href=new URL('../../coord/novice-monster-proof/before-after.png',import.meta.url);
function tick(now){if(playing)ms+=Math.min(60,now-last);last=now;paint();requestAnimationFrame(tick)}requestAnimationFrame(tick);
window.__noviceFit={paint,config};
