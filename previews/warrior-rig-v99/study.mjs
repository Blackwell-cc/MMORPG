import {createCanvas,art} from './io.mjs';
import {solve} from './skeleton.mjs';
import {dress} from './wardrobe.mjs';
import {original} from './original.mjs';
import {writeFileSync} from 'node:fs';
const img=await art();
const poses=[{}, {},...Array.from({length:8},(_,i)=>original.walk.pose(i*original.walk.duration/32+.1))];
const cv=createCanvas(5*418,2*535),c=cv.getContext('2d');c.fillStyle='#58695a';c.fillRect(0,0,cv.width,cv.height);
for(const [i,p] of poses.entries()){
  c.save();c.translate((i%5)*418+185,Math.floor(i/5)*535+486);
  c.fillStyle='#a9c091';c.fillRect(-172,0,375,1);dress(c,img,solve(p),i===0?0:15);c.restore();
}
writeFileSync(process.argv[2],cv.toBuffer('image/png'));
