const { chromium }=require("playwright"),path=require("node:path"),{pathToFileURL}=require("node:url");
const dir=process.argv[2]||__dirname
;(async()=>{
 const b=await chromium.launch({channel:"chrome"}),p=await b.newPage({viewport:{width:1580,height:880}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e)})
 try{
 await p.goto(pathToFileURL(path.join(dir,'Mage-II.html')).href+'#capture')
 await p.waitForFunction(()=>window.frame!==undefined,null,{timeout:5000})
 const click=id=>p.locator(id).click()
 const shot=async(name,dt=0)=>{
  if(dt)await p.evaluate(dt=>{for(let i=0;i<Math.round(dt*60);i++)window.frame(1/60)},dt)
  await p.screenshot({path:path.join(dir,name+'.png')})
 }
 await shot('idle',.3)
 await click('[data-play=right]');await shot('walk',.25);await shot('other',.31)
 await click('#turn');await shot('mirror',.1)
 for(const k of ['body','legs','main','off'])await click('[data-swap='+k+']')
 await shot('swap',.2);await click('#empty');await shot('empty')
 await click('#reset');await click('#actual');await shot('actual')
 await click('#actual');await click('#bones');await shot('bones')
 await click('#bones');await click('[data-play=idle]');await shot('stop',.3)
 console.log('errors:',errors.length)
 if(errors.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})