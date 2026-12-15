import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname,sep} from 'node:path'

const root=fileURLToPath(new URL('../../',import.meta.url))
const ext={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.ttf':'font/ttf'}
const port=Number(process.argv[2] || 5219)
const host='127.0.0.1'
const rig=new Set([
  '/art/raw/warrior-v2/rig.png',
  '/previews/warrior-rig-v99/skeleton.mjs',
  '/previews/warrior-gait-v99c/gait.mjs',
  '/previews/warrior-play-v99f/poses.mjs',
  '/previews/warrior-play-v99e/poses.mjs',
  '/previews/warrior-rig-v99b/wardrobe.mjs'
])
createServer(async(req,res)=>{
  try{
    const {pathname,search}=new URL(req.url,'http://localhost')
    if(pathname==='/')return res.writeHead(302,{location:'/previews/hud-v109/'+search}).end()
    const name=pathname.endsWith('/')?pathname+'index.html':pathname
    const type=ext[extname(name)]
    if(!type || (!rig.has(name)&&(!/^\/(art\/(final|proposals)|previews)\//.test(name) ||
       (/\.(mjs|html)$/.test(name)&&!/^\/previews\/hud-v109\/(index\.html|(main|world|panels|journey|traveler)\.mjs)$/.test(name)))))throw Error()
    const file=resolve(root,'.'+name)
    if(!file.startsWith(resolve(root)+sep))throw Error()
    let body=await readFile(file)
    // Expose the existing V99b layers only to this preview, with no changes to the original file.
    if(name==='/previews/warrior-rig-v99b/wardrobe.mjs')
      body=body.toString()+'\nexport {leg,armParts,pivot,torso,head,glove,sword};\n'
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(body)
  }catch{res.writeHead(404).end()}
}).listen(port,host,()=>console.log(`UPCLASS V109b http://${host}:${port}/`))
