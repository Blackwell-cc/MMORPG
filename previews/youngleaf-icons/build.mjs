// Design review only. Keep the ImageGen sheets unchanged and pack their cells
// into isolated, center-anchored drafts for comparison with approved V93 art.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const url=p=>new URL(p,import.meta.url);
const {chromium}=createRequire(url('../npc-motion-v71/package.json'))(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const keys=['leaf-slime','puffcap','sprout-bun','pebble-crab','acorn-beetle','rookie-goblin'];
const records=keys.map(k=>JSON.parse(readFileSync(url('../../Monster/'+k+'.json'))));
const ids=['hibiscus','bluebell','clear-seed','dew','jelly-pearl','cap-chip','spores','glass-shroom',
  'fluff','grass-braid','clover','wave-pebble','rainbow-shell','stream-pearl','resin','jade-wing','gold-acorn',
  'copper-button','camp-pin','silver-badge'];
const goods=records.flatMap(r=>r.design.drops.filter(d=>['trade','collectible','treasure'].includes(d.pool))
  .map(d=>({label:d.name,source:r.name,price:d.sellPrice,chance:d.chance})));
const herbs=['กลีบชบาแดง','ดอกระฆังฟ้า'].map(label=>({label,source:records.filter(r=>r.design.drops.some(d=>d.name===label)).map(r=>r.name)}));
const data=[...herbs,...goods].map((d,i)=>({...d,id:ids[i],number:String(i+1).padStart(2,'0'),file:'png/'+ids[i]+'.png'}));
assert.equal(new Set(data.map(d=>d.id)).size,20);
assert.equal(new Set(data.map(d=>d.label)).size,20);
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1260,height:900}});
  const failures=[];
  page.on('pageerror',e=>failures.push(e.message));
  page.on('requestfailed',r=>failures.push(r.url()));
  await page.goto(url('source/herbs.png').href);
  mkdirSync(url('png/'),{recursive:true});
  for(const [sheet,cols,rows,first] of [['herbs',2,1,0],['grove',3,3,2],['stream',3,3,11]]){
    const src='data:image/png;base64,'+readFileSync(url('source/'+sheet+'.png')).toString('base64');
    const cells=await page.evaluate(async({src,sheet,cols,rows})=>{
      const img=new Image();img.src=src;await img.decode();
      const {width:w,height:h}=img;
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
      const rgba=ctx.getImageData(0,0,w,h).data;
      const xs=sheet==='herbs'?[0,887,w]:[0,416,819,w],ys=sheet==='herbs'?[0,h]:[0,423,822,h];
      const out=[];
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const L=xs[i],R=xs[i+1],T=ys[j],B=ys[j+1];
        let x0=R,y0=B,x1=L,y1=T;
        for(let y=T;y<B;y++)for(let x=L;x<R;x++){
          if(rgba[(y*w+x)*4+3]<96)continue;
          x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
        }
        const margin=Math.min(x0-L,R-x1-1,y0-T,B-y1-1);
        const rect=[x0-4,y0-4,x1-x0+9,y1-y0+9];
        const sw=rect[2],sh=rect[3],scale=216/Math.max(sw,sh);
        const icon=document.createElement('canvas');icon.width=icon.height=256;
        const c=icon.getContext('2d');c.imageSmoothingQuality='high';
        c.drawImage(img,...rect,128-sw*scale/2,128-sh*scale/2,sw*scale,sh*scale);
        out.push({margin,rect,png:icon.toDataURL().split(',')[1]});
      }
      return out;
    },{src,sheet,cols,rows});
    for(const [i,{margin,rect,png}] of cells.entries()){
      const d=data[first+i];console.log(d.id,margin,rect);
      assert(margin>=5&&Math.min(rect[2],rect[3])>200,'Verify '+d.id);
      Object.assign(d,{sheet:'source/'+sheet+'.png',rect});
      writeFileSync(url(d.file),Buffer.from(png,'base64'));
    }
  }
  writeFileSync(url('manifest.json'),JSON.stringify({status:'pending-review',date:'2026-12-15',cell:[256,256],anchor:[128,128],items:data},null,2)+'\n');
  if(!process.argv.includes('--cells')){
    const template=readFileSync(url('board.html'),'utf8');
    const html=template.replace('/*ITEMS*/',()=>JSON.stringify({data,names:records.map(r=>r.name)}));
    writeFileSync(url('index.html'),html);
    await page.goto(url('index.html').href);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].filter(im=>im.src).map(im=>im.decode()));
    });
    for(const id of ['poster','scale']){
      const area=page.locator('#'+id);
      await area.screenshot({path:fileURLToPath(url(id+'.png'))});
      console.log(id,await area.boundingBox());
    }
    assert.deepEqual(failures,[]);
  }
}finally{await browser.close()}
