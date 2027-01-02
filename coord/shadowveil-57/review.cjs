const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const read=f=>fs.readFileSync(path.resolve(__dirname,f))
const data=f=>'data:image/'+(f.endsWith('.jpg')?'jpeg':'png')+';base64,'+read(f).toString('base64')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 const pics=await p.evaluate(async({images,groups,gear})=>{
 const [art,war,icons,acc,ground,extra]=await Promise.all(images.map(async src=>{let i=new Image;i.src=src;await i.decode();return i}))
 const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 function sprite(im,x,y,w,h,monster=false){
  const cn=cv(w,h),ct=cn.getContext('2d');ct.drawImage(im,-x,-y)
  const img=ct.getImageData(0,0,w,h),d=img.data,q=[]
  function visit(j){
   let u=j*4
   if(!d[u+3])return
   let r=d[u],g=d[u+1],b=d[u+2]
   if((r>174&&g>161&&b>145&&r-b<56)||(monster&&j/w>h-(monster===6?105:44)&&r>164&&r<235&&g>105&&g<184&&b>69&&b<157&&r-g>34&&g-b>16&&g-b<55)){
    d[u+3]=0;q.push(j)
   }
  }
  if(monster===4){
   for(let n=0;n<d.length/4;n++){
    const [r,g,b]=[d[n*4],d[n*4+1],d[n*4+2]]
    if(r>242&&g>226&&b>211&&b<250&&r-b>11&&r-b<32&&r>g&&g>b)visit(n)
   }
  }
  if(monster===6){visit((894-451)*w+1304-815);visit((928-451)*w+904-815)}
  for(let i=0;i<w;i++){visit(i);visit(w*(h-1)+i)}
  for(let j=0;j<h;j++){visit(w*j);visit(w*j+w-1)}
  while(q.length){let n=q.pop();if(n%w)visit(n-1);if(n%w<w-1)visit(n+1);visit(n-w);visit(n+w)}
  ct.putImageData(img,0,0)
  return cn
 }
 const cuts=[[18,10,393,425],[411,20,627,417],[1040,5,480,428],[4,470,446,508],[451,459,388,507],[815,451,720,530]]
 const mobs=cuts.map(([x,y,w,h],i)=>{
   const source=cv(w,h),c=source.getContext('2d')
   if(i===4||i===5){c.beginPath();c.moveTo(845-x,-y);c.lineTo(843-x,766-y);c.lineTo(795-x,956-y);c.lineTo((i===4?0:1600)-x,1024-y);c.lineTo((i===4?0:1600)-x,-y);c.closePath();c.clip()}
   c.drawImage(art,-x,-y)
   if(i===1)c.clearRect(0,0,20,293)

   return sprite(source,0,0,w,h,i+1)
 })
 const items=Array.from({length:16},(_,i)=>sprite(icons,Math.round(i%4*313.5),Math.round(Math.floor(i/4)*313.5),313,313))
 const ys=[0,310,640,929,1254]
 for(let k=4;k<16;k++){
   const row=Math.floor(k/4)
   items.push(sprite(extra,Math.round(k%4*313.5),ys[row],313,ys[row+1]-ys[row]))
 }
 const scale=cv(1500,889),loot=cv(1500,1315)
 let c=scale.getContext('2d')
 const rect=(x,y,w,h,color,r=0)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 const txt=(t,x,y,n,color='#f9edda',align='left',bold=true)=>{c.font=(bold?'bold ':'')+n+'px Tahoma';c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y)}
 const gold='#f0c584',mint='#90e2c8'
 const header=(title,subtitle)=>{
  c.imageSmoothingQuality='high';rect(0,0,1500,c.canvas.height,'#121123')
  txt('UPCLASS    /    E-03     •     SHADOWVEIL PAVILION',34,42,18,gold)
  txt(title,32,95,36);txt(subtitle,1467,90,22,mint,'right')
 }
 header('ศาลาม่านเงา   ·   สัดส่วนมอนสเตอร์','ความสูงเทียบ Warrior 100%   /   ภาพจำลอง')
 for(const [i,m] of groups.entries()){
  const x=30+i%3*484,y=129+Math.floor(i/3)*367
  const h=190*m.scalePct/100,im=mobs[i],w=im.width*h/im.height
  if(w>290)throw Error('width')
  c.save();rect(x,y,472,350,'#252137',17);c.clip()
  c.drawImage(ground,ground.width*.25,ground.height*.38,ground.width*.48,ground.height*.49,x,y,472,285)
  rect(x,y,472,285,'#19182b61')
  const base=y+253
  for(const [a,b] of [[x+106,68],[x+313,w*.44]]){c.beginPath();c.ellipse(a,base,b,10,0,0,Math.PI*2);c.fillStyle='#130d2290';c.fill()}
  c.drawImage(war,x+106-211*190/468,base-495*190/468,388*190/468,524*190/468)
  c.drawImage(im,x+313-w/2,base-h-([0,2,4].includes(i)?9:0),w,h)
  c.restore()
  txt(m.name,x+17,y+326,23);txt('Lv.'+m.lo+'–'+m.hi,x+236,y+325,18,gold)
  txt(m.scalePct+'%',x+448,y+326,25,mint,'right')
 }
 c=loot.getContext('2d')
 header('เขี้ยวกระจกทมิฬ   ·   Shadow Fang Lv.50','เรทสุทธิต่อมอน 1 ตัว  /  ก่อนบัฟ')
 for(let i=0;i<6;i++){
   const x=28+i%3*484,y=125+Math.floor(i/3)*154
   const g=gear[i],m=g?groups[g.source]:null
   rect(x,y,472,143,'#29243e',15);c.drawImage(g?items[g.icon]:acc,x+8,y+10,120,120)
   txt(g?g.name:'กำไลม่านเงา  ·  ทุกอาชีพ',x+134,y+35,21)
   txt(g?m.name+' Lv.'+Math.max(m.lo,50)+'–'+m.hi:'ทุกตัวในแมพ Lv.50–57',x+134,y+66,17,mint)
   txt(g?Object.entries(g.stats).map(([k,v])=>k.toUpperCase()+'+'+v).join('  '):'AGI+5  DEX+3  LUK+4  HP+85  MP+52',x+134,y+93,15,'#ded7ed','left',false)
   txt((g?g.bp/200:0.01)+'%',x+134,y+125,21,gold)
 }
 rect(28,440,1440,68,'#43304a',13)
 txt('โบนัสสะสม',53,483,21,gold);txt('4   HP +45  MP +10',231,483,20);txt('5   คริติคอล +1.20%   ทำลายโล่ +1.50%',528,483,20);txt('6   ดาเมจ +0.80%   คริติคอล +0.30%',1026,483,20)
 const cols=[[0,316,'ของขาย'],[2,603,'ของขายเพิ่ม'],[1,890,'วัตถุดิบ'],[3,1177,'วัตถุดิบเพิ่ม']]
 txt('แหล่งดรอป',54,560,22,gold)
 for(const [k,x,title] of cols)txt(title+'   '+(groups[0].variants[0].rows[k].rate*100).toFixed(2)+'%',x+10,560,21,gold)
 for(let i=0;i<6;i++){
   const m=groups[i],y=580+i*114
   rect(28,y,1440,106,i%2?'#211f33':'#29243e',10)
   const h=Math.min(90,102*mobs[i].height/mobs[i].width),w=h*mobs[i].width/mobs[i].height
   c.drawImage(mobs[i],94-w/2,y+53-h/2,w,h)
   txt(m.name,152,y+60,18)
   for(const [k,x] of cols){
     const a=m.variants[0].rows[k],im=items[a.icon],s=86/Math.max(im.width,im.height)
     c.drawImage(im,x+43-im.width*s/2,y+53-im.height*s/2,im.width*s,im.height*s)
     txt(a.name,x+93,y+45,17)
     txt(a.price+' เหรียญ',x+93,y+74,16,mint,'left',false)
   }
 }
 txt('ของทั่วไป 4 ชนิดต่อมอนสเตอร์   •   โอกาสรวม 38.70%   •   ได้ครั้งละ 1 ชิ้นก่อนบัฟ',750,1295,19,gold,'center')
 return [scale.toDataURL(),loot.toDataURL()]
 },{images:['concept-v1.png','fit/warrior.png','gear-loot.png','../../art/final/accessories-v1/icons/acc-shadow-veil.png','../../previews/shadowveil-ground-detail/scene-grove.jpg','fit-loot-v2.png'].map(data),...JSON.parse(read('drops.json'))})
 pics.forEach((im,i)=>fs.writeFileSync(path.join(__dirname,i?'loot.png':'scale.png'),Buffer.from(im.split(',')[1],'base64')))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
