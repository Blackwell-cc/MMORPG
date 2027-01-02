const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require(process.env.UPCLASS_SHARP_MODULE||'sharp');
const dir=__dirname,out=path.resolve(dir,'../../packages/client/public/art/moon-storm');
fs.mkdirSync(out,{recursive:true});
const keys=['wc-shard','wc-crescent','wc-cascade','wc-bastion','wc-reaper','wc-crown'];
function cut(data,w,h){
 let left=w,top=h,right=-1,bottom=-1,pixels=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4;if(data[k+3]<28){data[k+3]=0;continue}
  left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);pixels++;
 }
 assert.ok(pixels>1500);
 return {left,top,width:right-left+1,height:bottom-top+1};
}
async function sprite(i){
 const top=i<3?0:500,height=i<3?500:524;
 const {data,info}=await sharp(path.join(dir,'runtime-monsters.png')).extract({left:i%3*512,top,width:512,height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const bbox=cut(data,info.width,info.height);
 const file=keys[i]+'.png';
 await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).extract(bbox).extend({top:4,bottom:4,left:4,right:4,background:{r:0,g:0,b:0,alpha:0}}).png().toFile(path.join(out,file));
 const meta=await sharp(path.join(out,file)).metadata();
 assert.ok(meta.hasAlpha);
 return {key:keys[i],file,width:meta.width,height:meta.height,bbox};
}
async function icon(src,rect,dst){
 const {data,info}=await sharp(path.join(dir,src)).extract(rect).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const w=info.width,h=info.height,seen=new Uint8Array(w*h),q=[];
 function visit(n){if(seen[n])return;seen[n]=1;const k=n*4,r=data[k],g=data[k+1],b=data[k+2];if(r>=218&&g>=198&&b>=177&&r-g<37&&g-b<38){data[k+3]=0;q.push(n)}}
 for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
 for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 for(let i=0;i<q.length;i++){const z=q[i];if(z%w)visit(z-1);if(z%w<w-1)visit(z+1);if(z>=w)visit(z-w);if(z<w*(h-1))visit(z+w)}
 const bbox=cut(data,w,h);
 await sharp(data,{raw:{width:w,height:h,channels:4}}).extract(bbox).resize(128,128,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:94}).toFile(path.join(out,dst));
 const meta=await sharp(path.join(out,dst)).metadata();assert.ok(meta.hasAlpha&&meta.width===128&&meta.height===128);
}
(async()=>{
 const sprites=await Promise.all(keys.map((_,i)=>sprite(i)));
 for(let i=0;i<24;i++)await icon('loot-v1.png',{left:i%6*256+3,top:Math.floor(i/6)*256+3,width:250,height:250},'wc-loot-'+(i+1)+'.webp');
 const gear=JSON.parse(fs.readFileSync(path.join(dir,'drops.json'),'utf8')).gear;
 for(const item of gear){const i=item.icon;await icon('equipment-preview.png',{left:i%5*256,top:Math.floor(i/5)*256,width:256,height:256},item.id.replace('draft-','')+'.webp')}
 fs.copyFileSync(path.join(dir,'fit/lion-fitted-atlas.png'),path.join(out,'wc-lion-fitted.png'));
 fs.copyFileSync(path.join(dir,'fit/drake-fitted-source.png'),path.join(out,'wc-drake-fitted.png'));
 fs.writeFileSync(path.join(dir,'runtime-assets.json'),JSON.stringify({sprites,icons:34,fitted:['wc-lion-fitted.png','wc-drake-fitted.png']},null,2)+'\n');
 console.log(sprites.map(s=>[s.key,s.width,s.height]));
})().catch(e=>{console.error(e);process.exitCode=1});
