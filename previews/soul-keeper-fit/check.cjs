const {chromium}=require(process.env.KEEPER_PLAYWRIGHT||'C:/upclass-class2-preview-deps/node_modules/playwright-core'),fs=require('fs')
const url='http://127.0.0.1:5866/?port=2963&slot=keeper01&name=Keeper'
async function join(){
 const b=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const p=await b.newPage({viewport:{width:1280,height:720},...(process.env.HUD_MOVIE?{recordVideo:{dir:'.local/video',size:{width:1280,height:720}}}:{}),storageState:fs.existsSync('.local/keeper-session.json')?{cookies:[],origins:JSON.parse(fs.readFileSync('.local/keeper-session.json','utf8')).origins.map(o=>({...o,origin:new URL(url).origin}))}:undefined})
 p.on('pageerror',e=>console.log('PAGE',e.message.slice(0,190)))
 p.on('response',r=>{if(r.status()>=400&&!r.url().includes('2963'))console.log('ERR',r.status(),r.url().split('?')[0].slice(-105))})

 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
 for(let i=0;i<60;i++){await p.waitForTimeout(850);const btn=p.getByRole('button',{name:'สร้างตัวละคร',exact:true}).first();if(await btn.isVisible())await btn.click({timeout:1950}).catch(()=>{})
 if(i%7===0)console.log(await p.evaluate(()=>[location.pathname,document.body.innerText.slice(-92)]));if(await p.evaluate(()=>window.sk?.loaded&&window.sk.now>1))break}
 await p.context().storageState({path:'.local/keeper-session.json'})
 await p.waitForTimeout(11200)
 console.log('layers', await p.evaluate(()=>document.elementsFromPoint(innerWidth/2,innerHeight/2).slice(0,5).map(e=>e.nodeName+'.'+e.className)))
 return {b,p}
}
async function inspect(p){
 const report=await p.evaluate(()=>{const s=window.sk
 return {time:s?.now,text:document.body.innerText.slice(-147),novice:s?.novice,kit:s?.kit,moving:s?.moving,worldX:s?.wx,cv:s?.cv?.width,pt:s&&[s.m.a,s.m.e,s.m.f],wisp:s?.state?.wisp,cam:window.__upclassGame?.scene.getScenes(true).map(s=>s.cameras.main.zoom)}})
 console.log(report)
}
module.exports={join,inspect}
