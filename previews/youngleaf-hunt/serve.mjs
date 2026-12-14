import {fileURLToPath} from 'node:url';
import {WebSocketServer} from 'ws';
import {servePreview} from '../warrior-play-v99f/serve.mjs';
import {Meadow} from './room.mjs';

const port=Number(process.env.HUNT_PORT||5244);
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
    if(path.endsWith('/fake/fake-link.ts'))return "export {FieldLink as FakeLink} from 'virtual:meadow';";
    if(path.endsWith('/art/ui/item-art.ts'))return "import {fieldIcons} from 'virtual:loot-art';\n"+source
      .replace('  [ITEM.hpPotionS]: ', '  ...fieldIcons, [ITEM.hpPotionS]: ')
      .replace('  return art ? { url: ITEM_ART + art.world', '  if(EXTRA_ITEM_ICONS[itemTypeId])return {url:EXTRA_ITEM_ICONS[itemTypeId],content:.82}; return art ? { url: ITEM_ART + art.world');
    if(path.endsWith('/logic/text-th.ts'))return source
      .replace(/helpFake: "[^"]+"/,'helpFake: "ทดสอบในเครื่อง · L ดูของดรอป ปรุงยา และขายของ · โล่หมดกด Q"');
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
    change('for (const m of this.monsters.values()) this.drawTargetName(ctx, m);','');
    change('if (view.deadAt !== null && !view.burst) this.burstSlime(view, nowS());','');
    change('for (const m of this.monsters.values()) if (m.tick(now).burstNow) this.burstSlime(m, now);','');
    return "import {paintMonster,paintHealth} from 'virtual:meadow';\n"+source;
  }
};
await servePreview('Youngleaf',port,new URL('../warrior-play-v99g/profile.mjs',import.meta.url),[plugin],attach);
