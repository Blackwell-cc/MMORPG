import {createServer as vite} from 'vite';
import {createServer} from '../../packages/server/src/app.ts';
import {createDurableServices} from '../../packages/server/src/persistence/index.ts';
import {configureEntry,GAME_NEW_CHARACTER_MAP} from '../../packages/server/src/world/entry.ts';
import {setGearEffects} from '../../packages/server/src/growth/combat-stats.ts';
configureEntry({newCharacterMap:GAME_NEW_CHARACTER_MAP});setGearEffects(true);
const services=createDurableServices(new URL('./runtime-novice.sqlite',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'),{sqlite:{noviceStarterKit:true,newNoviceProfile:true}});
const server=createServer(services);const client=await vite({root:new URL('../../packages/client',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'),server:{host:'127.0.0.1',port:5195,strictPort:true,watch:{ignored:['**/*']}}});
server.onShutdown(async()=>{await client.close();await services.save.close();});await server.listen(2793,'127.0.0.1');await client.listen();console.log('NORMAL new Novice no lab/grants: client5195 server2793');
