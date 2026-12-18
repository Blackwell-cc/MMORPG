import '../warrior-base-review/still.mjs'

// Three still silhouettes in local chest space. Identical unarmed pose and lighting.
export function shirt({c,p,fill,line,gradient:g,ink},id,finish){
 const A=id==='A',B=id==='B'
 const seam='#744734', shade='#97604866', sun='#fff5d9'
 const linen=g(-61,-42,61,-32,'#a77458','#e5b992','#fce1bb','#ffebce','#f5d6b2','#c18d71')
 const edge=g(-43,-50,45,-61,'#814633','#bc7544','#dfac65','#9f5735')
 function clip(d,paint){
   c.save();c.clip(new Path2D(d));paint();c.restore()
 }
 function trim(d,width=5){
   line(d,'#5e3429',width+2.5);line(d,edge,width)
 }
 // Each cuff follows its own arm angle. The far shoulder recedes behind the chest.
 function sleeve(far){
   c.save()
   if(far)c.transform(-1,0,-.07,.96,A||B?6:10,-1)
   const top='M-25 -103 Q-51 -114 -66 -96 '
   const body=top+(A?
     'Q-77 -83 -86 -55 Q-65 -53 -44 -39 L-28 -65Z':
     B?'Q-83 -78 -90 -49 L-87 -42 Q-98 -35 -91 -26 L-83 -19 L-48 -14 Q-37 -19 -42 -30 Q-32 -37 -36 -55 L-19 -76Z':
     'Q-79 -78 -87 -46 L-86 -42 Q-98 -25 -91 -8 L-85 0 L-54 3 Q-46 -2 -51 -14 L-46 -43 L-20 -72Z')
   p(body,g(-91,-75,-36,-48,'#cc9373','#ffe4c0','#ffedd2','#e5bb98','#a26551'))
   clip(body,()=>{
     fill('M-86 -51 Q-67 -53 -53 -77 L-57 -63 L-34 -81 L-36 -3 L-99 2Z','#aa73504d')
     fill('M-71 -85 Q-60 -105 -42 -101 Q-57 -100 -71 -76Z',sun)
     fill('M-41 -87 L-44 -66 Q-49 -46 -80 -44 L-63 -40 L-82 -38 Q-54 -26 -45 -38 L-25 -71Z',shade)
     if(!A){
       fill('M-90 -39 Q-62 -28 -56 -42 L-64 -31 L-51 -34 L-44 -18 L-83 -14Z',shade)
       fill('M-85 -34 Q-82 -30 -73 -28 L-83 -28Z',sun)
     }
     if(far)fill('M-100 -120 H-10 V20 H-100Z','#7b43391a')
   })
   if(A){
     p('M-86 -60 Q-65 -60 -43 -45 L-46 -36 Q-68 -49 -89 -50Z',g(-84,-57,-52,-43,'#a26847','#f1be7a','#a0674b'),ink,3)
     line('M-84 -57 Q-68 -56 -47 -44',sun,1.9)
     finish?.sleeve(far)
   }else if(B){
     p('M-90 -36 Q-68 -35 -46 -28 L-45 -16 Q-67 -22 -92 -23Z','#a67053',ink,3)
     p('M-92 -39 Q-69 -41 -43 -32 L-46 -20 Q-65 -28 -94 -25Z',g(-94,-32,-43,-30,'#bf8d66','#ffe0ac','#ffe9c9','#bd815c'),ink,3)
     line('M-87 -36 Q-72 -38 -52 -32',sun,2.3)
     fill('M-91 -32 L-77 -30 L-91 -29Z M-52 -30 L-59 -27 L-49 -25Z',shade)
   }else{
     p('M-93 -15 Q-70 -18 -51 -12 L-54 3 Q-71 -1 -92 2Z',edge,ink,3)
     line('M-87 -11 Q-71 -14 -55 -10','#ffda91',2)
     p('M-76 -7 L-72 -11 L-68 -7 L-72 -3Z','#ffe19b',seam,1.5)
   }
   c.restore()
 }
 sleeve(true)
 sleeve(false)
 const torso=A?
   'M-47 -102 L-20 -112 L31 -107 L53 -96 Q63 -76 56 -53 L49 -16 L54 7 Q10 18 -54 8 L-48 -14 L-54 -54 Q-40 -76 -47 -102Z':
   B?'M-50 -102 L-21 -113 L32 -108 L54 -99 Q63 -77 55 -54 L61 -29 L56 -23 L61 -16 L57 -9 L59 15 Q9 29 -58 15 L-56 -8 L-61 -16 L-55 -27 L-59 -32 L-54 -58 Q-41 -79 -50 -102Z':
   'M-46 -103 L-23 -112 L33 -109 L53 -98 Q62 -77 55 -54 L48 -16 L62 30 L22 40 L12 28 L7 41 Q-32 40 -60 30 L-47 -16 L-53 -56 Q-38 -78 -46 -103Z'
 p(torso,linen)
 clip(torso,()=>{
   fill('M-53 -108 Q-10 -85 58 -95 L64 -108 L-15 -130Z','#9c634655')
   fill('M-52 -92 Q-30 -76 -39 -51 Q-24 -28 2 -28 Q-9 -23 -34 -29 Q-23 -15 -2 -12 L-35 -14 L-4 -1 Q-32 -6 -37 -8 L-34 0 L-42 40 L-64 36Z',shade)
   fill('M-39 -95 Q-28 -85 -34 -64 L-38 -78Z M-31 -47 Q-20 -40 2 -39 Q-16 -36 -26 -41Z',sun)
   fill('M53 -70 Q40 -29 21 -19 L44 -26 Q36 -17 14 -11 L48 -14 L60 25 L73 -46Z',shade)
   fill('M-51 -48 L-39 -65 L-47 -36 L-44 -22Z M51 -43 L46 -51 L50 -27Z','#995a405f')
   if(A){
     fill('M-46 -3 Q-4 6 50 -5 L53 10 L-49 14Z','#deb28b')
     line('M-49 3 Q6 12 51 2',seam,1.6)
     line('M-47 1 Q3 9 44 1',sun,1.5)
   }else if(B){
     fill('M-60 -29 L-31 -20 L-57 -23Z M-60 -15 Q-37 -2 -6 -6 L-29 -3 L-4 1 L-59 -1Z M57 -23 L33 -14 L58 -17Z M59 -14 L26 -3 L54 -5Z',shade)
     line('M-55 8 Q3 21 57 8','#9b6348',2.1)
     line('M-53 6 Q-5 18 52 7',sun,1.7)
   }else{
     fill('M-43 -13 L-49 29 L-38 34 L-23 -5 L-34 17Z M36 -9 L50 29 L45 32Z',shade)
     fill('M-12 -2 L-7 29 L-2 14 L3 27 L-1 -5Z',sun)
     trim('M-62 24 Q-30 34 3 35 L12 17 L25 34 L64 24',4)
     line('M-62 18 Q-41 26 -2 29 M29 27 L58 19','#995638',1.6)
   }
 })
 // Connected shoulders. Short seam lines suggest the sleeve cap.
 for(const sign of [1,-1]){
   c.save();c.scale(sign,1)
   fill('M-61 -96 Q-54 -106 -34 -104 L-33 -88 L-39 -59 L-54 -55 L-61 -83Z',g(-55,-82,-33,-82,'#ffe9ca','#f9dcbc','#f2cda7'))
   line(sign>0?'M-62 -99 Q-54 -108 -36 -106 L-25 -110':'M-53 -103 Q-47 -106 -36 -106 L-25 -109',ink,3.6)
   line('M-48 -98 Q-38 -78 -53 -56',seam,2.3)
   line('M-51 -96 Q-45 -85 -48 -75',sun,1.8)
   c.restore()
 }
 if(finish)clip(torso,finish.cloth)
 // Neck and lacing follow the three-quarter view.
 p('M-21 -118 Q6 -112 31 -112 L15 -68Z',g(8,-110,10,-71,'#a2583e','#e6a077','#ffdbb5'),ink,3)
 if(A){
   p('M-28 -108 L-25 -116 Q-7 -100 12 -95 L14 -83 Q-16 -92 -28 -108Z',linen,ink,3)
   p('M14 -84 L17 -96 Q27 -99 30 -112 L36 -106 Q33 -92 14 -84Z',linen,ink,3)
 }else if(B){
   p('M-22 -117 Q-9 -102 10 -94 L-9 -70 L-13 -83 L-35 -93Z',linen,ink,3.2)
   p('M16 -93 L32 -113 L44 -91 L33 -87 L31 -73Z',linen,ink,3)
   line('M-28 -93 L-10 -86 L-8 -78 M36 -95 L39 -93 L31 -89','#a26747',2)
 }else{
   p('M-28 -113 L-20 -121 Q-12 -111 9 -103 L13 -85 L-23 -98Z',linen,ink,3)
   p('M15 -85 L19 -102 L32 -114 L37 -99Z',linen,ink,3)
   trim('M-22 -101 Q-2 -93 12 -84 L34 -98',3)
 }
 if(finish)return finish.neck()
 const y=A?-81:B?-78:-82
 for(const dx of [-1,1]){
   line('M'+(13+dx*10)+' '+(y-2)+' l'+(-dx*3)+' 21','#965639',5)
 }
 for(const k of [0,10])for(const dx of [-1,1]){
   const d='M'+(13-9*dx)+' '+(y+k)+' l'+(17*dx)+' 9'
   line(d,ink,5.4);line(d,'#ab6743',2.6)
 }
}

// All views are rendered by the approved still, changing only the shirt layer.
window.compareTops=async face=>{
 const base=window.renderBase(face)
 const images={}, poses=[]
 async function bitmap(png){
   const img=new Image()
   img.src=png
   await img.decode()
   return img
 }
 const px=document.createElement('canvas')
 px.width=640;px.height=840
 const ctx=px.getContext('2d',{willReadFrequently:true})
 function pixels(img){
   ctx.drawImage(img,0,0)
   return ctx.getImageData(0,0,640,840).data
 }
 const ref=pixels(await bitmap(base.png))
 for(const id of ['A','B','C']){
   const frame=window.renderBase(face,tools=>shirt(tools,id))
   if(JSON.stringify(frame.r)!==JSON.stringify(base.r))throw Error('Pose mismatch')
   const img=await bitmap(frame.png)
   const now=pixels(img)
   let changed=0
   for(let k=0;k<ref.length;k++)if(now[k]!==ref[k]){
     const x=Math.floor(k/4)%640,y=Math.floor(k/2560)
     if(x<130||x>515||y<342||y>640)throw Error('Unexpected difference at '+[id,x,y])
     changed++
   }
   if(changed<50000||Object.values(images).includes(frame.png))throw Error('Missing or duplicate top')
   images[id]=frame.png
   poses.push(img)
 }
 const sheet=document.createElement('canvas')
 sheet.width=1440;sheet.height=846
 const c=sheet.getContext('2d')
 c.imageSmoothingQuality='high'
 c.fillStyle='#ede9e0';c.fillRect(0,0,sheet.width,sheet.height)
 for(let i=0;i<3;i++){
   const x=i*480
   c.drawImage(poses[i],80,0,480,840,x,0,480,840)
   if(i){c.fillStyle='#d1c9bb';c.fillRect(x,0,1,846)}
   c.fillStyle='#42322c'
   c.beginPath();c.arc(x+240,809,20,0,Math.PI*2);c.fill()
   c.font='bold 24px Georgia';c.textAlign='center'
   c.fillStyle='#fff3dc';c.fillText('ABC'[i],x+240,817)
 }
 images.compare=sheet.toDataURL()
 return {base:base.png,images}
}
