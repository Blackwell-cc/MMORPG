import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const here=f=>new URL(f,import.meta.url)
const {parts,canvas:[w,h],origin:[x,y],scale}=JSON.parse(readFileSync(here('short-sleeve.json')))
const colors={left:'#ce3b71',chest:'#04775f',right:'#3756c5'}
const svg=[`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>UPCLASS • short sleeve cut lines and pivots • hide before export</title>`]
for(const [name,{cut,anchor:[ax,ay],angle}] of Object.entries(parts)){
 const color=colors[name]
 svg.push(`<g id="${name}" stroke="${color}" stroke-width="4">
 <path d="${cut}" fill="${color}" fill-opacity=".085" stroke-dasharray="12 5"/>
 <g transform="translate(${x+ax/scale} ${y+ay/scale})">
  <circle r="21" fill="white" fill-opacity=".7"/>
  <path d="M-33 0H33 M0 -33V33" />
  <path transform="rotate(${name==='chest'?-90:angle})" d="M34 0H134 L120 -8 M134 0L120 8" fill="none"/>
 </g>
</g>`)
}
const output=svg.join('\n')+'\n</svg>\n'
if(process.argv.includes('--write'))writeFileSync(here('guide.svg'),output)
else assert.equal(readFileSync(here('guide.svg'),'utf8').replaceAll('\r',''),output)
