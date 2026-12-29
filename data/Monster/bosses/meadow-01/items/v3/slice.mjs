import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {strict as assert} from "node:assert";
const dir=fileURLToPath(new URL(".",import.meta.url));
const run=args=>execFileSync("ffmpeg",["-v","error","-y","-i","atlas.png",...args],{cwd:dir,maxBuffer:8e6});
const keys=["fragment","berry","bell","crown","cuirass","breeches","sword","staff","bow"];
const bounds=[0,407,814,1254];
const alpha=run(["-vf","alphaextract","-pix_fmt","gray","-f","rawvideo","pipe:1"]);
assert.equal(alpha.length,1254**2);
for(const [i,key] of keys.entries()){
  const x0=(i%3)*418,y0=bounds[Math.floor(i/3)],y1=bounds[Math.floor(i/3)+1];
  let l=1254,r=0,t=1254,b=0;
  for(let y=y0;y<y1;y++) for(let x=x0;x<x0+418;x++) if(alpha[y*1254+x]>=20){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  console.log(key,l,t,r,b);
  assert(l>x0 && r<x0+417 && t>y0 && b<y1-1);
  const w=r-l+3,h=b-t+3,side=Math.max(w,h);
  run(["-vf","crop="+[w,h,l-1,t-1].join(":")+",pad="+side+":"+side+":(ow-iw)/2:(oh-ih)/2:color=black@0,scale=228:228:flags=lanczos,pad=256:256:14:14:color=black@0","-frames:v","1",key+".png"]);
}
