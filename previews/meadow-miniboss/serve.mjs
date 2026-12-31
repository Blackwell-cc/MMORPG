import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const arena=read('arena.js').replace(/art\('([^']+)'\)/g,(_,file)=>{
  const url=new URL('../../'+file,import.meta.url);
  let bytes;
  try{bytes=readFileSync(url)}
  catch{bytes=execFileSync('git',['show','HEAD:'+file],{cwd:new URL('../../',import.meta.url),maxBuffer:4000000})}
  return "art('data:image/"+file.split('.').pop()+";base64,"+bytes.toString('base64')+"')";
}).replace("i.src='../../'+path","i.src=path");
const html=read('index.html').replace('<script src="design.js"></script><script src="arena.js"></script>',()=>'<script>'+read('design.js')+'\n'+arena+'</script>');
const page=Buffer.from(html);
const port=19657;
const server=createServer((req,res)=>{
 if(req.url!=='/'||!['GET','HEAD'].includes(req.method)){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':page.length,'Cache-Control':'no-store'});
 res.end(req.method==='HEAD'?undefined:page);
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
