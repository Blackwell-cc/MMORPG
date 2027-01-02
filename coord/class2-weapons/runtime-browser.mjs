
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');
for(const k of ['HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','PLUM_RIDGE','SUN_RUINS','WILDWOOD','POLLEN_BELLS','WIND_RISE','MOON_MIRROR','THUNDER_PLATEAU','IRONWHORL_QUARRY','SPIRIT_WRECK','FROSTGLASS_BASIN','SHADOWVEIL_PAVILION','EMBERCLIFF_FLATS','WINTERSTORM_PASS','WHITECROWN_GLACIER','JADECRAG_VALLEY','CLOUDWING_RIDGE'])process.env['UPCLASS_'+k]='1';
const {createServer}=await import('../../packages/server/src/app.ts');
const {mountBetaHttp}=await import('../../packages/server/src/beta/http.ts');
const {createDurableServices}=await import('../../packages/server/src/persistence/index.ts');
const {configureFieldRoom,resetFieldRoomConfig}=await import('../../packages/server/src/rooms/config.ts');
const {freePort}=await import('../../packages/server/test/rooms/boot-free-port.ts');
const {ColyseusTestServer}=await import('../../node_modules/@colyseus/testing/build/index.mjs').catch(()=>import('@colyseus/testing'));
const {ROOM_CLOUDWING}=await import('../../packages/shared/src/data/world.ts');
const {CLOUDWING_RIDGE}=await import('../../packages/shared/src/data/maps.ts');
const {wildCrowdPlans}=await import('../../packages/shared/src/data/wild-crowd.ts');
const {compileCollision,isBlocked}=await import('../../packages/shared/src/rules/collision.ts');
const {CLOUDWING_SPECIES}=await import('../../packages/shared/src/data/cloudwing-monsters.ts');
const {CLOUDWING_ITEMS}=await import('../../packages/shared/src/data/cloudwing-gear.ts');
const dist=path.resolve('packages/client/dist'),folder=path.resolve('coord/class2-weapons/runtime-look');fs.mkdirSync(folder,{recursive:true});
const version=fs.readFileSync(path.join(dist,'index.html'),'utf8').match(/name="upclass-build" content="([^"]+)"/)?.[1]??'cloudwing-qa';
const services=createDurableServices(':memory:');const clock={t:10000000};configureFieldRoom({manualClock:clock,arrivalGuardMs:0});
const server=createServer(services,{server:{express:app=>mountBetaHttp(app,{production:false,version,clientDist:dist})}});
const port=await freePort();await server.listen(port,'127.0.0.1');const testServer=new ColyseusTestServer(server);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const findings=[];
try{
 const room=await testServer.createRoom(ROOM_CLOUDWING,{});room.autoDispose=false;
 const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1});const page=await context.newPage();
 const errors=[],requests=[],loaded=new Set();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('[game]'))errors.push(m.text());});
 page.on('response',r=>{if(r.url().includes('/art/moon-storm/cw-')){if(r.status()>=400)requests.push([r.url(),r.status()]);else loaded.add(r.url());}});
 const sites=wildCrowdPlans('cloudwing-ridge-01'),world=compileCollision(CLOUDWING_RIDGE);
 for(const [i,spec] of CLOUDWING_SPECIES.slice(0,Number(process.env.CW_QA_LIMIT||6)).entries()){
  const candidates=sites.filter(s=>s.def.codexKey===spec.key);
  const site=candidates.sort((a,b)=>Math.hypot(a.home.x-spec.xy[0],a.home.y-spec.xy[1])-Math.hypot(b.home.x-spec.xy[0],b.home.y-spec.xy[1])).find(s=>!isBlocked(world,s.home.x+155,s.home.y,30));
  if(!site)throw Error('No screenshot position '+spec.key);
  const key='cw-browser-'+i,slot='cw'+i,name='Cloudwing QA '+i,player=await services.save.loadOrCreatePlayer(key,name);
  const chosen=await services.save.chooseName({requestId:'cw-name-'+i,playerId:player.playerId,name,appearance:'M08:1:4'});if(!chosen.ok)throw Error('QA name: '+JSON.stringify(chosen));
  if(i===0){for(const item of CLOUDWING_ITEMS){const id=item.id;const [drop]=services.loot.spawnDrops({monsterId:'qa:'+id,x:10,y:10,topDamagePlayerId:player.playerId,now:0,drops:[{itemTypeId:id,qty:1}]});const got=await services.loot.pickup({requestId:'qa:'+id,playerId:player.playerId,playerX:10,playerY:10,dropId:drop.dropId,now:1});if(!got.ok)throw Error('QA bag '+id);}}
  await services.world.setLastMap(player.playerId,'cloudwing-ridge-01',{x:site.home.x+155,y:site.home.y});
  await context.addInitScript(({key,slot})=>{if(location.protocol==='http:'){localStorage.setItem('upclass.playerKey.'+slot,key);performance.setResourceTimingBufferSize(5000);}}, {key,slot});
  await page.goto('http://127.0.0.1:'+port+'/?play=warrior&slot='+slot+'&name='+encodeURIComponent(name)+'&mute=1',{waitUntil:'domcontentloaded'});
  try{const deadline=Date.now()+60000;while(![...loaded].some(url=>url.includes(spec.key+'-motion.webp'))){if(Date.now()>deadline)throw Error('Motion atlas absent '+spec.key);await page.waitForTimeout(250);}}catch(e){await page.screenshot({path:path.join(folder,'failure.jpg')});console.log(JSON.stringify({url:page.url(),body:(await page.locator('body').innerText()).slice(0,500),loaded:[...loaded],errors:errors.slice(0,3)}));throw e;}
  try{await page.locator('#arrival').waitFor({state:'detached',timeout:90000});}catch(e){await page.screenshot({path:path.join(folder,'loading-failure.jpg')});console.log(JSON.stringify({title:await page.locator('#arrival').innerText(),loaded:[...loaded],errors:errors.slice(0,4)}));throw e;}
  await page.waitForTimeout(500);
  const actual=[...room.state.players.values()].find(p=>p.name===name);
  if(!actual)throw Error('Player not in actual Cloudwing room '+spec.key);
  await page.screenshot({path:path.join(folder,spec.key+'.jpg'),type:'jpeg',quality:88});
  findings.push({key:spec.key,room:room.fieldLayout.id,monsters:room.state.monsters.size,player:{x:actual.x,y:actual.y}});
  if(i===0){await page.keyboard.press('i');await page.waitForTimeout(1800);await page.screenshot({path:path.join(folder,'bag.jpg'),type:'jpeg',quality:88});await page.keyboard.press('i');}
  await page.goto('about:blank');
  await page.waitForTimeout(150);
 }
 if(errors.length||requests.length)throw Error(JSON.stringify({errors,requests}));
 fs.writeFileSync(path.join(folder,process.env.CW_QA_LIMIT?'bag-checks.json':'checks.json'),JSON.stringify({findings,errors,requests},null,2)+'\n');
 console.log('Actual built browser map six species',findings);
 await context.close();
}finally{await browser.close();resetFieldRoomConfig();await testServer.shutdown();await services.save.close();}
