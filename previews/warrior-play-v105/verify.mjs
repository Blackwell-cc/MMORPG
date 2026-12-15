import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {moves,library,jobs} from './moves.mjs';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-warrior-v105/',import.meta.url));
const url='http://127.0.0.1:'+(process.env.V105_PORT||5209)+'/';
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
  assert((await p.title()).endsWith('V105'));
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
const imageMs={maelstrom:752,royalcut:624,tempo:637,sunseal:576,muster:690,oath:863};
const click=(p,sel)=>p.locator('#warrior-school '+sel).click({force:true});
const pos=p=>p.evaluate(()=>Object.fromEntries([...window.__upclassGame.scene.scenes[0].link.server.monsters].map(([id,m])=>[id,[m.x,m.y]])));
try{
  results.skills={};
  for(const id of Object.keys(imageMs)){
    const spec=moves[id],{job,key}=library[id],p=await room(1920,1080);
    await pause(p,'?job='+job);
    const advance=ms=>p.clock.runFor(ms);
    const base=await hp(p),before=await read(p),start=await pos(p);
    await p.keyboard.press(key);await advance(160);
    const a=await read(p);assert.equal(a.action,id);
    assert(a.seal&&a.seal.age>0);
    await advance(96);
    const b=await read(p);assert.notEqual(a.seal.spin,b.seal.spin);
    await advance(imageMs[id]-256);
    await p.screenshot({path:out+'V105-'+id+'.jpg',quality:90});
    const w=await read(p),log=w[id];
    assert.equal(log.impactBits,15);
    const beats=spec.beats??[spec.impact];
    assert.equal(log.waves.length,beats.length);
    log.waves.forEach((wave,i)=>assert(Math.abs(wave.at-beats[i])<.034,id));
    assert.equal(log.sounds.length,2+beats.length);
    const health=await hp(p);
    if(['tempo','oath','muster'].includes(id))assert.deepEqual(health,base);
    else assert(log.hits.some(i=>health[i]<base[i]),id);
    const accidental=await p.locator('#warrior-school .inherit .lit').count();
    assert.equal(accidental,0,id);
    if(id==='muster'){
      await advance(622);
      const after=await pos(p);
      const distance=([x,y])=>Math.hypot(w.x-x,w.y-y);
      const pulled=log.pulled.filter(i=>distance(after[i])<distance(start[i])-5);
      assert(pulled.length>=4);results.pulled=pulled.length;
    }
    if(id==='oath'){
      assert.equal(w.school.ward,1);await advance(432);
      await p.keyboard.press('h');await advance(1580);
      const ward=(await read(p)).school;
      assert.equal(ward.ward,0);assert.equal(ward.counts.absorb,1);assert.equal(ward.hp,before.school.hp);
    }
    if(id==='tempo'){
      assert(w.school.tempo&&w.school.poise);
      await p.keyboard.press('h');await advance(1632);
      const hit=(await read(p)).school;assert.equal(hit.counts.poise,1);assert(!hit.poise);
      results.poise=hit.counts;
    }
    await advance(712);assert.equal((await read(p)).action,'idle');
    results.skills[id]={beats:log.waves.map(v=>Math.round(v.at*1000)),targets:log.hits.length,cues:log.sounds};
    console.log('PASS',id);await p.close();
  }
  let q=await room(1366,768);await pause(q);
  const go=ms=>q.clock.runFor(ms);
  const cast=async(id,delay)=>{await click(q,'[data-id="'+id+'"]');await go(delay)};
  await cast('tempo',962);await cast('maelstrom',617);await cast('royalcut',939);
  const last=await read(q);
  assert(last.maelstrom.age<moves.maelstrom.durationS);assert(last.school.chain);
  await go(430);await cast('maelstrom',394);
  const stored=await read(q);assert(stored.maelstrom.charged&&!stored.school.chain);
  results.combo=stored.school.counts;await q.close();
  q=await room(1366,768);await pause(q);
  await cast('gale',726);
  assert.equal((await read(q)).school.counts.doubleedge,1);
  results.shards=(await read(q)).gale.shards;assert(results.shards.includes('m2'));
  for(const id of ['pierce','finish','cross','honed']){
    await go(526);await cast(id,232);assert.equal((await read(q)).action,id);await go(422);
  }
  await go(625);await click(q,'[data-job="royal"]');await go(96);
  const changed=await read(q);
  assert.equal(changed.school.job,'royal');assert(!changed.school.honed&&!changed.school.charge);
  await click(q,'[data-id="wall"]');
  assert(await q.locator('.book .detail').isVisible());await click(q,'[data-close]');
  await cast('rampart',853);
  assert((await read(q)).school.guard);await cast('rampart',230);
  assert(!(await read(q)).school.guard);
  for(const id of ['rampart','command','dawn','verdict','safeguard']){
    await cast(id,224);assert.equal((await read(q)).action,id);await go(1232);
  }
  await click(q,'[data-job="master"]');await go(128);
  assert.equal((await read(q)).school.job,'master');assert.equal((await read(q)).school.ward,0);
  results.switch='Swordmaster → Royal Paladin → Swordmaster';await q.close();
  q=await room(1366,768);await pause(q,'?job=royal&party=1');
  await q.keyboard.press('h');await go(244);await cast('rampart',1176);
  const wall=(await read(q)).school;
  assert.equal(wall.counts.wall,1);assert.equal(wall.ward,1);
  assert(wall.guard&&wall.return&&wall.counts.block===1);
  await cast('sunseal',608);
  const counter=await read(q);assert(counter.sunseal.charged&&!counter.school.return&&!counter.school.guard);
  await q.keyboard.press('j');await go(291);await click(q,'[data-danger]');await go(124);
  const low=(await read(q)).school;
  assert(low.stand&&low.counts.laststand===1&&low.hp===wall.hp);
  results.defense=low.counts;await q.close();
  const h=await room(1280,720,{reducedMotion:'reduce'});await pause(h,'?hunt=1&job=royal&mute=1');
  await h.keyboard.press('3');await h.clock.runFor(832);
  const quiet=await read(h);assert.equal(quiet.oath.sounds.length,0);
  assert(quiet.school.ward>=2);results.huntParty=quiet.oath.allies;await h.close();
  const e=await room(1366,768);await pause(e);
  await e.keyboard.down('a');await e.keyboard.press('1');await e.clock.runFor(160);await e.keyboard.up('a');
  const prev=await read(e);assert.equal(prev.face,-1);
  await click(e,'[data-kit-open]');await e.locator(".outfit").getByText("มือขวา",{exact:true}).click({force:true});await e.clock.runFor(440);
  const swap=await read(e);assert.equal(swap.maelstrom.id,prev.maelstrom.id);assert.equal(swap.maelstrom.impactBits,11);
  assert.equal(swap.bits,11);results.midCastKit=[prev.bits,swap.bits];
  await e.clock.runFor(672);await click(e,'[data-kit-open]');
  for(const [key,id] of [['q','skill'],['r','thrust'],['t','bash'],['g','cleave']]){
    await e.keyboard.press(key);await e.clock.runFor(232);assert.equal((await read(e)).action,id);
    await e.clock.runFor(1488);
  }
  await e.close();
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({version:'V105',scope:'local Chrome and FakeLink',...results,errors},null,2)+'\n');
  console.log('PASS two paths, 6 new casts, 10 prior casts, trait cues, kit, legacy Q R T G, party, calm, audio');
}finally{await browser.close()}
