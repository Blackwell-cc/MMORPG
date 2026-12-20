// G18.42/G18.43: native-pixel regression checks on the same painters as the game.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {draw,sets,skeleton} from '../packages/client/src/art/world/codex/mage/mage.mjs';
import {noviceLayers,setNoviceParts,itemChest,NOVICE_PARTS} from '../packages/client/src/art/world/novice-outfit.mjs';
import {NOVICE_FIT} from '../packages/client/src/art/world/novice-item-fit.mjs';
import {NOVICE_LOOK_MASK as B} from '../packages/client/src/art/world/novice-equipment-flags.mjs';
import {evaluate} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import {locomotion,profiles,scale} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs';
import {poseAt} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs';
import {WARRIOR_BASIC_COMBO} from '../packages/shared/src/data/warrior.ts';
import {adaptWardrobe} from '../previews/archer-a-rig/wardrobe-bridge.mjs';
import {transform} from 'esbuild';
const require=createRequire(new URL('../previews/npc-motion-v71/package.json',import.meta.url));
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');globalThis.Path2D=Path2D;
const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(process.env.UPCLASS_FITTING_OUT||root+'coord/novice-fitting-proof');mkdirSync(out,{recursive:true});
const before='f434af67';
// The Archer build consumes this same source, so support its previous and current grip painters.
for(const source of [readFileSync(root+'previews/warrior-rig-v99b/wardrobe.mjs','utf8'),execFileSync('git',['show',before+':previews/warrior-rig-v99b/wardrobe.mjs'],{cwd:root,encoding:'utf8'})])await transform(adaptWardrobe(source),{loader:'js',format:'esm'});
const temp=resolve('D:/upclass-beta/novice-fitting-qa');mkdirSync(temp,{recursive:true});
const previousFile=resolve(temp,'previous-renderer.mjs');
writeFileSync(previousFile,execFileSync('git',['show',before+':packages/client/src/art/world/codex/mage/mage.mjs'],{cwd:root}));
const old=await import(pathToFileURL(previousFile).href);
const names=NOVICE_PARTS;
setNoviceParts(Object.fromEntries(await Promise.all(names.map(async name=>[name,await loadImage(root+'packages/client/public/art/novice-b-items/'+name+'.png')]))));
const img=Object.fromEntries(await Promise.all(Object.entries({face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',shield:'art/final/items-v93/png/azure-wolf-shield.png'}).map(async([key,path])=>[key,await loadImage(root+path)])));
const kit={head:'none',body:'armor',legs:'linen','right-hand':'blade','left-hand':'shield'};
function render(r,side=1,layers=noviceLayers(undefined,B,true),actor='warrior',wardrobe=kit,painter=draw){
 const canvas=createCanvas(600,640),c=canvas.getContext('2d');
 painter(c,{...img,outfit03:layers},actor,wardrobe,r,300,610,1,side);
 return canvas;
}
function point(p,x,y){const a=p.a*Math.PI/180;return{x:p.x+Math.cos(a)*x-Math.sin(a)*y,y:p.y+Math.sin(a)*x+Math.cos(a)*y}}
function pixel(canvas,p,side=1){return [...canvas.getContext('2d').getImageData(Math.round(300+p.x*side),Math.round(610+p.y),1,1).data]}
const poses=[];
for(let i=0;i<12;i++){
 poses.push(['idle',evaluate('idle',i*3700/12)]);
 poses.push(['jog',locomotion('jog',i/12*profiles.jog.stride*scale)]);
}
for(let combo=0;combo<3;combo++)for(let i=0;i<=20;i++){
 const move=WARRIOR_BASIC_COMBO[combo];poses.push(['attack'+combo,poseAt({kind:'basic',combo,move},move.durationMs*i/20)]);
}
let checks=0,legacy=0,neckAdded=0;
for(const [name,r]of poses)for(const side of [1,-1]){
 const layers=noviceLayers(undefined,B,true),image=render(r,side,layers);
 // The skin/collar/head centerline must stay opaque through the complete motion.
 for(let y=-124;y<=-94;y+=2)assert.ok(pixel(image,point(r.chest,0,y),side)[3]>240,`${name}: neck gap at ${y}`);
 const without=render(r,side,{...layers,chest:itemChest});
 if(name==='idle')for(let y=-124;y<=-105;y++)if(pixel(without,point(r.chest,0,y),side)[3]<100&&pixel(image,point(r.chest,0,y),side)[3]>240)neckAdded++;
 // A shield front is in front of the supporting hand; a replacement sword has the same grip transform.
 const draws=[],hand=layers.hand;
 const fit={...layers,gripAngle:-7,hand(c,...args){const t=c.getTransform();draws.push({x:t.e,y:t.f,a:Math.atan2(t.b,t.a)});hand(c,...args)},
   shield(c,r){c.save();c.translate(r.left.hand.x,r.left.hand.y);c.fillStyle='#17488f';c.fillRect(-24,-24,48,48);c.restore()},
   sword(c,r){c.save();c.translate(r.right.hand.x,r.right.hand.y);c.fillStyle='#fcdd14';c.fillRect(-25,-8,90,16);c.restore()}};
 const fitted=render(r,side,fit);
 assert.equal(draws.length,2,`${name}: hands drawn twice or missing`);
 for(const [j,which]of ['left','right'].entries()){
  const h=r[which].hand,expected=(h.a+(which==='right'?-7:0))*Math.PI/180;
  assert.ok(Math.abs(draws[j].x-(300+h.x*side))<.001&&Math.abs(draws[j].y-(610+h.y))<.001,`${name}: grip moved`);
  const expectedAngle=side===1?expected:Math.PI-expected;
  assert.ok(Math.abs(Math.sin(draws[j].a-expectedAngle))<.00001,`${name}: grip angle ignored`);
 }
 // In idle these joints do not overlap the body or one another.
 if(name==='idle'){
  assert.deepEqual(pixel(fitted,r.left.hand,side),[23,72,143,255],'hand painted over shield');
  assert.ok(pixel(fitted,r.right.hand,side)[0]>180,'sword painted over gripping fingers');
 }
 checks++;
}
// V2's new collar itself covers the former seam. The complete motion still
// requires an opaque neck, without requiring a hole in the replacement artwork.
const socketCanvas=createCanvas(600,640),socketCtx=socketCanvas.getContext('2d'),rest=evaluate('idle',0);
socketCtx.translate(300,610);itemChest(socketCtx,rest);
const [tx,ty,tw,th]=NOVICE_FIT.torso;
assert.ok(pixel(socketCanvas,point(rest.chest,tx+31*tw/220,ty+65*th/298))[0]>190,'vest armhole lost its cream sleeve lining');
// The extension must not alter any pixel for existing class painters with no new layer hooks.
for(const [,r]of poses.filter((_,i)=>i%8===0))for(const side of [1,-1]){
 // Explicit empty layers avoids the helper's default Novice wardrobe.
 const aa=render(r,side,{},'warrior',kit,draw),bb=render(r,side,{},'warrior',kit,old.draw);
 assert.ok(Buffer.from(aa.getContext('2d').getImageData(0,0,600,640).data).equals(Buffer.from(bb.getContext('2d').getImageData(0,0,600,640).data)),'legacy Warrior changed');legacy++;
}
for(const side of [1,-1]){
 const mage=sets().mage,r=skeleton({kit:mage,moving:false,time:0,gait:'walk',walked:0,cast:false},0);
 const a=render(r,side,{},'mage',mage,draw),b=render(r,side,{},'mage',mage,old.draw);
 assert.ok(Buffer.from(a.getContext('2d').getImageData(0,0,600,640).data).equals(Buffer.from(b.getContext('2d').getImageData(0,0,600,640).data)),'legacy Mage changed');legacy++;
}
const beforeImage=await loadImage(execFileSync('git',['show',before+':packages/client/public/art/novice-b/portrait.png'],{cwd:root}));
const afterImage=await loadImage(root+'packages/client/public/art/novice-b/portrait.png');
const compare=createCanvas(1000,720),c=compare.getContext('2d');c.fillStyle='#172336';c.fillRect(0,0,1000,720);
c.fillStyle='#f8dfac';c.font='bold 24px Tahoma';c.fillText('ก่อนแก้',210,38);c.fillText('หลังแก้ · จุดยึดและเลเยอร์ร่วม',560,38);
for(const [image,x]of [[beforeImage,56],[afterImage,556]]){
 c.drawImage(image,x+44,50,300,405);
 for(const [i,[sx,sy,sw,sh]]of [[140,216,105,52],[54,296,110,90],[238,289,100,100]].entries())c.drawImage(image,sx,sy,sw,sh,x+i*144,495,138,138);
}
c.font='18px Tahoma';c.fillStyle='#ddd5bc';for(const x of [56,556])['คอและคอเสื้อ','มือขวา / ดาบ','มือซ้าย / โล่'].forEach((s,i)=>c.fillText(s,x+i*144,660));
writeFileSync(resolve(out,'before-after.png'),compare.toBuffer('image/png'));
const sheet=createCanvas(6*210,4*270),s=sheet.getContext('2d');s.fillStyle='#ece0bf';s.fillRect(0,0,sheet.width,sheet.height);
for(const [i,pose]of [poses[0],poses[3],poses[9],poses[28],poses[35],poses[41],poses[49],poses[55],poses[60],poses[70],poses[76],poses[84]].entries())for(const [j,side]of [1,-1].entries()){
 const index=i*2+j,x=index%6*210,y=Math.floor(index/6)*270;
 s.drawImage(render(pose[1],side),0,0,600,640,x-10,y-2,230,245);s.fillStyle='#3b3027';s.font='15px Tahoma';s.fillText(pose[0]+' '+(side===1?'→':'←'),x+48,y+258);
}
writeFileSync(resolve(out,'motion.png'),sheet.toBuffer('image/png'));
writeFileSync(resolve(out,'checks.json'),JSON.stringify({tasks:['G18.42','G18.43','G18.44','G18.45'],before,poseDirectionChecks:checks,legacyPixelIdentical:legacy,formerlyTransparentNeckPixelsFilled:neckAdded,neckOpaque:true,gripTransform:true,shieldOcclusion:true,vestSleeveLining:true,archerBridgePreviousAndCurrentCompile:true,statsOrSaveChanged:false},null,2)+'\n');
console.log('PASS',JSON.stringify({checks,legacy,neckAdded,out}));
