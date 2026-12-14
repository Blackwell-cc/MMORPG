import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {out,requireTools,art,createCanvas,here} from './io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {sample as previous} from '../warrior-rig-v99b/stage.mjs';
import {sample,actions} from './stage.mjs';
import {profiles,scale,target,locomotion} from './gait.mjs';
const manifest=JSON.parse(readFileSync(here+'manifest.json','utf8'));
assert.equal(createHash('sha256').update(readFileSync(here+manifest.referenceWardrobe,'utf8').replace(/\r\n/g,'\n')).digest('hex'),manifest.wardrobeSha256LF);
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const img=await art(),canvas=createCanvas(420,520),c=canvas.getContext('2d');
const results={};
let count=0;
for(const [action,g] of Object.entries(profiles)){
  const stride=g.stride*scale,at=p=>locomotion(action,p*stride);
  const rate=stride*1000/g.period;
  if(action==='jog')assert(Math.abs(rate-220)<1e-8);
  const metrics={worldPxPerSec:rate,cycleMs:g.period,stance:g.contact,air:0,maxTargetError:0,maxFlatDrift:0,maxKneeSecondDiff:0,maxHeadStep:0,maxKneeStep:0,maxToeStep:0};
  const samples=4000;
  const toe=b=>({x:b.x+53*Math.cos(b.a*Math.PI/180),y:b.y+53*Math.sin(b.a*Math.PI/180)});
  for(let i=0;i<samples;i++){
    const p=i/samples,r=at(p),next=at(p+1000/60/g.period);
    const f=(p+.5)%1;
    if(p>g.contact&&f>g.contact)metrics.air++;
    metrics.maxHeadStep=Math.max(metrics.maxHeadStep,len(r.head,next.head));
    for(const [s,key,u] of [[0,'near',p],[1,'far',f]]){
      const b=r[key],v=target(action,u,s);
      assert(Math.abs(len(b.hip,b.knee)-70)<1e-8&&Math.abs(len(b.knee,b.ankle)-64)<1e-8);
      assert(b.knee.a-b.hip.a>5&&b.knee.a-b.hip.a<150);
      const a=b.ankle;
      metrics.maxTargetError=Math.max(metrics.maxTargetError,len(a,{x:v[0],y:v[1]}));
      const k=b.knee,n=next[key].knee,prev=at(p-1000/60/g.period)[key].knee;
      metrics.maxKneeSecondDiff=Math.max(metrics.maxKneeSecondDiff,Math.hypot(n.x-2*k.x+prev.x,n.y-2*k.y+prev.y));
      metrics.maxKneeStep=Math.max(metrics.maxKneeStep,len(b.knee,next[key].knee));
      metrics.maxToeStep=Math.max(metrics.maxToeStep,len(toe(a),toe(next[key].ankle)));
      if(u>=g.flat&&u<=g.roll){
        metrics.maxFlatDrift=Math.max(metrics.maxFlatDrift,Math.abs(a.x+u*g.stride-g.lead-(s?16:-16)),Math.abs(a.y+22.45+s*3));
      }
    }
  }
  metrics.air/=samples;
  assert(metrics.maxTargetError<1e-7&&metrics.maxFlatDrift<1e-7);
  assert(metrics.maxKneeSecondDiff<(action==='walk'?3.5:7));
  assert(action!=='walk'||metrics.air===0);
  assert(at(0).right.hand.x<at(.5).right.hand.x&&at(0).left.hand.x>at(.5).left.hand.x);
  for(const k of ['near','far','right','left']){
    for(const key of Object.keys(at(0)[k])){
      const a=at(-.00001)[k][key],b=at(0)[k][key],d=at(.00001)[k][key];
      assert(len(a,d)<.04&&Math.hypot(d.x-2*b.x+a.x,d.y-2*b.y+a.y)<.0001,'loop '+k+key);
    }
  }
  for(let j=0;j<16;j++){
    const ms=j*g.period/16,pose=sample({action,ms});
    for(let bits=0;bits<16;bits++)for(const dir of [-1,1]){
      const rig=sample({action,ms,bits,dir});
      c.save();c.translate(210,495);c.scale(dir,1);dress(c,img,rig,bits);c.restore();
      assert.deepEqual(rig,pose);count++;
    }
  }
  results[action]=metrics;
}
for(const action of ['idle','rise','custom']){
  const state={action,ms:820,lift:61,turn:3,squat:29};
  assert.deepEqual(sample(state),previous(state));
}
console.log(results,count);
const browser=await requireTools('playwright').chromium.launch({channel:'chrome',headless:true});
const sizesChecked=[];
try{
  const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('request',r=>{if(!/^(data:|file:)/.test(r.url()))errors.push('External resource')});
  await p.goto(pathToFileURL(out+'V99c.html').href);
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
  await p.click('[data-mode="jog"]');assert.equal((await state()).action,'jog');
  await p.selectOption('#compare','before');assert.equal((await state()).view,'before');
  await p.click('[data-mode="walk"]');await p.click('[data-mode="idle"]');await p.click('[data-mode="custom"]');
  await p.click('#neutral');const rest=await set({});
  for(const [key,value] of [['lift','87'],['turn','8'],['squat','62']])await p.locator('#'+key).fill(value);
  const changed=await set({});
  assert(Math.abs(changed.right.hand.x-rest.right.hand.x)>90);
  assert(changed.root.y>rest.root.y+20);assert.equal(changed.chest.a,8);
  await p.click('[data-mode="rise"]');await p.selectOption('#rate','0.5');
  await p.locator('#seek').fill('645');await p.keyboard.press('ArrowRight');assert((await state()).ms>645);
  await p.click('#back');await p.selectOption('#rate','1');await p.evaluate(()=>document.activeElement.blur());
  for(const [width,height,action,view,ms,name] of [[1920,1080,'walk','field',418,'V99c-screen'],
    [1366,768,'walk','compare',38,'V99c-gear'],[1366,768,'jog','rig',236,'V99c-jog'],
    [1366,768,'walk','before',441,'V99c-boots'],[390,844,'walk','field',418,'V99c-mobile'],[320,620,'custom','rig',0,null]]){
    await p.setViewportSize({width,height});await set({action,ms,bits:15,view,detail:name==="V99c-boots",dir:1,overlay:false});
    const d=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
    console.log(width,height,action,d);sizesChecked.push({width,height,action,view,ms,document:d});
    if(name)await p.screenshot({path:out+name+'.png',fullPage:true});
    if(d[0]>width+1||width>=1366&&d[1]>height+1)errors.push({width,height,d});
  }
  assert.deepEqual(errors,[]);
  writeFileSync(out+'evidence.json',JSON.stringify({results,measurement:'art pixels for target, flat stance and 60 Hz steps, sampled 4000 times per cycle',gearCombinations:16,directions:2,renders:count,
    offlineChrome:sizesChecked,independentGear:true,customPose:true},null,2)+'\n');
  console.log('PASS independent slots, manual posing, timeline, offline browser');
}finally{await browser.close()}
