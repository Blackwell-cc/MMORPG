
const fs=require('fs'),path=require('path'),{chromium}=require('playwright-core'),esbuild=require('esbuild');
const root=__dirname,repo=path.resolve(root,'../..'),out=path.join(repo,'packages/client/public/art/moon-storm');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));
const data=(name,mime='png')=>'data:image/'+mime+';base64,'+fs.readFileSync(path.join(root,name)).toString('base64');
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const profiles=read('profiles.json'),plan=read('drops/plan.json'),measures=read('scale-checks.json').monsters;
 const keys=['cw-mist','cw-stone','cw-wing','cw-serpent','cw-bell','cw-griffin'];
 const items=[...new Map(plan.groups.flatMap(g=>g.variants.flatMap(v=>v.rows)).filter(r=>r.itemTypeId!==plan.earring.itemTypeId).map(r=>[r.itemTypeId,{...r,id:r.itemTypeId.replace(/^draft-/,'')}])).values()];
 const pack={species:profiles.models.map((m,i)=>({...m,key:keys[i]})),measures,items,loot:data('drops/loot-v1.png'),mobs:keys.map((_,i)=>data('motion/assets/mob-'+(i+1)+'.png')),icons:Array.from({length:9},(_,i)=>data('fit/icons/'+(i+1)+'.png'))};
 const bundle=await esbuild.build({entryPoints:[path.join(root,'runtime-asset-render.mjs')],bundle:true,write:false,format:'iife'});
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try{const page=await browser.newPage();await page.setContent('<html></html>');await page.addScriptTag({content:bundle.outputFiles[0].text});
 const result=await page.evaluate(pack=>window.renderAssets(pack),pack);
 for(const [file,value] of Object.entries(result.assets))fs.writeFileSync(path.join(out,file),Buffer.from(value.split(',')[1],'base64'));
 keys.forEach((key,i)=>fs.copyFileSync(path.join(root,'motion/assets/mob-'+(i+1)+'.png'),path.join(out,key+'.png')));
 for(const [src,dst] of [['fit/fitted-source.png','cw-fitted.png'],['fit/thunder-fist-v3.png','cw-thunder-fist.png']])fs.copyFileSync(path.join(root,src),path.join(out,dst));
 fs.writeFileSync(path.join(repo,'packages/client/src/art/world/cloudwing-frames.generated.ts'),'// Generated from owner-approved Cloudwing motion/model.mjs.\nexport const CLOUDWING_FRAMES = '+JSON.stringify(result.metadata,null,2)+' as const;\n');
 console.log('Generated',Object.keys(result.assets).length,'icons/motion atlases + 6 neutral sprites; exact attack contact frames included.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
