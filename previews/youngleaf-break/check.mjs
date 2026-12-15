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
  const page=await browser.newPage({viewport:{width:1440,height:1020},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.goto(url('dist/UPCLASS-Break.html').href);
  const ready=()=>page.waitForFunction(()=>window.reviewFrame!==undefined,null,{timeout:8000});
  await ready();
  await page.click('#play');
  await page.locator('nav button').nth(3).click();
  await page.selectOption('#level',{index:1});
  await page.selectOption('#mode',{index:1});
  await page.check('#calm');
  await page.locator('#seek').press('ArrowRight');
  await page.uncheck('#calm');
  const clips=await page.evaluate(()=>DATA.monsters.map(m=>{
    const a=m.runs[1].events[0];return {br:a.find(e=>e.broke).at,end:a.at(-1).at};
  }));
  const frame=async (i,at,mode=0)=>Buffer.from(await page.evaluate(({i,at,mode})=>{
    window.reviewFrame(i,at,1,mode);
    return document.querySelector('canvas').toDataURL('image/jpeg',.94).split(',')[1];
  },{i,at,mode}),'base64');
  for(const [i,{br}] of clips.entries()){
    const a=await frame(i,br-1),b=await frame(i,br+167);
    assert(!a.equals(b));
    // Compare decoded pixels in a single evaluation, allowing sub-pixel raster variation.
    const diff=await page.evaluate(({i,at})=>{
      const sample=()=>{
        window.reviewFrame(i,at);
        return document.querySelector('canvas').getContext('2d').getImageData(0,0,1440,810).data;
      };
      const a=sample(),b=sample();let error=0;
      for(let j=0;j<a.length;j++)error+=Math.abs(a[j]-b[j]);
      return error/a.length;
    },{i,at:br+167});
    assert(diff<.05,'Repeated frame difference '+diff);
    await writeFile(url('dist/hit'+i+'.jpg'),b);
    await writeFile(url('dist/stun'+i+'.jpg'),await frame(i,br+485,1));
  }
  await writeFile(url('dist/start.jpg'),await frame(3,400));
  assert.deepEqual(errors,[]);
  console.log('Chrome: six deterministic breaks, stun and controls passed');
  if(process.argv.includes('--video')){
    const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-threads','4','-preset','veryfast','-crf','17','-movflags','+faststart',fileURLToPath(url('showcase.mp4'))],{stdio:['pipe','inherit','inherit'],windowsHide:true});
    const result=once(ff,'close');
    for(const [i,{br,end}] of clips.entries()){
      for(let ms=0;ms<end+770;ms+=ms>=br-30&&ms<br+400?11:23){
        if(!ff.stdin.write(await frame(i,ms)))await once(ff.stdin,'drain');
      }
    }
    ff.stdin.end();assert.equal((await result)[0],0);
    assert.deepEqual(errors,[]);console.log('Video rendered');
  }
  if(process.argv.includes('--live')){
    await page.goto('http://127.0.0.1:'+(process.env.BREAK_PORT||5239)+'/');
    await ready();
    await page.selectOption('#mode','manual');
    await page.waitForFunction(()=>!document.querySelector('#manual').hidden);
    await page.waitForTimeout(120);
    await page.keyboard.press('q');
    await page.waitForFunction(()=>document.querySelector('#skill').disabled);
    await page.waitForTimeout(530);
    await page.screenshot({path:fileURLToPath(url('dist/live.jpg'))});
    await page.click('#basic');
    await page.click('#reset');
    await page.waitForFunction(()=>!document.querySelector('#skill').disabled);
    assert.deepEqual(errors,[]);console.log('Chrome: local trial passed');
  }
}finally{await browser.close()}
