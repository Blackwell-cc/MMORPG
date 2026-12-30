const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url'), assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage();
const errors=[];p.on('pageerror',e=>errors.push(e.message));
for(const width of [1300,390]){
 await p.setViewportSize({width,height:900});
 await p.goto(pathToFileURL(__dirname+'/index.html').href);
 for(const n of [0,1,2,2,0]){
  await p.click(n===2&&await p.locator('#grade2').getAttribute('aria-pressed')==='true'?'#reroll':'#grade'+n);
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
  assert.equal(await p.locator('.card').count(),13);
  for(const hand of ['หลัก','รอง']){
   const card=p.locator('#arms .card').filter({hasText:'มีดเงาเที่ยง (มือ'+hand+')'});
   assert.equal(await card.locator('.title span').textContent(),'2.5%');
   assert.equal(await card.locator('.affix').count(),n?1:0);
   assert.match(await card.locator('.line').textContent(),/แลก 5 เศษ/);
  }
  assert.equal(await p.locator('.affix').count(),n?9:0);
  assert.equal(await p.locator('.affix').evaluateAll(es=>es.every(e=>new Set(e.textContent.split('　').slice(1).map(v=>v.split(' +')[0])).size===e.textContent.split('　').length-1)),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.equal(await p.locator('.pic i').evaluateAll(es=>es.every(i=>i.innerText.length===Number(document.querySelector('[aria-pressed=true]').id.slice(-1))+1)),true);
  assert.equal(await p.locator('.title').evaluateAll(es=>es.every(e=>e.offsetHeight>0)),true);
 }
 for(const n of [1,34,100,10]){
  await p.click('#count button[value="'+n+'"]');
  const one=1-.975**n;
  for(const [i,v] of [1-.985**n,1-.975**(2*n),one**2].entries())
   assert.equal(await p.locator('#odds strong').nth(i+3).textContent(),Number((100*v).toFixed(4))+'%');
  assert.equal(await p.locator('#odds strong').nth(0).textContent(),Number((100*(1-.95**n)).toFixed(3))+'%');
 }
 if(width===1300)await p.screenshot({path:__dirname+'/review.jpg',fullPage:true,quality:95});
 console.log('PASS',width);
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
