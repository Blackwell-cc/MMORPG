import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {adaptWardrobe} from '../archer-a-rig/wardrobe-bridge.mjs'
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../..')
const require=createRequire(import.meta.url)
const {build}=require(process.env.UPCLASS_ESBUILD||'esbuild')
const sources={
 archer:'previews/archer-stills-v1/a.png',field:'coord/screens-archer-a/field.webp',
 approved:'previews/assassin-concept/02-A-intermediate.png',partsAtlas:'previews/assassin-rig/parts.png',
 face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',shadow:'art/final/warrior-v8/shadow.png',
 ...Object.fromEntries(['hunter','mantles','scholar','atlas-jacket','atlas-sky'].map(k=>[k,'previews/archer-a-rig/'+k+'.png']))
}
const data=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(path.join(root,file)).toString('base64')
const bridge={name:'shared-wardrobe',setup(b){b.onLoad({filter:/[\\/]warrior-rig-v99b[\\/]wardrobe\.mjs$/},a=>({contents:adaptWardrobe(fs.readFileSync(a.path,'utf8')),loader:'js'}))}}
const bundle=await build({entryPoints:[path.join(dir,'viewer.mjs')],bundle:true,write:false,format:'esm',plugins:[bridge],charset:'utf8',platform:'browser',target:'es2022'})
const template=fs.readFileSync(path.join(dir,'viewer.html'),'utf8').replace('<script>__SCRIPT__','<script type="module">__SCRIPT__')
const html=template.replace('__FONT__',()=>data('packages/client/public/art/v62/fonts/Prompt-Medium.ttf','font/ttf'))
 .replace('__ART__',()=>JSON.stringify(Object.fromEntries(Object.entries(sources).map(([k,file])=>[k,data(file,file.endsWith('.webp')?'image/webp':'image/png')]))))
 .replace('__SCRIPT__',()=>bundle.outputFiles[0].text)
const destination=path.resolve(process.argv[2]||path.join(dir,'review.html'))
fs.mkdirSync(path.dirname(destination),{recursive:true})
fs.writeFileSync(destination,html+'\n<!-- Prompt\n'+fs.readFileSync(path.join(root,'previews/field-hud/prompt/OFL.txt'),'utf8')+'\n-->')
console.log(destination,fs.statSync(destination).size)
