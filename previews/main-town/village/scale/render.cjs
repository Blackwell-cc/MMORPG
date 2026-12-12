// Static art review. Reuse the actual field camera, HUD, sprites, type and minimap shell.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
const template=read(path.join(root,'previews/maps/minimap/render.cjs'))
const css=template.split('const css=`')[1].split('`')[0].replace('/previews/maps/area/terrain.png','/previews/main-town/village/scale/wide.png')
const art=name=>template.split("const "+name+"='")[1].split("'")[0]
const classic='<aside class="A"><div class="frame"><div class="cap">หมู่บ้านนักผจญภัย<small>CH 1</small><kbd>M</kbd></div><div class="map"><div class="land" style="background-size:584px auto;background-position:-154px -12px"></div><div class="point" style="left:138px;top:88px">'+art('arrow')+'</div><div class="n">N<br>▲</div><div class="controls"><span class="key">+</span><span class="key">−</span></div></div></div><div class="task"><div><span class="scroll"></span>ก้าวแรกของนักผจญภัย<strong>−</strong></div><div><small>คุยกับเจ้าหน้าที่กิลด์</small><strong>0 / 1</strong></div></div></aside>'
// This runs inside the existing 1920x1080 canvas module.
async function town(){
 const cast=new Image()
 cast.src='/previews/main-town/village/scale/cast.png'
 await cast.decode()
 function trim(img,sx,sy,sw,sh,w=sw,h=sh){
  const ctx=new OffscreenCanvas(w,h).getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,sx,sy,sw,sh,0,0,w,h)
  const data=ctx.getImageData(0,0,w,h).data
  let t=h,b=0,l=w,r=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(y*w+x)+3]>32){
   t=Math.min(t,y);b=Math.max(b,y);l=Math.min(l,x);r=Math.max(r,x)
  }
  return [img,l+sx,t+sy,r-l+1,b-t+1]
 }
 const height=trim(attack,440,10,399,379,140,133)[4]
 const sprites=Array.from({length:8},(_,i)=>trim(cast,384*(i%4),i<4?0:512,384,512))
 sprites.push(trim(hero,0,0,hero.width,hero.height))
 console.log('Height',height,JSON.stringify(sprites.map(s=>s.slice(1))))
 function draw(i,x,y,flip=false,h=height){
  const s=sprites[i],w=h*s[3]/s[4]
  c.save();c.translate(x,y);c.scale(flip?-1:1,1)
  c.save();c.filter='blur(5px)';oval(0,1,w*.54,h*.08,'#37261949');c.restore()
  oval(0,-1,w*.38,h*.046,'#38230d45')
  c.drawImage(...s,-w/2,-h,w,h);c.restore()
 }
 function tag(x,y,name,speech){
  const edge=speech?'#96ecc0':'#ffdb82'
  c.font='600 18px Prompt'
  const w=Math.ceil(c.measureText(name).width)+54
  box(x-w/2,y-36,w,36,10,'#1f241eab','#3f311c',4)
  box(x-w/2,y-36,w,36,10,speech?'#153e34':'#5c3a1c',edge,2)
  const a=x-w/2+21
  if(speech){
   box(a-11,y-26,22,15,6,edge)
   c.fillStyle=edge;c.beginPath();c.moveTo(a-6,y-14);c.lineTo(a-6,y-6);c.lineTo(a+1,y-14);c.fill()
   for(const d of [-5,0,5])oval(a+d,y-18,1.45,1.45,'#153e34')
  }else{c.save();c.translate(a,y-18);c.rotate(Math.PI/4);box(-7,-7,14,14,2,edge);c.restore()}
  txt(name,x+13,y-18,18,'#fff6d7')
 }
 const actors=[
 [3,776,335],[3,1143,335,true],[0,1175,525,true],
 [7,307,495],[6,399,524,true],[5,569,472,true],
 [2,1458,474,true],[4,1345,514],[5,1540,514,true],
 [8,950,579],[6,609,746],[7,717,778,true],
 [1,1320,791,true],[5,1218,760],[7,1418,755,true],
 [4,260,768],[5,351,734,true]]
 actors.sort((a,b)=>a[2]-b[2]).forEach(args=>draw(...args))
 tag(491,241,'กระดานภารกิจ',false)
 tag(1175,525-height-14,'เจ้าหน้าที่กิลด์',true)
 txt('Lv. 12  Aster',950,579-height-39,18,white,'center',5)
 bar(899,579-height-23,103,9,.82,'#acff8b','#35b35f')
 bar(899,579-height-12,103,7,.7,'#85dfff','#388ee8')
 // Save the field/village comparison before painting fixed UI.
 const compare=document.createElement('canvas')
 compare.width=1520;compare.height=492
 const cc=compare.getContext('2d'),fieldB=new Image()
 fieldB.src='/previews/youngleaf-field/youngleaf-B.png';await fieldB.decode()
 cc.fillStyle='#133832';cc.fillRect(0,0,1520,492)
 cc.drawImage(fieldB,574,298,752,420,0,72,752,420)
 cc.drawImage(c.canvas,574,298,752,420,768,72,752,420)
 cc.font='600 25px Prompt';cc.textAlign='center';cc.fillStyle='#ffebba'
 cc.fillText('ทุ่งใบอ่อน  ·  ระยะต่อสู้',376,45);cc.fillText('ลานกิลด์  ·  ระยะในเมือง',1144,45)
 window.comparison=compare.toDataURL()
 // Larger costume line-up with the same shared baseline for art review.
 const sheet=document.createElement('canvas')
 sheet.width=1890;sheet.height=554
 const g=sheet.getContext('2d')
 g.fillStyle='#123731';g.fillRect(0,0,1890,554)
 g.font='600 31px Prompt';g.fillStyle='#ffedc1'
 g.fillText('ผู้คนในหมู่บ้านนักผจญภัย',32,52)
 g.textAlign='right';g.font='500 20px Prompt';g.fillStyle='#e3c187'
 g.fillText('เทียบสัดส่วนกับ Warrior  ·  ขยาย 2 เท่าจากภาพระยะเล่น',1858,51)
 const paper=g.createLinearGradient(0,84,0,550)
 paper.addColorStop(0,'#f8e7c1');paper.addColorStop(.7,'#fff6db');paper.addColorStop(1,'#f3e2ba')
 g.fillStyle=paper;g.fillRect(0,84,1890,463)
 g.textAlign='center';g.imageSmoothingQuality='high'
 const names=['Aster','เจ้าหน้าที่กิลด์','ยามประตู','ช่างตีเหล็ก','แม่ค้ายา','ผู้รักษา','พ่อค้าอุปกรณ์','นักเดินทาง','นักล่า']
 ;[8,0,3,1,2,4,5,6,7].forEach((id,k)=>{
  const x=105+k*210,s=sprites[id],h=height*2,w=h*s[3]/s[4]
  if(!k){g.fillStyle='#e8d2a4';g.fillRect(0,84,210,463)}
  g.save();g.filter='blur(6px)';g.fillStyle='#704a2344';g.beginPath();g.ellipse(x,393,w*.49,12,0,0,7);g.fill();g.restore()
  g.drawImage(...s,x-w/2,393-h,w,h)
  g.fillStyle='#153932';g.font='600 22px Prompt';g.fillText(names[k],x,456)
  g.font='500 18px Prompt';g.fillStyle='#836035'
  g.fillText(['Warrior','กิลด์','ประตูเมือง','ย่านช่าง','ตลาดกลาง','สวนสมุนไพร','ตลาดกลาง','ลานรวมพล','ลานรวมพล'][k],x,490)
 })
 window.roster=sheet.toDataURL()
}
function overview(){
 const zones=[
 [110,109,'โรงสีริมน้ำ'],[424,37,'กิลด์นักผจญภัย'],[669,103,'ประตูสู่ทุ่งใบอ่อน'],
 [151,200,'ย่านช่าง'],[687,226,'ตลาดกลาง'],[414,258,'ลานรวมพล'],
 [144,327,'โรงเตี๊ยม'],[680,335,'ลานฝึก'],[271,397,'สวนสมุนไพร'],[582,395,'คอกม้า']
 ]
 return `<!doctype html><meta charset="utf-8"><style>
 @font-face{font-family:P;src:url(/previews/field-hud/prompt/Prompt-SemiBold.ttf)}
 body{margin:0;background:#113831;color:#fff2cd;font:22px P}
 main{width:1672px;height:941px;background:url(/previews/main-town/village/scale/wide.png) center/cover;position:relative}
 span{position:absolute;white-space:nowrap;transform:translate(-50%,-50%);padding:4px 18px;background:#133b33f7;border:2px solid #ebc37a;box-shadow:0 0 0 2px #3d2f20,0 5px 9px #2b1b0d66;border-radius:22px}
 .view{position:absolute;left:627px;top:176px;width:418px;height:235px;box-sizing:border-box;border:4px solid #fff6bf;box-shadow:0 0 0 2px #60431f,inset 0 0 0 2px #60431f,0 3px 8px #13241f75}
 b{position:absolute;left:50%;top:100%;transform:translate(-50%,-50%);color:#243d32;background:#ffe3a1;border:2px solid #60431f;padding:3px 20px;border-radius:9px;font-weight:400;white-space:nowrap}
 footer{display:flex;align-items:center;justify-content:space-between;padding:0 48px;height:87px;border-top:3px solid #d3a957;font-size:24px}
 strong{font-size:31px;font-weight:400}em{color:#ffda86;font-style:normal}
 </style><main>`+zones.map(([x,y,name])=>'<span style="left:'+2*x+'px;top:'+2*y+'px">'+name+'</span>').join('')+
 '<div class="view"><b>มุมกล้อง 1 จอ</b></div></main><footer><strong>หมู่บ้านนักผจญภัย</strong><div>ผังเสนอ  <em>4 × 4 จอ</em>　 •　 ถนนวงแหวนเชื่อมทุกย่าน　 •　 ลานกลางสำหรับนัดพบและจัดปาร์ตี้</div></footer>'
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',m=>console.log(m.text()))
 await p.route('**/*',async r=>{
  const file=path.resolve(root,'.'+new URL(r.request().url()).pathname)
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort()
  if(file.endsWith('meadow.png'))return r.fulfill({path:path.join(__dirname,'square.png')})
  if(file.endsWith('hud32.mjs')){
   const src=read(file)
   const body=src.slice(0,src.indexOf(' c.save();\n c.translate(1894,26)')).replace('1204-extraWidth','1180-extraWidth')+src.slice(src.indexOf(' anchor(24,1056)')).replace('เข้าสู่ทุ่งใบอ่อน','เข้าสู่หมู่บ้านนักผจญภัย').replaceAll('กำลังล่า','ปิดอยู่').replace('1261,1024,4,4,mint',"1261,1024,4,4,'#e2cfaa'")
   return r.fulfill({contentType:'text/javascript',body})
  }
  if(file.endsWith('screen.mjs')){
   const src=read(file)
   const body=src.slice(0,src.indexOf('const shade=')).replace("forest?'none':'saturate(65%) brightness(95%)'","'none'")+
    'const mobs=[];await ('+town.toString()+')();\n'+src.slice(src.indexOf('if(compact){\n const {mount}'))
   return r.fulfill({contentType:'text/javascript',body})
  }
  return r.fulfill({path:file})
 })
 await p.goto('http://local/previews/field-hud/compact.html?size=85')
 await p.waitForSelector('#targets button',{state:'attached',timeout:7000})
 await p.addStyleTag({content:css})
 await p.evaluate(html=>document.body.insertAdjacentHTML('beforeend',html),classic)
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForLoadState('networkidle')
 if(errors.length)throw Error(errors.join('\n'))
 await p.screenshot({path:path.join(__dirname,'plaza.png')})
 fs.writeFileSync(path.join(__dirname,'compare.png'),Buffer.from((await p.evaluate(()=>window.comparison)).split(',')[1],'base64'))
 fs.writeFileSync(path.join(__dirname,'roster.png'),Buffer.from((await p.evaluate(()=>window.roster)).split(',')[1],'base64'))
 await p.setViewportSize({width:1672,height:1031})
 await p.setContent(overview())
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:path.join(__dirname,'districts.png')})
 }finally{await b.close()}
})()
