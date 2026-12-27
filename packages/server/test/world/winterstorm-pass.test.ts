import assert from 'node:assert/strict';
import {test} from 'node:test';
import {WINTERSTORM_PASS as field,SHADOWVEIL_PAVILION as shadow,TOWN_01} from '@upclass/shared/data/maps.ts';
import {WHITE_CROWN_OPEN,WINTERSTORM_OPEN,SHADOW_OPEN} from '@upclass/shared/data/west-access.ts';
import {ROOM_WINTERSTORM,roomForMap} from '@upclass/shared/data/world.ts';
import {compileCollision,isBlocked} from '@upclass/shared/rules/collision.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {entryMapFor} from '../../src/world/entry.ts';
import {checkLinks,arrivalPoint,LinkWatcher} from '../../src/world/links.ts';
import {TransferDesk} from '../../src/world/transfer-desk.ts';

test('Winterstorm Pass requires Shadowveil and links only enabled neighbors',()=>{
 assert.equal(WINTERSTORM_OPEN,SHADOW_OPEN&&process.env.UPCLASS_WINTERSTORM_PASS==='1');
 assert.equal(roomForMap(field.id),WINTERSTORM_OPEN?ROOM_WINTERSTORM:undefined);
 assert.equal(entryMapFor(field.id),WINTERSTORM_OPEN?field.id:TOWN_01.id);
 assert.equal(field.links!.length,3);
 for(const gate of field.links!.filter(g=>g.id!=='shadow-south'&&!(WHITE_CROWN_OPEN&&g.id==='north-trail'))){assert.equal(gate.to,null);assert.equal(checkLinks(gate,field),null)}
 const gate=field.links!.find(g=>g.id==='shadow-south')!,reverse=shadow.links!.find(g=>g.id==='north-trail')!;
 if(!WINTERSTORM_OPEN){assert.equal(gate.to,null);assert.equal(reverse.to,null);return;}
 assert.equal(gate.to,shadow.id);assert.equal(reverse.to,field.id);
 assert(Math.abs(gate.x/field.width-reverse.x/shadow.width)<.01);
 for(const [from,g,to,r] of [[field,gate,shadow,reverse],[shadow,reverse,field,gate]] as const){
  const collision=compileCollision(from);assert(!isBlocked(collision,g.x,g.y,PLAYER.bodyRadius));assert(!isBlocked(collision,g.arrive.x,g.arrive.y,PLAYER.bodyRadius));
  const w=new LinkWatcher(from.id,from,new TransferDesk());w.arm('visitor',g.arrive);assert.equal(w.update('visitor',g.arrive,100),null);
  assert.equal(w.update('visitor',g,150)?.toMapId,to.id);assert.deepEqual(arrivalPoint(to,from.id),r.arrive);
 }
});
