import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createCanvas,art} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {strike,rollPose} from './poses.mjs';
import {sweepArea,inSweep,interrupt,simulate} from './simulation.mjs';
import {WARRIOR_BASIC_COMBO,WARRIOR_SKILL1} from '@upclass/shared/data/warrior.ts';
import {SLIME_LEAF} from '@upclass/shared/data/slime.ts';
import {DASH} from '@upclass/shared/data/dash.ts';

const origin={x:100,y:200},area=sweepArea(origin,0);
const mob=(d,a=0)=>({x:origin.x+Math.cos(a)*d,y:origin.y+Math.sin(a)*d,hp:1,id:String(d)});
const edge=area.radius+SLIME_LEAF.bodyRadius;
const inside=point=>inSweep(area,[point]).length;
assert(inside(mob(edge))&&!inside(mob(edge+.01)));
assert(inside(mob(area.radius,area.spread/2)));
assert(!inside(mob(area.radius,area.spread/2+.15)));
assert(!inside(mob(90,Math.PI)));
assert(!inside({...mob(100),mode:'dead'}));
assert(inSweep(sweepArea(origin,Math.PI),[mob(140,Math.PI)]).length===1);

// Contact follows the caster until the scheduled beat. One resolution per use.
function cast(cancel){
  let now=0,damage=0,contacts=0;
  const callbacks=[];
  const victim=mob(edge+20),hero={...origin,hp:1,level:1,dashUntil:0};
  const server={seq:0,mp:200,now:()=>now,monsters:new Map([[victim.id,victim]]),
    send:fn=>fn(),emit:{emit(){}},setMp(){},later:(at,fn)=>callbacks.push({at,fn}),
    damageMonster:()=>damage++};
  simulate(server,hero,{aimX:800,aimY:200,requestId:'Q'},'skill',now,'self','local',{
    start(){},contact:(_e,fan)=>{assert.equal(fan.x,hero.x);contacts++}
  });
  assert.equal(damage,0);assert.equal(callbacks.length,1);
  hero.x+=60;
  if(cancel)interrupt(server,now+60);
  for(const item of callbacks){now=item.at;item.fn()}
  assert.equal(contacts,cancel?0:1);assert.equal(damage,cancel?0:1);
}
cast(false);cast(true);
const img=await art(),canvas=createCanvas(520,580),c=canvas.getContext('2d');
let renders=0;
function outfits(rig){
  for(const dir of [-1,1]){
    const hashes=new Set();
    for(let bits=0;bits<16;bits++){
      c.clearRect(0,0,520,580);c.save();c.translate(260,560);c.scale(dir,1);
      dress(c,img,rig,bits);c.restore();renders++;
      hashes.add(createHash('sha256').update(c.getImageData(0,0,520,580).data).digest('hex'));
    }
    assert.equal(hashes.size,16,'all equipment combinations must remain distinguishable');
  }
}
const times=[];
for(const [index,move] of [...WARRIOR_BASIC_COMBO,WARRIOR_SKILL1].entries()){
  const a={kind:move.targeting==='cone'?'skill':'basic',combo:index,move,startAt:0};
  const beat=move.beats[0];
  times.push([0,beat.swingAtMs,beat.atMs,move.durationMs]);
  for(const ms of [beat.swingAtMs,beat.atMs,beat.atMs+.32*(move.durationMs-beat.atMs)])outfits(strike(a,ms/1000));
}
for(const t of [.17,.5,.86])outfits(rollPose(t).pose);
assert.equal(rollPose(0).angle,0);assert.equal(rollPose(1).angle,2*Math.PI);
assert.equal(rollPose(0).lift,0);assert.equal(rollPose(1).lift,0);
const manifest={status:'proposal',source:'UPCLASS Online Warrior rigs V99, V99b, V99c, shared move tables, local preview only',
  format:'live rig',faces:'right and mirrored left',slots:['top','pants','main hand','off hand'],
  order:['start','swing','contact','end'],movesMs:{basic:times.slice(0,3),skill:times[3]},dashMs:DASH.durationMs,
  sweep:{radius:area.radius,spreadRadians:area.spread,contact:'shared isInArea with monster body radius'},outfitRenders:renders};
writeFileSync(new URL('./manifest.json',import.meta.url),JSON.stringify(manifest,null,2)+'\n');
console.log('PASS geometry, moving origin, cancellation, timings and '+renders+' outfit renders');
