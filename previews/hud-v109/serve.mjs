import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname,sep} from 'node:path'

const root=fileURLToPath(new URL('../../',import.meta.url))
const ext={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.ttf':'font/ttf'}
const port=Number(process.argv[2] || 5219)
const host='127.0.0.1'
// Colyseus runs on loopback with a fresh memory store. The preview never opens a real save.
import {register} from 'tsx/esm/api'
import {createRequire} from 'node:module'
import {spawns,entry} from './encounter.mjs'
register()
const {createServer:createGame}=await import('../../packages/server/src/app.ts')
const {configureFieldRoom}=await import('../../packages/server/src/rooms/config.ts')
const {C2S,S2C,ROOM_FIELD,PICKUP_RANGE}=await import('@upclass/shared')
const {ITEM,ITEM_TYPES}=await import('@upclass/shared/data/items.ts')
const {PLAYER}=await import('@upclass/shared/data/player.ts')
const {DASH}=await import('@upclass/shared/data/dash.ts')
const {WARRIOR_BASIC_COMBO:combo}=await import('@upclass/shared/data/warrior.ts')
const sdk=resolve(createRequire(import.meta.url).resolve('@colyseus/sdk'),'../../dist/colyseus.js')
const xy=([x,y])=>({x,y})
configureFieldRoom({playerSpawn:xy(entry),playerSpawnJitter:0,slimeSpawns:spawns.map(xy),youngleafSites:[],monsterBreak:true})
const game=createGame()
await game.listen(0,host)
const endpoint='ws://'+host+':'+game.transport.server.address().port
const config={endpoint,ROOM_FIELD,C2S,S2C,PICKUP_RANGE,DASH,PLAYER,combo,ITEM,ITEM_TYPES}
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
    if(pathname==='/field.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(config))
    if(pathname==='/colyseus.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(await readFile(sdk))
    const name=pathname.endsWith('/')?pathname+'index.html':pathname
    const type=ext[extname(name)]
    if(!type || (!rig.has(name)&&(!/^\/(art\/(final|proposals)|previews)\//.test(name) ||
       (/\.(mjs|html)$/.test(name)&&!/^\/previews\/hud-v109\/(index\.html|(main|world|panels|journey|traveler|hunt|encounter)\.mjs)$/.test(name)))))throw Error()
    const file=resolve(root,'.'+name)
    if(!file.startsWith(resolve(root)+sep))throw Error()
    let body=await readFile(file)
    // Expose the existing V99b layers only to this preview, with no changes to the original file.
    if(name==='/previews/warrior-rig-v99b/wardrobe.mjs')
      body=body.toString()+'\nexport {leg,armParts,pivot,torso,head,glove,sword};\n'
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(body)
  }catch{res.writeHead(404).end()}
}).listen(port,host,()=>console.log(`UPCLASS V109c http://${host}:${port}/`))
