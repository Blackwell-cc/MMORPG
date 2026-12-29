import {createRequire} from 'node:module'
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import fs from 'node:fs'
const dir=dirname(fileURLToPath(import.meta.url))
const root=resolve(dir,'../../..').replaceAll('\\','/')
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const {createServer}=await import(pathToFileURL(resolve(process.env.VITE_ROOT||root,'node_modules/vite/dist/node/index.js')))
const server=await createServer({root:root+'/packages/client',configFile:false,optimizeDeps:{noDiscovery:true,include:[]},resolve:{alias:[{find:'@upclass/shared',replacement:root+'/packages/shared/src'}]},server:{host:'127.0.0.1',port:19259,strictPort:true,fs:{allow:[root]},hmr:false},logLevel:'error',define:{'process.env':{}}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.message))
 page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,140))})
 await page.goto('http://127.0.0.1:19259/@fs/'+dir.replaceAll('\\','/')+'/capture.html')
 await page.waitForFunction(()=>window.finished||window.problem,null,{timeout:45000})
 const error=await page.evaluate(()=>window.problem)
 if(error)throw Error(error)
 const a=await page.evaluate(()=>window.assets)
 console.log(a.height,a.scenes.length,a.poses.length)
 fs.writeFileSync(resolve(dir,'atlas.js'),'window.atlas='+JSON.stringify(a)+';\n')
}finally{await browser.close();await server.close()}
