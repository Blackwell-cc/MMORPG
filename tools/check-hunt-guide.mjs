import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const out=resolve(process.argv[2]||"packages/client/dist-hunt");
const url=pathToFileURL(join(out,'index.html')).href;
const browser=await chromium.launch(process.env.UPCLASS_BROWSER?{executablePath:process.env.UPCLASS_BROWSER}:{});
try{
const page=await browser.newPage({viewport:{width:1600,height:950},deviceScaleFactor:1});
page.setDefaultTimeout(3500);
const errors=[];
page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack.slice(0,650))});
page.on("requestfailed",r=>errors.push(r.url().slice(0,145)));

await page.goto(url);
await page.waitForTimeout(350);

const image=async name=>{await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});await page.waitForTimeout(160);await page.screenshot({path:join(out,name+".png")})};
await image('camp');
let mobs=0,icons=0,total=0;
const expected={ne:["1–12",36],n:["10–17",42],nw:["16–22",41],w:["21–27",36],sw:["26–32",36]};
const pick=key=>page.locator('.ua-picks [data-key="'+key+'"]').click();
for(const [key,[range,n]] of Object.entries(expected)){
  await pick(key);
  await image(key);
  const card=page.locator(".ua-field");
  assert.ok((await card.locator('.ua-range').innerText()).includes(range));
  assert.equal(await card.locator('#roster button').count(),6);
  for(let i=0;i<6;i++){
    const mob=card.locator('#roster button').nth(i);
    await mob.click();
    const name=await mob.locator("b").innerText();
    assert.ok((await card.locator("#from").innerText()).includes(name));mobs++;
    const drops=card.locator("#loot button");
    for(let j=0;j<await drops.count();j++){
      const item=drops.nth(j);
      await item.evaluate(e=>e.click());
      assert.equal(await item.locator("img").count(),1);
      assert.equal(await card.locator("#detail strong").innerText(),await item.getAttribute("aria-label"));
      assert.ok(parseFloat(await card.locator(".chance b").innerText())>0);
      icons++;
    }
  }
  await card.locator("#catalog summary").click();
  await page.waitForFunction(n=>document.querySelectorAll(".ua-source").length===n,n);
  const source=card.locator(".ua-source");
  total+=await source.count();
  await card.locator('[data-filter="gear"]').click();
  assert.ok(await source.count()>0);
  await card.locator('[data-filter="rare"]').click();
  assert.ok(await source.count()>0);
  await card.locator('[data-filter="all"]').click();
  const q=await source.first().locator('b').innerText();
  await card.locator("input").fill(q);
  assert.ok(await source.count()>=1&&await source.count()<n);
  await card.locator("input").fill("");
  if(key==="sw"){
    await card.locator('[data-filter="gear"]').click();
    await card.locator('#catalog').evaluate(e=>e.scrollIntoView());
    await image("gear");
  }
}
for(const key of ['e','se','s','c']){
  await page.locator('.ua-zone[data-key="'+key+'"]').press('Enter');
  assert.equal(await page.locator("#roster").count(),0);
  if(key!=='c')assert.match(await page.locator("aside").innerText(),/ยังไม่มีมอนสเตอร์/);
}
await page.locator('.ua-zone[data-key="sw"]').press('Enter');
assert.equal(await page.locator('#roster button').count(),6);
await page.locator('.ua-zone[data-key="ne"]').press('Enter');
await image('meadow');
for(const [width,height] of [[1280,720],[2560,1080],[1080,2340],[390,844],[810,410]]){
  await page.setViewportSize({width,height});
  await pick("w");
  const sizes=await page.locator('aside').evaluate(e=>[e.scrollWidth-e.clientWidth,e.clientHeight,document.querySelector(".ua-window").clientHeight]);
  assert.ok(sizes[0]<=1&&sizes[1]>0&&sizes[2]>0);
  if(width===390||width===1280)await image("atlas-"+width);
}
console.log({mobs,icons,total,errors:errors.slice(0,10)});
assert.equal(errors.length,0);

await page.goto(url);
assert.equal(await page.locator("#roster button").count(),6);
assert.equal(errors.length,0);
}finally{await browser.close()}
