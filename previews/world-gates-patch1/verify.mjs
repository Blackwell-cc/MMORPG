// Optional offline checks. Reuse the team's Playwright installation. Pass --export to refresh PNGs.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(process.env.PLAYWRIGHT_HOME
  ? resolve(process.env.PLAYWRIGHT_HOME,'package.json') : new URL('../npc-motion-v71/package.json',import.meta.url));
const {chromium}=require('playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})});
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  page.setDefaultTimeout(5000);
  await page.goto(new URL('index.html',import.meta.url).href);
  await page.locator('.gate').first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const click=sel=>page.locator(sel).click();
  function inspect(){
    const root=document.querySelector('#atlas');
    const errors=[];
    const check=(ok,label)=>{if(!ok)errors.push(label)};
    const get=sel=>root.querySelector(sel),all=sel=>[...root.querySelectorAll(sel)];
    const aligned=document.querySelector('#new').getAttribute('aria-pressed')==='true';
    const world=root.classList.contains('overview');
    check(document.documentElement.scrollWidth<=innerWidth+1,'overflow');
    check(!world || root.clientWidth<=innerWidth+1,'cropped world');
    check(all('.zone').length===9 && all('.name').length===9,'zones');
    check(all('.outer-lock').length===28 && all('.name use').length===7,'locks');
    check(all('.gate').length===12,'gates');
    const point=(x,y)=>new DOMPoint(x,y).matrixTransform(root.getScreenCTM().inverse());
    const rect=e=>e.getBoundingClientRect(),els=all('.gate,.name,#player'),key=e=>e.dataset.key||'pin';
    for(const [i,el] of els.entries()){
      const box=rect(el);
      for(const other of els.slice(i+1)){
        const b=rect(other);
        const dx=Math.max(box.left-b.right,b.left-box.right),dy=Math.max(box.top-b.bottom,b.top-box.bottom);
        check(Math.max(dx,dy)>=-.01,'overlap '+key(el)+' '+key(other));
      }
      if(el.matches('.name')){
        const area=get('.zone[data-key="'+key(el)+'"]');
        for(const x of [box.left+.3,box.right-.3])for(const y of [box.top+.3,box.bottom-.3])
          check(area.isPointInFill(point(x,y)),'tag outside '+key(el));
      }
    }
    const ids=gatePlan.matrix.flat();
    for(const [i,a,b] of gatePlan.links){
      const button=get('.gate[data-key="'+i+'"]');
      const x=Number(button.dataset.x),y=Number(button.dataset.y);
      const across=ids.indexOf(b)===ids.indexOf(a)+1;
      const path=get('[data-edge="'+i+'"]');
      const edge=path.getPointAtLength(path.getTotalLength()*worldGateAtlas[aligned?'proposed':'original'].gates[i][1]);
      check(Math.hypot(edge.x-x,edge.y-y)<.001,'not on edge '+i);
      for(const [k,sign] of [[a,-1],[b,1]]){
        const area=get('.zone[data-key="'+k+'"]');
        if(aligned){
          for(const d of [2,12,22]){
            const p=new DOMPoint(x+(across?d*sign:0),y+(across?0:d*sign));
            check(area.isPointInFill(p),'wrong side '+k+' '+i);
          }
        }else{
          check([0,1,2,3].some(n=>area.isPointInFill(new DOMPoint(x+3*Math.cos(n*Math.PI/2),y+3*Math.sin(n*Math.PI/2)))),'wrong zone '+k+' '+i);
        }
      }
    }
    return errors;
  }
  const widths=[320,390,768,1024,1280,1440,1800,2560];
  for(const width of widths){
    await page.setViewportSize({width,height:width<600?850:1080});
    for(const [layout,zoom] of [['new','world'],['new','close'],['old','close'],['old','world']]){
      await page.evaluate(([a,b])=>{document.getElementById(a).click();document.getElementById(b).click()},[layout,zoom]);
      const result=await page.evaluate(inspect);
      assert.deepEqual(result,[],[width,layout,zoom,result].join(' '));
    }
    await click('#new');await click('#close');
    await click('#pairs [data-key="9"]');
    assert.equal(await page.locator('.name:not(.faint)').count(),2);
    await click('#reset');
    console.log('Layout OK',width);
  }
  await page.setViewportSize({width:1800,height:1380});
  for(const mode of ['#new','#old']){
    await click(mode);
    const {links,matrix,names}=await page.evaluate(()=>gatePlan);
    for(const [id,a,b,type] of links){
      await click('.gate[data-key="'+id+'"]');
      const status=await page.locator('#status').innerText();
      assert.ok([names[a],names[b],type].every(s=>status.includes(s)));
      assert.deepEqual((await page.locator('.name:not(.faint)').evaluateAll(els=>els.map(e=>e.dataset.key))).sort(),[a,b].sort());
      await page.keyboard.press('Escape');
    }
    for(const k of matrix.flat()){
      const name=page.locator('.name[data-key="'+k+'"]');
      await name.focus();await page.keyboard.press('Enter');
      assert.equal(await page.locator('.gate:not(.faint)').count(),links.filter(([,a,b])=>k===a||k===b).length);
      await page.keyboard.press('Escape');
    }
  }
  if(process.argv.includes('--export')){
    for(const [layout,zoom,file] of [['new','world','world'],['new','close','patch'],['old','close','original']]){
      await click('#'+layout);await click('#'+zoom);
      await page.mouse.move(0,0);
      await page.locator('main').screenshot({path:fileURLToPath(new URL(file+'.png',import.meta.url))});
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Passed 32 layouts, all paired gate and region selections, keyboard and local resources.');
} finally {await browser.close()}
