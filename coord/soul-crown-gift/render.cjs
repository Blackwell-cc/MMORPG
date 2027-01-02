module.exports=async name=>{
 const {paintCharacter}=await import('/src/ui/character-painter.ts')
 const soul=await import('/src/art/soul/body.ts')
 const {outfitReady}=await import('/src/art/world/outfit-layers.ts')
 const {lookBits}=await import('/src/logic/warrior-look.ts')
 const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 const jobs=['warrior','novice','mage','archer','cleric','assassin','soul-binder']
 const gear={head:'fashion.soul-crown'}
 const pause=()=>new Promise(r=>setTimeout(r,30))
 for(let n=0;!outfitReady(lookBits(gear))||!soul.warm();n++){if(n>400)throw Error('not ready');await pause()}
 const orig=CanvasRenderingContext2D.prototype.drawImage
 let seen=[]
 CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   if(image.src?.includes('soul-crown.webp')){
     const {a,b,c,d,e,f}=this.getTransform()
     seen.push([a,b,c,d,e,f,...args].map(x=>Math.round(x*100)/100))
   }
   return orig.call(this,image,...args)
 }
 async function render(job,style,equipped=true){
   const canvas=mk(388,524),worn=equipped?gear:{}
   seen=[]
   if(job==='soul-binder')soul.portrait(canvas.getContext('2d'),worn)
   else await paintCharacter(canvas,{job,appearance:style+':8:0',gear:worn})
   if(seen.length!==Number(equipped))throw Error(JSON.stringify({job,style,seen}))
   return canvas
 }
 async function sheet(rows,cols,file,make){
   const canvas=mk(cols*203,rows*194),c=canvas.getContext('2d')
   c.fillStyle='#1d3739';c.fillRect(0,0,canvas.width,canvas.height)
   for(let i=0;i<cols*rows;i++){
     const x=i%cols*203,y=Math.floor(i/cols)*194
     const [job,style,on]=make(i)
     const a=await render(job,style,on)
     c.fillStyle='#30504f';c.fillRect(x+1,y+1,201,191)
     c.drawImage(a,40,0,308,273,x,y,203,180)
     c.fillStyle='#ffe7be';c.font='bold 13px Tahoma';c.fillText(job+'   '+style,x+8,y+185)
   }
   await window.save(file+'.png',canvas.toDataURL())
 }
 await sheet(2,7,name,i=>[jobs[i%7],i<7?'M01':'F01',true])
 await sheet(3,6,name+'-hair',i=>['warrior',(i<9?'M':'F')+'0'+(i%9+1),true])
 const kit=mk(960,370),k=kit.getContext('2d')
 k.fillStyle='#10292d';k.fillRect(0,0,960,370)
 k.font='bold 17px Tahoma';k.textAlign='center'
 for(let n=0;n<4;n++){
   const a=mk(388,524),prefix=n<2?'mm-eclipse-warrior-':'fg-warrior-'
   const worn=n===3?{...gear,body:'sb-gear-bud-body',legs:'sb-gear-bud-legs','right-hand':'sb-gear-bud-scythe','left-hand':'sb-gear-bud-lantern'}:
     {head:n===0?prefix+'0':gear.head,body:prefix+'1',legs:prefix+'2','right-hand':prefix+'3','left-hand':prefix+'4'}
   seen=[]
   if(n===3)soul.portrait(a.getContext('2d'),worn)
   else await paintCharacter(a,{job:'warrior',appearance:n===2?'F04:5:1':'M09:8:0',gear:worn})
   if(seen.length!==Number(n>0))throw Error('gear '+n)
   const x=n*240
   const g=k.createLinearGradient(0,0,0,325);g.addColorStop(0,'#21433e');g.addColorStop(1,'#436458')
   k.fillStyle=g;k.fillRect(x+4,6,232,319)
   k.drawImage(a,x+4,6,232,314)
   k.fillStyle='#ffdfa7';k.fillText(['Warrior • หมวกเดิม','Warrior • เปิดแฟชั่น','Warrior • ผมยาว','Soul Binder'][n],x+120,352)
 }
 await window.save('equipped.png',kit.toDataURL())
 const styles=Array.from({length:18},(_,i)=>(i<9?'M':'F')+'0'+(i%9+1))
 let checked=0
 for(const job of jobs)for(const style of job==='soul-binder'?['M01']:styles) {
   const off=await render(job,style,false)
   const on=await render(job,style,true)
   const a=on.getContext('2d').getImageData(0,0,388,524).data
   const b=off.getContext('2d').getImageData(0,0,388,524).data
   let top=524,count=0
   for(let i=3;i<a.length;i+=4)if(a[i]>40 && Math.abs(a[i-3]-b[i-3])+Math.abs(a[i-2]-b[i-2])+Math.abs(a[i-1]-b[i-1])>45){top=Math.min(top,Math.floor(i/(388*4)));count++}
   if(top<1||count<2000)throw Error(JSON.stringify({job,style,top,count}))
   checked++
 }
 const {WarriorView}=await import('/src/art/world/warrior.ts')
 const {MageArt}=await import('/src/art/world/mage-art.ts')
 const {ArcherArt}=await import('/src/art/world/archer-art.ts')
 const assassin=await import('/src/art/world/assassin-art.ts')
 const {PORTRAIT_ART,worldArtUrl}=await import('/src/art/world/assets.ts')
 const imgs=Object.fromEntries(await Promise.all([...PORTRAIT_ART,'shadow'].map(async k=>{const i=new Image();i.src=worldArtUrl(k);await i.decode();return [k,i]})))
 const mage=new MageArt(),archer=new ArcherArt()
 const w=mk(7*168,3*212),ctx=w.getContext('2d')
 ctx.fillStyle='#22413f';ctx.fillRect(0,0,w.width,w.height)
 let frames=0
 for(const [idx,job] of jobs.entries()){
   const p=new WarriorView(job,false)
   p.starterOutfit=true;p.novice=job==='novice';p.soulBinder=job==='soul-binder';p.soulGear=gear
   p.look.set((idx%2?'F04':'M01')+':8:0');p.setGear(lookBits(gear));p.moveTo(0,0,0)
   const caster=job==='mage'||job==='cleric'
   if(caster)mage.set(job,true,job==='cleric')
   if(job==='archer')archer.set(job,true)
   if(job==='assassin')assassin.set(p,true)
   for(let j=0;!p.look.head||job==='mage'&&!mage.ready()||job==='archer'&&archer.portraitPictures()!=='ready';j++){if(j>400)throw Error(job+' loading');await pause()}
   for(let j=0;j<20;j++){
     const now=1+j*.045
     p.facing=j>9?-1:1
     p.moveTo(p.wx+(j?p.facing*8:0),0,now)
     p.tick(now);const a=mk(168,212),c=a.getContext('2d')
     c.translate(84,186);c.scale(1.55,1.55);c.translate(-p.x,-p.y)
     seen=[]
     if(caster)mage.draw(c,imgs,p,now,false,new Map())
     else if(job==='archer')archer.draw(c,imgs,p,now,false,new Map())
     else if(job==='assassin')assassin.paint(c,p,now)
     else p.draw(c,imgs,{type:'idle'},now)
     if(seen.length!==1||Math.sign(seen[0][0])!==p.facing)throw Error(JSON.stringify({job,j,seen,facing:p.facing}))
     frames++
     if([0,8,17].includes(j)){
       const y=[0,8,17].indexOf(j)*212
       ctx.drawImage(a,idx*168,y);ctx.fillStyle='#ffe8c0';ctx.font='bold 14px Tahoma';ctx.fillText(job,idx*168+43,y+205)
     }
   }
 }
 await window.save(name+'-field.png',w.toDataURL())
 await window.save('checks.json',JSON.stringify({checked,frames,jobs,styles},null,2)+'\n')
}
