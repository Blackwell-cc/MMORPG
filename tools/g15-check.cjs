const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:1366,height:768}});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{
const contexts=new Map(),original=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(target,...rest){
if(target instanceof AudioDestinationNode){
let tap=contexts.get(this.context);
if(!tap){tap=this.context.createMediaStreamDestination();contexts.set(this.context,tap);window.__g15Tap=tap}
original.call(this,tap);
}
return original.call(this,target,...rest);
};
});
await p.route('http://127.0.0.1:2815/beta', r=>r.fulfill({json:{beta:false,inviteRequired:false,version:'g15-test',trialClasses:true}}));
await p.goto('http://127.0.0.1:5215/?port=2815&play=warrior&slot=g15-qa');
await p.waitForFunction(()=>window.__upclass?.link?.status==='connected');
await p.waitForTimeout(1200);
if(await p.locator('.nm-root:not([hidden])').count()){await p.locator('#nm-input').fill('QA'+Date.now().toString().slice(-6));await p.locator('.nm-submit').click();await p.locator('.nm-root').waitFor({state:'hidden'})}
await p.locator('#arrival').waitFor({state:'detached',timeout:45000});
await p.evaluate(()=>__upclassHud.press('ตั้งค่า'));
for(const tab of ['screen','sound','controls','gameplay']){
await p.locator('[data-tab='+tab+']').click();await p.waitForTimeout(300);
await p.screenshot({path:'../g15-'+tab+'.png'});
}
for(const width of [1366,1920]){
await p.setViewportSize({width,height:width===1366?768:1080});
await p.locator('[data-tab=gameplay]').click();
await p.locator('.set-character').scrollIntoViewIfNeeded();
const button=await p.locator('.set-character').boundingBox();
assert(button&&button.y+button.height<=(width===1366?768:1080));
}
await p.setViewportSize({width:1366,height:768});
await p.locator('[data-tab=screen]').click();
const hud=p.locator('.set-screen input[type=range]');
await hud.fill('50');await hud.dispatchEvent('input');
assert.equal(await hud.inputValue(),'50');
await p.screenshot({path:'../g15-hud50.png'});
await p.locator('[data-tab=sound]').click();
console.log('sliders',await p.locator('.set-sound input').evaluateAll(x=>x.map(b=>[b.type,b.value,b.outerHTML.slice(0,170)])));
await p.locator('.set-test').click();
await p.waitForFunction(()=>!!window.__g15Tap);
await p.evaluate(()=>{
const r=new MediaRecorder(window.__g15Tap.stream);window.__g15Chunks=[];
r.ondataavailable=e=>__g15Chunks.push(e.data);window.__g15Recorder=r;r.start();
});
const sound=await p.evaluate(async()=>{const {soundSettings:s}=await import('/src/logic/sound-settings.ts');s.set({on:true,master:80,steps:100,combat:100,pickup:100});return s.get()});
for(const group of ['combat','steps','pickup']){
await p.evaluate(async group=>{const {soundSettings:s}=await import('/src/logic/sound-settings.ts');s.set({[group]:100});s.preview()},group);
await p.waitForTimeout(1200);
}
const wav=await p.evaluate(()=>new Promise(resolve=>{
__g15Recorder.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(__g15Chunks,{type:'audio/webm'}).arrayBuffer())));
__g15Recorder.stop();
}));
fs.writeFileSync('../g15-audio.webm',Buffer.from(wav));
await p.evaluate(async()=>{const {soundSettings:s}=await import('/src/logic/sound-settings.ts');s.set({steps:0})});
const gains=await p.evaluate(()=>{const w=__upclass.scene.world;return {keys:Object.keys(w).filter(x=>/audio|mix/i.test(x)),settings:__upclassHud.settings()}});
console.log('audio',sound,JSON.stringify(gains).slice(0,600));
await p.keyboard.press('F7');
const muted=await p.evaluate(async()=>{const {soundSettings:s}=await import('/src/logic/sound-settings.ts');return !s.get().on});
assert(muted);
assert(await p.evaluate(()=>Object.values(__upclass.scene.world.mixer).every(g=>g.gain.gain.value===0)));
await p.keyboard.press('F7');
assert.equal(await p.evaluate(()=>__upclass.scene.world.mixer.steps.gain.gain.value),0);
await p.reload();
await p.locator('#arrival').waitFor({state:'detached',timeout:45000});
assert.equal(await p.evaluate(async()=>{const {soundSettings:s}=await import('/src/logic/sound-settings.ts');return s.get().steps}),0);
await p.evaluate(()=>__upclassHud.press('ตั้งค่า'));
assert.equal(await p.locator('.set-screen input[type=range]').inputValue(),'50');
await p.locator('[data-tab=gameplay]').click();
await p.locator('.set-character').scrollIntoViewIfNeeded();
const oldId=await p.evaluate(()=>__upclass.link.sessionId);
const observer=await b.newPage();
await observer.goto('http://127.0.0.1:5215/?port=2815&play=warrior&slot=g15-observer');
await observer.waitForFunction(id=>window.__upclass?.link?.state?.players?.has(id),oldId);
await p.screenshot({path:'../g15-choose.png'});
await p.locator('.set-character').click();
await p.waitForURL('**/characters.html?port=2815&slot=g15-qa');
await p.waitForTimeout(600);
await observer.waitForFunction(id=>!window.__upclass.link.state.players.has(id),oldId,{timeout:5000});
await observer.close();
assert.deepEqual(errors,[]);
console.log('PASS four tabs HUD50 sound F7 graceful leave, observer saw old player disappear within 5s');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
