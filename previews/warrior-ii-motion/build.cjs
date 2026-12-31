const fs = require("node:fs");
const path = require("node:path");
const build = require("esbuild");
process.chdir(__dirname);
const entry = process.argv.includes("--attack") ? "attack" : "stage";
const out = path.resolve(process.argv[2] || "Warrior-II.html");
const bundle=build.buildSync({entryPoints:[entry+".js"],bundle:true,write:false,minify:true,format:"iife",target:"es2022"}).outputFiles[0].text;
const html=fs.readFileSync(entry+".html","utf8").replace(/@file\(([^)]+)\)/g,(_,f)=>{
  const type={webp:"image/webp",png:"image/png",ttf:"font/ttf"}[f.split(".").pop()];
  return "data:"+type+";base64,"+fs.readFileSync(f).toString("base64");
}).replace("/*script*/",()=>bundle);
fs.writeFileSync(out,html);
console.log(out,html.length);
