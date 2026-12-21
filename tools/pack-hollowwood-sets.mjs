// Pack transparent Image Gen atlases into lazily loaded UI/rig textures.
// Same Playwright & Edge prerequisite as tools/hollowwood-fit.mjs.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const target="data/Monster/loot/hollowwood-01/sets/";
mkdirSync(target,{recursive:true});
const masters="art/final/hollowwood-sets/";
const accepted="coord/hollowwood-class-kit/icons-v1/";
const atlases=[
  [masters+"maple.png",512,["maple-helm","maple-hat","maple-wall","maple-book","maple-legs","scarlet-mantle"]],
  [masters+"slate.png",418,["slate-hat","slate-hood","slate-quiver","slate-saber","slate-staff","slate-bow","slate-body","slate-legs","shale-wall"]],
  [accepted+"slate-guard.png",480,["slate-helm"]],
  [accepted+"maple-stalker.png",480,["maple-hood"]],
  [accepted+"silk-quiver.png",480,["maple-quiver"]],
];
const browser=await chromium.launch({channel:"msedge"});
try {
  const page=await browser.newPage();
  for (const [path,size,names] of atlases){
    const packed=await page.evaluate(async ({url,size,n})=>{
      const img=new Image();img.src=url;await img.decode();
      const edge=n===1?img.width:size;
      if(img.width!==(n===1?1:3)*edge||img.height*img.width!==n*edge*edge)throw Error("Unexpected atlas");
      return Array.from({length:n},(_,i)=>{
        const el=document.createElement("canvas");
        el.width=el.height=size;
        const c=el.getContext("2d");c.imageSmoothingQuality="high";
        c.drawImage(img,(i%3)*edge,Math.floor(i/3)*edge,edge,edge,0,0,size,size);
        return el.toDataURL().split(",")[1];
      });
    },{url:"data:image/png;base64,"+readFileSync(path).toString("base64"),size,n:names.length});
    names.forEach((id,i)=>writeFileSync(target+"hw-"+id+".png",Buffer.from(packed[i],"base64")));
  }
} finally {await browser.close()}
