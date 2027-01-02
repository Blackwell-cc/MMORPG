const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const here=__dirname,root=path.resolve(here,'../..'),out=path.join(root,'packages/client/public/art/moon-storm');
fs.mkdirSync(out,{recursive:true});
const drops=JSON.parse(fs.readFileSync(path.join(here,'drops.json'),'utf8'));
const rows=new Map();
for(const g of drops.groups)for(const v of g.variants)for(const row of v.rows)
 if(row.itemTypeId.startsWith('draft-jc-')&&row.status!=='reserved-budget')rows.set(row.itemTypeId,row);
const gearParts=['seal45-head','seal45-body','seal45-legs','seal45-staff','seal45-book','rift50-head','rift50-body','rift50-legs'];
function copy(src,dst){fs.copyFileSync(path.join(here,src),path.join(out,dst));}
// Clear connected cream matte while preserving bright highlights inside material.
async function lootImage(cell){
 const size=1254,edges=[0,313,627,940,1254],col=cell%4,row=Math.floor(cell/4);
 const crop={left:edges[col],top:edges[row],width:edges[col+1]-edges[col],height:edges[row+1]-edges[row]};
 const {data,info}=await sharp(path.join(here,'loot-v1.png')).extract(crop).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const w=info.width,h=info.height,seen=new Uint8Array(w*h),queue=[];
 function visit(n){if(seen[n])return;seen[n]=1;const i=n*4,r=data[i],g=data[i+1],b=data[i+2];
   if(r>=235&&g>=219&&b>=202&&r-g<35&&g-b<34){data[i+3]=0;queue.push(n);}
 }
 for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}
 for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
 for(let k=0;k<queue.length;k++){const n=queue[k];if(n%w)visit(n-1);if(n%w<w-1)visit(n+1);if(n>=w)visit(n-w);if(n<w*(h-1))visit(n+w);}
 return sharp(data,{raw:{width:w,height:h,channels:4}}).trim();
}
(async()=>{
 const files=[];
 for(const row of rows.values()){
  const id=row.itemTypeId.replace(/^draft-/,'');
  const image=row.pool==='equipment'?sharp(path.join(here,'fit/parts',gearParts[row.art.cell]+'.png')).trim():await lootImage(row.art.cell);
  const file=id+'.webp';
  await image.resize(128,128,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:94}).toFile(path.join(out,file));
  const meta=await sharp(path.join(out,file)).metadata();assert.equal(meta.width,128);assert.equal(meta.height,128);assert.ok(meta.hasAlpha);
  files.push(file);
 }
 for(const [i,key] of ['jc-fang','jc-root','jc-eye','jc-current','jc-executioner','jc-rift'].entries())copy('motion/assets/mob-'+(i+1)+'.png',key+'.png');
 copy('fit/fitted-art-v3.png','jc-fitted.png');
 copy('fit/parts/gear-atlas.png','jc-gear.png');
 copy('fit/parts/seal45-staff.png','jc-seal45-3.png');
 copy('fit/parts/seal45-book.png','jc-seal45-4.png');
 assert.equal(files.length,24);
 console.log('Prepared',files.length,'icons, 6 monster sprites, 2 gear atlases and 2 held-item sprites');
})().catch(e=>{console.error(e);process.exitCode=1});
