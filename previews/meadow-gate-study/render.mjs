import {scene} from './study.mjs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(resolve(process.env.PLAYWRIGHT_DIR??fileURLToPath(new URL('../npc-motion-v71/',import.meta.url)),'package.json'));
const {chromium}=require('playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
try{
  const page=await browser.newPage({viewport:{width:1920,height:1200}});
  page.on('pageerror',e=>console.error(e));
  await page.goto(new URL('sheet.html',import.meta.url).href);
  for(const name of ['meadow','pair','gates','hollow']){
    await page.evaluate(async data=>window.drawStudy(data),{...scene,name});
    await page.locator('canvas').screenshot({type:'jpeg',quality:95,path:fileURLToPath(new URL(name+'.jpg',import.meta.url))});
  }
}finally{await browser.close()}
