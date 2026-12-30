import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DAWNSTEAM_GORGE as field,WILDWOOD as pines,CLOUDWING_RIDGE as glacier,TOWN_01} from '@upclass/shared/data/maps.ts';
import {DAWNSTEAM_OPEN,CLOUDWING_OPEN,WILDWOOD_OPEN} from '@upclass/shared/data/west-access.ts';
import {ROOM_DAWNSTEAM,roomForMap} from '@upclass/shared/data/world.ts';
import {compileCollision,isBlocked} from '@upclass/shared/rules/collision.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {entryMapFor} from '../../src/world/entry.ts';
import {checkLinks,arrivalPoint,LinkWatcher} from '../../src/world/links.ts';
import {TransferDesk} from '../../src/world/transfer-desk.ts';

test('Dawnsteam Gorge requires both neighbours and two reciprocal gate pairs',()=>{
 assert.equal(DAWNSTEAM_OPEN,CLOUDWING_OPEN&&WILDWOOD_OPEN&&process.env.UPCLASS_DAWNSTEAM_GORGE==='1');
 assert.equal(roomForMap(field.id),DAWNSTEAM_OPEN?ROOM_DAWNSTEAM:undefined);
 assert.equal(entryMapFor(field.id),DAWNSTEAM_OPEN?field.id:TOWN_01.id);
 assert.equal(field.links!.length,3);
 const reserve=field.links!.find(g=>g.id==='west-trail')!;assert.equal(reserve.to,null);assert.equal(checkLinks(reserve,field),null);
 const south=field.links!.find(g=>g.id==='wildwood-south')!,north=pines.links!.find(g=>g.id==='high-pass')!;
 const east=field.links!.find(g=>g.id==='cloudwing-east')!,west=glacier.links!.find(g=>g.id==='west-trail')!;
 if(!DAWNSTEAM_OPEN){for(const g of [south,north,east,west])assert.equal(g.to,null);return;}
 assert.equal(south.to,pines.id);assert.equal(north.to,field.id);assert.equal(east.to,glacier.id);assert.equal(west.to,field.id);
 assert(Math.abs(south.x/field.width-north.x/pines.width)<.01);assert(Math.abs(east.y/field.height-west.y/glacier.height)<.01);
 for(const [from,g,to,r] of [[field,south,pines,north],[pines,north,field,south],[field,east,glacier,west],[glacier,west,field,east]] as const){
   const collision=compileCollision(from);assert(!isBlocked(collision,g.x,g.y,PLAYER.bodyRadius));assert(!isBlocked(collision,g.arrive.x,g.arrive.y,PLAYER.bodyRadius));
   const watcher=new LinkWatcher(from.id,from,new TransferDesk());watcher.arm('visitor',g.arrive);assert.equal(watcher.update('visitor',g.arrive,100),null);
   assert.equal(watcher.update('visitor',g,150)?.toMapId,to.id);assert.deepEqual(arrivalPoint(to,from.id),r.arrive);
 }
});
