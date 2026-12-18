import {createServer} from "vite";
import {resolve} from "node:path";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
const dir=mkdtempSync(resolve(tmpdir(),"upclass-mapwalk-"));
const port="29667";
const vite=await createServer({root:resolve("packages/client"),server:{host:"127.0.0.1",port:29558,strictPort:true,hmr:false}});
const game=spawn(process.execPath,["--import","tsx","tools/e2e/test-server.mts","--port",port,"--save",resolve(dir,"test.sqlite")],{stdio:["ignore","pipe","inherit"]});
try{
 await new Promise((ok,fail)=>{
  game.stdout.on("data",x=>{if(x.toString().includes("ws://localhost:"+port))ok()});
  game.on("exit",()=>fail(Error("game closed")));
  setTimeout(()=>fail(Error("timeout")),20000).unref();
 });
 await vite.listen();
 console.log("test folder",dir);
 const runner=spawn(process.execPath,["tools/e2e/two-players.mjs","--only","mapwalk","--client","http://127.0.0.1:29558","--port",port,"--out",dir],{stdio:"inherit"});
 const [status]=await once(runner,"exit");
 if(status!==0)throw Error("mapwalk "+status);
}finally{game.kill();await vite.close()}
