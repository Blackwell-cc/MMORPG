import {writeFileSync} from 'node:fs';
import {createCanvas,art} from '../warrior-rig-v99/io.mjs';
import {getMove} from '@upclass/shared/data/moves.ts';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {strike,rollPose} from './poses.mjs';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../../coord/screens-v99e/',import.meta.url));
const img=await art(),sheet=createCanvas(1550,1250),ctx=sheet.getContext('2d');
ctx.fillStyle='#193d38';ctx.fillRect(0,0,1550,1250);
for(let row=0;row<5;row++){
  const skill=row===3;
  const move=getMove(skill?'warrior.skill1':'warrior.basic',row);
  const {atMs,swingAtMs}=move.beats[0];
  const times=row===4?[0,.18,.35,.50,.68,.85,1]:
    [0,swingAtMs,(swingAtMs+atMs)*.5,atMs,atMs+(move.durationMs-atMs)*.32,atMs+(move.durationMs-atMs)*.64,move.durationMs];
  for(const [i,t] of times.entries()){
    const x=i*221+105,y=row*250+235;
    const roll=row===4?rollPose(t):null;
    const pose=roll?roll.pose:strike({kind:skill?'skill':'basic',combo:row,move,startAt:0},t/1000);
    ctx.save();ctx.translate(x,y);ctx.scale(.438,.438);
    ctx.drawImage(img.shadow,-171,-34,355,69);
    if(roll){ctx.translate(0,roll.center-roll.lift);ctx.rotate(roll.angle);ctx.translate(0,-roll.center)}
    dress(ctx,img,pose,15);
    ctx.restore();
  }
}
writeFileSync(out+'V99e-poses.png',sheet.toBuffer('image/png'));
