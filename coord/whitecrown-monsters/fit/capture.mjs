import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT_MODULE||'playwright');
const dir=fileURLToPath(new URL('.',import.meta.url));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1500,height:880},deviceScaleFactor:1});
 page.on('pageerror',error=>console.error('PAGE ERROR',error.stack));
 for(const view of ['showcase','party','detail','slots','mix']){
  await page.goto(pathToFileURL(path.join(dir,'review.html')).href+'?view='+view);
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',{},{timeout:25000});
  if(view==='party'){
   const qa=JSON.parse(await page.locator('#checks').textContent());
   fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(qa,null,2)+'\n');
   console.log(JSON.stringify({tested:qa.tested,errors:qa.errors,summary:qa.summary,poseUnchanged:qa.poseUnchanged}));
  }
  await page.screenshot({path:path.join(dir,view+'.png'),fullPage:true});
  console.log('Captured',view);
 }
 await page.setViewportSize({width:390,height:844});await page.goto(pathToFileURL(path.join(dir,'review.html')).href);
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 const before=await page.locator('.cell').first().locator('canvas').nth(1).evaluate(c=>c.toDataURL());
 await page.getByRole('button',{name:'หมวก',exact:true}).click();
 const after=await page.locator('.cell').first().locator('canvas').nth(1).evaluate(c=>c.toDataURL());
 if(before===after)throw Error('Slot button did not change canvas');
 await page.screenshot({path:path.join(dir,'mobile.png'),fullPage:true});console.log('Mobile slot toggle passed');
}finally{await browser.close()}
