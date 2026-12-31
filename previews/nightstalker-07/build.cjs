// Assemble the same approved source layers used on the field. No trial plugin at runtime.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {stripTypeScriptTypes}=require('node:module')
const root=path.resolve(__dirname,'../..')
const out=path.resolve(process.argv[2]||path.join(__dirname,'dist'))
const assets='previews/nightstalker-', world='packages/client/src/art/world/'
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
async function build(){
  const plugin=(await import('../nightstalker-field-06/trial-plugin.mjs')).nightPlugin()
  const actor='codex/archer/archer.mjs'
  write('renderer/archer.mjs',plugin.transform(read(world+actor),'/'+actor)+'\nexport {fingers}\n')
  const source=plugin.load(plugin.resolveId('virtual:nightstalker06'))
  let code=edit(source,'"/src/art/world/codex/archer/archer.mjs"','"./archer.mjs"')
  code=code.replace(/^import night from .+$/m,"const night=new URL('./night.png',import.meta.url).href")
  code=code.slice(0,code.indexOf('const params='))+code.slice(code.indexOf('const brushes='))
  code=edit(code,'calm,walked){',`calm,walked,bits=31){
  if(!Number.isInteger(bits)||bits<0||bits>31)throw RangeError('Nightstalker appearance mask')
  const swap=!(bits&8)`)
  code=edit(code,'const r=casting?poseFor(t,swap):pose',`const crossbow=!!(bits&16)
  const r=!crossbow?{...pose}:casting?poseFor(t,swap):{...pose,right:{...pose.right,shoulder:{...pose.right.shoulder}},left:{...pose.left,shoulder:{...pose.left.shoulder}}}`)
  code=edit(code,'  if(casting){','  if(casting&&crossbow){')
  code=edit(code,'}else{\n    carry','}else if(crossbow){\n    carry')
  code=edit(code,'if(!swap){cape(c,r);tails(c,r)}','if(bits&2)cape(c,r)\n  if(bits&1)tails(c,r)')
  code=edit(code,'if(swap)art.archer=images.archer','if(!(bits&1))art.archer=images.archer')
  code=edit(code,'const layers=layersFor(swap?16:31,true,r)','const layers=layersFor(bits,true,r)')
  code=edit(code,"A.actor(c,{...images,...layers,tailor:images.tailor},'archer',kit,0,0,1,1,false,{pose:r,drawHand:shotGrips})",`const img={...images,...layers,tailor:images.tailor}
  if(!crossbow&&casting)A.actor(c,img,'archer',kit,0,0,1,1,false,{pose:r,drawHand:A.fingers,arrow:(ctx,p)=>A.arrow(ctx,p,false)})
  else A.actor(c,img,'archer',kit,0,0,1,1,false,{pose:r,drawHand:crossbow?shotGrips:undefined})`)
  code=edit(code,'if(casting&&t<free','if(crossbow&&casting&&t<free')
  if(/location\.search|@fs|virtual:|const params=/.test(code))throw Error('Trial dependency')
  write('renderer/nightstalker.mjs',code+'\nexport {A as rig}\n')
  write('renderer/night.png',fs.readFileSync(path.join(root,assets+'sop-01/idle-01.png')))
  if(process.argv.includes('--renderer-only'))return
  write('renderer/stride-lean.mjs',stripTypeScriptTypes(read(world+'stride-lean.ts')))
  for(const [key,file] of Object.entries({archer:'archer-stills-v1/a.png',hunter:'archer-a-rig/hunter.png',mantles:'archer-a-rig/mantles.png'})){
    write('renderer/'+key+'.png',fs.readFileSync(path.join(root,'previews',file)))
  }
  const sourceFiles=['sop-01/idle-01.png','sop-01/scale-01.png','rig-03/parts.js','shot-04/shot.js','fx-05/effects.js','field-06/field.js']
  for(const file of sourceFiles)write('source/'+file,fs.readFileSync(path.join(root,assets+file)))
  for(const file of ['rig-03/joints.png','rig-03/swapped.png','shot-04/review.mp4','fx-05/review.mp4','fx-05/impact.png','field-06/shot.png','field-06/switch.png']){
    write('proof/'+file,fs.readFileSync(path.join(root,assets+file)))
  }
  for(const stage of ['rig-03','shot-04','fx-05']){
    cp.execFileSync(process.execPath,[path.join(root,assets+stage,'build.cjs'),path.join(out,stage)])
  }
  write('README.md',read('coord/nightstalker-07.md'))
  write('manifest.json',JSON.stringify({id:'nightstalker',stage:7,art:'approved',classUnlock:false,
    commits:{rig:'f9af9f672',shot:'52202db72',effects:'8773b8b9b',field:'65881e3d7'},
    sourceFiles,anchor:'ground center',facing:[-1,1],scale:0.228*1.23*0.805,
    appearanceMask:{head:1,body:2,legs:4,gloves:8,crossbow:16},
    shotMs:{aim:125,trigger:170,release:196,rest:560},archerClipMs:{release:444,rest:800},
    serverBaseMs:{release:355,rest:640},fxMs:{muzzle:106,impact:248}},null,2)+'\n')
}
build().catch(e=>{console.error(e);process.exitCode=1})
