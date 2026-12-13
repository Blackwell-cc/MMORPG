import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync,writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { out,requireTools,art,createCanvas,here,project,paths } from './io.mjs';
import { dress } from './wardrobe.mjs';
import { solve,sizes } from './skeleton.mjs';
import { actions } from './stage.mjs';
import { rise } from './rise.mjs';
const manifest=JSON.parse(readFileSync(here+'manifest.json','utf8'));
const git=(...args)=>execFileSync('git',args,{cwd:project,maxBuffer:8e6,windowsHide:true});
const hash=v=>createHash('sha256').update(v).digest('hex');
const source='previews/warrior-rig-v99/';
const baseline=manifest.frozenCommit;
const unchanged={};
for(const file of [...manifest.files.map(f=>source+f),...Object.values(paths)]){
  const before=git('show',baseline+':'+file);
  const after=file.endsWith('.mjs')?readFileSync(project+file,'utf8').replace(/\r\n/g,'\n'):readFileSync(project+file);
  assert.equal(hash(before),hash(after),file);
  unchanged[file]=hash(after);
}
assert(!git('ls-tree','--name-only',baseline,'--',source+'rise.mjs').length);
assert.equal(unchanged[source+'wardrobe.mjs'],manifest.outfitSha256LF);
assert(!/wardrobe|azure|wolf|shield|bits/i.test(readFileSync(here+'rise.mjs','utf8')));
assert(!/rise|action|frameIndex|timeMs/.test(readFileSync(here+'wardrobe.mjs','utf8').replace(/^\s*\/\/.*$/gm,'')));
const pics=await art(),cv=createCanvas(316,284),c=cv.getContext('2d');
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const same=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,String([x,y]));
let count=0,drift=0;
const extrema=[Infinity,-Infinity];
for(let ms=0;ms<=rise.duration;ms++){
  const r=solve(rise.pose(ms));
  drift=Math.max(drift,Math.hypot(r.near.ankle.x+57,r.near.ankle.y+22));
  for(const arm of [r.left,r.right]){
    same(len(arm.shoulder,arm.elbow),sizes.upper);
    same(len(arm.elbow,arm.hand),sizes.fore);
  }
  for(const b of [r.near,r.far]){
    same(len(b.hip,b.knee),sizes.thigh);same(len(b.knee,b.ankle),sizes.shin);
  }
  extrema[0]=Math.min(extrema[0],r.right.hand.x);extrema[1]=Math.max(extrema[1],r.right.hand.x);
}
assert(extrema[1]-extrema[0]>160);
assert(drift<.001,'support foot drift '+drift);
assert.deepEqual(solve(rise.pose(0)),solve(rise.pose(rise.duration)));
for(const [name,motion] of Object.entries(actions)){
  for(const ms of name==='rise'?[0,220,440,645,760,845,890,935,980,1120,1260,1500,1790,2050,2240]:
    name==='walk'?Array.from({length:8},(_,i)=>i*motion.duration/32+.01):[0,1850]){
    const r=solve(motion.pose(ms)),frozen=JSON.stringify(r);
    const digests=new Set();
    for(let bits=0;bits<16;bits++)for(const dir of [1,-1]){
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
      c.translate(158,265);c.scale(.53*dir,.53);dress(c,pics,r,bits);
      assert.equal(JSON.stringify(r),frozen);
      const rgba=c.getImageData(0,0,316,284).data;
      assert(rgba.some((b,i)=>i%4===3&&b>220));
      digests.add(hash(rgba));count++;
    }
    assert.equal(digests.size,32,name+' '+ms);
  }
}
console.log('Unchanged sources, solved joints, sample draws',count,'max foot drift',drift);
const browser=await requireTools('playwright').chromium.launch({channel:'chrome',headless:true});
const sizesChecked=[];
try{
  const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('request',r=>{if(!/^(data:|file:)/.test(r.url()))errors.push('External resource')});
  await p.goto(pathToFileURL(out+'V99.html').href);
  await p.waitForFunction(()=>!!window.review||document.getElementById('load').textContent.includes('ไม่สำเร็จ'),null,{timeout:30000});
  assert.equal(await p.evaluate(()=>!!window.review),true,await p.locator('#load').textContent());
  const state=()=>p.evaluate(()=>window.review.state);
  const set=o=>p.evaluate(o=>{Object.assign(window.review.state,{playing:false},o);return window.review.update()},o);
  assert.equal((await state()).bits,15);
  await p.waitForTimeout(180);await p.click('#play');assert((await state()).ms>0);
  await p.locator('#seek').fill('935');const before=await set({});
  await p.click('#reset');
  for(const i of [1,2,4,8]){
    await p.click('[data-bit="'+i+'"]');assert.equal((await state()).bits,i);
    await p.click('[data-bit="'+i+'"]');assert.equal((await state()).bits,0);
  }
  assert.deepEqual(await set({}),before);
  await p.click('#full');assert.equal((await state()).bits,15);
  await p.click('#mirror');await p.click('#compare');await p.click('#overlay');
  assert.equal((await state()).dir,-1);assert.equal((await state()).view,'compare');assert((await state()).overlay);
  await p.click('[data-mode="walk"]');await p.click('[data-mode="idle"]');await p.click('[data-mode="custom"]');
  await p.click('#neutral');const rest=await set({});
  for(const [key,value] of [['lift','87'],['turn','8'],['squat','62']])await p.locator('#'+key).fill(value);
  const changed=await set({});
  assert(Math.abs(changed.right.hand.x-rest.right.hand.x)>90);
  assert(changed.root.y>rest.root.y+20);assert.equal(changed.chest.a,8);
  await p.click('[data-mode="rise"]');await p.selectOption('#rate','0.5');
  await p.locator('#seek').fill('645');await p.keyboard.press('ArrowRight');assert((await state()).ms>645);
  await p.click('#back');await p.selectOption('#rate','1');await p.evaluate(()=>document.activeElement.blur());
  for(const [width,height,action,view,ms,name] of [[1920,1080,'rise','rig',935,'V99-screen'],[1366,768,'rise','compare',1120,'V99-compare'],
    [1366,768,'custom','rig',0,'V99-manual'],[390,844,'rise','rig',645,'V99-mobile'],[320,620,'custom','rig',0,null]]){
    await p.setViewportSize({width,height});await set({action,ms,bits:15,view,dir:1,overlay:false});
    const d=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
    console.log(width,height,action,d);sizesChecked.push({width,height,action,view,ms,document:d});
    if(name)await p.screenshot({path:out+name+'.png',fullPage:true});
    if(d[0]>width+1||width>=1366&&d[1]>height+1)errors.push({width,height,d});
  }
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({baseline,unchanged,newMotion:'rise.mjs',absentAtBaseline:true,
    poseSamplesPerMs:rise.duration+1,maxSupportAnkleDriftPx:drift,gearCombinations:16,directions:2,renders:count,
    offlineChrome:sizesChecked,independentGear:true,customPose:true},null,2)+'\n');
  console.log('PASS independent slots, manual posing, timeline, offline browser');
}finally{await browser.close()}
