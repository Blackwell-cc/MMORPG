import {createCanvas,art} from '../warrior-rig-v99/io.mjs';
import {evaluate,cycle,motion} from './motion.mjs';
import {dress} from './wardrobe.mjs';
import {writeFileSync} from 'node:fs';
const img=await art();
const cv=createCanvas(5*400,4*530),c=cv.getContext('2d');
const poses=[['idle',0],['idle',0],...Array.from({length:12},(_,i)=>['walk',cycle*i/12]),...[440,645,760,890,935,1120].map(t=>['rise',t])];
let maxError=0,phase=0,below=-100,bp=0;
for(let i=0;i<=2000;i++){
  const ms=cycle*i/2000,r=evaluate('walk',ms),p=motion.walk.pose(ms);
  for(const name of ['near','far']){
    const a=r[name].ankle,err=Math.hypot(a.x-p[name][0],a.y-p[name][1]);
    if(err>maxError){maxError=err;phase=i/2000}
    const foot=a.a*Math.PI/180;
    const v=a.y+Math.max(22*Math.cos(foot),16*Math.cos(foot)+(foot>0?(name==='near'?53:62):-30)*Math.sin(foot));
    if(v>below){below=v;bp=i/2000}
  }
}
console.log({maxError,phase,below,bp});
for(const [i,[name,ms]] of poses.entries()){
 c.save();c.translate((i%5)*400,Math.floor(i/5)*530);
 c.fillStyle=i%2?'#526356':'#3e5149';c.fillRect(0,0,400,530);
 c.translate(177,483);c.fillStyle='#cbd796';c.fillRect(-177,0,400,1);
 dress(c,img,evaluate(name,ms),i===0?0:15);c.restore();
}
writeFileSync(process.argv[2],cv.toBuffer('image/png'));
