// Local-only trial, no accounts, persistence, rewards or gameplay backend.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {html} from './build.mjs';
import {Fight,records} from './rules.mjs';
const sessions=new Map();
const port=Number(process.env.BREAK_PORT||5239),host='127.0.0.1:'+port;
createServer((req,res)=>{
  const send=(status,body='',type='application/json')=>{
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});res.end(body);
  };
  if(req.headers.host!==host)return send(403);
  if(req.method==='GET'&&req.url==='/')return send(200,html,'text/html');
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-trial']!=='1')return send(404);
  const now=performance.now();
  for(const [key,s] of sessions)if(now-s.last>180000)sessions.delete(key);
  const match=req.url.match(/^\/start\/([0-5])\/([01])$/);
  if(match){
    const i=Number(match[1]),id=randomUUID();
    if(sessions.size>=32)sessions.delete(sessions.keys().next().value);
    sessions.set(id,{fight:new Fight(i,match[2]==='1'?records[i].design.level:1),start:now,last:now});
    return send(200,JSON.stringify({id}));
  }
  const cmd=req.url.match(/^\/(basic|skill|sync)\/([a-f0-9-]{36})$/);
  const s=cmd&&sessions.get(cmd[2]);
  if(!s)return send(404);
  s.last=now;
  const f=s.fight,at=Math.floor(now-s.start);
  if(cmd[1]==='sync')f.advance(at);
  else f.input(cmd[1],at);
  send(200,JSON.stringify({at,events:f.events,ready:f.ready,skillReady:f.skillReady,alive:f.alive}));
}).listen(port,'127.0.0.1',()=>console.log('http://'+host));
