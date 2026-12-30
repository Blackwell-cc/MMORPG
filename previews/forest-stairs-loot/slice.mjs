import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const {items}=JSON.parse(readFileSync('loot.json'));
const run=(...args)=>execFileSync('ffmpeg',['-v','error','-y','-i','atlas.png',...args],{maxBuffer:4e6});
const alpha=run('-vf','alphaextract','-pix_fmt','gray','-f','rawvideo','pipe:1');
const W=1448, H=1086, X=[0,365,726,1085,W],Y=[0,352,700,H];
assert.equal(alpha.length,W*H);
mkdirSync('icons',{recursive:true});
// Last atlas cell contains two sprites. The gap runs diagonally between the blades.
for (const [index,item] of items.entries()){
 const i=Math.min(index,11);
 const sideOfGap=(x,y)=>(x-X[3])+.9*(y-Y[2])-339;
 const belongs=(x,y)=>i!==11||(sideOfGap(x,y)<0)===(item.kind==='dagger');
 const c=i%4,f=Math.floor(i/4);
 let l=W,t=H,r=0,b=0;
 for(let y=Y[f];y<Y[f+1];y++)for(let x=X[c];x<X[c+1];x++)if(belongs(x,y)&&alpha[y*W+x]>20){
  l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b);
 }
 assert(l>X[c]+2&&t>Y[f]+2&&r<X[c+1]-3&&b<Y[f+1]-3);
 const w=r-l+5,h=b-t+5,side=Math.max(w,h);
 const crop='crop='+[w,h,l-2,t-2].join(':');
 const fit='pad='+side+':'+side+':(ow-iw)/2:(oh-ih)/2:color=black@0,scale=228:228:flags=lanczos,pad=256:256:14:14:color=black@0';
 if(i!==11)run('-vf',crop+','+fit,'-frames:v','1',item.icon);
 else {
  const sprite=run('-vf',crop,'-pix_fmt','rgba','-f','rawvideo','pipe:1');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const ax=x+l-2,ay=y+t-2,p=4*(y*w+x);
   if(Math.abs(sideOfGap(ax,ay))<2)assert(alpha[ay*W+ax]<20);
   if(!belongs(ax,ay))sprite.fill(0,p,p+4);
  }
  execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-i','pipe:0','-vf',fit,'-frames:v','1',item.icon],{input:sprite});
 }
}
