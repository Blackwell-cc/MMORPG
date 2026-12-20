const {createRequire}=require('node:module'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const req=createRequire('D:/upclass-wt/novice-starter-outfit/previews/npc-motion-v71/package.json');
const {chromium}=req('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const out=path.join(__dirname,'screens');fs.mkdirSync(out,{recursive:true});
 try{
  await page.goto('http://127.0.0.1:5386/');await page.evaluate(()=>document.fonts.ready);await page.locator('#class-panel img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
  await page.screenshot({path:out+'/choose.png',fullPage:true});
  for(const job of ['warrior','mage','archer']){await page.locator('[data-job='+job+']').click();assert.equal(await page.locator('[data-job='+job+']').getAttribute('aria-selected'),'true');assert.equal(await page.locator('.skill-sample').count(),3);assert.equal(await page.locator('.career-node').count(),2);assert.match(await page.locator('.career-heading').textContent(),/เสนอ/);await page.locator('#class-panel img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));await page.screenshot({path:out+'/'+job+'.png',fullPage:true});await page.locator('#actions .primary').click();await page.locator('dialog[open]').waitFor();assert.equal(await page.locator('#confirm-job').textContent(),job[0].toUpperCase()+job.slice(1));if(job==='mage')await page.screenshot({path:out+'/confirm.png',fullPage:true});await page.getByRole('button',{name:'กลับไปเลือก',exact:true}).click()}
  await page.locator('[data-job=warrior]').click();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('[data-job=mage]').getAttribute('aria-selected'),'true');await page.keyboard.press('End');assert.equal(await page.locator('[data-job=archer]').getAttribute('aria-selected'),'true');await page.keyboard.press('Home');assert.equal(await page.locator('[data-job=warrior]').getAttribute('aria-selected'),'true');
  await page.locator('[data-job=mage]').click();await page.locator('#actions .primary').click();await page.locator('#confirm-button').click();assert.match(await page.locator('.success h2').textContent(),/Mage/);await page.screenshot({path:out+'/result.png',fullPage:true});
  await page.locator('[data-view=quest]').click();await page.screenshot({path:out+'/quest.png',fullPage:true});
  await page.locator('#actions .primary').click();await page.screenshot({path:out+'/hunt.png',fullPage:true});
  await page.getByRole('button',{name:'ดูแนวทางอาชีพ',exact:true}).click();assert.equal(await page.locator('#actions .primary').isDisabled(),true);
  await page.locator('[data-view=choose]').click();
  for(const width of [1280,2560,390,320]){await page.setViewportSize({width,height:width>720?900:844});for(const job of ['warrior','mage','archer']){await page.locator('[data-job='+job+']').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow '+width+' '+job)}if(width===390){await page.locator('[data-job=warrior]').click();await page.screenshot({path:out+'/mobile.png',fullPage:true})}}
  assert.deepEqual(errors,[]);
  console.log('PASS 320/390/1280/1440/2560, three tabs and career paths, keyboard navigation, summary/cancel/confirm, quest gate, assets/font, no page errors');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
