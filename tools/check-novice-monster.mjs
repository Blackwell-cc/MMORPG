// Visual proof and boot continuity regression for G7.89. No server or player saves.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {draw} from '../packages/client/src/art/world/codex/mage/mage.mjs';
import {noviceLayers,setNoviceParts} from '../packages/client/src/art/world/novice-outfit.mjs';
import {bootImage,NOVICE_FIT} from '../packages/client/src/art/world/novice-item-fit.mjs';
import {NOVICE_LOOK_MASK} from '../packages/client/src/art/world/novice-equipment-flags.mjs';
import {evaluate} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import {locomotion,profiles,scale} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs';
import {poseAt} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs';
import {WARRIOR_BASIC_COMBO} from '../packages/shared/src/data/warrior.ts';
const require=createRequire(new URL('../previews/npc-motion-v71/package.json',import.meta.url));
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');globalThis.Path2D=Path2D;
const root=fileURLToPath(new URL('../',import.meta.url)),out=root+'coord/novice-monster-proof/';mkdirSync(out,{recursive:true});
const parts=Object.fromEntries(await Promise.all(['torso','upperNear','upperFar','forearm','thighNear','thighFar','bootNear','bootFar','pelvis'].map(async n=>[n,await loadImage(root+'packages/client/public/art/novice-b-items/'+n+'.png')])));
setNoviceParts(parts);
const img=Object.fromEntries(await Promise.all(Object.entries({face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',shield:'art/final/items-v93/png/azure-wolf-shield.png'}).map(async([k,v])=>[k,await loadImage(root+v)])));
const baseline='d1b5299d';
const before=execFileSync('git',['show',baseline+':packages/client/public/art/novice-b/portrait.png'],{cwd:root});
writeFileSync(out+'before.png',before);
const images=[await loadImage(before),await loadImage(root+'packages/client/public/art/novice-b/portrait.png')];
const c=createCanvas(1160,1000),p=c.getContext('2d');p.fillStyle='#123129';p.fillRect(0,0,c.width,c.height);
for(const [i,image]of images.entries()){
 const x=i*580;
 p.fillStyle='#ffe1a0';p.font='bold 27px Tahoma';p.fillText(i?'หลังแก้ · รอตรวจภาพ':'ก่อนรับช่วง',x+110,43);
 p.fillStyle='#fbefd4';p.fillRect(x+30,65,520,510);p.drawImage(image,x+100,65,378,510);
 for(const [j,[sx,sy,w,h]]of [[132,216,118,65],[58,300,112,88],[88,408,220,102]].entries()){
  const y=592+j*128;
  p.fillStyle='#fbefd4';p.fillRect(x+164,y,380,112);
  const zoom=Math.min(380/w,112/h);
  p.drawImage(image,sx,sy,w,h,x+164+(380-w*zoom)/2,y+(112-h*zoom)/2,w*zoom,h*zoom);
  p.fillStyle='#fbe8bf';p.font='20px Tahoma';p.fillText(['คอและไหล่','ข้อมือและด้าม','เข่าและรองเท้า'][j],x+25,y+60);
 }
}
writeFileSync(out+'before-after.png',c.toBuffer('image/png'));
const kit={head:'none',body:'armor',legs:'linen','right-hand':'blade','left-hand':'shield'};
function render(r,side){const c=createCanvas(640,660);draw(c.getContext('2d'),{...img,outfit03:noviceLayers(undefined,NOVICE_LOOK_MASK,true)},'warrior',kit,r,320,625,1,side);return c}
const poses=[['ยืน',evaluate('idle',0)],['เดิน',locomotion('walk',profiles.walk.stride*scale*.3)],['วิ่ง',locomotion('jog',profiles.jog.stride*scale*.68)]];
for(const phase of [.18,.48,.82]){const move=WARRIOR_BASIC_COMBO[1];poses.push([phase===.18?'ง้าง':phase===.48?'ฟัน':'คืนท่า',poseAt({kind:'basic',combo:1,move},phase*move.durationMs)])}
const sheet=createCanvas(1320,1000),s=sheet.getContext('2d');s.fillStyle='#fbefd4';s.fillRect(0,0,sheet.width,sheet.height);
for(const [j,[name,r]]of poses.entries())for(const [k,side]of [1,-1].entries()){
 const i=j*2+k,x=i%4*330,y=Math.floor(i/4)*333;
 s.drawImage(render(r,side),0,0,640,660,x+5,y,310,310);
 s.fillStyle='#463729';s.font='19px Tahoma';s.fillText(name+' '+(side>0?'→':'←'),x+100,y+325);
}
writeFileSync(out+'motion.png',sheet.toBuffer('image/png'));
// Rotating the shin must bend the upper shaft while preserving the grounded toe and sole.
let checks=0;
for(const source of [parts.bootNear,parts.bootFar]){
 let foot;
 for(const a of [45,60,75,90,105,120,135]){
  const cv=createCanvas(320,300),ctx=cv.getContext('2d'),angle=a*Math.PI/180;
  const b={ankle:{x:140,y:220,a:0},knee:{x:140-64*Math.cos(angle),y:220-64*Math.sin(angle),a}};
  bootImage(ctx,b,source);
  const pixels=Buffer.from(ctx.getImageData(80,223,150,30).data);
  if(foot)assert.ok(foot.equals(pixels),'grounded toe or sole changed with shin angle');
  else foot=pixels;
  for(let d=15;d<55;d+=3){
   const x=Math.round(b.knee.x+d*Math.cos(angle)),y=Math.round(b.knee.y+d*Math.sin(angle));
   assert.ok(ctx.getImageData(x,y,1,1).data[3]>240,'gap in boot shaft at '+a+'/'+d);
  }
  checks++;
 }
}
writeFileSync(out+'checks.json',JSON.stringify({baseline,bootPoseChecks:checks,rigFit:NOVICE_FIT,groundedFootPixelsIdentical:true,bootShaftOpaque:true,playerSaveAccess:false},null,2)+'\n');
console.log('PASS',checks,'boot poses; grounded sole identical, shaft continuous; proof at',out);
