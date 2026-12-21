const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1366,height:768}});
await p.route('http://127.0.0.1:2815/beta',r=>r.fulfill({json:{beta:false,inviteRequired:false,version:'g15-test',trialClasses:true}}));
await p.goto('http://127.0.0.1:5215/?port=2815&play=warrior&slot=g15-qa');
await p.waitForFunction(()=>window.__upclass?.link?.status==='connected');
if(await p.locator('.nm-root:not([hidden])').count()){await p.locator('#nm-input').fill('QA'+Date.now().toString().slice(-6));await p.locator('.nm-submit').click()}
await p.locator('#arrival').waitFor({state:'detached',timeout:45000});
console.log('badges',await p.evaluate(()=>__upclassHud.badges()));
await p.keyboard.press('c');await p.waitForTimeout(1200);
console.log('character',JSON.stringify(await p.evaluate(()=>__upclassHud.v88())).slice(0,650));
await p.screenshot({path:'../g15-character.png'});
await p.keyboard.press('Escape');await p.keyboard.press('i');await p.waitForTimeout(600);
await p.screenshot({path:'../g15-bag.png'});
await p.keyboard.press('Escape');
await p.evaluate(()=>__upclass.scene.auto.toggle(true));await p.waitForTimeout(700);
console.log('auto',await p.locator('.auto-window').innerText());
await p.screenshot({path:'../g15-auto.png'});
await p.locator('.auto-window button').first().click();
await p.evaluate(()=>__upclassHud.press('ตั้งค่า'));await p.locator('[data-tab=gameplay]').click();
await p.locator('.set-character').scrollIntoViewIfNeeded();
await p.screenshot({path:'../g15-choose.png'});
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
