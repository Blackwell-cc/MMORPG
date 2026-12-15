import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-warrior-v108/',import.meta.url));
const url='http://127.0.0.1:'+(process.env.V108_PORT||5215)+'/';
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
  assert((await p.title()).endsWith('V108'));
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
const snap=(p,n)=>p.screenshot({path:out+'V108-'+n+'.jpg',quality:92});
const chip=p=>p.locator('[data-buff="guard"]');
const max='?field=1&build=aaaa55555555aa55';
try{
  const p=await room(1920,1080);await pause(p,max);
  const go=n=>p.clock.runFor(n);
  await key(p,'k');await node(p,'warrior.guard');
  assert.match(await p.locator('.explain').textContent(),/DEF.*30%.*10 วินาที/);
  await snap(p,'card');await key(p,'Escape');
  const baseline=await hp(p);
  await key(p,'b',228);
  assert.equal((await read(p)).aegis.def,100);
  await snap(p,'gather');await go(448);
  const first=await read(p);
  assert.equal(first.action,'guard');assert.equal(first.aegis.def,130);
  assert(first.guard.contact>=.431&&first.guard.contact<.47);
  assert.deepEqual(first.guard.hits,[]);assert.deepEqual(first.guard.sounds,['brace','drive','step']);
  assert.deepEqual(baseline,await hp(p));await snap(p,'cast');
  await key(p,'b',830);
  assert.equal((await read(p)).guard.id,first.guard.id);
  await chip(p).hover({force:true});await go(60);
  assert.match(await chip(p).textContent(),/DEF.*30%.*ทุกทิศ/);
  await snap(p,'aura');
  const before=await read(p);
  await p.keyboard.down('a');await go(418);const left=await read(p);
  assert(left.x<before.x&&left.face===-1&&left.academy.guard);
  await p.keyboard.up('a');await p.mouse.move(1600,590);await go(96);
  await p.mouse.down();await go(180);assert.equal((await read(p)).action,'basic');
  await p.mouse.up();await go(1000);await key(p,'q',430);
  assert.equal((await read(p)).action,'skill');assert(await chip(p).isVisible());
  await go(990);await p.keyboard.down('w');await go(96);await key(p,'Shift',80);await p.keyboard.up('w');
  const dash=await read(p);
  assert.equal(dash.action,"dash");assert(dash.academy.guard);assert.equal(dash.aegis.ward.until,first.aegis.ward.until);
  await go(700);await key(p,'r',245);const thrust=await read(p);
  assert.equal(thrust.action,'thrust');assert.equal(thrust.aegis.def,130);
  await go(980);await key(p,'c',620);await key(p,'j',160);
  assert.equal(await p.locator('[data-buff]:visible').count(),3);
  await go(3830);assert(await chip(p).isHidden());assert.equal((await read(p)).aegis.def,100);
  assert.equal(await p.locator('[data-buff]:visible').count(),2);
  results.max={def:130,duration:first.aegis.ward.duration,activation:first.guard.contact,
    during:['jog','basic','skill',dash.action,'thrust','valor','tonic'],sound:first.guard.sounds,expired:true};
  console.log('PASS B basic Q dash R C J expiration',dash.action);
  await p.close();
  const draft=await room(1366,768);await pause(draft);
  for(let i=1;i<=5;i++){
    await click(draft,'[data-more]');
    const desc=await draft.locator('.explain').textContent();
    assert(desc.includes((5+5*i)+'%'));assert(desc.includes((i===5?10:8)+' วินาที'));
    assert.equal((await read(draft)).training.ranks['warrior.guard'],0);
  }
  await click(draft,'[data-review]');await click(draft,'[data-confirm]');
  await key(draft,'Escape');await key(draft,'b',944);
  await key(draft,'h',1560);const drill=await read(draft);
  const hit=drill.aegis.last;
  assert(hit&&hit.result===Math.round(hit.raw/1.3)&&hit.def===130,JSON.stringify(drill.aegis));
  results.drill=hit;await draft.close();
  const a=await room(1280,720,{reducedMotion:'reduce'});
  await pause(a,'?field=1&build=2110101000000000&mute=1');
  await click(a,'[data-kit-open]');
  const original=a.locator('#warrior-school .outfit button').filter({hasText:'ชุดเดิม'});
  await original.click({force:true});await click(a,'[data-kit-open]');
  await a.mouse.move(110,345);await a.keyboard.down('a');await a.clock.runFor(165);await a.keyboard.up('a');await a.clock.runFor(32);await key(a,'b',668);
  const calm=await read(a);assert.equal(calm.guard.impactBits,0);
  assert.equal(calm.guard.face,-1);
  assert.equal(calm.aegis.def,110);assert.equal(calm.aegis.ward.duration,8);
  await snap(a,'base');await a.clock.runFor(8240);
  assert.equal((await read(a)).aegis.def,100);assert(await chip(a).isHidden());
  results.base={def:110,bits:0,face:-1,duration:8,reducedMotion:true};await a.close();
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({version:'V108',scope:'Chrome, offline FakeLink',...results,errors},null,2)+'\n');
  console.log('PASS draft, five levels, drill, left-facing base outfit, reduced motion, no online requests');
}finally{await browser.close()}
