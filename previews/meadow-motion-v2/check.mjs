import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import './build.mjs';
const url=name=>new URL(name,import.meta.url);
const require=createRequire(url('../npc-motion-v71/package.json'));
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1020}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.goto(url('dist/UPCLASS-Monsters.html').href);
  await page.waitForFunction(()=>window.reviewFrame!==undefined,null,{timeout:10000});
  await page.click('#field');
  await page.click('#grid');
  await page.locator('nav button').nth(4).click();
  await page.click('#play');
  assert.equal(await page.textContent('#play'),'เล่น');
  await page.evaluate(()=>window.reviewFrame(0));
  await page.screenshot({path:fileURLToPath(url('dist/controls.jpg'))});
  const frame=async (sec,grid=true,j=-1)=>Buffer.from(await page.evaluate(({sec,grid,j})=>{
    window.reviewFrame(sec,grid,j);
    return document.querySelector('canvas').toDataURL('image/jpeg',.945).split(',')[1];
  },{sec,grid,j}),'base64');
  for(let j=0;j<7;j++){
    const a=await frame(.012,true,j), b=await frame([.57,.27,.26,.17,.14,.115,.48][j],true,j);
    assert(!a.equals(b),'No movement in state '+j);
    await writeFile(url('dist/state'+j+'.jpg'),b);
  }
  await writeFile(url('dist/map.jpg'),await frame(1,false));
  assert.deepEqual(errors,[]);
  console.log('Chrome: two views and seven states passed');
  if(process.argv.includes('--video')){
    const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-threads','3','-preset','veryfast','-crf','16','-movflags','+faststart',fileURLToPath(url('showcase.mp4'))],{stdio:['pipe','inherit','inherit'],windowsHide:true});
    const result=once(ff,'close');
    for(let i=0;i<600;i++){
      const buf=await frame((i%300)/30,i<300);
      if(!ff.stdin.write(buf))await once(ff.stdin,'drain');
    }
    ff.stdin.end();assert.equal((await result)[0],0);
    assert.deepEqual(errors,[]);console.log('Video rendered');
  }
}finally{await browser.close()}
