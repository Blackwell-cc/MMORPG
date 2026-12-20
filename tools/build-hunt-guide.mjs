// Run with Node 24 from the repository root. Creates a portable, read-only build of the real Atlas.
import {build,loadConfigFromFile} from "vite";
import {resolve,join} from "node:path";
import {cpSync,mkdirSync,writeFileSync,readFileSync} from "node:fs";
const root=resolve("packages/client"), out=resolve(process.argv[2]||"packages/client/dist-hunt");
for(const name of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","AMBER_BRIDGE","CRYSTAL_CAVERN","WINDMILL"])process.env["UPCLASS_"+name]="1";
const {config}=await loadConfigFromFile({command:"build",mode:"production"},join(root,"vite.config.ts"));
const output=await build({root,base:"./",configFile:false,define:config.define,publicDir:false,logLevel:"warn",
  build:{write:false,assetsInlineLimit:0,rolldownOptions:{input:join(root,"hunt-guide.ts"),output:{entryFileNames:'guide.js',codeSplitting:false}}}});
const files=output.output;
mkdirSync(out,{recursive:true});
for(const item of files){
  if(item.type==="chunk"){
    const entry=readFileSync(join(root,"hunt-guide.html"),"utf8").replace('src="./hunt-guide.ts"','').replace("</script>",()=>item.code.replaceAll('url("/art/','url("./art/').replaceAll('url(\'/art/','url(\'./art/').replaceAll("</script","<\\/script")+"</script>");
    writeFileSync(join(out,"index.html"),entry);
  }else{
    mkdirSync(join(out,"assets"),{recursive:true});
    writeFileSync(join(out,item.fileName),item.source);
  }
}
for (const key of [
  "atlas/patch1.webp","meadow-hands","outfit03","v71/map","v93/items/ui/jelly-48@2x.png",
  "v93-extra/tracker-sword.png","v93-extra/tracker-shield.png","v93-extra/traveler-shield.png",
  "youngleaf/concepts.png","youngleaf/icons"
])cpSync(join(root,"public/art",key),join(out,"art",key),{recursive:true});
