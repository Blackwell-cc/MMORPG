import {createCanvas,art,out} from './io.mjs';
import {solve} from './skeleton.mjs';
import {dress} from './wardrobe.mjs';
import {rise} from './rise.mjs';
import {writeFileSync} from 'node:fs';
const img=await art();
const poses=[0,440,645,760,815,845,890,935,1050,1120,1500,1790];
const cv=createCanvas(4*490,3*516),c=cv.getContext('2d');
for(const [i,ms] of poses.entries()){
  c.save();c.translate((i%4)*490,Math.floor(i/4)*516);
  c.fillStyle=(i+Math.floor(i/4))%2?'#304b3d':'#395b4e';c.fillRect(0,0,490,516);
  c.font='500 21px Prompt';c.fillStyle='#ffe4aa';c.fillText(ms+' ms',18,35);
  c.translate(214,483);c.fillStyle='#7aa188';c.fillRect(-185,0,424,1);
  dress(c,img,solve(rise.pose(ms)),15);c.restore();
}
writeFileSync(out+'V99-poses.png',cv.toBuffer('image/png'));
