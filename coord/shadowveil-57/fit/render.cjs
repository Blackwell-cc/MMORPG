module.exports=async({slots,bindings,quick})=>{
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h})
 const atlas=window.iqAtlas=new Image();atlas.src='/iq.png';await atlas.decode()
 window.fgHands={}
 const fit=new Image();fit.src='/second.png';await fit.decode()
 const layer=window.fitV2=mk(fit.width,fit.height),ct=layer.getContext('2d')
 ct.drawImage(fit,0,0)
 const cut=ct.getImageData(0,0,fit.width,309),a2=cut.data,edge=[]
 const clear=n=>{
   const i=n*4
   if(a2[i+3]&&Math.min(a2[i],a2[i+1],a2[i+2])>173&&Math.max(a2[i],a2[i+1],a2[i+2])-Math.min(a2[i],a2[i+1],a2[i+2])<24){
     a2[i+3]=0;edge.push(n)
   }
 }
 clear(0)
 while(edge.length){const n=edge.pop();clear(n-1);clear(n+1);clear(n-fit.width);clear(n+fit.width)}
 ct.putImageData(cut,0,0)
 // Prepare full-size drawing surfaces at load time; only exterior ivory and the outer clear space are keyed out.
 const plate=mk(atlas.width,atlas.height),ctx=plate.getContext('2d')
 ctx.drawImage(atlas,0,0)
 const a=ctx.getImageData(0,0,plate.width,plate.height),d=a.data,W=a.width,N=W*a.height
 {
 const q=new Int32Array(N);let left=0,right=0
 function visit(n){
   const j=n*4
   if(d[j+3]&&d[j]>169&&d[j+1]>161&&d[j+2]>143&&d[j]-d[j+2]<49){d[j+3]=0;q[right++]=n}
 }
 visit(0)
 while(left<right){const n=q[left++];visit(n-1);visit(n+1);visit(n-W);visit(n+W)}
 ctx.putImageData(a,0,0);window.fgPlate=plate
 for(const [i,x,y,w,h] of [[3,941,0,313,313],[4,941,0,313,313]]){
   const c=mk(512,512),k=c.getContext('2d')
   k.drawImage(plate,x,y,w,h,0,0,512,512)
   const img=new Image();img.src=c.toDataURL();await img.decode();window.fgHands[bindings[i].alias]=img
 }
 }
 const {createFang}=await import('/src/art/world/codex/assassin-ii/fang.mjs');const fang=await createFang({});window.fangIdle=()=>{const pose=fang.motionAt(0,0,'idle');window.fgProbe?.push({neck:pose.neck,near:pose.near?.ankle,far:pose.far?.ankle});return pose};
 const {paintCharacter}=await import('/src/ui/character-painter.ts')
 const {visibleThroat,markNeck,changedPixels}=await import('/probes.mjs')
 window.fgMark=markNeck
 const {lookBits}=await import('/src/logic/warrior-look.ts')
 const roles=Array(4).fill('assassin'),styles=['M01:3:0','F01:3:0','M07:2:2','F03:1:1']
 async function render(i,mask=31,omit=0,style=null,job=roles[i]){
   const ids=slots.map((slot,k)=>omit&(1<<k)?null:mask&(1<<k)?bindings[k].alias:'mm-eclipse-'+job+'-'+k)
   const gear=Object.fromEntries(slots.map((s,k)=>[s,ids[k]]).filter(x=>x[1]))
   const canvas=mk(388,524);canvas.getContext('2d',{willReadFrequently:true});window.fgProbe=[];window.svFeet=[]
   await paintCharacter(canvas,{job,appearance:style||styles[i],gear})
   canvas.feet=window.svFeet;canvas.probe=window.fgProbe;canvas.code=lookBits(gear)
   return canvas
 }
 const four=async(mask,omit,styles)=>{const arr=[];for(let i=0;i<4;i++)arr.push(await render(i,mask,omit,styles?.[i]));return arr}
 const pics=await four(31)
 console.log(JSON.stringify(pics[0].feet));const coats=await four(27),legs=await four(29)
 const words=['Shadow Fang   /   ชาย','Shadow Fang   /   หญิง','Shadow Fang   /   ชาย  07','Shadow Fang   /   หญิง  03']
 async function sheet(name,caption,rows,w,h,crop=false){
  const W=w*4+84,H=(h+68)*rows.length+112,el=mk(W,H),c=el.getContext('2d')
  c.imageSmoothingQuality='high'
  const text=(word,x,y,font,color,align='left')=>{c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(word,x,y)}
  c.fillStyle='#0a2021';c.fillRect(0,0,W,H)
  text('UPCLASS   /   SHADOWVEIL     •     LV. 50',24,32,'bold 16px Georgia','#eabe78')
  text(caption,24,72,'bold 28px Tahoma','#fff1d3')
  text('ศาลาม่านเงา     /     E-03',W-22,67,'bold 18px Tahoma','#c1dad2','right')
  rows.forEach(([label,images],row)=>{
    const y=132+(h+68)*row
    text(label,24,y-16,'bold 18px Tahoma','#ffce83')
    images.forEach((im,i)=>{
      const x=24+(w+12)*i
      c.save();c.beginPath();c.roundRect(x,y,w,h,14);c.clip()
      const g=c.createRadialGradient(x+w*.53,y+h*.45,5,x+w*.53,y+h*.48,h*.8)
      g.addColorStop(0,i<2?'#465877':'#42655e');g.addColorStop(1,i<2?'#172136':'#0d2a2b')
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
 const hero=mk(388,524);await paintCharacter(hero,{job:'warrior',appearance:'M01:3:0',gear:Object.fromEntries(slots.map((slot,i)=>[slot,'mm-eclipse-warrior-'+i]))});await save('warrior.png',hero.toDataURL())
 await sheet('party','เขี้ยวกระจกทมิฬ',[['ชุดเต็ม 5 ชิ้น   ·   Shadow Fang   /   สองทรงผมและสีผิวต่อเพศ',pics]],400,570)
 await sheet('mix','สลับชิ้นกับผู้พิทักษ์คราส Lv.45',[['เสื้อม่านเงา  +  กางเกงคราส',coats],['เสื้อคราส  +  กางเกงม่านเงา',legs]],293,395)
 await sheet('detail','หน้ากาก ปกคอ และแนวหัวไหล่',[['สวมหน้ากากม่านเงา',pics],['ถอดหน้ากาก · คงชุดและอาวุธเดิม',await four(31,1)]],345,424,true)
 const more=['M01:2:2','F01:1:1','M07:3:0','F03:3:0']
 await sheet('layers','เทียบชุดและชั้นสวมใส่',[['ผู้พิทักษ์คราสทั้งชุด',await four(0)],['ถอดเสื้อม่านเงา · ตรวจไหล่และแขน',await four(31,2)],['สวมชุดม่านเงา · เปลี่ยนทรงผม สีผิว และถอดของถือทั้งคู่',await four(31,24,more)]],244,342)
 const baseline=im=>{let d=im.getContext('2d').getImageData(0,0,388,524).data;for(let j=d.length-1;j>=0;j-=4)if(d[j]>127)return Math.floor(j/4/388)}
 const probes=[],errors=[],groups=[]
 for(let i=0;i<4;i++){
  const collar=[await render(i,29),await render(i,25)],region=[160,221,75,37]
  const otherCollar=changedPixels(...collar,region)
  const [a,b]=collar.map(im=>im.getContext('2d').getImageData(...region).data)
  let peakRGB=0,alphaChanges=0
  for(let j=0;j<a.length;j++){
    if(j%4===3)alphaChanges+=Number(a[j]!==b[j])
    else peakRGB=Math.max(peakRGB,Math.abs(a[j]-b[j]))
  }
  // Compare the neck silhouette separately from subpixel shading in the purple shoulder.
  // Eclipse Assassin uses a solid closed collar. Only Mage invokes fittedNeck in eclipse-fit.ts.
  const closedCollar=changedPixels(...collar,[180,215,97,41])
  const mixedChin=await visibleThroat(()=>render(i,27),[150,220,110,60])
  const chin=await visibleThroat(()=>render(i),[150,220,110,60])
  window.fgHide=true;const under=await render(i);window.fgHide=false
  const eyes=changedPixels(pics[i],under,[170,151,98,39])
  const hatPixels=changedPixels(pics[i],under,[95,150,210,144])
  const bare=(await render(i,0,31)).probe
  const data=pics[i].getContext('2d').getImageData(0,0,388,524).data
  const soleY=(x0,x1)=>{for(let y=523;y>415;y--)for(let x=x0;x<x1;x++)if(data[(388*y+x)*4+3]>180)return y;return 0}
  const soles=[soleY(60,195),soleY(195,322)]
  const feet=pics[i].feet
  if(feet.length!==2||Math.abs(soles[0]-soles[1])>2||soles.some(y=>y<491||y>499))errors.push(['soles',i,soles])
  const floor=[baseline(pics[i]),baseline(coats[i])];console.log("floor",floor);if(Math.abs(floor[0]-floor[1])>4)errors.push(["floor",i,floor]);probes.push({soles,feet:pics[i].feet,floor,actor:words[i],chin,mixedChin,otherCollar,peakRGB,alphaChanges,closedCollar,eyes,hatPixels,bare,full:pics[i].probe})
  console.log('fit',i,chin,mixedChin,otherCollar,eyes,soles)
  if(hatPixels<1500||otherCollar>1||peakRGB>5||alphaChanges||closedCollar||!bare[0]?.near||!bare[0]?.far||!bare[0]?.neck||eyes||mixedChin!==chin||!mixedChin||!chin||JSON.stringify(bare)!==JSON.stringify(pics[i].probe))errors.push(['neck',i])
 }
 await sheet('hands','ตรวจมือหลักและมือรอง',[['มือหลักเท่านั้น',await four(31,16)],['มือรองเท่านั้น',await four(31,8)]],265,358)
 if(quick){console.log('warnings',JSON.stringify(errors));return}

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

   }
   groups.push({job,style,count:plans.length,codes:codes.size,unique:hashes.size})
   if(codes.size!==plans.length||hashes.size!==plans.length)errors.push(['duplicate',job,style,codes.size,hashes.size])
 }
 const plans=[...Array.from({length:32},(_,m)=>[m,0]),...[1,2,4,8,16,24,31].map(o=>[31,o])]
 for(let i=0;i<4;i++)await check(i,styles[i],roles[i],plans)
 const report={bindings,probes,groups,errors}
 await save('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log('total',groups.reduce((s,m)=>s+m.count,0),'errors',JSON.stringify(errors.slice(0,6)))
 if(errors.length)throw Error('Review checks.json')
}
