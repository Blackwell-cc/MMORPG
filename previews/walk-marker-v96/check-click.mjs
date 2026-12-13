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
  await p.clock.install({time:new Date('2026-12-14T09:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-14T09:00:01Z'));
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
  const alpha=(x,y)=>p.locator('canvas').evaluate((c,[x,y])=>c.getContext('2d').getImageData(x,y,1,1).data[3],[x,y]);
  const capture=async name=>{
    if(process.env.REVIEW_OUT) await p.screenshot({path:process.env.REVIEW_OUT+'/'+name+'.png'});
  };
  await tick(250);
  await capture('stage');
  assert.ok((await bounds()).n);
  await tick(1460);
  const multi=await bounds();
  assert.ok(multi.n && multi.left<555 && multi.bottom>480);
  await capture('sequence');
  await tick(1360);
  assert.equal((await bounds()).n,0);
  for(const button of ['right','left']) {
    await p.mouse.click(860,470,{button});
    await tick(48);
    assert.ok(await alpha(860,470)<60);
    assert.ok((await bounds()).n>0);
    await tick(80);
    if (button==='right') await capture('jump');
    await tick(80);
    assert.ok(await alpha(860,470)>170);
    const impact=await bounds();
    await tick(96);
    const ring=await bounds();
    assert.ok(ring.right-ring.left>impact.right-impact.left);
    assert.ok(Math.abs((ring.right+ring.left)/2-860)<2);
    assert.ok(Math.abs((ring.bottom+ring.top)/2-470)<2);
    if (button==='right') await capture('land');
    await tick(144);
    assert.equal((await bounds()).n,0);
  }
  // A new click can interrupt autoplay. Prior manual pulses can finish.
  await p.locator('#demo').click({force:true});
  await tick(230);
  await p.mouse.click(340,450,{button:'right'});
  await tick(240);
  assert.ok((await bounds()).right<500);
  await p.mouse.click(825,415,{button:'right'});
  await tick(110);
  const pair=await bounds();
  assert.ok(pair.left<340 && pair.right>825);
  await tick(110);
  assert.ok((await bounds()).left>680);
  await tick(540);
  assert.equal((await bounds()).n,0);
  await p.locator('[data-speed="0.25"]').click({force:true});
  await tick(800);
  assert.ok(await alpha(825,415)>170);
  await tick(930);
  assert.equal((await bounds()).n,0);
  await p.locator('#again').click({force:true});
  await tick(810);
  assert.ok(await alpha(825,415)>170);
  await p.locator('#demo').click({force:true});
  assert.equal(await p.locator('[data-speed="1"]').getAttribute('aria-pressed'),'true');
  await tick(250);
  assert.ok((await bounds()).n>0);
  assert.deepEqual(errors,[]);
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
  await mobile.emulateMedia({reducedMotion:'reduce'});
  await mobile.clock.install({time:new Date('2026-12-14T10:00:00Z')});
  await mobile.clock.pauseAt(new Date('2026-12-14T10:00:01Z'));
  await mobile.goto(file.href);
  await mobile.clock.runFor(300);
  assert.equal(await mobile.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)),false);
  await mobile.touchscreen.tap(189,476);
  await mobile.clock.runFor(210);
  if(process.env.REVIEW_OUT) await mobile.screenshot({path:process.env.REVIEW_OUT+'/touch.png'});
  assert.ok(await mobile.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(154,435,70,72).data.some(n=>n>0)));
  assert.ok(await mobile.locator('nav').evaluate(n=>n.getBoundingClientRect().width<=innerWidth));
  console.log('OK: offline file, left and right click, tap, convergence, centred ring, fading overlaps, interruption, quarter speed, replay, reduced motion.');
} finally {
  await browser.close();
}
