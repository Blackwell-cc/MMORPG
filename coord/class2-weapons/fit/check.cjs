
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path');
const folder=path.resolve('coord/class2-weapons/fit');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files']});
 try{
 const page=await browser.newPage({viewport:{width:1120,height:1450}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('file:///'+path.join(folder,'review.html').replaceAll('\\','/'));
 await page.waitForFunction(()=>document.body.dataset.ready||document.body.dataset.error,{timeout:20000});
 const err=await page.evaluate(()=>document.body.dataset.error);if(err)throw Error(err);
 const audit=await page.evaluate(()=>review.audit());
 const icons=await page.evaluate(()=>review.exportIcons());fs.mkdirSync(path.join(folder,'icons'),{recursive:true});icons.forEach((data,i)=>fs.writeFileSync(path.join(folder,'icons',String(i+1)+'.png'),Buffer.from(data.split(',')[1],'base64')));
 await page.evaluate(()=>review.frame('idle',1,100));
 await page.locator('#cards').screenshot({path:path.join(folder,'detail.png')});
 await page.locator('#field').screenshot({path:path.join(folder,'field.png')});
 const proof=await page.evaluate(()=>review.proof());
 fs.writeFileSync(path.join(folder,'edge-review.png'),Buffer.from(proof.split(',')[1],'base64'));
 await page.evaluate(()=>review.frame('attack',1,470));
 await page.locator('#cards').screenshot({path:path.join(folder,'release.png')});
 await page.evaluate(()=>review.frame('attack',-1,350));
 await page.locator('#cards').screenshot({path:path.join(folder,'attack.png')});
 await page.evaluate(()=>review.frame('walk',1,420));
 await page.locator('#cards').screenshot({path:path.join(folder,'walk.png')});
 const visual=await page.evaluate(()=>{
  const slots=['head','body','legs','right-hand','left-hand'];
  const canvases=[...document.querySelectorAll('.portrait')];
  let changes=0;
  for(let i=0;i<2;i++){
   for(const slot of slots){
    review.reset(i);review.frame('idle',1,200);
    const original=canvases[i].toDataURL();
    if(!review.set(i,slot,'starter'))throw Error('visual reset failed');
    review.frame('idle',1,200);
    if(original===canvases[i].toDataURL())throw Error('No visible change '+i+' '+slot);
    changes++;
   }
   review.reset(i);
   const stats=document.querySelectorAll('.stats')[i],before=stats.textContent;
   review.set(i,'accessory-1','starter');
   if(before===stats.textContent)throw Error('Accessory did not change stats');
   review.reset(i);
  }
  return {visibleSlotChanges:changes,accessoryStatChanges:2};
 });
 const extraFrames=await page.evaluate(()=>{let count=0;for(const face of [1,-1])for(let ms=0;ms<=1040;ms+=20){review.frame('attack',face,ms);count++;}return count;});
 const cases=await page.evaluate(()=>{
  let count=0;
  const slots=['head','body','legs','right-hand','left-hand','accessory-1','accessory-2'];
  const originals=review.state();
  for(let i=0;i<2;i++){
   for(const slot of slots){
    for(const value of ['starter','none',originals[i][slot]]){
     if(!review.set(i,slot,value))throw Error('swap failed');
     for(const mode of ['idle','walk','attack'])for(const face of [1,-1]){
      review.frame(mode,face,350);count++;
     }
    }
    review.reset(i);
   }
  }
  const denied=review.set(1,'right-hand',originals[0]['right-hand']);
  if(denied)throw Error('cross class succeeded');
  return count;
 });
 await page.evaluate(()=>{review.reset(0);review.reset(1);review.set(0,'head','starter');review.set(0,'right-hand','none');review.set(1,'body','starter');review.set(1,'left-hand','none');review.frame('idle',1,0)});
 await page.locator('#cards').screenshot({path:path.join(folder,'mix.png')});
 if(errors.length)throw Error(errors.join('\n'));
 fs.writeFileSync(path.join(folder,'checks.json'),JSON.stringify({...audit,...visual,frames:cases,extraAttackFrames:extraFrames,errors},null,2));
 console.log(JSON.stringify({checks:audit.checks,frames:cases,balance:audit.balance.map(x=>({role:x.role,level:x.level,points:[x.allocated,x.available],base:[x.base.maxHp,x.base.maxMp,x.base.critPct],one:[x.one.maxHp,x.one.maxMp,x.one.critPct],two:[x.two.maxHp,x.two.maxMp,x.two.critPct]})),errors},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
