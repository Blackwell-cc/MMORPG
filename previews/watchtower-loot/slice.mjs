import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
mkdirSync('icons',{recursive:true});
const run=(...args)=>execFileSync('ffmpeg',['-v','error','-y','-i','atlas.png',...args],{maxBuffer:1e7});
const w=1254,a=run('-vf','alphaextract','-f','rawvideo','pipe:1');
assert.equal(a.length,w*w);
const blobs=[];
for(let p=0;p<a.length;p++){
 if(a[p]<80)continue;
 let left=w,top=w,right=0,bottom=0,size=0;
 const q=[p];a[p]=0;
 while(q.length){
   let v=q.pop(),x=v%w,y=Math.floor(v/w);size++;
   left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
   for(const k of [v+1,v-1,v+w,v-w])if(a[k]>=80){a[k]=0;q.push(k)}
 }
 if(size>800)blobs.push({left,top,right,bottom,size});
}
console.log(blobs);
assert.equal(blobs.length,16);
const items=JSON.parse(readFileSync('loot.json')).items;
for(const {left:l,top:t,right:r,bottom:b} of blobs){
 const i=4*Math.floor((t+b)*2/w)+Math.floor((l+r)*2/w);
 const side=Math.max(r-l,b-t)+6;
 const filter='crop='+[r-l+5,b-t+5,l-2,t-2].join(':')+',pad='+side+':'+side+':(ow-iw)/2:(oh-ih)/2:color=black@0,scale=228:228:flags=lanczos,pad=256:256:14:14:color=black@0';
 run('-vf',filter,'-frames:v','1',items[i].icon);
}
