// Bake the picker image from the same joints and clothing used in the live game.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {noviceLayers,setNoviceParts,itemChest,itemArm,itemLegs,NOVICE_PARTS} from '../packages/client/src/art/world/novice-outfit.mjs';
import {NOVICE_LOOK_MASK} from '../packages/client/src/art/world/novice-equipment-flags.mjs';
import {draw} from '../packages/client/src/art/world/codex/mage/mage.mjs';
import {evaluate} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import {NOVICE_FIT} from '../packages/client/src/art/world/novice-item-fit.mjs';
import {NOVICE_HAND_FIT} from '../packages/client/src/art/world/novice-starter-hands.mjs';
import {contentHeight} from './sync-visual-youngleaf.mjs';
const require=createRequire(new URL('../previews/npc-motion-v71/package.json',import.meta.url));
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');globalThis.Path2D=Path2D;
const root=fileURLToPath(new URL('../',import.meta.url));
const parts=NOVICE_PARTS;
setNoviceParts(Object.fromEntries(await Promise.all(parts.map(async n=>[n,await loadImage(root+'packages/client/public/art/novice-b-items/'+n+'.png')]))));
const img=Object.fromEntries(await Promise.all(Object.entries({
 face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',shield:'art/final/items-v93/png/azure-wolf-shield.png',
}).map(async([k,p])=>[k,await loadImage(root+p)])));
const kit={head:'none',body:'armor',legs:'linen','right-hand':'blade','left-hand':'shield'};
const out=root+'packages/client/public/art/novice-b/';mkdirSync(out,{recursive:true});
const c=createCanvas(388,524),ctx=c.getContext('2d');
draw(ctx,{...img,outfit03:noviceLayers(undefined,NOVICE_LOOK_MASK,true)},'warrior',kit,evaluate('idle',0),194,498,1,1);
const png=c.toBuffer('image/png');writeFileSync(out+'portrait.png',png);
writeFileSync(out+'source.json',JSON.stringify({task:'G7.89',approvedConcept:'art/concepts/novice-b-redraw-v2/novice-poses.png approved 2026-12-20',method:'Generated raster equipment pieces attached to shared Warrior V99g joints; identical live-game painter',source:'art/raw/novice-b-equipment-v2/cloth-atlas.png',generatedBy:'node tools/novice-look.mjs',size:[388,524],alpha:true,sha256:createHash('sha256').update(png).digest('hex'),statBonuses:'none; two removable equipment items',face:'art/final/warrior-v8/idle.png'},null,2)+'\n');
console.log(out+'portrait.png');
for(const [name,paint]of [['novice-b-shirt',(c,r)=>{itemArm(c,r,'left');itemChest(c,r);itemArm(c,r,'right')}],['novice-b-pants',itemLegs]]){
 const raw=createCanvas(500,550),a=raw.getContext('2d');a.translate(250,510);paint(a,evaluate('idle',0));
 const data=a.getImageData(0,0,500,550).data;let x0=500,y0=550,x1=0,y1=0;
 for(let y=0;y<550;y++)for(let x=0;x<500;x++)if(data[(y*500+x)*4+3]>8){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
 const w=x1-x0+1,h=y1-y0+1,s=225/Math.max(w,h),icon=createCanvas(256,256);
 icon.getContext('2d').drawImage(raw,x0,y0,w,h,(256-w*s)/2,(256-h*s)/2,w*s,h*s);
 writeFileSync(root+'packages/client/public/art/novice-b-items/'+name+'.png',icon.toBuffer('image/png'));
}
const folder=root+'packages/client/public/art/novice-b-items/';
// Keep floor-icon sizing synchronized when a garment's silhouette changes.
const registry=root+'packages/client/src/art/ui/item-art.ts';
let source=readFileSync(registry,'utf8');
for(const name of ['novice-b-shirt','novice-b-pants']){
 const content=contentHeight(readFileSync(folder+name+'.png'));
 const pattern=new RegExp('"'+name+'":\\s*[.\\d]+');
 if(!pattern.test(source))throw Error('Missing item content registration '+name);
 source=source.replace(pattern,'"'+name+'":'+content);
}
writeFileSync(registry,source);
writeFileSync(folder+'SOURCE.json',JSON.stringify({task:'G7.89',source:'art/raw/novice-b-equipment-v2/cloth-atlas.png',sourceSha256:createHash('sha256').update(readFileSync(root+'art/raw/novice-b-equipment-v2/cloth-atlas.png')).digest('hex'),method:'Approved V2 raster garments and hands fitted to existing Novice joints; source fingers grip the separate hilt; icons use the live equipment painter',fit:NOVICE_FIT,collarSource:'art/raw/novice-neck-v3/SOURCE.json',handFit:NOVICE_HAND_FIT,sources:['cloth-atlas.png','hands-atlas.png'].map(file=>({file:'art/raw/novice-b-equipment-v2/'+file,sha256:createHash('sha256').update(readFileSync(root+'art/raw/novice-b-equipment-v2/'+file)).digest('hex')})),files:[...parts,'novice-b-shirt','novice-b-pants'].map(name=>{const bytes=readFileSync(folder+name+'.png');return{file:name+'.png',size:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)],sha256:createHash('sha256').update(bytes).digest('hex')}})},null,2)+'\n');
