const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root='http://127.0.0.1:5221',user='hunter'+Date.now().toString().slice(-8),pass='My long beta passphrase';
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const ctx=await b.newContext({viewport:{width:1366,height:768}});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(root+'/account.html?port=2821&next='+encodeURIComponent('/characters.html?port=2821'));
 await page.locator('#register').click();
 await page.locator('#username').fill(user);await page.locator('#password').fill(pass);await page.locator('#confirm').fill('different password here');
 await page.locator('#submit').click();assert.match(await page.locator('#message').innerText(),/ไม่ตรง/);
 await page.locator('#confirm').fill(pass);
 await page.screenshot({path:'C:/upclass-review/g1-register.png'});
 await page.locator('#submit').click();await page.waitForURL('**/characters.html?port=2821',{timeout:20000});
 await page.waitForTimeout(500);
 assert.match(await page.locator('.account-line').innerText(),new RegExp(user));
 const chars=[];
 for(const [job,style,dye,skin] of [['warrior',4,5,2],['mage',7,9,3],['archer',0,1,1]]){
  await page.goto(root+'/?port=2821&'+(job==='warrior'?'play=warrior':job+'=1'));
  await page.locator('.nm-grid canvas').first().waitFor({timeout:25000});
  assert.equal(await page.locator('[data-sex=M]').getAttribute('aria-pressed'),'true');
  if(job!=='mage')await page.locator('[data-sex=F]').click();
  await page.locator('.nm-grid canvas').first().waitFor();
  await page.locator('.nm-grid button').nth(style).click();await page.locator('.dye button').nth(dye).click();await page.locator('.skin button').nth(skin).click();
  const name=job+Date.now().toString().slice(-5);await page.locator('#nm-input').fill(name);
  await page.screenshot({path:'C:/upclass-review/g1-create-'+job+'.png'});
  await page.locator('.nm-submit').click();await page.locator('.nm-root').waitFor({state:'hidden'});
  await page.locator('#arrival').waitFor({state:'detached',timeout:45000});
  const state=await page.evaluate(()=>{const l=__upclass.link,p=l.state.players.get(l.sessionId);return {name:p.name,appearance:p.appearance,map:l.state.mapId}});
  assert.equal(state.name,name);assert.equal(state.appearance,(job==='mage'?'M':'F')+'0'+(style+1)+':'+dye+':'+skin);assert.equal(state.map,'town-01');
  chars.push({job,name,appearance:state.appearance});
  await page.screenshot({path:'C:/upclass-review/g1-world-'+job+'.png'});
  await page.evaluate(()=>__upclass.link.leaveForPicker());await page.goto(root+'/characters.html?port=2821');
 }
 const second=await b.newContext({viewport:{width:1366,height:768}}),p2=await second.newPage();
 await p2.goto(root+'/account.html?port=2821');await p2.locator('#username').fill(user);await p2.locator('#password').fill('wrong password long enough');await p2.locator('#submit').click();
 await p2.waitForFunction(()=>document.querySelector('#message').textContent.includes('ไม่ถูกต้อง'));
 await p2.locator('#password').fill(pass);await p2.locator('#submit').click();await p2.waitForURL('**/characters.html?port=2821');
 for(const old of chars){
  await p2.goto(root+'/?port=2821&'+(old.job==='warrior'?'play=warrior':old.job+'=1'));
  await p2.waitForFunction(()=>window.__upclass?.link?.status==='connected',{timeout:20000});
  await p2.locator('#arrival').waitFor({state:'detached',timeout:45000});
  const current=await p2.evaluate(()=>{const l=__upclass.link,p=l.state.players.get(l.sessionId);return {name:p.name,appearance:p.appearance}});
  assert.equal(current.name,old.name);assert.equal(current.appearance,old.appearance);assert.equal(await p2.locator('.nm-root:not([hidden])').count(),0);
  await p2.screenshot({path:'C:/upclass-review/g1-return-'+old.job+'.png'});
  await p2.evaluate(()=>__upclass.link.leaveForPicker());await p2.goto(root+'/characters.html?port=2821');
 }
 await p2.locator('.account-line button').click();await p2.waitForURL('**/account.html**');
 assert.deepEqual(errors,[]);
 fs.writeFileSync('C:/upclass-review/g1-browser-result.json',JSON.stringify({user,characters:chars,secondBrowser:true,logout:true,errors},null,2));
 console.log('PASS registration mismatch, login errors, 3 class creations, town entry, appearance and names restored in fresh browser, logout');
 await ctx.close();await second.close();
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
