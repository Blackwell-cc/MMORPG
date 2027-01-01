module.exports=async({slots,bindings,quick,live=false})=>{
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h})
 const atlas=window.iqAtlas=new Image();atlas.src=live?'/art/moon-storm/iq-gear.png':'/iq.png';await atlas.decode()
 window.iqHands={}
 // Prepare full-size drawing surfaces at load time; only exterior ivory and the voids of the ring are keyed out.
 const plate=mk(atlas.width,atlas.height),ctx=plate.getContext('2d')
 ctx.drawImage(atlas,0,0)
 const a=ctx.getImageData(0,0,plate.width,plate.height),d=a.data,W=a.width,N=W*a.height
 if(!live){
 const q=new Int32Array(N);let left=0,right=0
 function visit(n){
   const j=n*4
   if(d[j+3]&&d[j]>169&&d[j+1]>161&&d[j+2]>143&&d[j]-d[j+2]<49){d[j+3]=0;q[right++]=n}
 }
 visit(0)
 // Include the openings of the staff, bounded by a continuous dark outline.
 for(let y=404;y<526;y++)for(let x=1409;x<1555;x++)if(d[(y*W+x)*4]>248&&d[(y*W+x)*4+2]>221)visit(y*W+x)
 while(left<right){const n=q[left++];visit(n-1);visit(n+1);visit(n-W);visit(n+W)}
 ctx.putImageData(a,0,0);window.iqPlate=plate
 for(const [i,x,y,w,h] of [[3,1194,5,380,373],[4,1590,4,386,382],[8,1177,385,391,401],[9,1593,401,379,387]]){
   const c=mk(512,512),k=c.getContext('2d')
   k.drawImage(plate,x,y,w,h,0,0,512,512)
   const img=new Image();img.src=c.toDataURL();await img.decode();window.iqHands[bindings[i].alias]=img
 }
 }
 const {paintCharacter}=await import('/src/ui/character-painter.ts')
 const {visibleThroat,markNeck,changedPixels}=await import('/probes.mjs')
 window.iqMark=markNeck
 const {lookBits}=await import('/src/logic/warrior-look.ts')
 const roles=['warrior','warrior','cleric','cleric']
 async function render(i,mask=31,omit=0,style=null,job=roles[i]){
   const ids=slots.map((slot,k)=>omit&(1<<k)?null:mask&(1<<k)?bindings[(i<2?0:5)+k].alias:'bp-'+job+'-'+k)
   const gear=Object.fromEntries(slots.map((s,k)=>[s,ids[k]]).filter(x=>x[1]))
   const canvas=mk(388,524);window.iqProbe=[]
   await paintCharacter(canvas,{job,appearance:style||((i%2?'F':'M')+'01:3:0'),gear})
   canvas.probe=window.iqProbe;canvas.code=lookBits(gear)
   return canvas
 }
 const four=async(mask,omit,styles)=>{const arr=[];for(let i=0;i<4;i++)arr.push(await render(i,mask,omit,styles?.[i]));return arr}
 const pics=await four(31)
 const old=await four(0),coats=await four(27),legs=await four(29)
 const words=['Warrior   /   ชาย','Warrior   /   หญิง','Cleric   /   ชาย','Cleric   /   หญิง']
 async function sheet(name,caption,rows,w,h,crop=false){
  const W=w*4+84,H=(h+68)*rows.length+112,el=mk(W,H),c=el.getContext('2d')
  c.imageSmoothingQuality='high'
  const text=(word,x,y,font,color,align='left')=>{c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(word,x,y)}
  c.fillStyle='#0a2021';c.fillRect(0,0,W,H)
  text('UPCLASS   /   IRONWHORL     •     LV. 40',24,32,'bold 16px Georgia','#eabe78')
  text(caption,24,72,'bold 28px Tahoma','#fff1d3')
  text('เหมืองเกลียวเหล็ก     /     S-03',W-22,67,'bold 18px Tahoma','#c1dad2','right')
  rows.forEach(([label,images],row)=>{
    const y=132+(h+68)*row
    text(label,24,y-16,'bold 18px Tahoma','#ffce83')
    images.forEach((im,i)=>{
      const x=24+(w+12)*i
      c.save();c.beginPath();c.roundRect(x,y,w,h,14);c.clip()
      const g=c.createRadialGradient(x+w*.53,y+h*.45,5,x+w*.53,y+h*.48,h*.8)
      g.addColorStop(0,i<2?'#775044':'#42655e');g.addColorStop(1,i<2?'#281e25':'#0d2a2b')
      c.fillStyle=g;c.fillRect(x,y,w,h)
      if(!crop){
        const sc=Math.min((w-12)/388,(h-39)/524),height=sc*524,width=sc*388,base=y+h-41
        c.fillStyle='#0a141746';c.beginPath();c.ellipse(x+w*.51,base-height*.052,width*.32,height*.019,0,0,Math.PI*2);c.fill()
        c.drawImage(im,x+(w-width)/2,base-height,width,height)
      }else c.drawImage(im,i<2?78:69,45,258,287,x,y,w,h-40)
      c.fillStyle='#07171891';c.fillRect(x,y+h-40,w,40)
      text(words[i],x+w*.5,y+h-13,'bold 17px Tahoma','#ffedc7','center')
      c.restore()
    })
  })
  await save(name+'.png',el.toDataURL())
 }
 await sheet('party','ผู้พิทักษ์เตาเกลียว',[['ชุดเต็ม 5 ชิ้น   ·   เกราะเหล็กเพลิง และชุดพิธีมรกตหลอม',pics]],400,570)
 await sheet('mix','สลับชิ้นกับผู้เฝ้าระฆังสน Lv.40',[['เสื้อเตาเกลียว  +  กางเกงระฆังสน',coats],['เสื้อระฆังสน  +  กางเกงเตาเกลียว',legs]],293,395)
 await sheet('detail','หมวก ปกคอ และแนวหัวไหล่',[['สวมหมวกเตาเกลียว',pics],['ถอดหมวก · คงชุดและอาวุธเดิม',await four(31,1)]],345,424,true)
 const more=['M07:2:2','F03:1:1','M03:2:2','F04:1:1']
 await sheet('layers','เทียบชุดและชั้นสวมใส่',[['ผู้เฝ้าระฆังสนทั้งชุด',old],['ถอดเสื้อเตาเกลียว · ตรวจผ้าคลุมและแขน',await four(31,2)],['สวมชุดเตาเกลียว · เปลี่ยนทรงผม สีผิว และถอดของถือทั้งคู่',await four(31,24,more)]],244,342)
 const probes=[],errors=[],groups=[]
 for(let i=0;i<4;i++){
  const chin=live?"approved image comparison":await visibleThroat(()=>render(i),[150,220,110,60])
  const eyes=changedPixels(pics[i],await render(i,31,1),i<2?[199,182,65,24]:[197,200,82,21])
  const bare=(await render(i,0,31)).probe
  probes.push({actor:words[i],chin,eyes,bare,full:pics[i].probe})
  console.log('fit',i,chin,eyes)
  if(eyes||!chin||JSON.stringify(bare)!==JSON.stringify(pics[i].probe))errors.push(['neck',i])
 }
 if(quick)return
 const looks=[]
 async function check(i,style,job,plans){
   const codes=new Set(),hashes=new Set()
   for(const [mask,omit] of plans){
    const im=await render(i,mask,omit,style,job)
    const data=im.getContext('2d').getImageData(0,0,388,524).data
    let count=0,edge=0
    for(let n=3;n<data.length;n+=4)if(data[n]>127){
      count++
      const x=(n>>2)%388,y=(n>>2)/388|0
      if(!x||x===387||!y||y===523)edge++
    }
    if(count<15000||edge)errors.push(['bounds',job,style,mask,omit,count,edge])
    codes.add(im.code)
    hashes.add(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join('.'))

    if(style.endsWith(':3:0')&&job!=='mage')looks.push(im.toDataURL('image/webp',.95))
   }
   groups.push({job,style,count:plans.length,codes:codes.size,unique:hashes.size})
   if(codes.size!==plans.length||hashes.size!==plans.length)errors.push(['duplicate',job,style,codes.size,hashes.size])
 }
 const plans=[...Array.from({length:32},(_,m)=>[m,0]),...[1,2,4,8,16,24,31].map(o=>[31,o])]
 for(let i=0;i<4;i++)for(const style of [(i%2?'F':'M')+'01:3:0',more[i]])await check(i,style,roles[i],plans)
 for(let i=2;i<4;i++)for(const style of [(i%2?'F':'M')+'01:3:0',more[i]])await check(i,style,'mage',[[0,0],[8,0],[16,0],[24,0]])
 const values=[[1492,455],[1462,430],[1515,490],[1511,429]].map(([x,y])=>[x,y,d[(y*W+x)*4+3]])
 if(values.some((v,n)=>v[2]!==(!n?255:0)))errors.push(['staff',values])
 const report={bindings,probes,groups,staff:values,errors}
 await save('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log('total',groups.reduce((s,m)=>s+m.count,0),'errors',JSON.stringify(errors.slice(0,6)))
 await save('frames.json',JSON.stringify(looks))
 if(errors.length)throw Error('Review checks.json')
}