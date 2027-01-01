// Optional localhost viewer. The standalone index also works offline.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const file=path.resolve(process.argv[2]||path.join(__dirname,'dist'),'index.html')
http.createServer((req,res)=>{
 if(!['/','/index.html'].includes(req.url)||!['HEAD','GET'].includes(req.method)){res.writeHead(404);res.end();return}
 const page=fs.readFileSync(file)
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':page.length})
 res.end(req.method==='HEAD'?undefined:page)
}).listen(5569,'127.0.0.1')
