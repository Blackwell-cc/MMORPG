// Export three stills from the existing HUD art, with a different field and map focus in each.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../..')
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
const template=read(path.join(__dirname,'../maps/minimap/render.cjs'))
const css=template.split('const css=`')[1].split('`')[0]
const art=name=>template.split("const "+name+"='")[1].split("'")[0]
const scenes={
 A:{center:[72,50],task:'เปิดทางให้รถส่งยา',spots:[[420,480],[692,356],[862,788],[1094,565],[1190,318],[1280,686],[559,748],[802,516]]},
 B:{center:[47,61],task:'ผู้พิทักษ์ทุ่งใบอ่อน',spots:[[395,677],[659,604],[890,827],[1094,565],[1298,420],[1493,634],[621,789],[1254,770]]},
 C:{center:[30,77],task:'คุ้มกันไร่สมุนไพร',spots:[[446,530],[746,428],[712,815],[1094,565],[1360,401],[1513,568],[1203,789],[552,677]]}
}
function classic({center:[cx,cy],task,spots}){
 const s=720,w=276,h=176
 const point=(x,y,html,cl='',style='')=>'<div class="point '+cl+'" style="left:'+x+'px;top:'+y+'px;'+style+'">'+html+'</div>'
 const land='<div class="land" style="background-size:'+s+'px auto;background-position:'+(w/2-cx*s/100)+'px '+(h/2-cy*s/150)+'px"></div>'
 const markers=spots.map(([x,y])=>point(138+(x-950)*.135,88+(y-579)*.16,'','dot')).join('')
 const target=point(195,53,'','zone','width:76px;height:55px')+point(195,46,art('goal'))+
  [1,2,3].map(i=>point(146+i*11,84-i*7,'','','width:5px;height:5px;background:#ffe188;border-radius:50%;border:1px solid #352a14')).join('')
 return '<aside class="A"><div class="frame"><div class="cap">ทุ่งใบอ่อน<small>CH 1</small><kbd>M</kbd></div><div class="map">'+land+markers+target+point(138,88,art('arrow'))+'<div class="n">N<br>▲</div><div class="controls"><span class="key">+</span><span class="key">−</span></div></div></div><div class="task"><div><span class="scroll"></span>'+task+'<strong>−</strong></div><div><small>กำจัดสไลม์ใบอ่อน</small><strong>4 / 8</strong></div><div class="track"></div></div></aside>'
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const [name,scene] of Object.entries(scenes)){
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',async r=>{
   const file=path.resolve(root,'.'+new URL(r.request().url()).pathname)
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort()
   if(file.endsWith('meadow.png'))return r.fulfill({path:path.join(__dirname,'ground-'+name+'.png')})
   if(file.endsWith('hud32.mjs')){
    const src=read(file)
    return r.fulfill({contentType:'text/javascript',body:src.slice(0,src.indexOf(' c.save();\n c.translate(1894,26)')).replace('1204-extraWidth','1180-extraWidth')+src.slice(src.indexOf(' anchor(24,1056)'))})
   }
   if(file.endsWith('screen.mjs')){
    const src=read(file)
    const body=src.slice(0,src.indexOf('const shade=')).replace("forest?'none':'saturate(65%) brightness(95%)'","'none'")+
     'const mobs='+JSON.stringify(scene.spots)+';\n'+src.slice(src.indexOf('function mob('))
    return r.fulfill({contentType:'text/javascript',body})
   }
   return r.fulfill({path:file})
  })
  await p.goto('http://local/previews/field-hud/compact.html?size=85')
  await p.waitForSelector('#targets button',{state:'attached',timeout:7000})
  await p.addStyleTag({content:css})
  await p.evaluate(html=>document.body.insertAdjacentHTML('beforeend',html),classic(scene))
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForLoadState('networkidle')
  if(errors.length)throw Error(errors.join('\n'))
  await p.screenshot({path:path.join(__dirname,'youngleaf-'+name+'.png')})
  await p.close()
 }
 }finally{await b.close()}
})()
