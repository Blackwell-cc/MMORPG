import { createServer } from 'vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const server=await createServer({
 root:root+'packages/client',mode:'queen-fit',configFile:false,
 optimizeDeps:{noDiscovery:true,include:[]},
 cacheDir:root+'node_modules/.furnace-vite',
 define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},
 server:{host:'127.0.0.1',port:19654,strictPort:true,hmr:false,fs:{allow:[root]}},
});
await server.listen();
console.log(server.resolvedUrls.local[0]+'playtest/furnace-fit.html');
