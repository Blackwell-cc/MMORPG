module.exports=async({slots,bindings,quick})=>{
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h})
 const atlas=new Image();atlas.src='/sw.png';await atlas.decode()
 window.swHands={}
 // Prepare full-size drawing surfaces at load time; only exterior ivory and the voids of the ring are keyed out.
 const plate=mk(atlas.width,atlas.height),ctx=plate.getContext('2d')
 ctx.drawImage(atlas,0,0)
 const a=ctx.getImageData(0,0,plate.width,plate.height),d=a.data,W=a.width,N=W*a.height

 const q=new Int32Array(N);let left=0,right=0
 function visit(n){
   const j=n*4
   if(d[j+3]&&d[j]>169&&d[j+1]>161&&d[j+2]>143&&d[j]-d[j+2]<49){d[j+3]=0;q[right++]=n}
 }
 visit(0)
 for(const [x,y] of [[117,94],[125,83],[419,168],[423,155],[1022,44],[1074,106],[1037,115],[1075,43],[1090,38],[86,175],[210,69],[266,72]])visit(y*W+x)
 while(left<right){const n=q[left++];visit(n-1);visit(n+1);visit(n-W);visit(n+W)}
 // Suppress the pale antialiasing fringe along the outside outline.
 for(let n=0;n<310*W;n++){
  const i=n*4
  if(d[i+3] && (!d[i-1]||!d[i+7]||!d[i-4*W+3]||!d[i+4*W+3]) && d[i+2]>78 && d[i]>100)d[i+3]=Math.max(0,255-d[i+2])
 }
 ctx.putImageData(a,0,0);window.swPlate=plate
 for(const [i,x,y,w,h] of [[3,840,0,276,306],[4,1117,10,280,296]]){
   const c=mk(w,h),k=c.getContext('2d')
   k.drawImage(plate,x,y,w,h,0,0,w,h)
   const img=new Image();img.src=c.toDataURL();await img.decode();window.swHands[bindings[i].alias]=img
 }
 const {paintCharacter}=await import('/src/ui/character-painter.ts')
 const {visibleThroat,markNeck,changedPixels}=await import('/probes.mjs')
 window.iqMark=markNeck
 const {lookBits}=await import('/src/logic/warrior-look.ts')
 async function render(i,mask=31,omit=0,style=null,job='mage'){
   const ids=slots.map((slot,k)=>omit&(1<<k)?null:mask&(1<<k)?bindings[k].alias:'mm-eclipse-'+job+'-'+k)
   const gear=Object.fromEntries(slots.map((s,k)=>[s,ids[k]]).filter(x=>x[1]))
   const canvas=mk(388,524);window.iqProbe=[]
   await paintCharacter(canvas,{job,appearance:style||((i%2?'F':'M')+'01:3:0'),gear})
   canvas.probe=window.iqProbe;canvas.code=lookBits(gear)
   return canvas
 }
 const pair=async(mask,omit,styles)=>[await render(0,mask,omit,styles?.[0]),await render(1,mask,omit,styles?.[1])]
 const pics=await pair(31)
 const words=['Mage   /   ชาย','Mage   /   หญิง']
 async function sheet(name,caption,rows,w,h,crop=false){
  const W=(w+12)*rows[0][1].length+36,H=(h+68)*rows.length+112,el=mk(W,H),c=el.getContext('2d')
  c.imageSmoothingQuality='high'
  const text=(word,x,y,font,color,align='left')=>{c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(word,x,y)}
  c.fillStyle='#0a2021';c.fillRect(0,0,W,H)
  text('UPCLASS   /   SPIRIT WRECK     •     LV. 45',24,32,'bold 16px Georgia','#eabe78')
  text(caption,24,72,'bold 28px Tahoma','#fff1d3')
  text('สุสานเรือวิญญาณ     /     S-04',W-22,32,'bold 18px Tahoma','#c1dad2','right')
  rows.forEach(([label,images],row)=>{
    const y=132+(h+68)*row
    text(label,24,y-16,'bold 18px Tahoma','#ffce83')
    images.forEach((im,i)=>{
      const x=24+(w+12)*i
      c.save();c.beginPath();c.roundRect(x,y,w,h,14);c.clip()
      const g=c.createRadialGradient(x+w*.53,y+h*.45,5,x+w*.53,y+h*.48,h*.8)
      g.addColorStop(0,'#577974');g.addColorStop(1,'#102431')
      c.fillStyle=g;c.fillRect(x,y,w,h)
      if(!crop){
        const sc=Math.min((w-12)/388,(h-39)/524),height=sc*524,width=sc*388,base=y+h-41
        c.fillStyle='#0a141746';c.beginPath();c.ellipse(x+w*.51,base-height*.052,width*.32,height*.019,0,0,Math.PI*2);c.fill()
        c.drawImage(im,x+(w-width)/2,base-height,width,height)
      }else c.drawImage(im,0,0,388,388,x,y,w,h-40)
      c.fillStyle='#07171891';c.fillRect(x,y+h-40,w,40)
      text(words[i%2],x+w*.5,y+h-13,'bold 17px Tahoma','#ffedc7','center')
      c.restore()
    })
  })
  await save(name+'.png',el.toDataURL())
 }
 await sheet('party','ผู้นำทางวิญญาณ',[['ชุดเต็ม 5 ชิ้น     •     คทาประทีปข้ามภพ และตำราหางเสือหยก',pics]],400,570)
 await sheet('mix','สลับชิ้นกับผู้พิทักษ์คราส Lv.45',[['เสื้อวิญญาณ + กางเกงคราส',await pair(27)],['เสื้อคราส + กางเกงวิญญาณ',await pair(29)]],388,542)
 await sheet('swap','สลับหมวกและของถือ',[['หมวกคราส + ชุดผู้นำทางวิญญาณ',await pair(30)],['หมวกโคมนำทาง + เสื้อและกางเกงคราส + ตำราคราส',await pair(9)]],388,542)
 const more=['M07:2:2','F03:1:1']
 await sheet('detail','ชั้นหมวก ปกคอ และปลายแขน',[['หมวกโคมนำทาง · ถือคทาและตำรา',pics],['ถอดหมวกและของถือ · เปลี่ยนทรงผมและสีผิว',await pair(31,25,more)]],436,476,true)
 const probes=[],errors=[],groups=[],referenceEdges=[]
 // Isolate the hat pixels from normal bang repositioning in the equipped hairstyle.
 for(let i=0;i<2;i++)for(const style of [(i?'F':'M')+'01:3:0',more[i]]){
  const full=await render(i,31,0,style)
  const mixedChin=await visibleThroat(()=>render(i,29,0,style),[150,220,110,60])
  const chin=await visibleThroat(()=>render(i,31,0,style),[150,220,110,60])
  window.swProbeNoHat=true
  const head=await render(i,31,0,style)
  window.swProbeNoHat=false
  const eyes=changedPixels(full,head,[184,185,90,31])
  const hatPixels=changedPixels(full,head,[15,0,360,184])
  const bare=(await render(i,0,31,style)).probe
  probes.push({actor:words[i],style,chin,mixedChin,eyes,hatPixels,bare,full:full.probe})
  console.log('fit',style,chin,mixedChin,eyes,hatPixels)
  if(!mixedChin||eyes||hatPixels<1000||!chin||!bare.length||JSON.stringify(bare)!==JSON.stringify(full.probe))errors.push(['fit',style])
 }
 if(quick)return
 async function check(i,style,job,plans){
   const codes=new Set(),hashes=new Set()
   const baseline=await render(i,0,0,style,job)
   let touches=0
   for(const [mask,omit] of plans){
    const im=await render(i,mask,omit,style,job)
    const data=im.getContext('2d').getImageData(0,0,388,524).data
    let count=0,edge=0,leftEdge=0
    for(let n=3;n<data.length;n+=4)if(data[n]>127){
      count++
      const x=(n>>2)%388,y=(n>>2)/388|0
      if(!x)leftEdge++
      if(!x||x===387||!y||y===523)edge++
    }
    // The legacy Eclipse harp touches the left edge even with all five reference pieces.
    const inherited=job==='mage' && !(mask&8) && edge && edge===leftEdge && !changedPixels(baseline,im,[0,0,1,524])
    if(inherited)touches++
    if(count<15000||edge&&!inherited)errors.push(['bounds',job,style,mask,omit,count,edge])
    codes.add(im.code)
    hashes.add(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join('.'))

   }
   if(touches)referenceEdges.push({style,touches,item:'mm-eclipse-mage-3'})
   groups.push({job,style,count:plans.length,codes:codes.size,unique:hashes.size})
   if(codes.size!==plans.length||hashes.size!==plans.length)errors.push(['duplicate',job,style,codes.size,hashes.size])
 }
 const plans=[...Array.from({length:32},(_,m)=>[m,0]),...[1,2,4,8,16,24,31].map(o=>[31,o])]
 for(let i=0;i<2;i++)for(const style of [(i%2?'F':'M')+'01:3:0',more[i]])await check(i,style,'mage',plans)
 for(let i=0;i<2;i++)for(const style of [(i%2?'F':'M')+'01:3:0',more[i]])await check(i,style,'cleric',[[0,0],[8,0],[16,0],[24,0]])
 const values=[[1051,77],[1022,44],[1074,106],[1093,42],[1024,58]].map(([x,y])=>[x,y,d[(y*W+x)*4+3]])
 if(values.some((v,n)=>v[2]!==(!n?255:0)))errors.push(['staff',values])
 const report={bindings,probes,groups,referenceEdges,staff:values,errors}
 await save('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log('total',groups.reduce((s,m)=>s+m.count,0),'errors',JSON.stringify(errors.slice(0,6)))
 if(errors.length)throw Error('Review checks.json')
}
