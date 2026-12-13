import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { createLook } from './gear.mjs';
import { out,requireV71,data,Path2D,createCanvas,sources } from './data.mjs';
import { createStage } from './scene.mjs';
const stage=createStage(data);
const frames=Array.from({length:Math.ceil(stage.durations.all)},(_,i)=>stage.sample('all',i).i);
assert.equal(new Set(frames).size,24);
assert.equal(stage.sample('combo',345).i,10);
assert.equal(stage.sample('combo',570).i,13);
assert.equal(stage.sample('combo',865).i,16);
assert.equal(stage.sample('sweep',498).i,16);
globalThis.Path2D=Path2D;
const look=createLook(createCanvas,await sources(),data);
const check=createCanvas(224,208).getContext('2d');
for(let i=0;i<24;i++){
  const original=look.drawFrame(i,0);
  for(let bits=0;bits<32;bits++){
    const f=look.drawFrame(i,bits);
    assert.deepEqual(f.pivot,original.pivot);
    assert.equal(f.scale,original.scale);
    check.clearRect(0,0,224,208);
    look.paint(check,i,bits,112,164,1,bits%2?1:-1,0);
    const pixels=check.getImageData(0,0,224,208).data;
    let count=0;
    for(let k=3;k<pixels.length;k+=4)if(pixels[k]>200)count++;
    assert(count>2100,'empty frame '+i+' '+bits);
  }
}
console.log('PASS 768 pose/gear renders, stable foot anchors and scales');
const { chromium }=requireV71('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('request',r=>{if(!/^(data:|file:)/.test(r.url()))errors.push('External resource')});
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});
  await p.goto(pathToFileURL(out+'V98.html').href);
  await p.waitForFunction(()=>!!window.review,null,{timeout:20000});
  const state=()=>p.evaluate(()=>window.review.state);
  const set=o=>p.evaluate(o=>{Object.assign(window.review.state,{playing:false},o);return window.review.update()},o);
  assert.equal((await state()).bits,15);
  await p.click('[data-mode="walk"]');await p.waitForTimeout(210);await p.click('#play');
  const t=(await state()).ms;assert(t>0);
  await p.click('#reset');
  for(const n of [1,2,4,8,16]){
    await p.click('[data-bit="'+n+'"]');assert.equal((await state()).bits,n);
    await p.click('[data-bit="'+n+'"]');assert.equal((await state()).bits,0);
  }
  assert.equal((await state()).ms,t);
  await p.click('#full');assert.equal((await state()).bits,15);
  await p.keyboard.press('5');assert.equal((await state()).bits,31);
  await p.click('#mirror');await p.click('#compare');
  assert.equal((await state()).dir,-1);assert.equal((await state()).compare,false);
  await p.click('[data-mode="combo"]');await p.selectOption('#rate','0.25');
  await p.locator('#seek').fill('345');assert.equal((await state()).ms,345);
  await p.keyboard.press('ArrowRight');assert((await state()).ms>345);
  await p.click('#back');assert.equal((await set({})).i,10);
  await p.selectOption('#rate','1');
  await p.click('#compare');await p.click('#mirror');
  await p.evaluate(()=>document.activeElement.blur());
  for(const [width,height,mode,ms,name] of [[1920,1080,'idle',780,'V98-compare'],[1366,768,'walk',318,'V98-walk'],[1366,768,'combo',575,'V98-combo'],[390,844,'sweep',498,'V98-mobile'],[320,620,'idle',0,null]]){
    await p.setViewportSize({width,height});await set({mode,ms,bits:15});
    const d=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
    console.log(width,height,mode,d);
    if(name)await p.screenshot({path:out+name+'.png',fullPage:true});
    if(d[0]>width+1||width>=1366&&d[1]>height+1)errors.push({width,height,d});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS offline review, 24 poses, independent gear, synchronized timeline and controls');
}finally{await browser.close()}
