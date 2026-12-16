import {build} from 'esbuild'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
export const dir=fileURLToPath(new URL('./',import.meta.url))
export const bridge={
  name:'read-only-warrior-slots',
  setup(b){
    b.onLoad({filter:/warrior-rig-v99b[\\/]wardrobe\.mjs$/},args=>{
      // Expose the exact existing private slot painters in this preview bundle only.
      const src=fs.readFileSync(args.path,'utf8')
      return {contents:src+'\nexport {head,torso,leg,boot,armParts,sword,shield,glove};',loader:'js'}
    })
  }
}
export async function bundle(file,format='esm'){
  return (await build({entryPoints:[dir+file],format,bundle:true,write:false,
    plugins:[bridge],platform:'browser',target:'es2022',charset:'utf8',minify:format==='iife'})).outputFiles[0].text
}
export async function moduleFor(file){
  const js=await bundle(file)
  return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
}
