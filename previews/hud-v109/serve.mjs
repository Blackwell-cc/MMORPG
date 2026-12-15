import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname,sep} from 'node:path'

const root=fileURLToPath(new URL('../../',import.meta.url))
const ext={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.ttf':'font/ttf'}
const port=Number(process.argv[2] || 5219)
const host='127.0.0.1'
createServer(async(req,res)=>{
  try{
    const {pathname,search}=new URL(req.url,'http://localhost')
    if(pathname==='/')return res.writeHead(302,{location:'/previews/hud-v109/'+search}).end()
    const name=pathname.endsWith('/')?pathname+'index.html':pathname
    const type=ext[extname(name)]
    if(!type || !/^\/(art\/(final|proposals)|previews)\//.test(name) ||
       (/\.(mjs|html)$/.test(name)&&!/^\/previews\/hud-v109\/(index\.html|(main|world|panels|journey)\.mjs)$/.test(name)))throw Error()
    const file=resolve(root,'.'+name)
    if(!file.startsWith(resolve(root)+sep))throw Error()
    const body=await readFile(file)
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(body)
  }catch{res.writeHead(404).end()}
}).listen(port,host,()=>console.log(`UPCLASS V109 http://${host}:${port}/`))
