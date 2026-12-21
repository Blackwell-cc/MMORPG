import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HOLLOWWOOD_01} from '@upclass/shared/data/maps.ts';
import {FOREST_SITES,FOREST_TYPES} from '@upclass/shared/data/forest-monsters.ts';
import {compileCollision,isBlocked,nearestFree} from '@upclass/shared/rules/collision.ts';
import {MAIN_QUEST_DATA,MAIN_QUEST_FOREST_SITES,MAIN_QUEST_FOREST_POINTS} from '@upclass/shared/data/main-quests.ts';
const evidence=JSON.parse(readFileSync(new URL('../../../../data/Quest/hollowwood-story/runtime-route-evidence.json',import.meta.url),'utf8'));
test('six forest inspections have continuous collision-safe walks from actual meadow arrival, at actual live monster habitats',()=>{
 const w=compileCollision(HOLLOWWOOD_01),entry=HOLLOWWOOD_01.links!.find(l=>l.to==='meadow-01')!.arrive!;
 assert.deepEqual(evidence.entry,entry);assert.equal(evidence.playerRadius,18);assert.equal(evidence.routes.length,6);
 for(const e of evidence.routes){const point=MAIN_QUEST_FOREST_POINTS[e.pointId as keyof typeof MAIN_QUEST_FOREST_POINTS],site=MAIN_QUEST_FOREST_SITES.find(s=>s.typeId===e.monsterTypeId)!;
  const raw=FOREST_SITES.find(s=>s.typeId===site.typeId)!,def=FOREST_TYPES.find(d=>d.typeId===site.typeId)!;
  const home=nearestFree(w,HOLLOWWOOD_01.spawn.x+raw.dx,HOLLOWWOOD_01.spawn.y+raw.dy,def.bodyRadius);
  assert.deepEqual({x:site.x,y:site.y},home);assert.equal(site.level,def.level);assert.ok(Math.hypot(point.x-home.x,point.y-home.y)<140);
  assert.deepEqual(e.route[0],entry);assert.deepEqual(e.route.at(-1),{x:point.x,y:point.y});
  for(let i=1;i<e.route.length;i++){const a=e.route[i-1],b=e.route[i],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4);for(let k=0;k<=n;k++)assert.equal(isBlocked(w,a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n,18),false,`${e.pointId} segment ${i} sample ${k}`);}
  const q=MAIN_QUEST_DATA.find(q=>q.objectives[0].target.typeId===site.typeId)!;assert.equal(q.objectives[0].target.mapId,HOLLOWWOOD_01.id);
 }
});
