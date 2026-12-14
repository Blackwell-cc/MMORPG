import {writeFileSync} from 'node:fs';
import {createCanvas,art} from '../warrior-rig-v99/io.mjs';
import {getMove} from '@upclass/shared/data/moves.ts';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {strike} from '../warrior-play-v99f/poses.mjs';
import {paintRibbon,paintEdge} from '../warrior-play-v99f/blade.mjs';
import {profile} from './profile.mjs';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../../coord/screens-v99g/',import.meta.url));
const img=await art(),sheet=createCanvas(1920,1080),ctx=sheet.getContext('2d');
ctx.fillStyle='#193d38';ctx.fillRect(0,0,1920,1080);
for(let row=0;row<4;row++){
  const skill=row===3;
  const move=getMove(skill?'warrior.skill1':'warrior.basic',row);
  const {atMs,swingAtMs}=move.beats[0];
  const times=skill?[0,138,swingAtMs,226,243,atMs,atMs+60]:[swingAtMs*.52,swingAtMs,(swingAtMs+atMs)*.5,atMs,atMs+21,atMs+(move.durationMs-atMs)*.46,move.durationMs];
  for(const [i,t] of times.entries()){
    const x=i*274+123,y=row*270+246;
    const action={visual:profile,kind:skill?'skill':'basic',combo:row,move,startAt:0};
    const rig=strike(action,t/1000),fx={action,bits:15,rig};
    ctx.save();ctx.translate(x,y);ctx.scale(.405,.405);
    ctx.drawImage(img.shadow,-171,-34,355,69);
    paintRibbon(ctx,t/1000,fx);
    dress(ctx,img,rig,fx.bits);
    paintEdge(ctx,t/1000,fx);
    ctx.restore();
  }
}
writeFileSync(out+'V99g-poses.png',sheet.toBuffer('image/png'));
