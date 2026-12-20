// Extract atlas cells for inventory use. PNG pixels retain the supplied alpha.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const req=createRequire(import.meta.url),{PNG}=process.env.UPCLASS_PLAYWRIGHT?req(resolve(process.env.UPCLASS_PLAYWRIGHT,'../playwright-core/lib/utilsBundle.js')):req('pngjs');
const url=p=>new URL(p,import.meta.url);
const sheets={};
for(const name of ['gear','mat'])sheets[name]=PNG.sync.read(readFileSync(url(name+'.png')));
mkdirSync(url('icons/'),{recursive:true});
for(const i of Object.values(JSON.parse(readFileSync(url('catalog.json'))).items)){
 if(i.reuse)continue;
 const gear=i.sheet==='gear',s=sheets[i.sheet];
 const cols=gear?5:6,col=i.icon%cols,row=Math.floor(i.icon/cols);
 const edges=gear?[0,407,793,1177,1588,s.width]:[0,279,512,776,1019,1260,s.width];
 const ys=gear?[0,393,s.height]:[0,280,507,751,s.height];
 let l=s.width,t=s.height,r=0,b=0;
 for(let y=ys[row];y<ys[row+1];y++)for(let x=edges[col];x<edges[col+1];x++){
   if(s.data[4*(y*s.width+x)+3]<12)continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
 }
 assert.ok(l>edges[col]&&r<edges[col+1]-1&&t>ys[row]&&b<ys[row+1]-1&&b-t>95&&r-l>95,i.id);
 const w=r-l+1,h=b-t+1,k=Math.ceil(Math.max(w,h)*1.1);
 const out=new PNG({width:k,height:k});
 out.data.fill(0);
 PNG.bitblt(s,out,l,t,w,h,Math.floor((k-w)/2),Math.floor((k-h)/2));
 writeFileSync(url('icons/'+i.id+'.png'),PNG.sync.write(out));
}
