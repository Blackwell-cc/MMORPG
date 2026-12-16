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
  await page.locator('.name').first().waitFor();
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
    check(all('#terrain image').length===(aligned?2:1) && get('#woodland').getAttribute('href')==='forest.png' && !get('#terrain [clip-path]'),'continuous terrain');
    check(get('.perimeter').getAttribute('d').endsWith('Z'),'perimeter');
    check(all('.gate').every(g=>getComputedStyle(g).display==='none'&&!g.querySelector('text')),'default badges');
    check(!/[0-9]/.test(document.querySelector('main').innerText),'visible route numbers');
    check(document.querySelector('#pairs').hidden,'route list in overview');
    check(get('#locked-status').getAttribute('clip-path')==='url(#locked)','lock mask');
    const toggle=document.getElementById('art').getBoundingClientRect();
    const title=document.querySelector('.brand').getBoundingClientRect();
    check(toggle.top>=title.bottom || toggle.left>title.right,'title collision');
    const point=(x,y)=>new DOMPoint(x,y).matrixTransform(root.getScreenCTM().inverse());
    const rect=e=>e.getBoundingClientRect(),els=all('.name,#player'),key=e=>e.dataset.key||'pin';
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
  const plan=await page.evaluate(()=>gatePlan);
  assert.equal(plan.names.n,'ป่าโพรงไม้');
  assert.deepEqual(plan.links.filter(([,a,b])=>a==='n'||b==='n').map(l=>l.slice(0,4)),[[16,'n','ne','โพรงไม้'],[15,'n','nw','ช่องหินมอส']]);
  assert.doesNotMatch(JSON.stringify(plan),/หิมะ|หอดูดาว/);
  const widths=[320,390,768,1024,1280,1440,1800,2560];
  for(const width of widths){
    await page.setViewportSize({width,height:width<600?850:1080});
    for(const [layout,zoom] of [['new','world'],['new','close'],['old','close'],['old','world']]){
      await page.evaluate(([a,b])=>{document.getElementById(a).click();document.getElementById(b).click()},[layout,zoom]);
      const result=await page.evaluate(inspect);
      assert.deepEqual(result,[],[width,layout,zoom,result].join(' '));
    }
    await click('#new');await click('#close');
    await click('#routes');
    assert.equal(await page.locator('.gate:visible').count(),12);
    assert.doesNotMatch(await page.locator('#pairs').innerText(),/[0-9]/);
    await click('#pairs [data-key="9"]');
    assert.equal(await page.locator('.name:not(.faint)').count(),2);
    await click('#routes');
    await click('#art');
    assert.equal(await page.locator('.gate:visible').count(),0);
    assert.ok(await page.locator('#woodland').isVisible());
    await click('#art');
    assert.equal(await page.locator('.gate:visible').count(),0);
    console.log('Layout OK',width);
  }
  await page.setViewportSize({width:1800,height:1380});
  for(const mode of ['#new','#old']){
    await click(mode);
    const {links,matrix,names}=await page.evaluate(()=>gatePlan);
    for(const [id,a,b,type] of links){
      await click('#routes');
      await click('.gate[data-key="'+id+'"]');
      const status=await page.locator('#status').innerText();
      assert.ok([names[a],names[b],type].every(s=>status.includes(s)));
      assert.doesNotMatch(status,/[0-9]/);
      assert.deepEqual((await page.locator('.name:not(.faint)').evaluateAll(els=>els.map(e=>e.dataset.key))).sort(),[a,b].sort());
      await page.keyboard.press('Escape');
    }
    for(const k of matrix.flat()){
      const name=page.locator('.name[data-key="'+k+'"]');
      await name.focus();await page.keyboard.press('Enter');
      assert.equal(await page.locator('.gate:visible').count(),links.filter(([,a,b])=>k===a||k===b).length);
      await page.keyboard.press('Escape');
    }
  }
  // Sample the rendered colours away from labels, borders and icons.
  // Compare the same screen pixels in clean and map mode, without writing any asset.
  await page.setViewportSize({width:1672,height:1300});
  await click('#new');await click('#world');
  const header=await page.addStyleTag({content:'header{display:none!important}'});
  await page.mouse.move(0,0);
  const atlasPng=()=>page.locator('#atlas').screenshot();
  const ui=await atlasPng();
  await page.evaluate(()=>document.querySelector('#art').click());
  const clean=await atlasPng();
  assert.deepEqual([clean.readUInt32BE(16),clean.readUInt32BE(20)],[1672,941]);
  await page.evaluate(()=>document.querySelector('#art').click());
  const result=await page.evaluate(async ([original,overlay])=>{
    const pixels=async data=>{
      const bitmap=new Image();
      bitmap.src='data:image/png;base64,'+data;
      await bitmap.decode();
      const cv=document.createElement('canvas');
      cv.width=bitmap.width;cv.height=bitmap.height;
      const context=cv.getContext('2d');
      context.drawImage(bitmap,0,0);
      return context.getImageData(0,0,cv.width,cv.height).data;
    };
    const a=await pixels(original),b=await pixels(overlay);
    const contrast=(data,i)=>Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2]);
    const regions={ne:[825,303],c:[815,443],n:[635,324],nw:[589,443],e:[1024,332],
      se:[1040,430],s:[1032,554],w:[598,548],sw:[800,570],outside:[1500,73]};
    return Object.fromEntries(Object.entries(regions).map(([key,[x,y]])=>{
      let before=0,after=0,changed=0;
      for(let row=y-10;row<y+10;row++)for(let col=x-10;col<x+10;col++){
        const i=4*(row*1672+col);
        before+=contrast(a,i);after+=contrast(b,i);
        if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changed++;
      }
      return [key,{ratio:+(after/before).toFixed(3),changed}];
    }));
  },[clean.toString('base64'),ui.toString('base64')]);
  console.log('Rendered channel spread, map / clean:',result);
  for(const [key,r] of Object.entries(result)){
    if(['c','ne'].includes(key))assert.equal(r.changed,0,key);
    else if(key==='outside')assert.ok(r.changed>0,key);
    else assert.ok(r.ratio>0 && r.ratio<.35,key);
  }
  await header.evaluate(el=>el.remove());
  if(process.argv.includes('--compare')){
    const {execFileSync}=await import('node:child_process');
    const before=await browser.newPage();
    const repo=fileURLToPath(new URL('../../',import.meta.url));
    const base='2ced20ea65d1f7ec4704b432a25f215eb8878436';
    const files=['index.html','style.css','atlas.js','geometry.js','plan.js'];
    const oldDir='previews/world-gates-patch1/';
    const used=new Set();
    await before.route('**/*',async route=>{
      const url=new URL(route.request().url()),name=url.pathname.split('/').at(-1);
      if(url.protocol!=='file:'||!files.includes(name))return route.continue();
      const path=(name==='plan.js'?'previews/youngleaf-gate-plan/':oldDir)+name;
      const body=execFileSync('git',['show',base+':'+path],{cwd:repo});
      used.add(name);
      await route.fulfill({contentType:({'index.html':'text/html','style.css':'text/css'})[name]||'text/javascript',body});
    });
    await before.goto(new URL('index.html',import.meta.url).href);
    await before.locator('.gate').first().waitFor({timeout:5000});
    assert.equal(used.size,files.length);
    assert.equal(await before.locator('.gate text').count(),12);
    const snapshot=()=>({
      view:document.querySelector('#atlas').getAttribute('viewBox'),
      dashes:[...document.querySelectorAll('#scene path[stroke-dasharray]')].map(e=>[e.getAttribute("d"),e.getAttribute("stroke-dasharray")]),
      labels:[...document.querySelectorAll('.name')].map(e=>[e.dataset.key,e.getAttribute('transform')]),
      gates:[...document.querySelectorAll('.gate')].map(e=>[e.dataset.key,e.getAttribute('transform')]),
      player:document.querySelector('#player').getAttribute('transform')
    });
    for(const zoom of ['world','close']){
      for(const p of [page,before])await p.evaluate(id=>{document.querySelector('#new').click();document.getElementById(id).click()},zoom);
      const original=await before.evaluate(snapshot);
      assert.equal(original.dashes.length,4);assert.equal(original.gates.length,12);
      assert.deepEqual(await page.evaluate(snapshot),original);
    }
    // Verify the actual assets and feather mask instead of compressed screenshot bytes.
    // Browser rasterization of the blurred apron can vary by 1–2 channel levels.
    execFileSync('git',['diff','--exit-code',base,'--','art/final/world-atlas-v1/terrain.png',
      'art/final/world-atlas-seams/terrain.png',oldDir+'clean.png'],{cwd:repo});
    const source=()=>['#land','#terrain use','#terrain image:not(#woodland)','#rim-fade','#rim-mask'].map(k=>document.querySelector(k).outerHTML);
    assert.deepEqual(await page.evaluate(source),await before.evaluate(source),'unmarked terrain layers');
    assert.notEqual(await page.evaluate(()=>worldGateAtlas.frame),await before.evaluate(()=>worldGateAtlas.frame));
    await before.close();
    console.log('Exact match to G9.19 for both map scales: all 12 markers, internal and external dashed paths, labels and avatar.');
  }
  if(process.argv.includes('--export')){
    const {writeFileSync}=await import('node:fs');
    writeFileSync(new URL('clean-forest.png',import.meta.url),clean);
    await page.setViewportSize({width:1800,height:1380});
    for(const [layout,zoom,file] of [['new','world','world'],['new','close','patch'],['old','close','original']]){
      await click('#'+layout);await click('#'+zoom);
      await page.mouse.move(0,0);
      await page.locator('main').screenshot({path:fileURLToPath(new URL(file+'.png',import.meta.url))});
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Passed 32 layouts, all paired gate and region selections, keyboard and local resources.');
} finally {await browser.close()}
