import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {plan,homes} from './bands.mjs';
import {elementLabel} from './elements.mjs';
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome'});
const dir=new URL('dist/',import.meta.url);
mkdirSync(dir,{recursive:true});
try{
  const p=await browser.newPage();
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto('http://127.0.0.1:'+(process.env.HUNT_PORT||5246)+'/');
  await p.waitForFunction(()=>window.__walkReview?.ready);
  await p.waitForTimeout(800);
  await p.keyboard.press('m');
  const pins=p.locator('.element-mark');
  await pins.last().waitFor({state:'visible',timeout:4000});
  const expected=[...homes.values()].map(({r})=>'Lv.'+r.design.level+' '+r.name+' · '+elementLabel(r.design.element)).sort();
  assert.equal(await pins.count(),plan.sites.length);
  assert.deepEqual(await pins.evaluateAll(list=>list.map(b=>b.getAttribute('aria-label')).sort()),expected);
  assert.equal(await p.locator('.element-list span').count(),5);
  for(const [width,height] of [[1280,720],[2560,1080],[1080,2340],[1366,768]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(500);
    const stats=await pins.evaluateAll(list=>list.map(b=>{
      const {x,y,width,height}=b.getBoundingClientRect();
      return b.firstChild.naturalWidth>0 && x>=0 && y>=0 && x+width<=innerWidth && y+height<=innerHeight;
    }));
    assert(stats.every(Boolean),'map markers outside viewport '+width);
    const focus=p.locator('.element-mark[aria-label*="Lv.7 ด้วง"]').last();
    await focus.focus();
    await p.screenshot({path:fileURLToPath(new URL('elements-'+width+'.jpg',dir)),quality:94});
  }
  await p.keyboard.press('Escape');
  assert(!await pins.first().isVisible());
  await p.goto(new URL('../../data/Monster/meadow-levels/index.html',import.meta.url).href);
  const marks=p.locator('.pin');
  assert.equal(await marks.count(),plan.sites.length);
  for(const mark of await marks.all()){
    await mark.click({timeout:1500});
    const name=await p.locator('#name').innerText();
    const title=await mark.getAttribute('title');
    assert(title.includes(name));
    assert.equal(await mark.locator('img').getAttribute('src'),await p.locator('#name img').getAttribute('src'));
  }
  assert.deepEqual(errors,[]);
  console.log('32 map badges, 5 elements, 4 viewport sizes, offline selections passed');
}finally{await browser.close()}
