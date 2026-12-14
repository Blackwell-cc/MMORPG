import {createCanvas,art,out} from './io.mjs';
import {profiles,locomotion,scale} from './gait.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {writeFileSync} from 'node:fs';
const sheet=createCanvas(1600,1000),c=sheet.getContext('2d'),img=await art();
c.fillStyle='#384d47';c.fillRect(0,0,1600,1000);
for(const [j,name] of ['walk','jog'].entries()){
  for(let i=0;i<16;i++){
    const pose=locomotion(name,profiles[name].stride*scale*i/16);
    c.save();c.translate(200*(i%8)+92,237+250*Math.floor(i/8)+j*500);c.scale(.515,.515);
    c.fillStyle='#bfcbac';c.fillRect(-174,0,383,1.6);dress(c,img,pose,15);c.restore();
  }
}
writeFileSync(out+'poses.png',sheet.toBuffer('image/png'));
