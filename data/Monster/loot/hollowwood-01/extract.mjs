import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const {chromium}=createRequire(new URL('../../../../previews/npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const local=f=>new URL(f,import.meta.url);
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 mkdirSync(local('art/icons/'),{recursive:true});
 const manifest={};
 for(const sheet of ['gear','materials','treasures']){
  const name='art/source/'+sheet+'.png';
  await page.goto(local(name).href);
  const result=await page.evaluate(async()=>{
    const img=document.querySelector('img');await img.decode();
    const w=img.naturalWidth,h=img.naturalHeight;
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);
    const pixels=ctx.getImageData(0,0,w,h).data;
    const A=(x,y)=>pixels[(y*w+x)*4+3];
    // Use the clearest gutter near each expected boundary. Never recolor the source.
    function cut(size,i,n,vertical){
      const c=Math.round(i*size/n);if(i===0||i===n)return c;
      for(let d=0;d<=35;d++)for(const t of [c-d,c+d]){
        let max=0;
        for(let p=0;p<(vertical?h:w);p++) max=Math.max(max,vertical?A(t,p):A(p,t));
        if(max<32)return t;
      }
      throw Error('No transparent gutter at '+c);
    }
    const xs=Array.from({length:5},(_,i)=>cut(w,i,4,true));
    const ys=Array.from({length:4},(_,i)=>cut(h,i,3,false));
    const frames=[];
    for(let i=0;i<12;i++){
      const col=i%4,row=Math.floor(i/4);
      const x=xs[col],y=ys[row],width=xs[col+1]-x,height=ys[row+1]-y;
      const tile=document.createElement('canvas');tile.width=width;tile.height=height;
      tile.getContext('2d').drawImage(img,x,y,width,height,0,0,width,height);
      frames.push({xywh:[x,y,width,height],png:tile.toDataURL().split(',')[1]});
    }
    return {xs,ys,frames};
  });
  console.log(sheet,result.xs,result.ys);
  result.frames.forEach(({xywh,png},i)=>{
    const file='art/icons/'+sheet+'-'+String(i+1).padStart(2,'0')+'.png';
    manifest[file]={source:name,xywh};writeFileSync(local(file),Buffer.from(png,'base64'));
  });
 }
 writeFileSync(local('art/frames.json'),JSON.stringify(manifest,null,2)+'\n');
}finally{await browser.close()}
