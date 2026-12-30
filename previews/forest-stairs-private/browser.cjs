const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT?{channel:'chrome'}:{});try{
const p=await b.newPage({viewport:{width:1280,height:800}});
p.setDefaultTimeout(8000);
const errors=[];p.on('pageerror',e=>errors.push(e.stack.slice(0,400)));
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,180))});
const url=process.env.TEST_ROOM;
assert.equal((await fetch(new URL('/',url))).status,404);
await p.goto(url);await p.waitForSelector('#start:visible');
const shot=async name=>p.screenshot({path:require('node:os').tmpdir()+'/queen-'+name+'.jpg',quality:86});
await p.waitForTimeout(450); await shot('lobby');
const other=await b.newPage();await other.goto(url);await other.getByText(/เปิดอยู่แล้ว/).waitFor({timeout:6000});await other.close();
await p.bringToFront();
await p.selectOption('#power','10');await p.click('#start');
await p.waitForFunction(()=>state.t>3600);
await p.keyboard.down('Space');
await p.waitForFunction(()=>state.cast?.i===2);await p.waitForTimeout(430);await shot('play');
await p.keyboard.up('Space');await p.keyboard.down('KeyW');await p.waitForTimeout(160);await p.keyboard.press('Shift');await p.waitForTimeout(290);await p.keyboard.up('KeyW');
await p.waitForFunction(()=>state.p.y<2800&&state.cast?.released);
assert(await p.evaluate(()=>state.p.hp===state.p.max&&state.b.shield<42000));
await p.keyboard.press('q');await p.waitForFunction(()=>state.p.q>state.t);
await p.keyboard.press('Escape');await p.waitForFunction(()=>state.paused);
const t=await p.evaluate(()=>state.t);await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>state.t),t);
await p.selectOption('#phase','3');await p.click('#start');
await p.waitForFunction(()=>state.phase===3&&state.t>2850);
await p.mouse.click(490,470);await p.waitForFunction(()=>state.cast?.i===7);await p.waitForTimeout(1260);
await shot('ult');await p.waitForFunction(()=>state.p.hp<state.p.max);await p.keyboard.press('e');
await p.waitForFunction(()=>state.p.e>state.t);
await p.keyboard.down('Space');await p.waitForFunction(()=>state.breaks>0,null,{timeout:18000});
await shot('break');await p.keyboard.up('Space');
await p.reload();await p.waitForFunction(()=>state?.paused);
console.log('reconnected',await p.evaluate(()=>[state.b.hp,state.p.hp,state.breaks]),errors.slice(0,2));assert.equal(errors.length,0)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})