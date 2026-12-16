import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname} from 'node:path'

const port=5316,host='127.0.0.1',address='http://'+host+':'+port+'/'
const root=fileURLToPath(new URL('./play/',import.meta.url))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.txt':'text/plain'}
const server=createServer(async(req,res)=>{
 const name=req.url.split('?')[0].slice(1)||'index.html'
 if(name==='mage-ready')return res.end('UPCLASS-Mage-Field')
 const type=types[extname(name)]
 if(!type||!/^([\w.-]+\/)*[\w.-]+$/.test(name)||name.includes('..')||!['GET','HEAD'].includes(req.method)){
   res.writeHead(404).end();return
 }
 try{
   const data=await readFile(root+name)
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(data)
 }catch{res.writeHead(404).end()}
})
function ready(){
 console.log(address)
 if(process.argv.includes('--open')&&process.platform==='win32')
   spawn('explorer.exe',[address],{windowsHide:true,detached:true,stdio:'ignore'}).unref()
}
server.on('error',async err=>{
 if(err.code==='EADDRINUSE'&&await fetch(address+'mage-ready').then(r=>r.text()).catch(()=>null)==='UPCLASS-Mage-Field')return ready()
 console.error(err);process.exitCode=1
})
server.listen(port,host,ready)
