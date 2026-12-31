// Run after the handoff build. Bundle the approved rig privately so Archer 01
// and Drake never acquire the crossbow's two-hand or shoulder drawing hooks.
const fs=require('node:fs'),path=require('node:path')
const cp=require('node:child_process')
const out=path.join(__dirname,'dist')
cp.execFileSync(process.execPath,[path.join(__dirname,'build.cjs'),out,'--renderer-only'])
const dest=path.resolve(__dirname,'../../packages/client/src/art/world/codex/nightstalker')
fs.mkdirSync(dest,{recursive:true})
const banner='// Generated from G5.155 with node previews/nightstalker-07/client.cjs\n'
for(const name of ['archer','nightstalker']){
  let text=fs.readFileSync(path.join(out,'renderer',name+'.mjs'),'utf8')
  if(name==='nightstalker'){
    const art='../../../../../../../previews/nightstalker-sop-01/idle-01.png'
    text=text.replace("new URL('./night.png',import.meta.url)", "new URL('"+art+"',import.meta.url)")
    // The live client supplies individual equipped layers over the class costume.
    text=text.replace('const img={...images,...layers,tailor:images.tailor}',`const gear=images.outfit03
  const img={...images,...layers,tailor:images.tailor}
  if(gear){
    if(gear.chest)Object.assign(img.outfit03,{chest:gear.chest,arm:gear.arm,clothes:undefined})
    if(gear.legs)img.outfit03.legs=gear.legs
    if(gear.head&&images.customHead)img.customHead=images.customHead
  }`)
    text=text.replace('if(bits&2)cape(c,r)','if(bits&2&&!images.outfit03?.chest)cape(c,r)').replace('if(bits&1)tails(c,r)','if(bits&1&&!images.outfit03?.head)tails(c,r)')
    if(!text.includes('const gear=images.outfit03')||!text.includes(art))throw Error('Nightstalker gear hooks changed')
  }
  fs.writeFileSync(path.join(dest,name+'.mjs'),banner+text.trimEnd()+'\n')
}
