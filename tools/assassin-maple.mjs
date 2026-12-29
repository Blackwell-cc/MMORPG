import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const server=await createServer({root:root+'packages/client',configFile:false,logLevel:'error',
 server:{host:'127.0.0.1',port:19582,strictPort:true,fs:{allow:[root]},hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},
 define:{__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}','process.env':'{}'}})
await server.listen()
console.log('http://127.0.0.1:19582/playtest/assassin-maple.html')
