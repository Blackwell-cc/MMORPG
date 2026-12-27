import assert from 'node:assert/strict';
import {test} from 'node:test';
import {JADECRAG_VALLEY as field,BELL_PINES as pines,TOWN_01} from '@upclass/shared/data/maps.ts';
import {JADECRAG_OPEN,PINES_OPEN} from '@upclass/shared/data/west-access.ts';
import {ROOM_JADECRAG,roomForMap} from '@upclass/shared/data/world.ts';
import {compileCollision,isBlocked} from '@upclass/shared/rules/collision.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {entryMapFor} from '../../src/world/entry.ts';
import {checkLinks,arrivalPoint,LinkWatcher} from '../../src/world/links.ts';
import {TransferDesk} from '../../src/world/transfer-desk.ts';

test('Jadecrag Valley requires Bell Pines and one live reciprocal connection',()=>{
 assert.equal(JADECRAG_OPEN,PINES_OPEN&&process.env.UPCLASS_JADECRAG_VALLEY==='1');
 assert.equal(roomForMap(field.id),JADECRAG_OPEN?ROOM_JADECRAG:undefined);
 assert.equal(entryMapFor(field.id),JADECRAG_OPEN?field.id:TOWN_01.id);
 assert.equal(field.links!.length,4);
 for(const gate of field.links!.filter(g=>g.id!=='bell-pines-west')){assert.equal(gate.to,null);assert.equal(checkLinks(gate,field),null)}
 const gate=field.links!.find(g=>g.id==='bell-pines-west')!,reverse=pines.links!.find(g=>g.id==='beacons')!;
 if(!JADECRAG_OPEN){assert.equal(gate.to,null);assert.equal(reverse.to,null);return;}
 assert.equal(gate.to,pines.id);assert.equal(reverse.to,field.id);
 assert(Math.abs(gate.y/field.height-reverse.y/winter.height)<.06);
 for(const [from,g,to,r] of [[field,gate,pines,reverse],[pines,reverse,field,gate]] as const){
   const collision=compileCollision(from);assert(!isBlocked(collision,g.x,g.y,PLAYER.bodyRadius));assert(!isBlocked(collision,g.arrive.x,g.arrive.y,PLAYER.bodyRadius));
   const w=new LinkWatcher(from.id,from,new TransferDesk());w.arm('visitor',g.arrive);assert.equal(w.update('visitor',g.arrive,100),null);
   assert.equal(w.update('visitor',g,150)?.toMapId,to.id);assert.deepEqual(arrivalPoint(to,from.id),r.arrive);
 }
});
