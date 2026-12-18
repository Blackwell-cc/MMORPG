import '../../data/Item/gear-quality-v1/book.js'
import {bundle} from '../mage-b-fit/bridge.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const local=f=>new URL(f,import.meta.url)
const content=f=>readFileSync(local(f),'utf8')
const base='../../data/Monster/loot/hollowwood-01/'
const catalog=JSON.parse(content(base+'catalog.json')).items
const kit=Object.values(catalog).filter(x=>x.slot).sort((a,b)=>a.icon.localeCompare(b.icon))
const monsters=JSON.parse(content('../../data/Monster/hollowwood-levels/index.json')).files.map(f=>JSON.parse(content('../../data/Monster/hollowwood-levels/'+f)))
const items=kit.map((a,i)=>({...a,id:i+1,icon:base+a.icon,source:a.sources.length===1?monsters.find(m=>m.key===a.sources[0].monster).name:'ทุกตัวในป่า'}))
const {items:all}=globalThis.GearBook
for(const it of all.filter(i=>i.mapId==='meadow-01')){
 items.push({...it,id:items.length+1,stats:{},source:it.from,icon:it.icon.replace('../../../art/','../../art/'),description:'อุปกรณ์เริ่มต้นของทุ่งใบอ่อน'})
}
const app=await bundle('../hollowwood-fitting/view.mjs','iife')
const html=content('layout.html').replace('/*ITEMS*/',()=>JSON.stringify(items)).replace('/*JS*/',()=>app)
if(process.argv.includes('--write'))writeFileSync(local('index.html'),html)
else if(content('index.html').replaceAll('\r','')!==html.replaceAll('\r',''))throw Error('Rebuild fitting preview')
