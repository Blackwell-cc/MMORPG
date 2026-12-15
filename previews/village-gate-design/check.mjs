import {createRequire} from "node:module";
import {resolve} from "node:path";
import assert from "node:assert/strict";

const base = process.env.PLAYWRIGHT_DIR;
const require = createRequire(base ? resolve(base, "package.json") : new URL("../npc-motion-v71/package.json",import.meta.url));
const {chromium} = require("playwright");
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, headless:true});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("requestfailed",req=>errors.push(req.url()));
  await page.goto(new URL("index.html",import.meta.url).href);
  await page.evaluate(()=>document.fonts.ready);
  const pairs = [
    ["ประตูไม้เหนือเมือง","ทุ่งใบอ่อน","ประตูไม้ฝั่งทุ่ง","ใต้"],
    ["ซุ้มรากไม้ท้ายตลาด","ป่ารากอำพัน","ซุ้มรากไม้ชายป่า","ตะวันตก"],
    ["ด่านข้างคอกม้า","ค่ายกระโจม","ด่านหน้าค่าย","เหนือ"],
    ["เชิงบันไดนอกกำแพง","บันไดป่า","ชานหินกลางป่า","ตะวันออก"],
  ];
  const loc=s=>page.locator(s);
  const positions=await loc('.choices .picture').evaluateAll(a=>a.map(el=>el.style.backgroundPosition));
  assert.deepEqual(positions,['0% 0%','100% 0%','0% 100%','100% 100%']);
  const checkDialog = async i=>{
    const [from,name,to,side]=pairs[i];
    assert(await loc('dialog').isVisible());
    assert.equal(await loc("#destination").textContent(),from+"  →  "+name);
    assert.equal(await loc("#landing").textContent(),to+"  ·  ขอบ"+side+"ของ"+name);
    assert.equal(await loc("dialog .picture").evaluate(el=>el.style.backgroundPosition),positions[i]);
    assert.equal(await loc(".choices .picture").first().evaluate(el=>el.style.backgroundPosition),positions[0]);
    assert(await loc("dialog").evaluate(e=>e.clientWidth>=e.scrollWidth));
  };
  let checked=0;
  for(const [width,height] of [[1920,1080],[1366,768],[1024,768],[768,1024],[681,800],[600,740],[390,844],[320,568]]){
    await page.setViewportSize({width,height});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)+" overflow");
    assert(await page.evaluate(()=>Array.from(document.images).every(e=>e.naturalWidth>0)));
    const entry = width>680?".label":".choices button";
    for(let i=0;i<4;i++){
      const el=loc(entry).nth(i);await el.hover();
      assert(await loc(".scene svg").isVisible());
      const endpoint = await loc("#track").evaluate(e=>{
        const p = e.getPointAtLength(e.getTotalLength());
        return [Math.round(p.x),Math.round(p.y)];
      });
      assert.deepEqual(endpoint,[[1316,111],[1555,461],[836,794],[106,474]][i]);
      await el.click();await checkDialog(i);
      await page.keyboard.press("ArrowRight");await checkDialog((i+1)%4);
      await loc('#previous').click();await checkDialog(i);
      await page.keyboard.press("Escape");assert(!await loc("dialog").isVisible());
      await loc(".hit").nth(i).click();await checkDialog(i);await loc('#back').click();
      checked++;
    }
    if(width>680){await loc('#labels').click();assert(!await loc('.label').first().isVisible());await loc('#labels').click()}
    console.log('ok',width,height);
  }
  console.log("checked",checked);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
