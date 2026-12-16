// Build a portable component and an offline fixture. No runtime dependencies.
const fs=require("node:fs"),path=require("node:path")
const {pages}=require("./render.cjs")
const dir=path.resolve(process.argv[2]||path.join(require("node:os").tmpdir(),"UPCLASS-Settings-A"))
fs.mkdirSync(path.join(dir,"assets"),{recursive:true})
function asset(rel){
 const name=path.basename(rel)
 fs.copyFileSync(path.resolve(__dirname,rel),path.join(dir,"assets",name))
 return "assets/"+name
}
const read=name=>fs.readFileSync(path.join(__dirname,name),"utf8")
const css=["style.css","tabs.css","play.css"].map(read).join("\n")
 .replace(/^body.*$/gm,"").replace(/url\((\.\.\/[^)]+)\)/g,(_,p)=>"url("+asset(p)+")")
const markup=pages.map(s=>s.replace(/src="([^"]+)"/g,(_,p)=>'src="'+asset(p)+'"'))
for(const n of ["Prompt-Medium.ttf","Prompt-SemiBold.ttf","OFL.txt"])asset("../field-hud/prompt/"+n)
const bundle=read("play.js").replace("/*STAMP*/",()=> "const templates="+JSON.stringify(markup)+", theme="+JSON.stringify(css))
fs.writeFileSync(path.join(dir,"upclass-settings.js"),bundle)
for(const n of ["index.html","README.md"])fs.copyFileSync(path.join(__dirname,n),path.join(dir,n))
console.log(dir)
