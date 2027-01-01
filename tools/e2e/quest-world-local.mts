import fs from 'node:fs';import path from 'node:path';
const root=process.cwd();if(process.env.UPCLASS_ENV==='production')throw Error('Disposable local test only');
for(const key of ['TUTORIAL','HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN'])process.env['UPCLASS_'+key]='1';process.env.UPCLASS_COMBAT_STATS='0';process.env.UPCLASS_CHECKPOINT_WORKER='0';
const [{createDurableServices},{createServer},{applyServerSwitches,serverSwitchesFromEnv},{setNoviceMode},{EXP_TO_NEXT},{createServer:createVite},{default:config}]=await Promise.all([import('../../packages/server/src/persistence/index.ts'),import('../../packages/server/src/app.ts'),import('../../packages/server/src/server-switches.ts'),import('../../packages/server/src/growth/novice-mode.ts'),import('../../packages/shared/src/data/progression.ts'),import('vite'),import('../../packages/client/vite.config.ts')]);applyServerSwitches(serverSwitchesFromEnv());setNoviceMode(true);
const {MAIN_QUEST_DATA}=await import('../../packages/shared/src/data/main-quests.ts');
const {regionalQuestNpc}=await import('../../packages/shared/src/data/regional-quest-npcs.ts');
const {surveyPoint}=await import('../../packages/shared/src/data/survey.ts');
const out=path.join(root,'coord','quest-world-qa','local');fs.mkdirSync(out,{recursive:true});
const run=Date.now(),services=createDurableServices(path.join(out,run+'.sqlite')),keys=[];
const q=MAIN_QUEST_DATA.find(q=>q.id==='regional-crystal-cavern-01-01')!,npc=regionalQuestNpc('crystal-cavern-01')!;
for(const stage of ['offer','survey']){
 const key='quest-world-'+run+'-'+stage,id=(await services.save.loadOrCreatePlayer(key,'สำรวจ'+stage)).playerId;
 await services.save.applyKillReward({playerId:id,rewardId:'level',expGained:EXP_TO_NEXT.slice(0,12).reduce((a,b)=>a+b,0),newLevel:12,newExp:0});
 for(let i=0;i<3;i++)await services.save.advanceQuest({playerId:id,questId:'guild-journey',goal:3,eventId:'fixture'+i});
 for(const old of MAIN_QUEST_DATA.filter(q=>q.episode<=6))for(let i=0;i<2;i++)await services.save.advanceQuest({playerId:id,questId:old.id,goal:2,eventId:'fixture'+i});
 const svc=services.mainQuest!;
 await svc.act(id,{questId:q.id,action:'track',requestId:'track'},npc.mapId,npc);
 let spawn={x:npc.x-80,y:npc.y+40};
 if(stage==='survey'){
  const r=await svc.act(id,{questId:q.id,action:'accept',requestId:'accept'},npc.mapId,npc);
  if(!r.ok)throw Error('fixture accept '+JSON.stringify(r));
  const hunt=q.objectives.find(o=>o.kind==='kill')!;
  for(let i=0;i<20;i++)await svc.kill(id,{key:'fixture-'+i,typeId:hunt.target.typeId,level:hunt.target.minLevel,mapId:hunt.target.mapId});
  const o=(await svc.view(id)).objective!,p=surveyPoint(q.id,o.key);if(!p)throw Error('fixture survey');spawn=p;
 }
 await services.world.setLastMap(id,npc.mapId,spawn);keys.push({stage,key});
}
const server=createServer(services);await server.listen(2762,'127.0.0.1');
const publicDir=process.env.UPCLASS_QA_PUBLIC??path.join(root,'packages/client/public');
const vite=await createVite({...config,configFile:false,root:path.join(root,'packages/client'),publicDir,cacheDir:path.join(root,'node_modules/.quest-world-vite'),server:{host:'127.0.0.1',port:5206,strictPort:true,fs:{allow:[root,publicDir]}}});await vite.listen();
fs.writeFileSync(path.join(out,'active.json'),JSON.stringify({url:'http://127.0.0.1:5206/?port=2762&play=warrior&mute=1',out,keys}));
console.log('QUEST_WORLD_READY');
