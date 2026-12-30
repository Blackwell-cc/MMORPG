// Node 24. Assemble the approved drawings as a self-contained, opt-in canvas module.
// No local server, URL switches, save setup or Vite source patches in the renderer.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {stripTypeScriptTypes}=require('node:module')
const root=path.resolve(__dirname,'../..')
const out=path.resolve(process.argv[2]||path.join(__dirname,'dist'))
const assets='previews/drake-ranger-', world='packages/client/src/art/world/'
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r\n','\n')
function write(file,data){
  const dest=path.join(out,file)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.writeFileSync(dest,data)
}
function edit(source,before,after){
  if(source.split(before).length!==2)throw Error('Check upstream source: '+before)
  return source.replace(before,()=>after)
}
const rig=read(world+'codex/archer/archer.mjs')
write('renderer/archer.mjs',rig+'\nexport {joint,brush,profiles,scale,under,sleeve,trouser,boot,cloth,leather,glove,solve,track,shot,at,fingers,ends,tension};\n')
write('renderer/stride-lean.mjs',stripTypeScriptTypes(read(world+'stride-lean.ts')))
const art={drake:assets+'sop-01/idle-02.png',archer:'previews/archer-stills-v1/a.png',hunter:'previews/archer-a-rig/hunter.png',mantles:'previews/archer-a-rig/mantles.png'}
for(const [key,source] of Object.entries(art))write('renderer/'+key+'.png',fs.readFileSync(path.join(root,source)))
const parts=read(assets+'rig-03/parts.js')
const shot=edit(read(assets+'shot-04/shot.js'),
  'function shoot(c,t,drake,bits){\n  const r=poseFor(t,drake,bits&16)',
  'function shoot(c,t,drake,bits,r=poseFor(t,drake,bits&16)){')
let field=read(assets+'fx-05/field.js')
field=edit(field,"export const enabled=!new URLSearchParams(location.search).has('classic')","")
field=edit(field,'now,calm,shadow){','now,calm,shadow,bits=31){\n  if(!Number.isInteger(bits)||bits<0||bits>31)throw RangeError("Drake appearance mask")')
field=edit(field,"Object.assign(pose,{clock:now*1000,lean:weight,gloves:'dragon'})","{...pose,clock:now*1000,lean:weight,gloves:bits&8?'dragon':'bark'}")
field=edit(field,"cape(c,r)","if(bits&2)cape(c,r)")
field=edit(field,"layersFor(31,true,r)","layersFor(bits,true,r)")
field=edit(field,"wrists:'dragon'","wrists:r.gloves")
field=edit(field,'drakePose(t,true)','drakePose(t,bits&16)')
field=edit(field,'attach(r,loadDepth(t),true)','attach(r,loadDepth(t),bits&16)')
field=edit(field,'shoot(c,t,true,31,r)','shoot(c,t,true,bits,r)')
field=edit(field,'if(t>=194&&t<free)chargeFX','if((bits&16)&&t>=194&&t<free)chargeFX')
write('renderer/drake.mjs',[
  'import * as A from "./archer.mjs"',
  'export {leanStride,StrideLean} from "./stride-lean.mjs"',
  'export {A as rig}',
  'const state={bare:false}',
  'const sources=Object.fromEntries('+JSON.stringify(Object.keys(art))+'.map(key=>[key,new URL(key+".png",import.meta.url).href]))',
  parts,shot,read(assets+'fx-05/effects.js'),field,
  'export {drakePose as sampleShot}',
].join('\n'))
const sourceFiles=['sop-01/idle-02.png','sop-01/scale-02.png','rig-03/parts.js','shot-04/shot.js','fx-05/effects.js','fx-05/field.js','fx-05/trial-plugin.mjs','fx-05/start.mts','fx-05/verify.cjs']
for(const file of sourceFiles)write('source/'+file,fs.readFileSync(path.join(root,assets+file)))
for(const file of ['field.png','flight.png','impact.png','review.mp4'])write('proof/'+file,fs.readFileSync(path.join(root,assets+'fx-05/'+file)))
for(const [folder,script] of [['rig-03','build'],['shot-04','build'],['fx-05','closeup']]){
  cp.execFileSync(process.execPath,[path.join(root,assets+folder,script+'.cjs'),path.join(out,folder)])
}
write('README.md',read('coord/drake-ranger-07.md'))
write('manifest.json',JSON.stringify({id:'drake-ranger',stage:7,art:'approved',classUnlock:false,
  commits:{rig: '28f4de8e4',shot:'d425c1c6',effects:'3d1608a2',clientBase:'d71d98ed'},
  sourceFiles,art,anchor:'ground center',facing:[-1,1],scale:0.228*1.23*0.805,
  appearanceMask:{head:1,body:2,legs:4,gloves:8,bow:16},
  shotMs:{frontFoot:163,nock:194,open:402,release:440,rest:800},
  archerClipMs:{release:444,rest:800},serverBaseMs:{release:355,rest:640},
  fxMs:{release:235,impact:460,reducedImpact:210}},null,2)+'\n')
console.log(out)
