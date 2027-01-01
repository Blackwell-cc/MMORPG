// Browser acceptance on a disposable local save. Root is an already-tested game checkout.
// Run with Node 24 + tsx; UPCLASS_PLAYWRIGHT points to the installed Playwright package.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer as listen } from 'node:net';
import { resolve, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root=resolve(process.argv[2]??'.');
const out=resolve(process.argv[3]??join(root,'accessory-browser-evidence'));
if(process.env.UPCLASS_ENV==='production')throw Error('Local test only');
process.env.UPCLASS_TRIAL_CLASSES='1';
process.env.VITE_UPCLASS_CLASSES='1';
const load=p=>import(pathToFileURL(join(root,p)));
const require=createRequire(join(root,'package.json'));
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT??'playwright');
const {createServer:vite}=await load('node_modules/vite/dist/node/index.js');
const {createServer}=await load('packages/server/src/app.ts');
const {createDurableServices}=await load('packages/server/src/persistence/index.ts');
const {setTrialClasses}=await load('packages/server/src/trial-classes.ts');
const {setGearEffects}=await load('packages/server/src/growth/combat-stats.ts');
const {playtestIdentity}=await load('packages/server/src/rooms/mage.ts');
const {SET_BY_ID}=await load('packages/shared/src/data/field-catalog.ts');
const {equipmentOf,allowsEquipment}=await load('packages/shared/src/data/equipment.ts');
const {rollAccessoryQuality,rollForestQuality}=await load('packages/shared/src/data/meadow-quality.ts');
const {accessoryOf}=await load('packages/shared/src/data/accessories.ts');
const {gearSets}=await load('packages/shared/src/rules/gear-sets.ts');
const role='mage', accessory='acc-maple-fang';
const grades=['common','uncommon','rare','epic','legendary'];
const dice=[.295,.715,.895,.965,.99];
const data=accessoryOf(accessory);
assert.ok(data);
const gear=Object.keys(SET_BY_ID).filter(id=>SET_BY_ID[id]==='maple').map(equipmentOf).filter(e=>e&&e.minLevel<=30&&allowsEquipment(e,role));
const pieces=['head','body','legs','right-hand'].map(slot=>gear.find(e=>e.slot===slot));
assert.ok(pieces.every(Boolean),'Mage maple four-piece set');
const free=()=>new Promise(resolve=>{const s=listen().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=20000){for(const end=Date.now()+ms;Date.now()<end;await delay(100)){const result=await fn();if(result)return result;}throw Error('Timeout: '+what);}

const lock='D:/upclass-tmp/browser.lock';
mkdirSync(dirname(lock),{recursive:true});
try{mkdirSync(lock);}catch{console.log('Browser lock is occupied; retry when free.');process.exit(8);}
writeFileSync(join(lock,'who'),'Codex accessory browser QA');
mkdirSync(out,{recursive:true});
let browser,client,game,s;
const results=[];
try{
  setTrialClasses(true);setGearEffects(true);
  s=createDurableServices(':memory:',{sqlite:{checkpointWorker:false}});
  game=createServer(s,{server:{greet:false}});
  const port=await free();await game.listen(port,'127.0.0.1');
  client=await vite({root:join(root,'packages/client'),cacheDir:join(out,'vite-cache'),configLoader:'runner',server:{hmr:false,host:'127.0.0.1',port:await free(),strictPort:true,open:false},logLevel:'error'});
  await client.listen();const base=client.resolvedUrls.local[0];
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  const spawn=async(playerId,id,quality)=>{
    const [ground]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:id,qty:1,x:1,y:1,quality}]});
    const got=await s.loot.pickup({requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:ground.dropId,now:1});
    assert.ok(got.ok&&got.stack,id);return got.stack;
  };
  for(const viewport of [{width:1366,height:768},{width:393,height:676}]){
    const mobile=viewport.width<500,label=mobile?'mobile':'desktop';
    const key=randomUUID(),name=mobile?'RuneMobile':'RuneDesktop';
    const identity=playtestIdentity(key,{mageTrial:true});
    const {playerId}=await s.save.loadOrCreatePlayer(identity.playerKey,name);
    await s.save.chooseName({requestId:randomUUID(),playerId,name});
    await s.save.applyKillReward({rewardId:randomUUID(),playerId,expGained:1,newLevel:30,newExp:0});
    for(const def of pieces){
      const stack=await spawn(playerId,def.itemTypeId,rollForestQuality(def.itemTypeId,randomUUID(),()=>.1));
      const eq=await s.equipment.answer({requestId:randomUUID(),playerId,kind:'equip',level:30,role,stackId:stack.stackId,dead:false});
      assert.ok(eq.ok,def.itemTypeId);
    }
    const qualities={};
    for(let i=0;i<grades.length;i++){
      let n=0;const q=rollAccessoryQuality(accessory,randomUUID(),()=>n++? .51:dice[i]);
      assert.equal(q.grade,grades[i]);qualities[grades[i]]=q;await spawn(playerId,accessory,q);
    }
    assert.equal(gearSets(await s.equipment.getEquipped(playerId),'maple',role).counts.maple,4);
    const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
    const page=await context.newPage();const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&!/\/(favicon.ico|account-api\/status|beta)(\?|$)/.test(r.url()))errors.push(`${r.status()} ${r.url()}`);});
    page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(90000);
    await page.addInitScript(k=>localStorage.setItem('upclass.playerKey.mage.main.default',k),key);
    const press=async loc=>{if(mobile)await loc.tap();else await loc.click();};
    const worn=async()=> (await s.equipment.getEquipped(playerId)).find(w=>w.slot==='accessory-1');
    const orange=()=>page.locator(`.v88-slot[data-item="${accessory}"][data-grade="legendary"]`).first();
    const epic=()=>page.locator(`.v88-slot[data-item="${accessory}"][data-grade="epic"]`).first();
    async function bag(){
      if(!(await page.locator('.v88-slot[data-item]').first().isVisible())){
        const button=page.locator(mobile?'.tch-bag':'.ahud-hit[data-menu="bag"]').first();
        await button.waitFor({state:'visible'});await delay(1200);await press(button);
      }
      await page.waitForSelector('.v88-slot[data-item]');
    }
    async function confirm(){await press(page.locator('.v88-pop-equip:visible').first());}
    async function character(){await page.keyboard.press('Escape');await press(page.locator('.ahud-portrait'));}
    try{
      await page.goto(`${base}?name=${name}&port=${port}&mute=1&mage=1`);
      await page.waitForSelector('.ahud canvas',{timeout:90000});await bag();
      for(let i=0;i<grades.length;i++){
        const slot=page.locator(`.v88-slot[data-item="${accessory}"][data-grade="${grades[i]}"]`).first();
        await slot.waitFor({state:'visible'});
        assert.equal(await slot.locator('.gear-frame').getAttribute('data-rank'),['I','II','III','IV','V'][i]);
      }
      await press(orange());
      const popup=page.locator('.v88-pop:visible').first();
      await popup.locator('.icb-set').waitFor();
      assert.equal(await popup.locator('.icb-tier.on').count(),2,'3/4 active while item in bag');
      assert.match(await popup.innerText(),new RegExp(data.orange.name),'orange-specific power visible before wearing');
      await page.screenshot({path:join(out,`${label}-orange-before.png`)});
      await confirm();
      await until(async()=> (await worn())?.quality?.instanceId===qualities.legendary.instanceId,'equip orange');
      assert.equal(gearSets(await s.equipment.getEquipped(playerId),'maple',role).counts.maple,5);
      await character();
      const equipped=()=>page.locator(`.v88-equip[data-item="${accessory}"]`).first();
      await equipped().waitFor({state:'visible'});await press(equipped());
      await popup.locator('.icb-set').waitFor();
      assert.equal(await popup.locator('.icb-tier.on').count(),3,'3/4/5 active while wearing');
      assert.match(await popup.innerText(),new RegExp(data.orange.name));
      await page.screenshot({path:join(out,`${label}-full-set.png`)});
      await confirm();await until(async()=> !(await worn()),'remove orange');
      assert.equal(gearSets(await s.equipment.getEquipped(playerId),'maple',role).counts.maple,4);
      await page.keyboard.press('Escape');await bag();
      await press(epic());assert.ok(!(await popup.innerText()).includes(data.orange.name),'purple must not have orange-specific effect');
      await confirm();await until(async()=> (await worn())?.quality?.instanceId===qualities.epic.instanceId,'equip purple');
      await page.reload();await page.waitForSelector('.ahud canvas',{timeout:90000});
      await character();await equipped().waitFor({state:'visible'});
      assert.equal(await equipped().getAttribute('data-grade'),'epic');
      assert.deepEqual((await worn()).quality,qualities.epic);
      assert.equal(gearSets(await s.equipment.getEquipped(playerId),'maple',role).counts.maple,5);
      assert.deepEqual(errors,[]);
      results.push({viewport,grades:5,equip:true,unequip:true,fullSet:true,orangePower:true,reconnect:true,errors});
      console.log(`${label}: real browser/save five grades, orange/purple, equip/remove, 3/4/5, reconnect PASS`);
    }catch(e){process.exitCode=1;await page.screenshot({path:join(out,`${label}-diagnostic.png`)});console.error(errors);throw e;}
    finally{await context.close();}
  }
  writeFileSync(join(out,'result.json'),JSON.stringify(results,null,2)+'\n');
}catch(e){process.exitCode=1;console.error(e);}
finally{
  await browser?.close();await client?.close();await game?.gracefullyShutdown(false);await s?.save.close();
  unlinkSync(join(lock,'who'));rmdirSync(lock);
}
