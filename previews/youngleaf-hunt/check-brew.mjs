// Isolated Chrome test. Seed only this process, using the server pickup path.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {Meadow} from './room.mjs';
import {recipes} from './loot.mjs';
import {mkdirSync} from 'node:fs';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
mkdirSync(new URL('dist/',import.meta.url),{recursive:true});
const original=Meadow.prototype.sendCatalog;
Meadow.prototype.sendCatalog=function(){
  for(const recipe of recipes)for(const {key,qty} of recipe.ingredients){
    const id='sample-'+(++this.seq);
    this.drops.set(id,{id,itemTypeId:key,qty,x:this.player.x,y:this.player.y});
    this.pickup({dropId:id,requestId:id});
  }
  original.call(this);
};
process.env.HUNT_PORT='5245';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  await import('./serve.mjs');
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto('http://127.0.0.1:5245/');
  await page.waitForFunction(()=>window.__walkReview?.ready);
  await page.keyboard.press('l');
  const panel=page.locator('#meadow-ledger');
  await panel.getByRole('button',{name:'ปรุงยา',exact:true}).click();
  const rows=panel.locator('.mix tbody tr');
  assert.match(await rows.first().innerText(),/HP \+40/);
  assert.match(await panel.locator('footer + small').innerText(),/กลีบชบาแดง/);
  for(const [i,r] of recipes.entries()){
    await rows.nth(i).locator('button').click({timeout:2500});
    await panel.getByText('ปรุงสำเร็จ · '+r.name+' × 1',{exact:true}).waitFor({timeout:2500});
    assert.match(await rows.nth(i).innerText(),/ปรุงไว้ 1/);
    if(i===0)await page.screenshot({path:fileURLToPath(new URL('dist/brew.jpg',import.meta.url)),quality:94});
  }
  assert.equal(await panel.locator('.mix button:disabled').count(),3);
  await panel.getByRole('button',{name:'ขายของ',exact:true}).click();
  assert.equal(await panel.locator('tbody tr').count(),3);
  assert.deepEqual(errors,[]);
  console.log('Chrome isolated ingredients: all three potion recipes and sale listings passed');
}finally{await browser.close()}
process.exit(0);
