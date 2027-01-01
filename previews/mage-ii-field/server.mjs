import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {WebSocketServer} from 'ws'
import {Hunt} from './room.mjs'
import {extname,join,dirname,sep} from 'node:path'

const frostfire=process.argv.includes('--frostfire')
const phoenix=process.argv.includes('--phoenix')
const port=frostfire?5552:phoenix?5551:5546,host='127.0.0.1',address='http://'+host+':'+port+'/'
const root=join(dirname(process.argv[1]),'play')+sep
const types={'.ts':'text/javascript','.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.txt':'text/plain'}
const server=createServer(async(req,res)=>{
 const name=req.url.split('?')[0].slice(1)||'index.html'
 if(name==='mage-ii-ready')return res.end('UPCLASS-Mage-II-Field')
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
 if(err.code==='EADDRINUSE'&&await fetch(address+'mage-ii-ready').then(r=>r.text()).catch(()=>null)==='UPCLASS-Mage-II-Field')return ready()
 console.error(err);process.exitCode=1
})
// No shared room, no account. Clients only send intents and never supply
// damage, timestamps or movement distances.
const sockets=new WebSocketServer({server,path:'/hunt',maxPayload:512,perMessageDeflate:false,
 verifyClient:({origin,req})=>origin===address.slice(0,-1)&&req.headers.host===host+':'+port})
sockets.on('connection',ws=>{
 const game=new Hunt(frostfire?'frostfire':phoenix)
 let last=performance.now(),dirty=true,suspended=false
 ws.on('message',(data,binary)=>{
   if(binary)return
   let msg
   try{msg=JSON.parse(data.toString())}catch{return}
   if(msg?.op==='visibility'){
     suspended=msg.hidden===true;last=performance.now()
     if(suspended)game.input({op:'clear'})
   }else game.input(msg)
   dirty=true
 })
 const tick=()=>{
   const now=performance.now(),elapsed=Math.min(80,now-last)
   last=now
   if(suspended)return
   if(!game.paused){game.advance(elapsed*(game.slow?.25:1));dirty=true}
   if(dirty&&ws.readyState===1&&ws.bufferedAmount<50000){
     ws.send(JSON.stringify(game.snapshot()));dirty=false
   }
 }
 const timer=setInterval(tick,1000/60)
 ws.on('close',()=>clearInterval(timer))
 ws.on('error',()=>ws.terminate())
 tick()
})
server.listen(port,host,ready)
