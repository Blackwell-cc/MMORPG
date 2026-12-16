// Package the same Vite bundle and art into a double-clickable file.
// Only the portable version supplies mageURL. No local server or fetch shim.
import {join,extname} from 'node:path'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
export function portable(dest){
 const base=join(dest,'play')
 const file=name=>readFileSync(join(base,name))
 const types={'.png':'image/png','.webp':'image/webp','.json':'application/json'}
 const assets={}
 for(const path of readdirSync(base,{recursive:true,withFileTypes:false})){
   const type=types[extname(path)]
   if(type)assets[path.replaceAll('\\','/')]=[type,file(path).toString('base64')]
 }
 let html=file('index.html').toString()
 const js=html.match(/src="([^"]+\.js)"/)[1],css=html.match(/href="([^"]+\.css)"/)[1]
 const script=file(js).toString()
 const bootstrap='('+function(data){
   const urls=new Map()
   globalThis.mageURL=url=>{
     const k=url.replace(/^\//,'')
     if(!Object.hasOwn(data,k))return undefined
     if(!urls.has(k)){
       const [type,encoded]=data[k]
       const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))
       urls.set(k,URL.createObjectURL(new Blob([bytes],{type})))
       data[k]=null
     }
     return urls.get(k)
   }
 }.toString()+')('+JSON.stringify(assets)+');\n'
 const style=file(css).toString().replace('/prompt.ttf','data:font/ttf;base64,'+file('prompt.ttf').toString('base64'))
 html=html.replace(/<script type="module"[^>]*><\/script>/,()=>'<script type="module">'+bootstrap+script.replace(/<\/script/gi,'<\\/script')+'</script>')
   .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+style+'</style>')
   .replace('</body>',()=>'<template id="credits">'+file('OFL.txt').toString().replaceAll('<','&lt;')+'</template></body>')
 writeFileSync(join(dest,'Mage-Field.html'),html)
}
