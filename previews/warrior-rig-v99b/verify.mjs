import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {out,requireTools,art,createCanvas,here} from './io.mjs';
import {dress} from './wardrobe.mjs';
import {at} from '../warrior-rig-v99/skeleton.mjs';
import {sample as previous} from '../warrior-rig-v99/stage.mjs';
import {sample,actions} from './stage.mjs';
import {evaluate,cycle,footPhase,align} from './motion.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
const baseline='6704a3ce6ba85385792ce936153356eaa6a8bec2';
const manifest=JSON.parse(readFileSync(here+'manifest.json','utf8'));
assert.equal(hash(readFileSync(here+'wardrobe.mjs','utf8').replace(/\r\n/g,'\n')),manifest.wardrobeSha256LF);
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const stats=(get,action,point)=>{
  const p=ms=>point(get({action,ms:ms%actions[action].duration}));
  let maxStep=0,maxSecondDiff=0;
  for(let i=0;i<actions[action].duration;i++){
    const a=p(i),b=p(i+1000/60),d=p(i+2000/60);
    maxStep=Math.max(maxStep,len(a,b));
    maxSecondDiff=Math.max(maxSecondDiff,Math.hypot(d.x-2*b.x+a.x,d.y-2*b.y+a.y));
  }
  return {maxStep,maxSecondDiff};
};
const results={};
for(const [label,get] of [['V99',previous],['V99b',sample]]){
  results[label]={
    ankle:stats(get,'walk',r=>r.near.ankle),
    wrist:stats(get,'rise',r=>r.right.hand),
    tip:stats(get,'rise',r=>at(r.right.hand,143,0))
  };
}
console.log('Art px per 1/60 s, sampled each ms',JSON.stringify(results));
assert(results.V99b.ankle.maxStep<results.V99.ankle.maxStep*.35);
assert(results.V99b.wrist.maxSecondDiff<results.V99.wrist.maxSecondDiff);
let drift=0,targetError=0,contactSlip=0;
for(let i=0;i<=2240;i++){
  const r=evaluate('rise',i);
  drift=Math.max(drift,len(r.near.ankle,{x:-57,y:-22}));
  const s=evaluate('walk',i);
  for(const [name,side] of [['near',-1],['far',1]]){
    const ankle=s[name].ankle,p=(i/cycle+align+(side===1 ? .5 : 0))%1;
    const [x,y]=footPhase(p,side);
    targetError=Math.max(targetError,len(ankle,{x,y}));
    if(p<=.19)contactSlip=Math.max(contactSlip,Math.abs(ankle.x+p*148/.228-footPhase(0,side)[0]));
    const idle=evaluate('idle',i)[name].ankle;
    assert(len(idle,evaluate('idle',0)[name].ankle)<.0001);
  }
  assert.deepEqual(s.right,evaluate('walk',0).right);
}
assert(Math.max(targetError,contactSlip,drift)<.001);
for(const name of Object.keys(actions)){
  const from=evaluate(name,0),to=evaluate(name,actions[name].duration);
  for(const k of ['near','far'])assert(len(from[k].ankle,to[k].ankle)<.001);
}
const pics=await art(),cv=createCanvas(316,284),c=cv.getContext('2d');
let count=0;
for(const [name,m] of Object.entries(actions)){
  const n=name==='walk'?50:name==='rise'?45:2;
  for(let i=0;i<n;i++){
    const ms=m.duration*i/n,r=evaluate(name,ms),frozen=JSON.stringify(r),digests=new Set();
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
console.log('Renders',count,'max foot drift',drift);
const browser=await requireTools('playwright').chromium.launch({channel:'chrome',headless:true});
const sizesChecked=[];
try{
  const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('request',r=>{if(!/^(data:|file:)/.test(r.url()))errors.push('External resource')});
  await p.goto(pathToFileURL(out+'V99b.html').href);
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
  await p.click('#mirror');await p.selectOption('#compare','compare');await p.click('#overlay');
  assert.equal((await state()).dir,-1);assert.equal((await state()).view,'compare');assert((await state()).overlay);
  await p.click('#detail');assert((await state()).detail);await p.selectOption('#compare','field');assert(!(await state()).detail);
  await p.click('[data-mode="walk"]');await p.click('[data-mode="idle"]');await p.click('[data-mode="custom"]');
  await p.click('#neutral');const rest=await set({});
  for(const [key,value] of [['lift','87'],['turn','8'],['squat','62']])await p.locator('#'+key).fill(value);
  const changed=await set({});
  assert(Math.abs(changed.right.hand.x-rest.right.hand.x)>90);
  assert(changed.root.y>rest.root.y+20);assert.equal(changed.chest.a,8);
  await p.click('[data-mode="rise"]');await p.selectOption('#rate','0.5');
  await p.locator('#seek').fill('645');await p.keyboard.press('ArrowRight');assert((await state()).ms>645);
  await p.click('#back');await p.selectOption('#rate','1');await p.evaluate(()=>document.activeElement.blur());
  for(const [width,height,action,view,ms,name] of [[1920,1080,'walk','before',316,'V99b-screen'],[1366,768,'idle','before',0,'V99b-boots'],
    [1366,768,'rise','compare',1000,'V99b-swing'],[1366,768,'walk','field',225,'V99b-walk'],
    [390,844,'walk','before',235,'V99b-mobile'],[320,620,'custom','rig',0,null]]){
    await p.setViewportSize({width,height});await set({action,ms,bits:15,view,detail:name==="V99b-boots",dir:1,overlay:false});
    const d=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
    console.log(width,height,action,d);sizesChecked.push({width,height,action,view,ms,document:d});
    if(name)await p.screenshot({path:out+name+'.png',fullPage:true});
    if(d[0]>width+1||width>=1366&&d[1]>height+1)errors.push({width,height,d});
  }
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({baseline,results,measurement:'art-pixel displacement over 1/60 second sampled every ms',targetError,contactSlip,maxSupportAnkleDriftPx:drift,gearCombinations:16,directions:2,renders:count,
    offlineChrome:sizesChecked,independentGear:true,customPose:true},null,2)+'\n');
  console.log('PASS independent slots, manual posing, timeline, offline browser');
}finally{await browser.close()}
