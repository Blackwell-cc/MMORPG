import {fileURLToPath} from 'node:url';
import {WebSocketServer} from 'ws';
import {build} from 'vite';
import {spawn} from 'node:child_process';

import {extname,resolve,sep} from 'node:path';
import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';

const client=fileURLToPath(new URL('../../packages/client/',import.meta.url));

import {Meadow} from './room.mjs';

const port=Number(process.env.HUNT_PORT||5246);
function attach(server,url){
  const sockets=new WebSocketServer({server,path:'/field',maxPayload:4096,
    verifyClient:({origin,req})=>origin===url&&req.headers.host===new URL(url).host});
  sockets.on('connection',socket=>{
    const events=[],room=new Meadow((name,payload)=>events.push([name,payload]));
    events.push(['growth',room.growthView()],['inventory',{stacks:room.inventory()}]);
    room.sendCatalog();
    const methods=new Map([['move','setIntent'],['dash','dash'],['hit','attack'],['use','useItem'],['pickup','pickup'],['sell','sell'],['brew','brew']]);
    let before=performance.now(),inputs=0;
    socket.on('message',data=>{
      if(++inputs>32)return;
      try{
        const [cmd,m]=JSON.parse(data.toString());
        if(!m||typeof m!=='object')return;
        if(cmd==='hit'&&(!Number.isFinite(m.aimX)||!Number.isFinite(m.aimY)))return;
        if(cmd==='stats'||cmd==='skills')room.growthRequest(cmd,m);
        else if(methods.has(cmd))room[methods.get(cmd)](m);
        if(cmd==='pickup'||cmd==='use')room.sendLedger();
      }catch{socket.close(1008)}
    });
    const timer=setInterval(()=>{
      if(socket.readyState!==1||socket.bufferedAmount>1000000)return;
      const t=performance.now();
      room.tick(Math.min(100,t-before));before=t;inputs=0;
      socket.send(JSON.stringify({at:room.serverTime,players:[...room.players],monsters:[...room.monsters],
        drops:[...room.drops],events:events.splice(0)}));
    },33);
    socket.on('error',()=>socket.terminate());
    socket.on('close',()=>clearInterval(timer));
  });
}
const plugin={
  name:'youngleaf-local-room',enforce:'pre',
  resolveId(id){
    if(id==='virtual:loot-art')return fileURLToPath(new URL('loot-art.mjs',import.meta.url));
    if(id==='virtual:meadow')return fileURLToPath(new URL('client.mjs',import.meta.url));
  },
  transform(source,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/client/src/main.ts')){
      const local=source.replace(/async function createLink\(\)[\s\S]*?\n\}/,
        "import {FieldLink} from 'virtual:meadow'; async function createLink(){return new FieldLink()}");
      if(local===source)throw Error('Local room entry not found');
      return local;
    }
    if(path.endsWith('/art/ui/item-art.ts'))return "import {fieldIcons} from 'virtual:loot-art';\n"+source
      .replace('  [ITEM.hpPotionS]: ', '  ...fieldIcons, [ITEM.hpPotionS]: ')
      .replace('  return art ? { url: ITEM_ART + art.world', '  if(EXTRA_ITEM_ICONS[itemTypeId])return {url:EXTRA_ITEM_ICONS[itemTypeId],content:.82}; return art ? { url: ITEM_ART + art.world');
    if(path.endsWith('/logic/text-th.ts'))return source
      .replace(/helpFake: "[^"]+"/,'helpFake: "ทดสอบในเครื่อง · L ดูของดรอป ปรุงยา และขายของ · โล่หมดกด Q"');

    if(path.endsWith('/art/hud/art-hud.ts')){
      change(/circle\(p.x, p.y, 5, "#411e1c", "#fbe5b2", 1\);\s*circle\(p.x, p.y, 3.2, "#ff735d"\);/,
        'paintRadarElement(c,m.id,p.x,p.y);');
      return "import {paintRadarElement} from 'virtual:meadow';\n"+source;
    }
    if(path.endsWith('/ui/world-map.ts')){
      change('const marks = [...(self ?', 'const marks = [...paintMapElements(this.dots,world), ...(self ?');
      return "import {paintMapElements} from 'virtual:meadow';\n"+source;
    }
    if(!path.endsWith('/art/world/world.ts'))return;
    function change(a,b){
      const next=source.replace(a,b);
      if(next===source)throw Error('World adapter needs updating: '+a);
      source=next;
    }
    change('m.draw(ctx, img, now)','paintMonster(ctx,m)');
    change('paintNumbers(ctx, this.effects, now, CALM, mobs);',
      'paintNumbers(ctx, this.effects.map(e=>e.type==="hit"?{...e,x:e.x+(e.x<(this.selfView()?.x??0)?-114:82)}:e), now, CALM, mobs);');
    change('m.drawBar(ctx, now)','paintHealth(ctx,m,this.labelZoom)');
    change('for (const m of this.monsters.values()) this.drawTargetName(ctx, m, now);','');
    change('if (view.deadAt !== null && !view.burst) this.burstSlime(view, nowS());','');
    change('for (const m of this.monsters.values()) if (m.tick(now).burstNow) this.burstSlime(m, now);','');
    return "import {paintMonster,paintHealth} from 'virtual:meadow';\n"+source;
  }
};
// Local-only static server adapted from warrior-play-v99f. Use the current built-in Warrior rig.
async function start(version,port,attachRoom){
  const label='UPCLASS-Elements-'+version,endpoint='/'+version.toLowerCase()+'-ready';
  const host='127.0.0.1';
  const url='http://'+host+':'+port;
  function show(){
    if(process.argv.includes('--open')&&process.platform==='win32'){
      spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).unref();
    }
  }
  if(process.argv.includes('--open')){
    const existing=await fetch(url+endpoint,{signal:AbortSignal.timeout(1200)}).catch(()=>null);
    if(existing?.ok&&(await existing.text())===label){
      show();process.exit(0);
    }
  }
  const bundle=await build({
    root:client,configFile:false,publicDir:false,logLevel:'error',plugins:[plugin],
    build:{write:false,copyPublicDir:false,reportCompressedSize:false,assetsInlineLimit:0}
  });
  const files=new Map();
  for(const item of [bundle].flat().flatMap(b=>b.output)){
    files.set('/'+item.fileName,item.type==='chunk'?item.code:item.source);
  }
  if(!files.has('/index.html'))throw Error('Missing client entry');
  const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
    '.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml',
    '.ttf':'font/ttf','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav'};
  const publicRoot=await realpath(resolve(client,'public'));
  const server=createServer(async(req,res)=>{
    try{
      if(req.headers.host!==host+':'+port||!['GET','HEAD'].includes(req.method))return res.writeHead(403).end();
      const path=decodeURIComponent(new URL(req.url,url).pathname);
      const key=path==='/'?'/index.html':path;
      if(key==='/favicon.ico')return res.writeHead(204).end();
      if(key===endpoint)return res.writeHead(200,{'Content-Type':'text/plain'}).end(label);
      const mime=types[extname(key)];
      let body=files.get(key);
      if(!body&&mime&&/^\/(art|audio)\//.test(key)){
        const asset=await realpath(resolve(publicRoot,key.slice(1)));
        if(!asset.startsWith(publicRoot+sep))throw Error('outside public art');
        body=await readFile(asset);
      }
      if(!mime||!body)throw Error('not found');
      res.writeHead(200,{'Content-Type':mime,'Cache-Control':key==='/index.html'?'no-store':'private, max-age=600',
        'X-Content-Type-Options':'nosniff','Content-Security-Policy':"connect-src 'self' data: blob:; frame-ancestors 'none'"});
      res.end(req.method==='HEAD'?undefined:body);
    }catch{res.writeHead(404).end()}
  });
  attachRoom?.(server,url);
  server.listen(port,host,()=>{console.log(label+' '+url);show()});
}
await start('YoungleafBands',port,attach);
