import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {SKILLS,training} from './training.mjs';
function pack(){const b=training();b.preset('learn');return b.pack()}
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-warrior-v107/',import.meta.url));
const url='http://127.0.0.1:'+(process.env.V107_PORT||5213)+'/';
const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true});
const errors=[],results={};
const room=async(width,height,options={})=>{
  const page=await browser.newPage({viewport:{width,height},...options});
  page.on('websocket',()=>errors.push('WebSocket'));
  page.on('request',r=>{if(!/^(http:\/\/127\.0\.0\.1:|blob:|data:)/.test(r.url()))errors.push('external asset')});
  page.on('pageerror',e=>{console.log('Page error',e.message.slice(0,140));errors.push(e.message)});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  page.setDefaultTimeout(30000);
  return page;
};
async function load(p,q=''){
  await p.goto(url+q,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__walkReview?.ready);
  await p.waitForFunction(()=>{
    const m=window.__upclassGame.scene.scenes[0].world.mapArtStats();
    return m.ready&&m.tilesShown>0&&!m.tilesFallback&&!m.tilesPending;
  });
  assert((await p.title()).endsWith('V107'));
}
const read=p=>p.evaluate(()=>window.__walkReview);
const hp=p=>p.evaluate(()=>Object.fromEntries([...window.__upclassGame.scene.scenes[0].link.state.monsters].map(([id,m])=>[id,m.hp])));
async function pause(p,q=''){
  await p.clock.install();
  await load(p,q);
  await p.mouse.move(1680,686);
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1700)));
  await p.clock.runFor(192);
}
mkdirSync(out,{recursive:true});
const click=async(p,sel)=>{await p.locator(sel).first().click({force:true});await p.clock.runFor(80)};
const key=async(p,k,ms=96)=>{await p.keyboard.press(k);await p.clock.runFor(ms)};
const node=(p,id)=>click(p,'[data-skill="'+id+'"]');
const snap=(p,n)=>p.screenshot({path:out+'V107-'+n+'.jpg',quality:92});
const slots=p=>p.evaluate(()=>window.__upclassGame.scene.scenes[0].potions.slots.entries());
async function layout(p){
  assert(await p.locator('.skw').isVisible());
  assert.equal(await p.locator('.skw-node').count(),16);
  assert.equal(await p.locator('.skw-node[data-extra]').count(),5);
  const layout=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const box=rect('.skw-frame'),max=Math.max(...[...document.querySelectorAll('.skw-node-row')].map(el=>el.getBoundingClientRect().bottom));
    return {width:innerWidth,height:innerHeight,fits:box.top>=0&&box.left>=0&&box.right<=innerWidth+1&&
      box.bottom<=rect('.ahud-hit[data-key="1"]').top&&max<=rect('.skw-legend').top&&rect('.v107-tools').left>rect('.skw-sub').left+105};
  });
  assert(layout.fits,JSON.stringify(layout));return layout;
}
async function confirm(p){await click(p,'[data-review]');await click(p,'[data-confirm]')}
async function learn(p){await click(p,'[data-preset=learn]');await confirm(p);await key(p,'Escape')}
try{
  const p=await room(1920,1080);await pause(p);
  results.fit=[await layout(p)];
  assert.equal((await read(p)).training.spent,0);
  assert.match(await p.locator('.skw-points').textContent(),/ไม่จำกัด/);
  await snap(p,'initial');
  const spent=async()=> (await read(p)).training.spent;
  const fits=async()=>p.evaluate(()=>{
    const rc=s=>document.querySelector(s).getBoundingClientRect();
    const slots=['.explain','.resource','.req','.v107-chain','.bonus','.v107-bonus','.v107-plan','.v107-note','.v107-row'];
    return slots.every((s,i)=>!i||rc(s).top>=rc(slots[i-1]).bottom-1)&&
      [...document.querySelectorAll('.v107-chain>*')].every(el=>el.getBoundingClientRect().right<=rc('.v107-detail').right);
  });
  for(const d of SKILLS){
    await node(p,d.id);assert(await fits(),d.id);
    assert.match(await p.locator('[data-level]').textContent(),new RegExp('/ '+d.maxRank+'$'));
  }
  await node(p,'warrior.thrust');await click(p,'[data-more]');
  assert.equal(await spent(),0);
  assert.match(await p.locator('.explain').textContent(),/150%/);
  await click(p,'[data-less]');assert(await p.locator('[data-review]').isDisabled());
  await node(p,'trial.storm');assert.match(await p.locator('.v107-note').textContent(),/5 แต้ม/);
  await click(p,'[data-more]');assert.equal(await spent(),0);
  assert(await p.locator('[data-try]').isDisabled());
  await node(p,'warrior.cleave');assert(await p.locator('[data-less]').isDisabled());
  await click(p,'[data-review]');await key(p,'Escape');
  assert(await p.locator('.skw').isVisible());assert(await p.locator('.v107-review').isHidden());
  await click(p,'[data-undraft]');assert(await p.locator('[data-review]').isDisabled());
  await node(p,'warrior.thrust');await click(p,'[data-full]');
  await node(p,'trial.valor');await click(p,'[data-full]');
  assert.equal(await p.locator('.v107-chain button').count(),3);
  await snap(p,'path');
  await node(p,'warrior.thrust');await snap(p,'plan');
  await click(p,'[data-review]');assert.equal(await spent(),0);await snap(p,'review');
  await click(p,'[data-back]');await key(p,'Escape');
  assert.deepEqual(Object.keys(await slots(p)),['1','2','3']);
  await key(p,'c',300);assert.equal((await read(p)).action,'idle');
  await key(p,'k');await confirm(p);
  assert.equal(await spent(),18);
  await node(p,'trial.valor');
  const a=await p.locator('[data-skill="trial.valor"]').boundingBox(),b=await p.locator('.ahud-hit[data-key="8"]').boundingBox();
  await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
  await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12});await p.mouse.up();await p.clock.runFor(125);
  assert.equal((await slots(p))[8].id,'trial.valor');
  await key(p,'Escape');await key(p,'8',668);
  const valor=await read(p);assert.equal(valor.action,'valor');assert(valor.academy.party);
  await key(p,'j',512);
  const chip=k=>p.locator('[data-buff="'+k+'"]');
  const over=async k=>{await chip(k).hover({force:true});await p.clock.runFor(96)};
  assert.match(await chip('tonic').locator('b').textContent(),/2M/);
  await over('valor');
  const cd=()=>chip('valor').locator('em').last().textContent();
  const firstCD=await cd();await p.clock.runFor(880);assert.notEqual(firstCD,await cd());
  assert.match(await chip('valor').textContent(),/10%/);
  await snap(p,'buff');await over('tonic');await snap(p,'item');
  assert.equal((await read(p)).academy.maxHp,103);
  await key(p,'r',322);const a1=(await read(p)).rush;
  // Actual movement also respects map collisions at 4 px increments.
  assert(a1.limit>360&&a1.limit<=468);
  await p.clock.runFor(624);await key(p,'r',322);const a2=(await read(p)).rush;
  assert.notEqual(a1.id,a2.id);
  await p.clock.runFor(624);await key(p,'r',322);assert.equal((await read(p)).rush.id,a2.id);
  results.double={limit:a1.limit,second:a2.id!==a1.id,third:false};
  await key(p,'k');await click(p,'[data-preset=max]');
  assert.equal(await spent(),18);await confirm(p);
  assert.equal(await spent(),105);
  assert.equal(await p.locator('.skw-node[data-state=learned]').count(),16);
  for(const d of SKILLS){await node(p,d.id);assert(await fits(),d.id)}
  results.ranks={plan:18,allLearned:20,allMax:105,slot8:valor.action};
  await click(p,'[data-preset=reset]');await confirm(p);await key(p,'Escape');await key(p,'x',255);
  const reset=await read(p);
  assert.equal(reset.training.spent,0);assert.equal(reset.action,'idle');assert.equal(reset.academy.party,0);
  assert.deepEqual(Object.keys(await slots(p)),['1','2','3']);
  assert.equal(await p.evaluate(()=>localStorage.getItem('upclass.hotbar')),null);
  await p.close();console.log('PASS native window, exact price, prerequisites, 0→18→105→0, live drag and buff');
  const f=await room(1366,768);await pause(f);
  results.fit.push(await layout(f));
  await key(f,'Escape');await f.mouse.click(1159,644);await f.clock.runFor(112);assert(await f.locator('.skw').isVisible());
  await learn(f);
  results.actions=[];
  for(const [id,wait] of Object.entries({sweep:884,thrust:1300,bash:1200,cleave:1780,guard:1500,rally:1200,storm:1500,quake:1500,valor:1200})){
    await click(f,'#warrior-school [data-id="'+id+'"]');await f.clock.runFor(176);
    const w=await read(f);assert.equal(w.action,id==='sweep'?'skill':id);assert(w.seal?.age>0);
    results.actions.push(id);await f.clock.runFor(wait);
  }
  await f.close();console.log('PASS 9 active/buff casts via icons');
  const d=await room(1280,720,{reducedMotion:'reduce'});await pause(d,'?mute=1');
  results.fit.push(await layout(d));await learn(d);
  await key(d,'h',224);await key(d,'b',1168);
  const block=(await read(d)).academy;
  assert(await d.locator('[data-buff=guard]').isVisible());
  assert(block.guard&&block.counts.block===1&&block.counts.heart===1&&block.counts.steadfast===1);
  await key(d,'b',5260);const heal=(await read(d)).academy;
  assert(await d.locator('[data-buff=guard]').isHidden());
  assert(heal.counts.pace&&heal.counts.breather&&heal.hp>block.hp);
  results.defense=heal.counts;await d.close();
  const c=await room(1366,768);await pause(c);await learn(c);
  await key(c,'h',208);await key(c,'t',850);
  assert((await read(c)).academy.ready);assert(await c.locator('[data-buff=riposte]').isVisible());
  await c.mouse.move(741,380);await c.mouse.down();await c.clock.runFor(1600);await c.mouse.up();
  const hit=(await read(c)).academy;
  assert(hit.counts.riposte&&hit.counts.counter&&hit.counts.edge&&hit.counts.hunt,JSON.stringify(hit.counts));
  results.offense=hit.counts;
  await c.close();console.log('PASS all seven passive effects in training');
  const party=await room(1366,768);await pause(party,'?hunt=1&build='+pack());
  await key(party,'Escape');await key(party,'c',700);
  const allies=await read(party);
  assert.equal(allies.training.spent,20);assert(allies.academy.party>=2);
  results.hunt=allies.academy.party;await party.close();
  const max=training();max.preset('max');
  const levels=await room(1366,768);await pause(levels,'?field=1&build='+max.pack());
  await key(levels,'c',1200);await key(levels,'b');await key(levels,'j',1050);
  const active=levels.locator('[data-buff]:visible');
  assert.equal(await active.count(),3);
  assert.match(await levels.locator('[data-buff=guard]').textContent(),/40%.*6 วินาที/s);
  assert.equal((await read(levels)).academy.counts.heart,1);
  await levels.clock.runFor(5400);assert.equal(await active.count(),2);
  await key(levels,'z',1250);const storm=(await read(levels)).academy.counts.storm;
  assert.equal(storm,4);
  await levels.clock.runFor(7350);assert.equal(await active.count(),1);
  assert(await levels.locator('[data-buff=tonic]').isVisible());
  results.maxRank={storm,simultaneous:['guard','valor','tonic'],expired:['guard','valor']};
  await levels.close();
  const wide=await room(2560,1080);await pause(wide);
  results.fit.push(await layout(wide));await wide.close();
  results.roster=SKILLS.map(d=>d.codexId);
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({version:'V107',scope:'offline FakeLink, Chrome',...results,errors},null,2)+'\n');
  console.log('PASS layout across 4 sizes and no online requests');
}finally{await browser.close()}
