// Only this local collar region is used from the retouched image, never its body or face.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {NOVICE_FIT} from '../packages/client/src/art/world/novice-item-fit.mjs';
const req=createRequire(new URL('../previews/npc-motion-v71/package.json',import.meta.url));
const {createCanvas,loadImage}=req('@napi-rs/canvas');
const sharp=req('sharp');
const root=fileURLToPath(new URL('../',import.meta.url));
const src='art/raw/novice-neck-v3/retouch.png',image=await loadImage(root+src);
if(image.width!==1079||image.height!==1457)throw Error('Collar registration must match the reviewed source');
const crop=[365,570,310,230],cv=createCanvas(310,230);cv.getContext('2d').drawImage(image,...crop,0,0,310,230);
const png=cv.toBuffer('image/png');writeFileSync(root+'packages/client/public/art/novice-b-items/neckCollar.png',png);
// Compose the replacement trim into a same-size garment texture. Preserve the
// original decoded RGBA bytes outside its collar mask, including antialiasing.
const basePath=root+'packages/client/public/art/novice-b-items/torso.png',base=await loadImage(basePath);
const cloth=createCanvas(base.width,base.height),cc=cloth.getContext('2d');cc.drawImage(base,0,0);
const coverage=createCanvas(base.width,base.height),mc=coverage.getContext('2d');
const [tx,ty,tw,th]=NOVICE_FIT.torso;
const {Path2D}=req('@napi-rs/canvas');
for(const c of [cc,mc]){c.scale(base.width/tw,base.height/th);c.translate(-tx,-ty);c.clip(new Path2D(NOVICE_FIT.collar.clip));}
cc.clearRect(-500,-500,1000,1000);cc.drawImage(cv,...NOVICE_FIT.collar.rect);mc.fillStyle='white';mc.fillRect(-500,-500,1000,1000);
const original=await sharp(basePath).ensureAlpha().raw().toBuffer(),replacement=cc.getImageData(0,0,base.width,base.height).data,mask=mc.getImageData(0,0,base.width,base.height).data;
const feather=await sharp(Buffer.from(mask),{raw:{width:base.width,height:base.height,channels:4}}).extractChannel(3).blur(4).raw().toBuffer();
for(let k=0;k<original.length;k+=4)if(mask[k+3]){
 const weight=Math.min(1,Math.max(0,(feather[k/4]-127)/110));
 for(let n=0;n<4;n++)original[k+n]=Math.round(original[k+n]*(1-weight)+replacement[k+n]*weight);
}
await sharp(original,{raw:{width:base.width,height:base.height,channels:4}}).png().toFile(root+'packages/client/public/art/novice-b-items/torsoWorn.png');
const manifestPath=root+'packages/client/public/art/novice-b-items/parts.json',manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
manifest.parts=manifest.parts.filter(p=>!['neckCollar','torsoWorn'].includes(p.name));
for(const [name,size]of [['neckCollar',[310,230]],['torsoWorn',[base.width,base.height]]])manifest.parts.push({name,source:src,size,crop:name==='neckCollar'?crop:undefined,method:name==='neckCollar'?'Source crop':'Collar-only assembly with original RGBA outside the mask',fit:NOVICE_FIT.collar,sha256:createHash('sha256').update(readFileSync(root+'packages/client/public/art/novice-b-items/'+name+'.png')).digest('hex')});
writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
writeFileSync(root+'art/raw/novice-neck-v3/SOURCE.json',JSON.stringify({task:'G18.42',source:src,sourceSize:[1079,1457],crop,registration:{portrait:[388,524],chestAnchor:[194,347]},target:'packages/client/public/art/novice-b-items/neckCollar.png',sourceSha256:createHash('sha256').update(readFileSync(root+src)).digest('hex'),sha256:createHash('sha256').update(png).digest('hex'),scope:'Only neck and collar within the local mask. Original body, face and all other equipment are rendered unchanged.'},null,2)+'\n');
