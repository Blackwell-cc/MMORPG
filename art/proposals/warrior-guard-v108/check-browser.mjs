// Browser parity check. Uses the same Playwright installation as the V108 preview.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const require=createRequire(new URL('../../../previews/npc-motion-v71/package.json',import.meta.url));
const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
  const page=await browser.newPage();
  const bundle=await build({absWorkingDir:root,entryPoints:['art/proposals/warrior-guard-v108/entry.mjs'],
    write:false,bundle:true,treeShaking:false,format:'esm',target:'es2022'});
  const modules=[bundle.outputFiles[0].contents,readFileSync(new URL('./guard-v108.mjs',import.meta.url))]
    .map(bytes=>'data:text/javascript;base64,'+Buffer.from(bytes).toString('base64'));
  const results=await page.evaluate(async urls=>{
    const [original,kit]=await Promise.all(urls.map(url=>import(url)));
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    function render(module,calm,bits,face,age){
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,512,512);
      const t=.432+age;
      const view={x:256,y:366,start:0,rank:5,until:10,hitAt:1.85};
      if(age<0){
        c.save();module.guardStrike.ground(c,t,{cast:view,contact:null},calm);
        c.translate(view.x,view.y);c.scale(.28*face,.28);
        module.guardStrike.edge(c,t,{rig:module.wardPose(t),bits},calm);c.restore();
      }else if(module===original){
        const params={...view,hitAge:age>=1.85?age-1.85:Infinity,left:10-age};
        module.paintSigil(c,age,params,calm);module.paintShell(c,age,params,calm);
      }else{
        module.paintWard(c,'ground',age,view,calm);module.paintWard(c,'front',age,view,calm);
      }
      return new Uint32Array(c.getImageData(0,0,512,512).data.buffer);
    }
    let frames=0;
    for(const calm of [true,false])for(const face of [-1,1])for(const bits of [0,15]){
      for(const age of [-.21,-.04,0,.21,1.2,1.97,9.88,10]){
        const a=render(original,calm,bits,face,age),b=render(kit,calm,bits,face,age);
        if(!a.every((v,i)=>v===b[i])||b.some(v=>v!==0)!==(age<10))throw Error('Pixel mismatch at '+age);
        frames++;
      }
    }
    const ctx=new OfflineAudioContext(1,88200,44100);
    kit.warmGuard();
    for(const [t,part] of kit.guardStrike.cues)kit.guardStrike.audio(ctx,part,t,0);
    const samples=(await ctx.startRendering()).getChannelData(0);
    return {frames,audio:[.06,.32,.54].map(t=>samples.slice(t*44100,(t+.06)*44100).some(v=>Math.abs(v)>.001))};
  },modules);
  assert.deepEqual(results,{frames:64,audio:[true,true,true]});
  console.log('PASS Chrome, 64 matching Canvas frames, 3 audio cues, expiry, left/right, calm, starter and wolf kits');
}finally{await browser.close()}
