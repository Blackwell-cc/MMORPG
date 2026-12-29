const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),es=require(path.resolve('node_modules/esbuild'));
const c='packages/client/';
const folder=path.resolve(process.argv[2]||__dirname);fs.mkdirSync(folder,{recursive:true});
const data=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const bundle=(contents)=>es.buildSync({stdin:{contents,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,outdir:'tmp',alias:{'@upclass/shared':path.resolve('packages/shared/src')},external:['/art/*','/audio/*'],define:{'process.env':'{}','import.meta.url':'"http://preview/"','import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false','import.meta.env.PROD':'true'},loader:{'.webp':'dataurl','.png':'dataurl','.woff':'dataurl','.mp3':'dataurl'},format:'iife',target:'es2022',logLevel:'error',logLimit:2}).outputFiles;
(async()=>{const b=await chromium.launch({channel:'chrome'});try{const page=await b.newPage({viewport:{width:1366,height:820}});
 page.on('pageerror',e=>console.error(e.stack.slice(0,250)));
 const app=bundle("import {MageCareer} from './"+c+"src/ui/mage-career.ts';window.view=new MageCareer(document.body,{player:()=>({name:'Aster',level:12}),growth:()=>({jobId:'mage',jobLevel:4})});window.view.open();document.querySelector('#reopen').onclick=()=>window.view.open();window.addEventListener('resize',()=>window.view.layout())");
 const code=app.find(f=>f.path.endsWith('.js')).text.replace('${root}v95/lock.png',data(c+'public/art/v95/lock.png')).replace(/(scenery|portrait): \(job\) => (art\w* \+ job.id \+ [^,\n]+)/g,'$1: (job) => magePictures[$2]'),css=app.find(f=>f.path.endsWith('.css')).text;
 const urls={};const dir=c+'public/art/mage-career/';
 for (const f of fs.readdirSync(dir)) urls['/art/mage-career/'+f]='data:image/webp;base64,'+fs.readFileSync(dir+f).toString('base64');
 const fonts=['Medium','SemiBold'].map((n,i)=>'@font-face{font-family:Prompt;font-weight:'+(i?'600 900':'400 599')+';src:url(data:font/ttf;base64,'+fs.readFileSync(c+'public/art/v62/fonts/Prompt-'+n+'.ttf').toString('base64')+')}').join('');
 const body='<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UPCLASS · Mage A</title><style>'+css+fonts+'html,body{font-family:Prompt;margin:0;background:#143538}#reopen{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);font:600 22px Prompt;background:#ffe3ab;color:#143538;border:2px solid #d5983a;border-radius:12px;padding:12px 20px}</style><body><button id="reopen">เปิดผังอาชีพนักเวท</button><script>const magePictures='+JSON.stringify(urls)+';'+code.replaceAll('</script','<\\/script')+'</script></body></html>';
 fs.writeFileSync(folder+'/Mage-Class-Path.html',body);
 await page.goto(require('node:url').pathToFileURL(folder+'/Mage-Class-Path.html').href);
 await page.waitForSelector('.ac-card',{timeout:3000});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(450);await page.screenshot({path:folder+'/Mage-Class-Path.png'});
 for(const id of ['mage','frostfire','frostfire-archmage','thunderstone','skyshatter']){
 await page.locator('.ac-card[data-career="'+id+'"] button').click();await page.waitForSelector('.ac-page');await page.locator('.ac-page > .ac-cover > img').evaluate(im=>im.decode());await page.evaluate(()=>window.view.back())}
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);await page.screenshot({path:folder+'/mobile.png'});
 await page.locator('.ac-card img').evaluateAll(images=>Promise.all(images.map(im=>im.decode())));console.log('all five cards and portraits loaded')
}finally{await b.close()}})()
