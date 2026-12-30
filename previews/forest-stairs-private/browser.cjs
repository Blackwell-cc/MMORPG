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
// Verify a planted diagonal foot stays in world space while the other lifts.
const feet=await p.evaluate(()=>{
 const step=x=>stridePose({x,y:200,stride:x,dx:1,dy:0,stepAt:x},x).feet;
 const start=step(1),mid=step(22);
 footprints=undefined;
 return [21+(mid[1].x-start[1].x)*375/1214,mid[0].y*375/1214];
});
assert(Math.abs(feet[0])<.1&&feet[1]<-30);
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

await shot('ult');await p.waitForFunction(()=>state.status==='lost');assert.equal(await p.evaluate(()=>state.p.hp),0);
await p.selectOption('#phase','2');await p.selectOption('#size','5');await p.click('#start');
await p.waitForFunction(()=>state.phase===2&&state.t>2750);await p.keyboard.press('Space');
await p.waitForFunction(()=>state.cast?.id===3);
assert(await p.evaluate(()=>state.cast.marks.length===3&&state.maxHp===448000));
await p.waitForTimeout(550);await shot('party');await p.waitForFunction(()=>state.p.hp<state.p.max);
assert.equal(await p.evaluate(()=>state.p.hp),36);
await p.keyboard.press('e');await p.waitForFunction(()=>state.p.e>state.t);
await p.keyboard.press('Escape');await p.waitForFunction(()=>state.paused);
await p.selectOption('#phase','1');await p.selectOption('#size','1');await p.click('#start');
await p.waitForFunction(()=>state.phase===1&&state.t>3650);
await p.keyboard.press('Space');await p.waitForFunction(()=>state.engaged);await p.keyboard.down('KeyA');await p.keyboard.press('Shift');
await p.waitForFunction(()=>state.b.stride>22);await p.keyboard.up('KeyA');
await shot('walk');await p.waitForFunction(()=>state.b.stride>46);
await p.reload();await p.waitForFunction(()=>state?.paused);
console.log('reconnected',await p.evaluate(()=>[state.b.hp,state.p.hp,state.b.stride]),errors.slice(0,2));assert.equal(errors.length,0)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
