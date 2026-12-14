import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const out=fileURLToPath(new URL('../../coord/screens-v100/',import.meta.url));
const url='http://127.0.0.1:'+(process.env.V100_PORT||5203)+'/';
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
  assert((await p.title()).endsWith('V100'));
}
const read=p=>p.evaluate(()=>window.__walkReview);
const hp=p=>p.evaluate(()=>Object.fromEntries([...window.__upclassGame.scene.scenes[0].link.state.monsters].map(([id,m])=>[id,m.hp])));
const idle=p=>p.waitForFunction(()=>window.__walkReview.action==='idle');
const snapshot=(p,n)=>p.screenshot({path:out+'V100-'+n+'.png'});
mkdirSync(out,{recursive:true});
try{
  // Exercise real keyboard events and sound activation before any clock-controlled captures.
  const p=await room(1366,768);
  await load(p);
  await p.waitForTimeout(600);
  await p.evaluate(()=>{
    const log=window.rushFrames=[];
    window.__upclassGame.events.on('postrender',()=>{
      const r=window.__walkReview;
      if(r.action==='thrust')log.push([r.x,r.seal?.age,r.seal?.spin,r.bits]);
    });
  });
  const first=await read(p),before=await hp(p);
  await p.keyboard.press('r');
  await p.waitForFunction(()=>window.__walkReview.rush?.hits.length===3);
  await idle(p);
  const second=await read(p),after=await hp(p);
  assert.equal(Math.round(second.x-first.x),360);
  assert.deepEqual(second.rush.hits.map(h=>h.id),['m1','m2','m3']);
  for(const [k,v] of Object.entries(before))assert.equal(after[k]<v,['m1','m2','m3'].includes(k));
  assert.equal(new Set(second.rush.hits.map(h=>h.id)).size,3);
  assert.deepEqual(second.rush.sounds,['charge','release','contact','contact','contact','land']);
  const frames=await p.evaluate(()=>window.rushFrames);
  const spins=new Set(frames.map(f=>f[2]));
  assert(spins.size>2);
  assert(second.rush.hits.every((h,i,hits)=>!i||h.t>hits[i-1].t),'first cast skipped a contact frame');
  results.first={...second.rush,turnsSampled:spins.size,travelFrames:frames.filter(f=>f[0]>first.x&&f[0]<second.x).length};
  console.log('First cast',results.first.travelFrames,'travel frames',second.rush.hits.map(h=>h.t));
  await p.keyboard.down('a');await p.keyboard.press('r');
  await p.waitForFunction(()=>window.__walkReview.action==='thrust');
  await p.keyboard.up('a');
  await idle(p);
  const back=await read(p);
  assert.equal(back.rush.dx,-1);
  assert.deepEqual(back.rush.hits.map(h=>h.id),['m3','m2','m1']);
  results.reverse=back.rush.hits.map(h=>h.id);
  await p.keyboard.press('F7');
  await p.click('[data-thrust]');
  await p.waitForFunction(id=>window.__walkReview.rush.id!==id,back.rush.id);
  await idle(p);
  assert.deepEqual((await read(p)).rush.sounds,[]);
  await p.keyboard.press('F7');
  results.buttonMuted=true;
  await p.keyboard.down('Shift');
  await p.waitForFunction(()=>window.__walkReview.action==='dash');
  await idle(p);
  await p.keyboard.up('Shift');results.dash=true;
  await p.close();

  const f=await room(1920,1080);
  await f.clock.install();
  await load(f);
  await f.mouse.move(1720,798);
  const at=await f.evaluate(()=>Date.now());
  await f.clock.pauseAt(new Date(at+2500));
  const advance=ms=>f.clock.runFor(ms);
  await advance(192);
  await f.keyboard.press('r');
  await advance(192);
  const a=await read(f);
  assert(a.action==='thrust'&&a.seal.age<.214);
  await snapshot(f,'cast');
  await advance(240);
  const b=await read(f);
  assert(b.seal.spin>a.seal.spin&&b.x>a.x&&b.x<a.x+360);
  assert(Math.abs(b.seal.x-b.x)<.01);
  await snapshot(f,'rush');
  await advance(112);
  const landed=await read(f);
  assert.equal(landed.rush.hits.length,3);
  await snapshot(f,'impact');
  await advance(530);
  assert.equal((await read(f)).action,'idle');
  results.stills=[a.seal.age,b.seal.age,landed.seal.age];
  await f.mouse.click(1080,537);
  await advance(104);
  await f.keyboard.down('a');await f.keyboard.press('r');
  await advance(288);
  await f.keyboard.up('a');
  assert.equal((await read(f)).action,'thrust');
  await f.evaluate(()=>document.querySelector('[data-bit="4"]').click());
  await advance(128);
  const changed=await read(f);
  assert(changed.bits===11&&changed.action==='thrust');
  await f.keyboard.down('q');await advance(64);await f.keyboard.up('q');
  await advance(524);
  const q=await read(f);
  assert(q.action==='skill'&&q.seal?.spin>0&&q.bits===11);
  await advance(700);
  const done=await read(f);
  assert(done.action==='idle'&&done.trace.contacts.length===1);
  results.combo={start:done.trace.swings[0].kind,middle:changed.action,end:q.action,kit:q.bits,rest:done.action};
  await f.close();
  const h=await room(1366,768,{reducedMotion:'reduce'});
  await load(h,'?hunt=1&mute=1');
  await h.keyboard.down('w');await h.keyboard.press('r');
  await h.waitForFunction(()=>window.__walkReview.seal?.age>0);
  await h.keyboard.up('w');
  const hunt=await read(h);
  assert(hunt.rush.dy<-.99&&hunt.seal.spin===0);
  await idle(h);
  assert.deepEqual((await read(h)).rush.sounds,[]);
  results.huntCalm=true;

  // Render the same four cues into a stereo buffer, without playing them on the desktop.
  const src=readFileSync(new URL('./sound.mjs',import.meta.url),'utf8');
  results.mix=await h.evaluate(async src=>{
    const mod=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    const a=new OfflineAudioContext(2,57600,48000);
    for(const [i,[kind,t]] of [['charge',0],['release',.264],['contact',.32],['contact',.37],
      ['contact',.42],['land',.454]].entries())mod.sound(a,kind,t,1,Math.max(0,i-2));
    const buffer=await a.startRendering();
    return [0,1].map(i=>{
      const values=buffer.getChannelData(i);
      return {peak:values.reduce((m,x)=>Math.max(m,Math.abs(x)),0),
        rms:Math.sqrt(values.reduce((s,x)=>s+x*x,0)/values.length)};
    });
  },src);
  assert(results.mix.every(v=>v.peak<1&&v.rms>.01));
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify(results,null,2)+'\n');
  console.log('PASS',results.combo,results.mix);
}finally{await browser.close()}
