const {createServer}=require("node:http")
const fs=require("node:fs"), path=require("node:path")
const file=path.resolve(process.argv[2]||__dirname,"Cleric-II.html")
fs.accessSync(file)
const port=Number(process.env.PORT||5562)
createServer((req,res)=>{
 const page=(req.url||"/").split("?")[0]
 if(page==="/favicon.ico"){res.writeHead(204);res.end();return}
 if(!["/","/Cleric-II.html"].includes(page)||!["GET","HEAD"].includes(req.method)){
  res.writeHead(404);res.end();return
 }
 res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Length":fs.statSync(file).size})
 if(req.method==="HEAD")res.end()
 else fs.createReadStream(file).pipe(res)
}).listen(port,"127.0.0.1",()=>console.log("http://127.0.0.1:"+port+"/"))
