// Isolated SQLite fixture. Seeds prior progress, never changes production saves.
import { matchMaker } from 'colyseus';
import { createServer as httpServer } from 'node:http';
import { configureFieldRoom } from '../../packages/server/src/rooms/config.ts';
import { createServer } from '../../packages/server/src/app.ts';
import { createDurableServices } from '../../packages/server/src/persistence/durable-services.ts';
import { configureEntry } from '../../packages/server/src/world/entry.ts';
import { MAIN_QUEST_DATA } from '../../packages/shared/src/data/main-quests.ts';
const services=createDurableServices(':memory:');
configureEntry({newCharacterMap:'town-01'});
for(let ep=2;ep<=6;ep++){
 const {playerId}=await services.save.loadOrCreatePlayer('ui-episode-'+ep,'UITest'+ep);
 await services.save.chooseName({playerId,requestId:'name',name:'UITest'+ep});
 for(let i=0;i<3;i++)await services.save.advanceQuest({playerId,questId:'guild-journey',eventId:'seed-'+i,goal:3});
 for(const q of MAIN_QUEST_DATA){
  if(q.episode<ep)for(let i=0;i<2;i++)await services.save.advanceQuest({playerId,questId:q.id,eventId:'seed-'+i,goal:2});
  if(q.episode===ep)for(const o of q.objectives){
   const goal=o.goal??(ep===4?6:ep===6?3:5);
   for(let i=0;i<goal;i++)await services.save.advanceQuest({playerId,questId:q.id+'.'+o.key,eventId:'seed-'+i,goal});
  }
 }
}
const {playerId:firstId}=await services.save.loadOrCreatePlayer('ui-episode-1','UITest1');
await services.save.chooseName({playerId:firstId,requestId:'name',name:'UITest1'});
for(let i=0;i<2;i++)await services.save.advanceQuest({playerId:firstId,questId:'guild-journey',eventId:'s'+i,goal:3});
for(const [key,goal] of [['bought',1],['defeats',3],['picked',1],['sold',1]])for(let i=0;i<goal;i++)await services.save.advanceQuest({playerId:firstId,questId:'guild-journey.'+key,eventId:'s'+i,goal});
const {playerId:navId}=await services.save.loadOrCreatePlayer('ui-navigation','UINav');
await services.save.chooseName({playerId:navId,requestId:'name',name:'UINav'});
for(let i=0;i<3;i++)await services.save.advanceQuest({playerId:navId,questId:'guild-journey',eventId:'s'+i,goal:3});
await services.save.advanceQuest({playerId:navId,questId:'main-return-02',eventId:'accept',goal:2});
const {playerId:combatId}=await services.save.loadOrCreatePlayer('ui-combat','UICombat');
await services.save.chooseName({playerId:combatId,requestId:'name',name:'UICombat'});
for(let i=0;i<3;i++)await services.save.advanceQuest({playerId:combatId,questId:'guild-journey',eventId:'s'+i,goal:3});
await services.save.advanceQuest({playerId:combatId,questId:'main-return-02',eventId:'accept',goal:2});
for(let i=0;i<4;i++)await services.save.advanceQuest({playerId:combatId,questId:'main-return-02.hunt',eventId:'s'+i,goal:5});
await services.world.setLastMap(combatId,'meadow-01');
configureFieldRoom({questLevelBands:true,playerSpawn:{x:5760,y:3440},playerSpawnJitter:0});
const control=httpServer(async(req,res)=>{try{
 const rooms=await matchMaker.query({name:'field'});const room=rooms.map(r=>matchMaker.getLocalRoomById(r.roomId)).find(Boolean);
 if(!room)throw Error('no local field');const me=[...room.state.players.values()].find(p=>p.id===combatId);if(!me)throw Error('no combat player');
 if(req.url==='/prepare'){const m=room.state.monsters.get('band-m2');m.x=me.x;m.y=me.y-60;m.hp=1;res.end(JSON.stringify({id:'band-m2',x:m.x,y:m.y,level:m.level}));}
 else if(req.url==='/inspect'){me.x=4276;me.y=3090;await services.save.advanceQuest({playerId:combatId,questId:'main-return-02.kai-return',eventId:'fixture',goal:1});for(let i=0;i<2;i++)await services.save.advanceQuest({playerId:combatId,questId:'main-return-02',eventId:'complete'+i,goal:2});for(let ep=3;ep<=3;ep++)for(let i=0;i<2;i++)await services.save.advanceQuest({playerId:combatId,questId:'main-return-0'+ep,eventId:'complete'+i,goal:2});await services.save.advanceQuest({playerId:combatId,questId:'main-return-04',eventId:'accept',goal:2});for(const [key,goal] of [['hunt',6],['inspect-back',1]])for(let i=0;i<goal;i++)await services.save.advanceQuest({playerId:combatId,questId:'main-return-04.'+key,eventId:'s'+i,goal});const client=room.clients.find(c=>c.sessionId===me.id)||room.clients[0];client.send('mainQuest',await services.mainQuest.view(combatId));res.end('inspect fixture');}
 else res.end('ok');
}catch(e){res.statusCode=500;res.end(String(e))}});control.listen(2780,'127.0.0.1');
const server=createServer(services);await server.listen(2779);
console.log('UI seeded-save fixture listening 2779');
async function close(){control.close();await server.gracefullyShutdown(false);await services.save.close();process.exit(0)}
process.on('SIGINT',close);process.on('SIGTERM',close);
