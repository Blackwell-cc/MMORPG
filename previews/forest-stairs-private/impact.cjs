const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT?{channel:'chrome'}:{});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);if(errors.length<4)console.log(e.message)});
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,180))});
 p.setDefaultTimeout(9000);
 const shot=async name=>p.screenshot({path:require('node:os').tmpdir()+'/queen-'+name+'.jpg',quality:87});
 await p.goto(process.env.TEST_ROOM);await p.waitForSelector('#start:visible');
 await p.selectOption('#phase','1');await p.selectOption('#size','1');await p.selectOption('#power','1');await p.click('#start');
 await p.waitForFunction(()=>state.t>3540&&state.t<4500);
 await p.keyboard.press('q');await p.waitForFunction(()=>state.cast?.id===1);
 assert(await p.evaluate(()=>state.events.some(e=>e.from===0&&e.sweep)&&art['hit-spark'].complete&&art['blunt-hit'].complete));
 await shot('spark');await p.waitForTimeout(400);await shot('soft');
 await p.keyboard.down('KeyW');await p.waitForTimeout(210);await p.keyboard.press('Shift');await p.waitForTimeout(230);await p.keyboard.up('KeyW');
 await p.waitForFunction(()=>state.cast?.id===2);
 const dash=await p.evaluate(()=>state.cast);
 console.log('locked length',dash.length);
 await p.waitForFunction(()=>state.t-state.cast.start>670);await shot('charge');
 assert(await p.evaluate(()=>state.p.hp===state.p.max&&state.b.x===state.cast.x&&state.b.y===state.cast.y));
 await p.waitForFunction(()=>state.cast?.traveled>0);await shot('rush');
 await p.waitForFunction(()=>state.p.hp<state.p.max);await shot('hurt');
 await p.waitForFunction(()=>state.cast?.traveled===state.cast?.length&&state.cast?.id===2);
 assert(await p.evaluate(()=>Math.abs(Math.hypot(state.b.x-state.cast.x,state.b.y-state.cast.y)-state.cast.length)<.01));
 assert.equal(await p.evaluate(()=>state.p.hp),70);
 assert.equal(await p.evaluate(()=>state.events.filter(e=>e.kind==='hurt'&&e.target===0&&e.amount===198).length),1);
 assert.equal(errors.length,0);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})