import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-v102b/',import.meta.url));
const url='http://127.0.0.1:'+(process.env.V102B_PORT||5206)+'/';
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
  assert((await p.title()).endsWith('V102b'));
}
const read=p=>p.evaluate(()=>window.__walkReview);
const hp=p=>p.evaluate(()=>Object.fromEntries([...window.__upclassGame.scene.scenes[0].link.state.monsters].map(([id,m])=>[id,m.hp])));
const idle=p=>p.waitForFunction(()=>window.__walkReview.action==='idle');
const mob=(p,id)=>p.evaluate(id=>{
  const {x,y,hp,mode}=window.__upclassGame.scene.scenes[0].link.server.monsters.get(id);
  return {x,y,hp,mode};
},id);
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
  const snap=async n=>f.screenshot({path:out+'V102b-'+n+'.jpg',quality:95});
  const before=await mob(f,'m1');
  await f.keyboard.press('t');await advance(288);
  assert.deepEqual(await mob(f,'m1'),before);
  await advance(192);
  const shield=(await read(f)).bash;
  assert.deepEqual(shield.stunned,['m1']);
  assert.deepEqual(shield.sounds,['brace','drive','impact']);
  const flying=await mob(f,'m1');
  assert(flying.x>before.x);
  await snap('shield');
  await advance(432);
  const pushed=await mob(f,'m1');
  assert(pushed.x>flying.x&&pushed.hp<before.hp);
  await snap('stun');
  results.bash={before,flying,pushed,at:shield.contact};
  await f.keyboard.down('d');await f.keyboard.press('g');
  await advance(32);await f.keyboard.up('d');await advance(400);
  const apex=await read(f);
  assert(apex.action==='cleave'&&apex.lift>94&&apex.seal.spin>0);
  await snap('jump');
  await advance(240);
  const beforeHit=await hp(f);
  const falling=await read(f);
  assert(falling.lift<apex.lift&&falling.lift>0);
  assert(falling.seal.spin>apex.seal.spin&&falling.cleave.hits.length===0);
  await advance(80);
  const hit=await read(f);
  assert.equal(hit.lift,0);
  assert(hit.cleave.contact>=.696&&hit.cleave.contact<.72);
  assert.deepEqual(hit.cleave.hits,['m1','m2','m3','m6']);
  assert.deepEqual(hit.cleave.sounds,['brace','drive','impact']);
  const after=await hp(f);
  for(const [id,v] of Object.entries(beforeHit))assert.equal(after[id]<v,hit.cleave.hits.includes(id));
  await advance(176);await snap('quake');
  const swap=()=>f.evaluate(()=>document.querySelector('[data-bit="4"]').click());
  await swap();await advance(80);
  assert.deepEqual((await read(f)).cleave.point,hit.cleave.point);
  await advance(464);assert.equal((await read(f)).action,'idle');
  assert.deepEqual(await hp(f),after);
  results.quake={lift:apex.lift,contact:hit.cleave.contact,hits:hit.cleave.hits,beforeHit,after};
  await f.keyboard.down('a');await f.keyboard.press('g');await advance(64);await f.keyboard.up('a');
  await f.keyboard.press('t');await advance(700);
  const left=await read(f);
  assert(left.cleave.impactBits===11&&left.cleave.point.x<left.cleave.x);
  await advance(560);
  assert.equal((await read(f)).action,'bash');
  results.gearAndQueue=true;
  await f.close();
  console.log('PASS shield, motion, jumping AoE, subsequent input and changed sword');

  const h=await room(1366,768,{reducedMotion:'reduce'});
  await pause(h,'?hunt=1&mute=1');
  // Stage a live windup beside the spawn in this disposable local test page.
  await h.evaluate(()=>{
    const scene=window.__upclassGame.scene.scenes[0],s=scene.link.server;
    const player=s.players.get('fake-self'),m=s.monsters.get('m1'),brain=s.brains.get(m.id);
    for(const [id,other] of s.monsters)if(id!==m.id){other.x=player.x+880;other.y=player.y+200}
    const friend=s.players.get('fake-buddy');
    if(friend){friend.x=player.x+760;friend.y=player.y+500}
    m.x=player.x+85;m.y=player.y;brain.slamReadyAt=0;
    s.tickMonster(m.id,m,s.now(),.016);
  });
  await h.clock.runFor(144);
  const monsterState=()=>h.evaluate(()=>{
    const scene=window.__upclassGame.scene.scenes[0],s=scene.link.server;
    const m=s.monsters.get('m1');
    return {x:m.x,mode:m.mode,warning:!!s.brains.get(m.id).slam,
      windup:!!scene.world.monsters.get(m.id)?.slam,player:s.players.get('fake-self').hp};
  });
  const windup=await monsterState();assert(windup.warning);
  await h.keyboard.press('t');await h.clock.runFor(720);
  const stopped=await monsterState();
  assert(stopped.x>windup.x&&!stopped.warning&&!stopped.windup);
  assert.equal((await read(h)).seal.spin,0);
  assert.deepEqual((await read(h)).bash.sounds,[]);
  await h.clock.runFor(560);
  assert.deepEqual(await monsterState(),stopped);assert.equal(stopped.player,windup.player);
  await h.clock.runFor(480);
  const resumed=await monsterState();assert(resumed.x<stopped.x);
  await h.keyboard.press('g');await h.clock.runFor(432);
  const quiet=await read(h);
  assert(quiet.lift>94&&quiet.seal.spin===0);
  await h.clock.runFor(920);
  assert.deepEqual((await read(h)).cleave.sounds,[]);
  results.hunt={windup,stopped,resumed};
  console.log('PASS hunt interruption, stun, AI recovery, reduced motion and mute');
  await h.close();

  const p=await room(1366,768);
  await load(p);await p.click('[data-bash]');await p.waitForFunction(()=>window.__walkReview.bash?.stunned?.length);
  await idle(p);await p.click('[data-cleave]');await p.waitForFunction(()=>window.__walkReview.lift>65);
  await idle(p);assert.deepEqual((await read(p)).cleave.hits,['m1','m2','m3','m6']);
  await p.keyboard.press('r');await p.waitForFunction(()=>window.__walkReview.action==='thrust');
  await p.keyboard.press('t');await p.waitForFunction(()=>window.__walkReview.action==='bash');
  await p.keyboard.press('g');await p.waitForFunction(()=>window.__walkReview.action==='cleave');
  await p.keyboard.press('q');await p.waitForFunction(()=>window.__walkReview.action==='skill');
  await idle(p);results.combo=['R','T','G','Q','idle'];results.buttons=true;
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify(results,null,2)+'\n');
  console.log('PASS real-time clicks and combo',results.combo);
}finally{await browser.close()}
