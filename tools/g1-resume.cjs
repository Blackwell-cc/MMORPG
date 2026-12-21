const{chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const report=JSON.parse(fs.readFileSync('C:/upclass-review/g1-browser-result.json','utf8')),root='http://127.0.0.1:5221';
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
const a=await b.newContext({viewport:{width:1366,height:768}}),c=await b.newContext({viewport:{width:1366,height:768}});
async function login(context){const p=await context.newPage();await p.goto(root+'/account.html?port=2821');await p.locator('#username').fill(report.user);await p.locator('#password').fill('My long beta passphrase');await p.locator('#submit').click();await p.waitForURL('**/characters.html?port=2821',{timeout:12000}).catch(async e=>{console.log('login failed',await p.locator('#message').innerText(),p.url());await p.screenshot({path:'C:/upclass-review/g1-login-error.png'});throw e});return p}
const p=await login(a),second=await login(c);
for(const old of report.characters){
 const url=root+'/?port=2821&'+(old.job==='warrior'?'play=warrior':old.job+'=1');
 await p.goto(url);await p.locator('#arrival').waitFor({state:'detached',timeout:45000});
 const look=await p.evaluate(()=>{const l=__upclass.link,s=l.state.players.get(l.sessionId);return{name:s.name,appearance:s.appearance}});
 assert.equal(look.name,old.name);assert.equal(look.appearance,old.appearance);
 await p.evaluate(()=>{const row=__upclass.view().bag.find(x=>x.itemTypeId==='hat.training-cap');if(!row)throw Error('hat missing');__upclass.equip().requestEquip(row.stackId)});
 await p.waitForFunction(()=>__upclass.equipped().some(x=>x.slot==='head'));
 await second.goto(url);await second.locator('#arrival').waitFor({state:'detached',timeout:45000});
 await p.waitForFunction(()=>__upclass.link.status==='moved',{timeout:6000});
 const after=await second.evaluate(()=>{const l=__upclass.link,s=l.state.players.get(l.sessionId);return{name:s.name,appearance:s.appearance,head:__upclass.equipped().find(x=>x.slot==='head')?.itemTypeId}});
 assert.equal(after.name,old.name);assert.equal(after.appearance,old.appearance);assert.equal(after.head,'hat.training-cap');
 await second.screenshot({path:'C:/upclass-review/g1-hat-'+old.job+'.png'});
 await second.evaluate(()=>__upclass.equip().requestUnequip('head'));
 await second.waitForFunction(()=>!__upclass.equipped().some(x=>x.slot==='head'));
 assert.equal(await second.evaluate(()=>{const l=__upclass.link;return l.state.players.get(l.sessionId).appearance}),old.appearance);
 await second.screenshot({path:'C:/upclass-review/g1-unhat-'+old.job+'.png'});
 await second.evaluate(()=>__upclass.link.leaveForPicker());await second.goto(root+'/characters.html?port=2821');
 await p.goto(root+'/characters.html?port=2821');
}
console.log('PASS process restart persistence, second browser takeover with headwear and removal for all three classes');
await a.close();await c.close();
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
