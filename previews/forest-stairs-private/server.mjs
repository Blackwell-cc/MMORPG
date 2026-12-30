import {kit} from "./tuning.mjs";
import {spawn} from 'node:child_process';
import {readFileSync} from "node:fs";
import {randomBytes} from "node:crypto";
import {createServer} from "node:http";
import {WebSocketServer} from "ws";
import {Arena,tick} from "./arena.mjs";

const read=file=>readFileSync(new URL(file,import.meta.url));
const base='/'+randomBytes(24).toString('hex')+'/';
const art=read('../forest-stairs-animation/motion.js').toString();
if(!art.includes('function hud('))throw Error("Missing Queen art");
const resources=new Map([
 ['', ['text/html; charset=utf-8',read('index.html').toString().replace('/*spec*/',JSON.stringify(kit))]],
 ['play.js',['text/javascript; charset=utf-8',art.split('function hud(')[0]+read('effects.js')+read('play.js')]],
 ['painters.js',['text/javascript; charset=utf-8',read('../../packages/client/src/art/world/codex/painters.js')]],
 ...['hit-spark','blunt-hit'].map(id=>[id+'.png',['image/png',read('../../packages/client/public/art/v62/fx/'+id+'.png')]]),
 ['field.jpg',['image/jpeg',read('field.jpg')]],
 ['warrior.png',['image/png',read('warrior.png')]],
 ['queen.png',['image/png',read('../forest-stairs-boss/queen.png')]]
]);
let host;
const http=createServer((req,res)=>{
 const item=req.method==='GET'&&req.headers.host===host&&req.url.startsWith(base)&&resources.get(req.url.slice(base.length));
 if(!item){res.writeHead(404);res.end();return}
 res.writeHead(200,{'content-type':item[0],'cache-control':'no-store','referrer-policy':'no-referrer',
  'content-security-policy':"default-src 'self'; frame-ancestors 'none'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src ws://"+host});
 res.end(item[1]);
});
const ws=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
let socket,room=new Arena(),paused=false;
function snapshot(){
 if(socket?.readyState===1&&socket.bufferedAmount<64000)socket.send(JSON.stringify({...room,paused}));
}
http.on('upgrade',(req,stream,head)=>{
 if(req.headers.host!==host||req.headers.origin!=='http://'+host||req.url!==base+'fight')return stream.destroy();
 ws.handleUpgrade(req,stream,head,s=>{
  s.on('error',()=>s.terminate());
  if(socket){s.close(4001,'occupied');return}
  socket=s;
  s.on('close',()=>{if(socket===s){socket=null;paused=room.status==='playing';room.input={};room.p.goal=null}});
  s.on('message',data=>{
   let msg;
   try{msg=JSON.parse(data)}catch{return}
   if(!msg||typeof msg.key!=='string')return;
   if(msg.key==='start'){
    room=new Arena([1,2,3].includes(msg.phase)?msg.phase:1,[1,3,10].includes(msg.power)?msg.power:1,[1,3,5].includes(msg.size)?msg.size:1);
    room.start();paused=false;
   }else if(msg.key==='pause'&&room.status==='playing'){
    paused=!!msg.value;room.input={};room.p.goal=null;room.until=0;
   }else if(!paused)room.message(msg);
   snapshot();
  });
  snapshot();
 });
});
let last=performance.now(),remain=0;
setInterval(()=>{
 const now=performance.now(),dt=now-last;last=now;
 if(!socket||paused||room.status==='ready'||(room.status==='victory'&&room.t>=room.scene.end)||(room.status==='lost'&&room.t>=room.endFx)||room.status==='timeout')return;
 remain+=Math.min(dt,200);
 if(remain>=tick){
  while(remain>=tick){room.step();remain-=tick}
  snapshot();
 }
},10);
http.listen(0,'127.0.0.1',()=>{
 host="127.0.0.1:"+http.address().port;
 const url="http://"+host+base;
 console.log(url);
 if(process.argv.includes('--open')&&process.platform==='win32'){
  spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).on("error",()=>console.log("Open the link above."));
 }
});
