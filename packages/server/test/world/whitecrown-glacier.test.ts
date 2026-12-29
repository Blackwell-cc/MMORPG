import assert from 'node:assert/strict';
import {test} from 'node:test';
import {WHITE_CROWN_GLACIER as field,WINTERSTORM_PASS as winter,TOWN_01} from '@upclass/shared/data/maps.ts';
import {CLOUDWING_OPEN,WHITE_CROWN_OPEN,WINTERSTORM_OPEN} from '@upclass/shared/data/west-access.ts';
import {ROOM_WHITE_CROWN,roomForMap} from '@upclass/shared/data/world.ts';
import {compileCollision,isBlocked} from '@upclass/shared/rules/collision.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {entryMapFor} from '../../src/world/entry.ts';
import {checkLinks,arrivalPoint,LinkWatcher} from '../../src/world/links.ts';
import {TransferDesk} from '../../src/world/transfer-desk.ts';

test('Whitecrown Glacier requires Winterstorm and one live reciprocal connection',()=>{
 assert.equal(WHITE_CROWN_OPEN,WINTERSTORM_OPEN&&process.env.UPCLASS_WHITECROWN_GLACIER==='1');
 assert.equal(roomForMap(field.id),WHITE_CROWN_OPEN?ROOM_WHITE_CROWN:undefined);
 assert.equal(entryMapFor(field.id),WHITE_CROWN_OPEN?field.id:TOWN_01.id);
 assert.equal(field.links!.length,3);
 for(const gate of field.links!.filter(g=>g.id!=='winterstorm-south'&&!(CLOUDWING_OPEN&&g.id==='west-trail'))){assert.equal(gate.to,null);assert.equal(checkLinks(gate,field),null)}
 const gate=field.links!.find(g=>g.id==='winterstorm-south')!,reverse=winter.links!.find(g=>g.id==='north-trail')!;
 if(!WHITE_CROWN_OPEN){assert.equal(gate.to,null);assert.equal(reverse.to,null);return;}
 assert.equal(gate.to,winter.id);assert.equal(reverse.to,field.id);
 assert(Math.abs(gate.x/field.width-reverse.x/winter.width)<.01);
 for(const [from,g,to,r] of [[field,gate,winter,reverse],[winter,reverse,field,gate]] as const){
   const collision=compileCollision(from);assert(!isBlocked(collision,g.x,g.y,PLAYER.bodyRadius));assert(!isBlocked(collision,g.arrive.x,g.arrive.y,PLAYER.bodyRadius));
   const w=new LinkWatcher(from.id,from,new TransferDesk());w.arm('visitor',g.arrive);assert.equal(w.update('visitor',g.arrive,100),null);
   assert.equal(w.update('visitor',g,150)?.toMapId,to.id);assert.deepEqual(arrivalPoint(to,from.id),r.arrive);
 }
});
