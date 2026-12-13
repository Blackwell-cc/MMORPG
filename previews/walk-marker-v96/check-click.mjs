import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { chromium }=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('playwright');
const file = new URL('../../coord/screens-v96/V96-click.html',import.meta.url);
const source = readFileSync(new URL('../../art/proposals/walk-marker-v96/paint-walk-marker.mjs',import.meta.url),'utf8');
assert.ok(readFileSync(file,'utf8').replaceAll('\r','').includes(source.replaceAll('\r','')));
const browser=await chromium.launch({ channel:'chrome',headless:true });
try {
  const p=await browser.newPage({viewport:{width:1366,height:768},offline:true});
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  await p.clock.install({time:new Date('2026-12-13T09:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-13T09:00:01Z'));
  await p.goto(file.href);
  const tick=ms=>p.clock.runFor(ms);
  const bounds=()=>p.locator('canvas').evaluate(c=>{
    const {width:w,height:h}=c;
    const a=c.getContext('2d').getImageData(0,0,w,h).data;
    let top=h,bottom=0,left=w,right=0,n=0;
    for(let i=3;i<a.length;i+=4) if(a[i]>60) {
      const x=(i>>2)%w,y=Math.floor((i>>2)/w);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
      left=Math.min(left,x);right=Math.max(right,x);n++;
    }
    return {top,bottom,left,right,n};
  });
  await tick(800);
  if (process.env.REVIEW_OUT) await p.screenshot({path:process.env.REVIEW_OUT+'/stage.png'});
  assert.equal((await bounds()).n,0);
  for(const button of ['right','left']) {
    await p.mouse.click(860,470,{button});
    const before=await bounds();
    await tick(112);
    const mid=await bounds();
    await tick(168);
    const after=await bounds();
    assert.ok(before.n&&mid.n&&after.n);
    assert.ok(before.top<mid.top && mid.top<after.top && after.top-before.top>115);
    assert.ok([before,mid,after].every(a=>Math.abs((a.right+a.left)/2-860)<3 && a.bottom>470 && a.bottom<518));
    if (process.env.REVIEW_OUT && button==='right') await p.screenshot({path:process.env.REVIEW_OUT+'/land.png'});
    await tick(450);
    assert.equal((await bounds()).n,0);
  }
  await p.mouse.click(340,450,{button:'right'});
  await tick(65);
  await p.mouse.click(715,415,{button:'right'});
  assert.ok((await bounds()).left>615);
  for(const style of ['leaf','azure','gold']) {
    await p.locator('[data-style="'+style+'"]').click({force:true});
    await tick(285);
    assert.ok((await bounds()).n);
  }
  await p.locator('#slow').click({force:true});
  await tick(800);
  assert.ok((await bounds()).n);
  await tick(600);
  assert.equal((await bounds()).n,0);
  await p.locator('#again').click({force:true});
  assert.ok((await bounds()).n);
  assert.deepEqual(errors,[]);
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
  await mobile.goto(file.href);
  await mobile.touchscreen.tap(189,476);
  assert.ok(await mobile.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(154,435,70,72).data.some(n=>n>0)));
  assert.ok(await mobile.locator('nav').evaluate(n=>n.getBoundingClientRect().width<=innerWidth));
  console.log('OK: offline file, left and right click, tap, vertical travel, endpoint, replacement, fade, alternative styles, half speed, replay.');
} finally {
  await browser.close();
}
