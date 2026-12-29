import {createRequire} from "node:module";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const dir=dirname(fileURLToPath(import.meta.url));
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
 const page=await browser.newPage({viewport:{width:1250,height:1290}});
 page.on("pageerror",e=>console.error(e.message));
 page.on("response",r=>{if(!r.ok() && r.status()!==304)console.error(r.status(),r.url().slice(0,160))});
 for(const [label,query] of [["fit",""],["female","?hair=F05:2:2"],["world","?world&hair=M03:2:1"]]){
  await page.goto("http://127.0.0.1:19253/@fs/"+dir.replaceAll("\\","/")+"/fit.html"+query);
  await page.waitForFunction(()=>document.documentElement.dataset.ready||document.documentElement.dataset.error,null,{timeout:16000});
  const error=await page.evaluate(()=>document.documentElement.dataset.error);
  if(error)throw Error(error);
  if(await page.locator("canvas").count()!==12)throw Error("Incomplete outfits");
  await page.screenshot({path:resolve(dir,label+".png"),fullPage:true});
  console.log(label,"OK");
 }
}finally{await browser.close()}
