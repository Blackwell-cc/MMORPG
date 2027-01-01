// Mounted only by this loopback Vite server. Reuse the class-II trial controls,
// prediction and the existing server-confirmed impact queue without changing game files.
import { readFileSync } from 'node:fs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
const name='virtual:shadow-fang-06'
function rig(){
 const engine=read('../../packages/client/src/art/world/codex/assassin/assassin.mjs')
 const fx=read('../shadow-fang-fx-05/venom.js')
 const end=engine.indexOf('function whirl('),stop=fx.indexOf('// Review target only.')
 if(end<1||stop<1)throw Error('Check approved Shadow Fang sources')
 return [
  'export async function createFang(sources){',
  engine.slice(0,end),
  read('../shadow-fang-rig-03/motion.js'),read('../shadow-fang-rig-03/fang.js'),
  read('../shadow-fang-attack-04/combo.js'),fx.slice(0,stop),read('field.js'),'}'
 ].join('\n')
}
export function fangPlugin(){
 return {
  name:'shadow-fang-field',enforce:'pre',apply:'serve',
  resolveId(id){if(id===name)return '\0'+id},
  load(id){if(id==='\0'+name)return rig()},
  transform(src,id){
   if(id.endsWith('/logic/gale-trial.ts')){
    if(!src.includes('"gale-dancer"'))throw Error('Review local trial gate')
    return src.replace('"gale-dancer"','"shadow-fang"').replaceAll('gale07','fang06')
     .replace('Gale Dancer','Shadow Fang').replace('ชุดวายุ','ชุดเขี้ยวพิษ')
   }
   if(id.endsWith('/scenes/FieldScene.ts'))return src.replace('jobLabel: mine.assassinTrial ? "Assassin"', 'jobLabel: mine.assassinTrial ? "Shadow Fang"')
   if(id.endsWith('/logic/text-th.ts'))return src.replace('Gale Dancer','Shadow Fang')
   if(id.endsWith('/art/world/assassin-art.ts')){
    const start=src.indexOf('async function loadGale('),end=src.indexOf('async function prepare()')
    if(start<1||end<=start)throw Error('Review Assassin trial renderer')
    return src.slice(0,start)+
      'async function loadGale(){const {createFang}=await import("'+name+'");\n'+
      'return createFang({fang:"/art/assassin-career/shadow-fang.webp",approved,partsAtlas,shadow})}\n'+
      src.slice(end).replace('await loadGale(img)','await loadGale()')
   }
  }
 }
}
