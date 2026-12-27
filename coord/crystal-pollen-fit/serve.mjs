// Local-only review. Uses game artwork and data without an account or save.
import {createServer,normalizePath} from "vite";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
const root=normalizePath(resolve(fileURLToPath(new URL("../../",import.meta.url))));
const server=await createServer({
  root:root+"/packages/client",
  configFile:false,
  resolve:{alias:[{find:"@upclass/shared",replacement:root+"/packages/shared/src"}]},
  server:{host:"127.0.0.1",port:19253,strictPort:true,fs:{allow:[root]}},
  logLevel:"warn",define:{"process.env":{}}
});
await server.listen();
console.log(encodeURI("http://127.0.0.1:19253/@fs/"+root+"/coord/crystal-pollen-fit/try.html"));
