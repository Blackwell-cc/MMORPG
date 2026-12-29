const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const out=path.resolve(process.argv[2]||__dirname);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:820}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.join(out,'Mage-A.html')).href);
  await page.waitForFunction(()=>window.review&&+document.querySelector('#scrub').value>30);
  // Optional reference build. Compare motion data independently of the new layers.
  if(process.argv[3]){
   const previous=await browser.newPage();
   await previous.goto(pathToFileURL(path.resolve(process.argv[3])).href+'#capture');
   await previous.waitForFunction(()=>!!window.review);
   const sampleCycle=()=>Array.from({length:720},(_,i)=>{
    const {pose,side,phase}=review.sample(i*1000/60,0);
    return [pose,side,phase,review.gem(pose)];
   });
   const before=await previous.evaluate(sampleCycle);
   const after=await page.evaluate(sampleCycle);
   before.forEach((frame,i)=>assert.deepEqual(after[i],frame,'Motion differs at frame '+i));
   await previous.close();
   console.log('Matched all 720 poses, directions, cast phases and staff positions.');
  }
  for (const i of [1,2,3,4,0]){
   const mode=page.locator('#modes button').nth(i);
   await mode.click();
   await page.click('#pause');
   assert.equal(await mode.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#pause').getAttribute('aria-pressed'),'true');
   const at=await page.inputValue('#scrub');
   await page.waitForTimeout(65);
   assert.equal(await page.inputValue('#scrub'),at);
  }
  for(const key of ['slow','compare','turn']){
   await page.click('#'+key);assert.equal(await page.locator('#'+key).getAttribute('aria-pressed'),'true')
  }
  await page.locator('#scrub').fill('8874');
  assert.equal(await page.inputValue('#scrub'),'8874');
  const results=await page.evaluate(()=>{
   const s=review.sample(8540+review.release,0);
   const r=review.gem(s.pose);
   const both=[-1,1].every(d=>[0,2450,4650,6250,8050,8874,9010,10600].every(t=>{
     const a=review.sample(t,0,d);review.paint(t,0,true,d);
     const b=review.sample(t,0,-d);
     return JSON.stringify(a.pose)===JSON.stringify(b.pose)&&a.side===-b.side;
   }));
   return {both,phase:s.phase,release:review.release,tip:[r.x,r.y],dirs:[0,1100,3020].map(t=>review.sample(t,3).side)};
  });
  assert.ok(results.both&&results.tip.every(Number.isFinite)&&Math.abs(results.phase-500)<1e-6);
  assert.deepEqual(results.dirs,[1,-1,1]);
  await page.click('#pause');
  await page.waitForFunction(()=>+document.querySelector('#scrub').value>8900);
  assert.deepEqual(errors,[]);
  console.log('OK',results)
 }finally{await browser.close()}
})();
