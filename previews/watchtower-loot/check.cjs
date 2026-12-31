const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
 for(const width of [1320,390]){
 const page=await b.newPage({viewport:{width,height:940}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href);
 const test=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('article img')].every(i=>i.complete&&i.naturalWidth===256)));
 assert.equal(await page.locator('article').count(),16);await test();
 if(width===1320)await page.screenshot({path:path.join(__dirname,'review.jpg'),quality:94,fullPage:true});
 await page.locator('#grades button').nth(2).click();
 for(let j=1;j<=5;j++){
 await page.locator('#jobs button').nth(j).click();
 await page.waitForFunction(()=>[...document.querySelectorAll('article img')].every(i=>i.complete));
 assert.equal(await page.locator('#hands article').count(),2);await test();
 assert.equal(await page.locator('.opt').count(),6);
 assert(await page.locator('.opt').evaluateAll(nodes=>nodes.every(n=>n.textContent.split(' · ').length===2)));
 }
 await page.locator('#hands button').first().click();
 assert((await page.locator('dialog p').textContent()).includes('0.675%'));
 await page.locator('dialog button').click();
 await page.locator('#rounds').selectOption('100');
 assert((await page.locator('#odds').textContent()).includes('4.8782%'));
 assert.deepEqual(errors,[]); console.log(width,'passed');await page.close();
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
