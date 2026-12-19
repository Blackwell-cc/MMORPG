import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {MEADOW_01} from '../../packages/shared/src/data/maps.ts'
import {PLAYER} from '../../packages/shared/src/data/player.ts'
import {compileCollision,isBlocked} from '../../packages/shared/src/rules/collision.ts'
import assert from 'node:assert/strict'
const here=f=>new URL(f,import.meta.url)
const read=f=>readFileSync(here(f),'utf8')
const zone={x:4320,y:2304,width:800,left:3660,top:1640,w:2060,h:1140}
const field=compileCollision(MEADOW_01)
for(let x=zone.x;x<=zone.x+zone.width;x++)assert.ok(!isBlocked(field,x,zone.y,PLAYER.bodyRadius),'Blocked at '+x)
const m=JSON.parse(read('../../art/final/meadow-v64/manifest.json'))
const order={water:0,deck:1,depth:2}
const layers=[]
function add(file,x,y,w,h,flip=false,front=false){
 if(x+w>zone.left&&x<zone.left+zone.w&&y+h>zone.top&&y<zone.top+zone.h)
   layers.push([file,x-zone.left,y-zone.top,w,h,!!flip,front])
}
for(const t of m.tiles)add(t.file,t.x,t.y,t.worldWidth,t.worldHeight)
const S=o=>m.sprites[o.id]
const layer=o=>order[S(o).layer]
for(const o of MEADOW_01.props.filter(S).sort((a,b)=>layer(a)-layer(b)||a.y-b.y)){
 const d=S(o),k=d.worldHeight/d.cell[1],front=d.layer==='depth'&&o.y>zone.y
 if(d.shadow){
   const [x,y]=d.shadow
   add(m.shadow.file,o.x-x,o.y-y,x*2,y*2,false,front)
 }
 add(d.file,o.x-(o.flip?d.worldWidth-d.anchor[0]*k:d.anchor[0]*k),o.y-d.anchor[1]*k,d.worldWidth,d.worldHeight,o.flip,front)
}

// Expose preview-only drawing hooks at the exact grip and underneath the original fingers.
const swap={name:'meadow-grips',setup(b){
  // With the book equipped the forearm belongs above the cover, never behind the chest.
  b.onLoad({filter:/[\\/]outfit03\.mjs$/},({path})=>{
    const src=readFileSync(path,'utf8')
    const contents=src.replace("+'L'+h.x+' '+h.y","+(b.cover?'':'L'+h.x+' '+h.y)")
      .replace('   joint(c,e,()=>{','   if(b.cover)return\n   joint(c,e,()=>{')
    assert.match(contents,/if\(b\.cover\)return/)
    return {contents,loader:'js'}
  })
  b.onLoad({filter:/[\\/]codex[\\/](archer|mage)[\\/]\w+\.mjs$/},({path})=>{
    const src=readFileSync(path,'utf8')
    const contents=src.includes('function staff2(')
      ? src.replace(/    p\("M-10 -114 L9 -114[\s\S]*?(?=    hand\(c, true\);)/,
        '    window.gear.staff(c);c.restore();\n')
        // Use the book slot's paint order between the torso and staff arm.
        .replace(/function grimoire\(c, b\) \{[\s\S]*?\n\}/,
          'function grimoire(c,b){window.gear.book(c,b)}')
      : src.replace(/function bow\(c, r, upperStringOnly = false\) \{[\s\S]*?\n\}/,
          'function bow(c,r,upper=false){if(!upper)joint(c,r.left.hand,()=>window.gear.bow(c,r))}')+'\nexport {fingers};'
    assert.ok(contents.includes('window.gear.'))
    if(src.includes('function staff2('))assert.ok(contents.includes('window.gear.book(c,b)'))
    return {contents,loader:'js'}
  })
}}
const code=(await build({entryPoints:[fileURLToPath(here('view.mjs'))],plugins:[swap],
 format:'iife',bundle:true,minify:true,write:false,target:'es2022',charset:'utf8'})).outputFiles[0].text
writeFileSync(here('index.html'),read('template.html').replace('/*bundle*/',()=> 'window.field='+JSON.stringify({zone,layers})+';\n'+code))
