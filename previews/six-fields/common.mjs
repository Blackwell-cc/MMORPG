import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createRequire} from "node:module";
import {dirname,resolve} from "node:path";
export const root="art/final/six-fields/";
export const bases=["west-fields/forest-stairs-01","west-fields/watchtower-01","caravan-camp","windmill-bluff","amber-grove","crystal-cavern"];
export const read=f=>JSON.parse(readFileSync(f,"utf8"));
export const source=n=>read("art/final/"+bases[n]+"/layout.json");
export const write=(file,data)=>{mkdirSync(dirname(file),{recursive:true});writeFileSync(file,data)};
export const save=(file,value)=>write(file,JSON.stringify(value,null,2)+"\n");
export const decode=url=>Buffer.from(url.split(",")[1],"base64");
export const url=f=>"data:image/"+(f.endsWith(".webp")?"webp":"png")+";base64,"+readFileSync(f).toString("base64");
export async function render(fn){
  const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_DIR??"previews/npc-motion-v71","package.json"))("playwright");
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
  try{await fn(await browser.newPage())}finally{await browser.close()}
}
