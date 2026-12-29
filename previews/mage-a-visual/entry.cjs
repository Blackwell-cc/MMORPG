const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),es=require(path.resolve('node_modules/esbuild'));
const c='packages/client/';
const folder=path.resolve(process.argv[2]||'tmp/mage-career');fs.mkdirSync(folder,{recursive:true});
const bundle=(contents)=>es.buildSync({stdin:{contents,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,outdir:'tmp',alias:{'@upclass/shared':path.resolve('packages/shared/src')},external:['/art/*','/audio/*'],define:{'process.env':'{}','import.meta.url':'"http://preview/"','import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false','import.meta.env.PROD':'true'},loader:{'.webp':'dataurl','.png':'dataurl','.woff':'dataurl','.mp3':'dataurl'},format:'iife',target:'es2022',logLevel:'error',logLimit:2}).outputFiles;
(async()=>{const b=await chromium.launch({channel:'chrome'});try{const page=await b.newPage({viewport:{width:1366,height:820}});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 const app=bundle(`
import {mage541Picker} from './packages/client/src/scenes/mage-541-picker.ts';
import {ClassPathPage} from './packages/client/src/ui/class-path-page.ts';
import {MAGE_PATH} from './packages/client/src/ui/mage-career.ts';
import {classPaths} from './packages/client/src/logic/class-path.ts';
const deps={player:()=>({name:"Aster",level:12}),growth:()=>({jobId:"mage",jobLevel:4})};
window.pick=mage541Picker({career:deps,canCast:true,selected:"mage541.fire.1",points:5,ranks:{},cast:()=>"",learn:()=>false,resetSkills:()=>false,resetInfo:()=>({pending:false,canSend:false,tickets:0}),close:()=>window.pick.destroy()});
window.fromNovice=()=>{pick.destroy();new ClassPathPage(document.body,{...deps,growth:()=>({jobId:"novice",jobLevel:7}),paths:()=>classPaths({mage:MAGE_PATH}),state:()=>"ready",choose:()=>{throw Error("unexpected choice")}}).open()};
`);
 const code=app.find(f=>f.path.endsWith('.js')).text,css=app.find(f=>f.path.endsWith('.css')).text;
 page.setDefaultTimeout(4500);
 await page.route('http://preview/**',r=>{const file=c+'public'+new URL(r.request().url()).pathname;return fs.existsSync(file)&&!fs.statSync(file).isDirectory()?r.fulfill({path:file}):r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="th"><meta charset="utf-8"><body style="background:#143538"></body></html>'})});
 await page.goto('http://preview/');await page.addStyleTag({content:css+' @font-face{font-family:Prompt;font-weight:400 599;src:url(/art/v62/fonts/Prompt-Medium.ttf)}@font-face{font-family:Prompt;font-weight:600 900;src:url(/art/v62/fonts/Prompt-SemiBold.ttf)}body{font-family:Prompt}'});
 await page.addScriptTag({content:code});
 const btn=page.getByRole('button',{name:/เส้นทางอาชีพ/}).first();
 await btn.waitFor();await page.waitForTimeout(400);await page.screenshot({path:folder+'/skills.png'});await btn.click();
 const cards=page.locator('dialog[open] .ac-card');await cards.first().waitFor();
 const verify=async tag=>{if(await cards.count()!==5)throw Error(tag);await cards.locator('img').evaluateAll(ims=>Promise.all(ims.map(im=>im.decode())));await page.waitForTimeout(270);await page.screenshot({path:folder+'/'+tag+'.png'});if(await cards.locator('.ac-cover .wc-lock').count()!==4)throw Error('Missing class 2 or 3 preview lock');console.log(tag,5,4)};
 await verify('skill-to-mage');
 for(const id of ['mage','frostfire','frostfire-archmage','thunderstone','skyshatter']){
 await page.locator('.ac-card[data-career="'+id+'"] button').click();await page.locator('.ac-page > .ac-cover > img').evaluate(im=>im.decode());await page.keyboard.press('Escape');await cards.first().waitFor()}
 await page.keyboard.press('Escape');await btn.waitFor();
 await page.evaluate(()=>window.fromNovice());await page.locator('.cp-class button').nth(2).click();await verify('novice-to-mage');
 await page.keyboard.press('Escape');await page.locator('.cp-class button').first().waitFor();
 if(errors.length)throw Error(errors.join(' / '));console.log('Both paths returned');
}finally{await b.close()}})()
