const assert=require('node:assert/strict'),{chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{
const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(pathToFileURL(__dirname+'/board.html').href+'?export');await p.evaluate(()=>window.ready);
const details=await p.evaluate(()=>{
 const api=window.review,labels=[];
 if(names.length!==10||duration!==43||moves.filter(Boolean).length!==5)throw Error("timeline");
 for(const [i,m] of moves.entries())if(m){
   if(Math.abs(peaks[i]-.75-m.windupMs/1000)>.0001)throw Error("windup");
   if(cuts[i+1]-cuts[i]<peaks[i]+(m.dashMs||0)/1000+m.recoveryMs/1000)throw Error("recovery");
 }
 const noon=areas[7];
 for(const [x,y,hit] of [[0,0,false],[0,180,false],[180,0,true],[-180,0,true],[270,0,false]])if(c.isPointInPath(noon,x,y)!==hit)throw Error("sector");
 for(let i=0;i<duration*30;i+=3)api.draw(i/30);

 for(let i=0;i<10;i++){
   menu.children[i].click();$('hit').click();
   if(current()!==i||play||Math.abs(clock-cuts[i]-peaks[i])>.00001)throw Error('jump '+i);
   const key=clock;
   $('next').click();if(Math.abs(clock-key-1/30)>.0001)throw Error('step');
   $('prev').click();if(Math.abs(clock-key)>.0001)throw Error('back');
   labels.push(menu.children[i].textContent)
 }
 for(let key of ['loop','fx','hud','calm'])$(key).click();
 if(!loop||fx||showUI||!calm)throw Error('switches');
 for(let i=0;i<10;i++)api.draw(api.cuts[i]+api.peaks[i]+.13);
 $('speed').value='0.25';$('speed').dispatchEvent(new Event('change'));if(speed!==.25)throw Error('speed');
 seek.value='13.26';seek.dispatchEvent(new Event('input'));if(clock!==13.26)throw Error('scrub');
 return labels;
});console.log(details);
for(const width of [390,1366]){await p.setViewportSize({width,height:920});assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));}
await p.goto(pathToFileURL(__dirname+'/board.html').href);await p.evaluate(()=>window.ready);await p.waitForFunction(()=>clock>.35);await p.click('#play');assert(await p.evaluate(()=>!play));assert.deepEqual(errors,[]);console.log("OK")
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
