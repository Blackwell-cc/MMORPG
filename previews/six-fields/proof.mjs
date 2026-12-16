// Browser verification against the actual client renderer. Never touches a player save.
import {root,read,source,render,decode,write} from "./common.mjs";
import {createServer} from "vite";
import {resolve} from "node:path";
import {mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import assert from "node:assert/strict";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
const out=mkdtempSync(resolve(tmpdir(),"field-layers-"));
console.log(out);
const vite=await createServer({cacheDir:resolve(out,"cache"),root:resolve("packages/client"),server:{host:"127.0.0.1",port:29556,strictPort:true,hmr:false},
  plugins:[{name:"layer-preview",configureServer(s){s.middlewares.use("/layer-proof",(_,res)=>{res.setHeader("Content-Type","text/html");res.end("<!doctype html><title>Map layer QA</title>")})}}]});
try{
 await vite.listen();
 await render(async page=>{
  await page.addInitScript(()=>{globalThis.process={env:{}};globalThis.__name=f=>f});
  await page.goto("http://127.0.0.1:29556/layer-proof");
  for(let n=0;n<6;n++){
    const id=source(n).id,layout=read(root+id+"/layout.json");
    const key=["pear-24","tower-23","pavilion-68","mill-49","heart-69","geode-50"][n];
    const p=layout.props.find(v=>v.id===key);
    const group=q=>q===p||(n===3&&q.id==="sails");
    const empty={...layout,props:layout.props.filter(q=>!group(q))};
    const w=compileCollision(layout),free=compileCollision(empty);
    assert(isBlocked(w,p.x,p.y,4)&&!isBlocked(free,p.x,p.y,4),id+" foot");
    const result=await page.evaluate(async ({layout,empty,p,n})=>{
      const {MapArt}=await import("/src/art/world/map-art.ts");
      const canvas=document.createElement("canvas");canvas.width=1620;canvas.height=496;
      const ctx=canvas.getContext("2d");
      const span=[820,1420,860,1120,1240,1200][n];
      const scale=540/span;
      const view={x:p.x-span/2,y:p.y-span*.68,width:span,height:496/scale};
      const stats=[];
      const wait=()=>new Promise(r=>setTimeout(r,50));
      for(const [i,scene] of [layout,empty,layout].entries()){
        const renderer=new MapArt(scene,()=>scale);
        for(let t=0;t<380;t++){
          renderer.update(view);
          const s=renderer.stats();
          if(s.ready && s.tilesLoaded>0 && s.tilesPending===0 && t>10)break;
          await wait();
        }
        await new Promise(r=>setTimeout(r,600));
        ctx.save();ctx.translate(i*540,0);ctx.beginPath();ctx.rect(0,0,540,496);ctx.clip();
        ctx.scale(scale,scale);ctx.translate(-view.x,-view.y);
        renderer.update(view);renderer.drawGround(ctx,view);renderer.drawFlat(ctx,view);
        const focus=i===2?{x:p.x,y:p.y-span*.19}:undefined;
        for(const o of renderer.depthSortables(view,focus,performance.now()))o.draw(ctx);
        ctx.restore();
        const s=renderer.stats();
        stats.push([s.propsDrawn,s.propsFaded,s.tilesFallback,s.failures]);
        renderer.dispose();
      }
      const pixels=ctx.getImageData(0,0,1620,496).data;
      let changed=0;
      for(let y=0;y<496;y++)for(let x=0;x<540;x++){
        const a=(y*1620+x)*4;
        if(Math.abs(pixels[a]-pixels[a+2160])+Math.abs(pixels[a+1]-pixels[a+2161])+Math.abs(pixels[a+2]-pixels[a+2162])>65)changed++;
      }
      return {data:canvas.toDataURL("image/jpeg",.91),stats,changed};
    },{layout,empty,p,n});
    write(out+"/"+id+".jpg",decode(result.data));
    console.log(id,result.stats,result.changed);
    assert(result.stats.every(([drawn,,fallback,bad])=>drawn>0&&!fallback&&!bad));
    assert(result.stats[2][1]>0&&result.changed>5000);
  }
 });
}finally{await vite.close()}
