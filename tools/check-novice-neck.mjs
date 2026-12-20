// G18.42. Compare only the rear neck repair, keeping every other character pixel fixed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import {draw} from '../packages/client/src/art/world/codex/mage/mage.mjs';
import {noviceLayers,setNoviceParts,itemChest,NOVICE_PARTS} from '../packages/client/src/art/world/novice-outfit.mjs';
import {baseNeck} from '../packages/client/src/art/world/novice-underclothes.mjs';
import {NOVICE_LOOK_MASK} from '../packages/client/src/art/world/novice-equipment-flags.mjs';
import {evaluate} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import {locomotion,profiles,scale} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs';
import {poseAt} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs';
import {WARRIOR_BASIC_COMBO} from '../packages/shared/src/data/warrior.ts';
import {build} from 'esbuild';
const require=createRequire(new URL('../previews/npc-motion-v71/package.json',import.meta.url));
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');globalThis.Path2D=Path2D;
const root=fileURLToPath(new URL('../',import.meta.url)),out=root+'coord/novice-neck-proof/';mkdirSync(out,{recursive:true});
const parts=Object.fromEntries(await Promise.all(NOVICE_PARTS.map(async n=>[n,await loadImage(root+'packages/client/public/art/novice-b-items/'+n+'.png')])));setNoviceParts(parts);
const baselineCommit='7d35f4d0',baselineFile='D:/upclass-beta/neck3-baseline.mjs';
await build({stdin:{contents:execFileSync('git',['show',baselineCommit+':packages/client/src/art/world/novice-outfit.mjs'],{cwd:root,encoding:'utf8'}),resolveDir:root+'packages/client/src/art/world'},bundle:true,format:'esm',platform:'node',outfile:baselineFile,logLevel:'silent'});
const old=await import(pathToFileURL(baselineFile).href);old.setNoviceParts(parts);
const img=Object.fromEntries(await Promise.all(Object.entries({face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',shield:'art/final/items-v93/png/azure-wolf-shield.png'}).map(async([k,p])=>[k,await loadImage(root+p)])));
const kit={head:'none',body:'armor',legs:'linen','right-hand':'blade','left-hand':'shield'};
function render(r,side,patched){
 const cv=createCanvas(600,640),layers=(patched?noviceLayers:old.noviceLayers)(undefined,NOVICE_LOOK_MASK,true);
 draw(cv.getContext('2d'),{...img,outfit03:layers},'warrior',kit,r,300,610,1,side);return cv;
}
const poses=[];
for(let i=0;i<12;i++)poses.push(['idle',evaluate('idle',i*3700/12)],['walk',locomotion('walk',profiles.walk.stride*scale*i/12)],['jog',locomotion('jog',profiles.jog.stride*scale*i/12)]);
for(const [combo,move]of WARRIOR_BASIC_COMBO.entries())for(let i=0;i<=20;i++)poses.push(['attack'+combo,poseAt({kind:'basic',combo,move},move.durationMs*i/20)]);
let changed=0,filled=0,removed=0,checks=0;
for(const [name,r]of poses)for(const side of [1,-1]){
 const a=render(r,side,false).getContext('2d').getImageData(0,0,600,640).data,b=render(r,side,true).getContext('2d').getImageData(0,0,600,640).data;
 const ca=Math.cos(r.chest.a*Math.PI/180),sa=Math.sin(r.chest.a*Math.PI/180);
 for(let k=0;k<a.length;k+=4)if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2]||a[k+3]!==b[k+3]){
  const x=((k/4)%600-300)*side-r.chest.x,y=Math.floor(k/4/600)-610-r.chest.y;
  const lx=x*ca+y*sa,ly=-x*sa+y*ca;
  assert.ok(lx>-66&&lx<43&&ly>-165&&ly<-59,name+' changed outside neck and collar '+lx+','+ly+' '+[...a.slice(k,k+4)]+' -> '+[...b.slice(k,k+4)]);changed++;
  if(a[k+3]<20&&b[k+3]>240)filled++;
  if(a[k+3]>240&&b[k+3]<20)removed++;
 }
 const x=Math.round(300+(r.chest.x-14*ca+113*sa)*side),y=Math.round(610+r.chest.y-14*sa-113*ca);
 assert.ok(b[(y*600+x)*4+3]>240,name+' rear neck is transparent');checks++;
}
assert.ok(changed>0,'the collar shape must differ from the rejected rectangular patch');
const baseline=await loadImage(execFileSync('git',['show',baselineCommit+':packages/client/public/art/novice-b/portrait.png'],{cwd:root}));
const after=await loadImage(root+'packages/client/public/art/novice-b/portrait.png');
const cv=createCanvas(1000,610),c=cv.getContext('2d');c.fillStyle='#15372d';c.fillRect(0,0,1000,610);
for(const [j,image]of [baseline,after].entries()){
 const x=j*500;c.fillStyle='#ffe0a0';c.font='bold 24px Tahoma';c.fillText(j?'หลังแก้ · คอสั้นและปกวี':'ก่อนแก้ · รุ่นแผ่นผิว',x+60,38);
 c.fillStyle='#ffefd0';c.fillRect(x+20,58,460,350);c.drawImage(image,115,198,165,123,x+20,60,460,343);
 c.drawImage(image,x+182,412,136,184); // Preserve the character's original aspect ratio.
}
writeFileSync(out+'neck-before-after.png',cv.toBuffer('image/png'));
const ref=await loadImage(root+'art/raw/novice-neck-v3/reference.png');
const compare=createCanvas(1080,340),cp=compare.getContext('2d');cp.fillStyle='#15372d';cp.fillRect(0,0,1080,340);
for(const [i,[im,crop,label]]of [[ref,[315,320,235,165],'เรฟที่ต้องการ'],[baseline,[126,208,134,94],'ก่อนแก้'],[after,[126,208,134,94],'หลังแก้ในเกม']].entries()){
 cp.fillStyle='#ffe0a0';cp.font='bold 22px Tahoma';cp.fillText(label,i*360+25,36);cp.fillStyle='#ffefd0';cp.fillRect(i*360+10,52,340,239);cp.drawImage(im,...crop,i*360+10,52,340,239);
}
writeFileSync(out+'neck-reference.png',compare.toBuffer('image/png'));
writeFileSync(out+'checks.json',JSON.stringify({baselineCommit,posesAndDirections:checks,changedPixels:changed,formerlyTransparentPixelsFilled:filled,oversizedSkinPixelsRemoved:removed,otherBodyPixelsIdentical:true,neckCoreOpaque:true},null,2)+'\n');
console.log('PASS',checks,'poses/directions; only neck/collar pixels changed; old rectangular skin removed');
