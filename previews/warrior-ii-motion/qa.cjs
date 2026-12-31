const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.join(__dirname,"Warrior-II.html")).href;
(async()=>{
const browser=await chromium.launch({channel:"chrome"}),p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(6000);
await p.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(type,opts){return orig.call(this,type,{...opts,willReadFrequently:true})}}); await p.goto(url);await p.locator("#status").getByText(/ยืน|เดิน/).waitFor();
for(const k of ["a","d"]) {
  await p.keyboard.down(k);await p.waitForTimeout(260);assert.equal(await p.locator('#status').textContent(),k==='a'?'เดินซ้าย':'เดินขวา');
  await p.keyboard.up(k);await p.waitForTimeout(40);assert.equal(await p.locator('#status').textContent(),'ยืน')
}
await p.click('[data-play=right]');await p.waitForTimeout(400);await p.click('#pause');
const frame=()=>p.evaluate(()=>Array.from(document.querySelectorAll("canvas"),c=>{const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let sum=0,count=0;for(const pixel of pixels){sum=(Math.imul(127,sum)+pixel)>>>0;count+=pixel}return [sum,count].join('-')}));
await p.waitForTimeout(100);const a=await frame();await p.waitForTimeout(170);assert.deepEqual(a,await frame());
await p.click('#step');await p.waitForTimeout(130);const old=await frame();assert.notDeepEqual(a,old);
for(const k of ['body','legs','main','off']){
  console.log(k);await p.click('[data-swap='+k+']');const f=await frame();
  assert.equal(f[0],old[0]);assert.notEqual(f[1],old[1]);assert.notEqual(f[2],old[2]);
  await p.click('[data-swap='+k+']');assert.deepEqual(old,await frame());
}
for(const k of ['body','legs','main','off'])await p.click('[data-swap='+k+']');
const shot=f=>p.screenshot({path:path.join(__dirname,f+'.png')});
await shot("swapped");await p.click('#reset');assert.deepEqual(old,await frame());
for(const k of ['empty','bones','turn','dark','actual','slow']){await p.click('#'+k);await shot(k);await p.click('#'+k)}
await p.click('#ref');await shot("ref");await p.click('#ref');
for(const [width,height] of [[1366,768],[390,844],[844,390],[320,640]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(150);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await shot('idle-'+width);
}
assert.deepEqual(errors,[]);console.log('PASS idle, move, stop, pause, step, 4 one-slot swaps and reset with pixel identity, 4 screens, no page errors');
await browser.close();
})().catch(e=>{console.error(e.stack.slice(-540));process.exit(1)})
