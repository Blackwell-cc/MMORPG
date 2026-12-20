// UI/visual checks use the existing local Novice host. Only a fresh QA slot is created.
const {chromium}=require('node:module').createRequire(require.resolve('../previews/npc-motion-v71/package.json'))('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'coord/novice-monster-proof');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const errors=[],context=await b.newContext({viewport:{width:1280,height:900}}),p=await context.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 let variants=0;
 try{
  await p.goto('http://127.0.0.1:5374/novice-fitting.html');
  await p.waitForFunction(()=>window.__noviceFit?.paint());await p.click('#play');
  const configure=async data=>{
   await p.evaluate(data=>{for(const [k,v]of Object.entries(data)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event(k==='frame'?'input':'change'))}},data);
   await p.waitForFunction(()=>window.__noviceFit.paint());
  };
  for(const role of ['novice','warrior','mage','archer']){
   for(const [top,legs]of [['b','b'],['none','b'],['b','none'],['none','none'],['b','03'],['03','b']])for(const side of ['1','-1'])for(const pose of ['idle','walk','jog','attack']){
    await configure({role,top,legs,side,pose,weapons:'real',frame:'480'});variants++;
   }
   await configure({role,top:'b',legs:'b',side:'1',pose:'idle',weapons:role==='novice'?'default':'real',frame:'0'});
   await p.screenshot({path:path.join(out,role+'.png')});
  }
  await p.setViewportSize({width:390,height:844});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await configure({role:'novice',pose:'attack',frame:'560'});await p.screenshot({path:path.join(out,'review-mobile.png'),fullPage:true});
  await context.close();
  const recording=await b.newContext({viewport:{width:1280,height:800},recordVideo:{dir:'D:/upclass-beta/novice-monster-video',size:{width:1280,height:800}}});
  const q=await recording.newPage(),video=q.video();q.on('pageerror',e=>errors.push(e.message));q.setDefaultTimeout(20000);
  const stamp=Date.now().toString(36);
  await q.goto('http://127.0.0.1:5374/?port=2620&slot=qa-monster-fitting-'+stamp);
  await q.locator('.nm-root input').fill('ชุดบีMD'+stamp.slice(-5));await q.keyboard.press('Enter');
  await q.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.noviceGrowth?.jobId==='novice');
  const state=()=>q.evaluate(()=>{const s=window.__upclassGame.scene.scenes[0];return{g:s.noviceGrowth,p:s.link.state.players.get(s.link.sessionId).toJSON(),id:s.link.sessionId}});
  const initial=await state();assert.equal(initial.p.maxHp,80);assert.equal(initial.g.maxMp,30);assert.deepEqual(Object.values(initial.g.stats),[5,5,5,5,5,5]);
  assert.equal(initial.p.gear.body,'top.novice-b-shirt');assert.equal(initial.p.gear.legs,'bottom.novice-b-pants');
  await q.getByRole('button',{name:'เริ่ม AUTO',exact:true}).waitFor();
  await q.waitForTimeout(900);await q.keyboard.press('Escape');
  await q.keyboard.press('c');await q.locator('.v88:not([hidden])').waitFor();await q.screenshot({path:path.join(out,'character.png')});await q.keyboard.press('Escape');
  await q.keyboard.down('d');await q.waitForTimeout(650);await q.keyboard.up('d');await q.waitForTimeout(250);
  await q.keyboard.down('a');await q.waitForTimeout(650);await q.keyboard.up('a');await q.waitForTimeout(250);
  await q.screenshot({path:path.join(out,'in-map.png')});
  await q.getByRole('button',{name:'เริ่ม AUTO',exact:true}).click();
  await q.waitForFunction(id=>{const s=window.__upclassGame.scene.scenes[0];return s.hitLog.some(h=>s.actionActors.get(h.actionId)===id&&h.damage>0)},initial.id,{timeout:45000});
  await q.waitForTimeout(1300);await q.getByRole('button',{name:'หยุด AUTO',exact:true}).click();await q.screenshot({path:path.join(out,'combat.png')});
  assert.equal((await state()).g.maxMp,30);
  await recording.close();fs.copyFileSync(await video.path(),path.join(out,'motion-in-map.webm'));
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify({reviewVariants:variants,roles:['novice','warrior','mage','archer'],outfits:['B','top-off','legs-off','both-off','B-top-03-legs','03-top-B-legs'],viewports:[1280,390],realMapMotion:true,positiveHit:true,starterStatsUnchanged:true,errors},null,2)+'\n');
  console.log('PASS',variants,'review variants, real map movement and hit, no page errors');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
