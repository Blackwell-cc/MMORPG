import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {moves,library,jobs} from './moves.mjs';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-warrior-v104/',import.meta.url));
const url='http://127.0.0.1:'+(process.env.V104_PORT||5208)+'/';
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
  assert((await p.title()).endsWith('V104'));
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
const imageMs={gale:560,pierce:416,finish:656,cross:432,honed:688,dawn:672,command:624,rampart:816,verdict:592,safeguard:864};
const click=(p,sel)=>p.locator('#warrior-school '+sel).click({force:true});
const pos=p=>p.evaluate(()=>Object.fromEntries([...window.__upclassGame.scene.scenes[0].link.server.monsters].map(([id,m])=>[id,[m.x,m.y]])));
try{
  results.skills={};
  for(const [id,spec] of Object.entries(moves)){
    const {job,key}=library[id],p=await room(1920,1080);
    await pause(p,'?job='+job);
    const advance=ms=>p.clock.runFor(ms);
    const base=await hp(p),before=await read(p),start=await pos(p);
    if(id==='rampart'){await p.keyboard.press('h');await advance(240)}
    await p.keyboard.press(key);await advance(160);
    const a=await read(p);assert.equal(a.action,id);
    assert(a.seal&&a.seal.age>0);
    await advance(96);
    const b=await read(p);assert.notEqual(a.seal.spin,b.seal.spin);
    await advance(imageMs[id]-256);
    await p.screenshot({path:out+'V104-'+id+'.jpg',quality:90});
    const w=await read(p),log=w[id];
    assert.equal(log.impactBits,15);
    const beats=spec.beats??[spec.impact];
    assert.equal(log.waves.length,beats.length);
    log.waves.forEach((wave,i)=>assert(Math.abs(wave.at-beats[i])<.034,id));
    assert.equal(log.sounds.length,2+beats.length);
    const health=await hp(p);
    if(['honed','safeguard','command','rampart'].includes(id))assert.deepEqual(health,base);
    else assert(log.hits.some(i=>health[i]<base[i]),id);
    if(id==='cross')assert(w.x-before.x>72&&log.hits.includes('m1'));
    if(id==='pierce')assert.deepEqual(log.hits,['m1','m2','m3']);
    if(id==='honed')assert(w.school.honed);
    if(id==='command'){
      await advance(622);
      const after=await pos(p);
      const distance=([x,y])=>Math.hypot(w.x-x,w.y-y);
      const pulled=log.pulled.filter(i=>distance(after[i])<distance(start[i])-5);
      assert(pulled.length>=4);results.pulled=pulled.length;
    }
    if(id==='rampart'){
      await advance(368);
      const wall=(await read(p)).school;
      assert(wall.guard&&wall.reflect&&wall.counts.block===1&&wall.counts.anchor===1&&wall.counts.guardlight===1);
      assert.equal(wall.hp,before.school.hp);
      await p.keyboard.press('1');await advance(608);
      const used=await read(p);assert(used.dawn.charged&&!used.school.reflect&&!used.school.guard);
      results.block=wall.counts;
    }
    if(id==='safeguard'){
      assert.equal(w.school.ward,1);await advance(432);
      await p.keyboard.press('h');await advance(1350);
      const ward=(await read(p)).school;
      assert.equal(ward.ward,0);assert.equal(ward.counts.absorb,1);assert.equal(ward.hp,before.school.hp);
      results.ward=ward.counts;
    }
    await advance(1410);assert.equal((await read(p)).action,'idle');
    results.skills[id]={beats:log.waves.map(v=>Math.round(v.at*1000)),targets:log.hits.length,cues:log.sounds};
    console.log('PASS',id);await p.close();
  }
  let q=await room(1366,768);await pause(q);
  const go=ms=>q.clock.runFor(ms);
  const cast=async(id,delay)=>{await click(q,'[data-id="'+id+'"]');await go(delay)};
  await cast('gale',464);await cast('pierce',384);
  const flow=await read(q);
  assert.equal(flow.action,'pierce');assert(flow.gale.age<moves.gale.durationS);
  await go(912);await cast('finish',736);
  const finish=(await read(q)).school;assert(finish.pursuit);results.finisher=finish.counts;
  // Start from a fresh formation. The finisher has eliminated the nearest target.
  await q.close();q=await room(1366,768);await pause(q);
  await cast('honed',1088);
  await q.mouse.move(770,388);await q.mouse.down();await go(1040);await q.mouse.up();await go(576);
  const chain=await read(q);assert.equal(chain.school.charge,3);
  const times=chain.trace.swings.filter(x=>x.kind==='basic').map(v=>v.t);
  assert(times.length>=3&&times[1]-times[0]<.225);results.basicMs=Math.round(1000*(times[1]-times[0]));
  await cast('cross',448);assert((await read(q)).cross.charged);
  await go(788);
  await click(q,'[data-job="paladin"]');await go(96);
  const changed=await read(q);
  assert.equal(changed.school.job,'paladin');assert(!changed.school.honed&&!changed.school.charge);
  await click(q,'[data-id="anchor"]');
  assert(await q.locator('.book .detail').isVisible());await click(q,'[data-close]');
  await cast('rampart',853);
  assert((await read(q)).school.guard);await cast('rampart',230);
  assert(!(await read(q)).school.guard);
  for(const id of ['rampart','command','dawn','verdict','safeguard']){
    await cast(id,224);assert.equal((await read(q)).action,id);await go(1232);
  }
  results.switch='Blade Knight to Paladin';await q.close();
  const h=await room(1280,720,{reducedMotion:'reduce'});await pause(h,'?hunt=1&job=paladin&mute=1');
  await h.keyboard.press('5');await h.clock.runFor(832);
  const quiet=await read(h);assert.equal(quiet.safeguard.sounds.length,0);
  assert(quiet.school.ward>=2);results.huntParty=quiet.safeguard.allies;await h.close();
  const e=await room(1366,768);await pause(e);
  await e.keyboard.down('a');await e.keyboard.press('1');await e.clock.runFor(160);await e.keyboard.up('a');
  const prev=await read(e);assert.equal(prev.face,-1);
  await click(e,'[data-kit-open]');await e.locator(".outfit").getByText("มือขวา",{exact:true}).click({force:true});await e.clock.runFor(440);
  const swap=await read(e);assert.equal(swap.gale.id,prev.gale.id);assert.equal(swap.gale.impactBits,11);
  assert.equal(swap.bits,11);results.midCastKit=[prev.bits,swap.bits];
  await e.clock.runFor(672);await click(e,'[data-kit-open]');
  for(const [key,id] of [['q','skill'],['r','thrust'],['t','bash'],['g','cleave']]){
    await e.keyboard.press(key);await e.clock.runFor(232);assert.equal((await read(e)).action,id);
    await e.clock.runFor(1488);
  }
  await e.close();
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({version:'V104',scope:'local Chrome and FakeLink',...results,errors},null,2)+'\n');
  console.log('PASS two paths, 10 keyboard and icon casts, 6 passives, kit, legacy Q R T G, party, calm, audio');
}finally{await browser.close()}
