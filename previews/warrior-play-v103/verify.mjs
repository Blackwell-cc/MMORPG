import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-v103/',import.meta.url));
const url='http://127.0.0.1:'+(process.env.V103_PORT||5207)+'/';
const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true});
const errors=[],results={};
const room=async(width,height,options={})=>{
  const page=await browser.newPage({viewport:{width,height},...options});
  page.on('websocket',()=>errors.push('WebSocket'));
  page.on('request',r=>{if(!/^(http:\/\/127\.0\.0\.1:|blob:|data:)/.test(r.url()))errors.push('external asset')});
  page.on('pageerror',e=>{console.log('Page error',e.message.slice(0,140));errors.push(e.message)});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  page.setDefaultTimeout(19000);
  return page;
};
async function load(p,q=''){
  await p.goto(url+q,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__walkReview?.ready);
  await p.waitForFunction(()=>{
    const m=window.__upclassGame.scene.scenes[0].world.mapArtStats();
    return m.ready&&m.tilesShown>0&&!m.tilesFallback&&!m.tilesPending;
  });
  assert((await p.title()).endsWith('V103'));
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
try{
  const f=await room(1920,1080);
  await pause(f);
  const advance=ms=>f.clock.runFor(ms);
  const snap=async (p,n)=>p.screenshot({path:out+'V103-'+n+'.jpg',quality:92});
  const cast=async(p,id,key,ms)=>{
    await p.keyboard.press(key);await p.clock.runFor(ms);
    const w=await read(p);
    assert.equal(w.action,id);assert(w.seal?.age>0);
    assert.equal(w[id].sounds.length>=3,true);
    return w;
  };
  await f.keyboard.press('h');await advance(224);
  await f.keyboard.press('b');await advance(272);
  assert.equal((await read(f)).action,'guard');
  await advance(640);await snap(f,'guard');
  await advance(256);const start=(await read(f)).academy;
  assert(start.guard&&start.counts.block===1&&start.counts.steadfast===1);
  assert(start.hp<start.maxHp&&start.counts.heart===1);
  await f.keyboard.down('a');await advance(512);
  const slow=await read(f);await f.keyboard.press('b');await advance(512);
  const fast=await read(f);await f.keyboard.up('a');
  assert(!fast.academy.guard&&fast.academy.counts.pace===1&&fast.x<slow.x);
  await advance(5024);const rested=(await read(f)).academy;
  assert(rested.counts.breather&&rested.hp>start.hp);
  results.defense={before:start,after:rested};
  await f.close();
  const c=await room(1920,1080);await pause(c);
  await c.keyboard.press('h');await c.clock.runFor(208);
  await c.keyboard.press('t');await c.clock.runFor(850);
  const r=(await read(c)).academy;
  assert(r.ready&&r.counts.riposte===1);
  await c.mouse.click(850,552);await c.clock.runFor(320);
  await c.mouse.down();await c.clock.runFor(1216);await c.mouse.up();
  const counter=(await read(c)).academy;
  assert(counter.counts.counter===1&&!counter.ready&&counter.counts.edge>=1);
  assert(counter.counts.hunt>=1);results.interrupt=counter;
  await c.close();
  const a=await room(1920,1080);await pause(a);
  const base=await hp(a);
  const roar=await cast(a,'rally','y',624);await snap(a,'rally');
  assert.deepEqual(await hp(a),base);assert(roar.rally.hits.length>0);
  const distances=()=>a.evaluate(ids=>{
    const w=window.__walkReview,s=window.__upclassGame.scene.scenes[0].link.server;
    return ids.map(id=>{const m=s.monsters.get(id);return Math.hypot(w.x-m.x,w.y-m.y)});
  },roar.rally.hits);
  const early=await distances();await a.clock.runFor(656);const late=await distances();
  assert(late.some((d,i)=>d<early[i]));
  results.rally={called:early.length,approached:late.filter((d,i)=>d<early[i]).length};
  await a.close();
  for(const [id,key,ms] of [['valor','c',800],['quake','x',752],['storm','z',448]]){
    const p=await room(1920,1080);await pause(p);const prev=await hp(p);
    const w=await cast(p,id,key,ms);await snap(p,id);
    if(id==='valor'){
      assert.equal(w.academy.party,1);assert.deepEqual(await hp(p),prev);
    }else{
      const h=await hp(p);assert(w[id].hits.some(i=>h[i]<prev[i]));
    }
    if(id==='storm'){
      await p.keyboard.down('d');await p.clock.runFor(736);await p.keyboard.up('d');
      const spin=(await read(p)).storm;
      assert.equal(spin.waves.length,3);assert(spin.waves[2].x>spin.waves[0].x);
      assert.equal(spin.sounds.length,5);
      results.waves=spin.waves;
    }
    results[id]={at:w[id].contact,gear:w[id].impactBits,sounds:w[id].sounds};
    await p.close();
  }
  const p=await room(1366,768);await pause(p);
  assert.equal(await p.locator('#warrior-school .action').count(),9);
  assert.equal(await p.locator('#warrior-school .auto').count(),7);
  assert.equal(await p.locator('#warrior-school .study').count(),5);
  const click=sel=>p.locator('#warrior-school '+sel).click({force:true});
  await click('[data-id="heart"]');
  assert(await p.locator('.book .detail').isVisible());await click('[data-close]');
  results.clicked=[];
  for(const [id,wait] of Object.entries({sweep:884,thrust:1300,bash:1200,cleave:1780,guard:1500,rally:1200,storm:1500,quake:1500,valor:1200})){
    await click('[data-id="'+id+'"]');await p.clock.runFor(256);
    const w=await read(p);
    assert.equal(w.action,id==='sweep'?'skill':id);assert(w.seal?.age>0);
    results.clicked.push(id);await p.clock.runFor(wait);
  }
  await p.close();
  const h=await room(1280,720,{reducedMotion:'reduce'});await pause(h,'?hunt=1&mute=1');
  await h.keyboard.press('c');await h.clock.runFor(688);
  const w=await read(h);assert.equal(w.action,'valor');assert(w.academy.party>0);
  assert.equal(w.valor.sounds.length,0);results.huntParty=w.valor.allies.length;
  await h.close();
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({version:'V103',scope:'local Chrome / FakeLink only',...results,errors},null,2)+'\n');
  console.log('PASS V103 '+results.clicked.length+' skills clicked, seven passives, hunt party '+results.huntParty+', audio, reduced motion and 5 screenshots');
}finally{await browser.close()}
