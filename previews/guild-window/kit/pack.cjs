// Run with Node 24 from any folder. Output is a self-contained staging folder.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto")
const kit=__dirname,view=path.dirname(kit),repo=path.resolve(view,"../..")
const out=path.resolve(process.argv[2]||path.join(require("node:os").tmpdir(),"upclass-guild-kit"))
const files={}
function write(rel,bytes,source){
 const dest=path.join(out,rel)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.writeFileSync(dest,bytes)
 files[rel]={source,sha256:crypto.createHash("sha256").update(bytes).digest("hex"),bytes:Buffer.byteLength(bytes)}
}
function copy(src,dest){write(dest,fs.readFileSync(path.join(repo,src)),src)}
const map={
 "previews/field-hud/":["icons.png","prompt/Prompt-Medium.ttf","prompt/Prompt-SemiBold.ttf","prompt/OFL.txt"],
 "previews/youngleaf-field/":["ground-A.png","ground-B.png","youngleaf-B.png"],
 "art/final/quest-ui-v71/":["guild-crest.png"],
 "art/final/village-v69/":["guild-hall.png","hunter.png","healer.png","gate-guard.png","potion-seller.png"],
 "art/proposals/mage-class1/":["A.png"],
 "art/final/warrior-v8/":["idle.png"]
}
for(const [folder,list] of Object.entries(map))for(const file of list){
 const sample=!["icons.png","guild-hall.png","guild-crest.png","ground-A.png","ground-B.png"].includes(file)&&!file.startsWith("prompt/")
 copy(folder+file,(sample?"sample/":"public/art/guild/")+path.basename(file))
}
const read=p=>fs.readFileSync(path.join(kit,p),"utf8")
const common=read("../guild.css").split(/\r?\n/).filter(line=>!line.startsWith("@font-face")&&!line.startsWith("body{"))
const cutoff=common.findIndex(line=>line.startsWith("section.book{"))
if(cutoff<0)throw Error("Check source CSS boundary")
const css=common.slice(0,cutoff).join("\n").replaceAll("../field-hud/","").replaceAll("../youngleaf-field/","")+"\n"+read("controls.css")
if(css.includes("../"))throw Error("Unresolved asset")
write("public/art/guild/theme.css",css,"guild.css + kit/controls.css")
copy("previews/guild-window/kit/GuildWindow.ts","src/ui/GuildWindow.ts")
for(const file of ["A.jpg","B.jpg","member-actions.jpg","roles.jpg","review.jpg"]){
 if(fs.existsSync(path.join(view,file)))copy("previews/guild-window/"+file,"reference/"+file)
}
if(fs.existsSync(path.join(kit,"README.md")))copy("previews/guild-window/kit/README.md","README.md")
// Keep approved form stills separate from reusable UI. Reuse the packaged files by source.
const {screen}=require("../bulletin.cjs")
const relink=s=>s.replace(/(src="|url\()([.][.][^")]+)(?=["\)])/g,(_,prefix,url)=>{
 const source=path.relative(repo,path.resolve(view,url)).split(path.sep).join("/")
 const dest=Object.keys(files).find(k=>files[k].source===source)
 if(!dest)throw Error("Missing proposal asset "+source)
 return prefix+"../../"+dest
})
const {compose}=require("../compose.cjs")
const approvedCSS=relink(read("../guild.css")+"\n"+read("../bulletin.css"))
write("reference/bulletin/bulletin.css",approvedCSS,"guild.css + bulletin.css")
write("reference/compose/compose.css",approvedCSS+"\n"+relink(read("../compose.css")),"guild.css + bulletin.css + compose.css")
for(const [name,isBulletin,html] of [
 ["notices",true,screen(false)],["events",true,screen(true)],
 ["write-notice",false,compose(false)],["create-event",false,compose(true)]
]){
 const dest=(isBulletin?"reference/bulletin/":"reference/compose/")+name
 const source=isBulletin?"bulletin":"compose"
 copy("previews/guild-window/"+name+".jpg",dest+".jpg")
 const markup='<!doctype html><html lang="th"><meta charset="utf-8"><title>'+name+'</title><link rel="stylesheet" href="'+source+'.css"><body>'+relink(html)+'</body></html>'
 write(dest+".html",markup,source+".cjs")
}
// Build the independent approved view from the very same markup as the reference images.
const templates={news:screen(false),events:screen(true)}
for(const k of Object.keys(templates))templates[k]=templates[k].replace(/ src="[^"]*"/g,"")
const ts=read("GuildBulletin.ts").replace('const templates = {news:"",events:""}',()=> 'const templates = '+JSON.stringify(templates))
write("src/ui/GuildBulletin.ts",ts,"kit/GuildBulletin.ts + bulletin.cjs")
const panelCSS=read("../guild.css").split(/\r?\n/).filter(line=>!line.startsWith("body{")).join("\n")+"\n"+read("../bulletin.css")
write("public/art/guild/bulletin.css",panelCSS.replaceAll("../field-hud/prompt/","").replaceAll("../field-hud/","").replaceAll("../youngleaf-field/","")+"\n"+read("bulletin-panel.css"),"guild.css + bulletin.css + kit/bulletin-panel.css")
const code=require("node:module").stripTypeScriptTypes(read("GuildWindow.ts")).replace(/^export /gm,"")+"\nObject.assign(exports,{mountGuild,permissions});"
const doc='<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UPCLASS · Guild UI</title><style>body{background:linear-gradient(#071e20a1,#0d2626a9),url(sample/youngleaf-B.png) center/cover;margin:0;height:100vh}#host{position:absolute;inset:0}</style><body><button onclick="location.reload()">เปิดกิลด์</button><div id="host"></div><script>const exports={};\n'+code+'\n'+read("demo.js")+'</script></body></html>'
write("demo.html",doc.replace('<button onclick="location.reload()">เปิดกิลด์</button>',''),"GuildWindow.ts + demo.js")
fs.writeFileSync(path.join(out,"manifest.json"),JSON.stringify(files,null,2))
console.log(out,Object.keys(files).length,"files")
