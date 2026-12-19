// Run at the repository root with node previews/archer-farm-v3/timing.mjs
// Design estimates only. Assumes a live target throughout, no drops or potion effects.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("../../packages/shared/src/data/growth.ts", import.meta.url),"utf8").split("  mp: {")[1];
const maxMp = Number(source.match(/\bmax:\s*(\d+)/)[1]);
const regen = Number(source.match(/\bregenPerSecond:\s*(\d+)/)[1]);
const basicMs = Number(readFileSync(new URL("../../packages/shared/src/data/archer.ts",import.meta.url),"utf8").match(/durationMs:\s*(\d+)/)[1]);
assert.deepEqual([maxMp,regen,basicMs],[120,2,800],"Recalculate for changed game settings.");
const moves = { single:[600,1], group:[600,2], basic:[basicMs,0] };
function run(sequence,seconds,plant=false){
  // Events at [0, seconds), regen up to and including the closing time.
  let mp=maxMp,carry=0,step=0,next=0,ready=0,spend=0,short=null;
  const count={single:0,group:0,basic:0,support:0};
  for(let t=0;t<=seconds*1000;t+=50){
    if(t){
      carry+=regen*50;
      mp=Math.min(maxMp,mp+Math.floor(carry/1000));
      carry=mp===maxMp?0:carry%1000;
    }
    if(t===seconds*1000)break;
    if(t%10000===0){
      if(mp<3){short=t;break;}
      mp-=3;spend+=3;count.support++;
    }
    if(t<next)continue;
    const move=sequence[step++%sequence.length];
    const [ms,cost]=moves[move];
    if(mp<cost){short=t;break;}
    if(move==="group"){assert.ok(t>=ready);ready=t+1200;}
    mp-=cost;spend+=cost;count[move]++;next=t+ms;
    if(plant&&move!=="basic"&&(count.single+count.group)%5===0)mp=Math.min(maxMp,mp+1);
  }
  return {...count,spend,mp,short};
}
const single=run(["single"],60), mixed=run(["single","group"],60);
const economy=run(["group","basic"],60), herbs=run(["single","group"],60,true);
assert.equal(single.single,100);
assert.equal(mixed.group,50);
assert.equal(mixed.single,50);
assert.equal(mixed.mp,72);
assert.equal(herbs.mp,92);
assert.equal(run(["single"],600).short,null);
assert.equal(run(["group","basic"],600).short,null);
console.table({single,mixed,economy,herbs});
