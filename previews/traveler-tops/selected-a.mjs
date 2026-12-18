import {shirt} from './shirts.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'

// Keep the selected A paths. Add only details of the sewn linen and leather cord.
function finishing({c,p,fill,line,gradient:g,ink}){
 const thread='#fce4b6', umber='#7b4836'
 function stitches(d,color,gap=2){
   c.save()
   c.setLineDash([1.65,gap])
   line(d,color,.88)
   c.restore()
 }
 function sleeve(far){
   const band='M-86 -60 Q-65 -60 -43 -45 L-46 -36 Q-68 -49 -89 -50Z'
   c.save()
   c.clip(new Path2D(band))
   fill(band,g(-85,-59,-50,-45,'#6a3728','#ab6744','#d69358','#a7623d','#63372a'))
   line('M-86 -57 Q-67 -57 -46 -44','#ffda97',1.55)
   stitches('M-86 -53 Q-67 -52 -47 -40',thread)
   c.restore()
   line(band,ink,2.8)
   fill('M-80 -63 Q-67 -66 -61 -78 L-65 -68 L-59 -74 L-63 -59Z','#9c553524')
   fill('M-75 -81 Q-67 -95 -62 -94 Q-69 -87 -75 -74Z',far?'#fff0ce80':'#fff6df')
 }
 function cloth(){
   // Keep the middle of the shirt light so the crossed cord reads at field zoom.
   fill('M40 -93 Q44 -71 53 -56 L44 -62 Q40 -79 40 -93Z','#ab6a4130')
   fill('M-52 -62 Q-44 -71 -42 -82 Q-39 -65 -48 -50 L-43 -55 L-48 -28Z','#753e323b')
   fill('M53 -63 Q49 -37 36 -36 L48 -39 L39 -31 L51 -37Z','#92503756')
   fill('M-46 -32 Q-29 -24 -13 -23 L-28 -23 L-19 -18 L-45 -24Z','#874b3640')
   fill('M-37 -18 Q-22 -10 -3 -11 L-20 -9 L-33 -12Z M21 -14 Q34 -20 41 -26 Q30 -16 21 -14Z','#fff2d3')
   fill('M-41 -76 Q-30 -90 -19 -81 Q-33 -81 -35 -63Z M25 -75 Q37 -90 40 -84Z','#fff5ddad')
   fill('M-29 -105 Q-14 -83 0 -80 L-13 -79 Q-27 -84 -36 -100Z M25 -83 Q35 -87 39 -101 L37 -90Z','#8c52374c')
   const hem='M-51 -1 Q4 8 51 -2 L55 9 Q6 19 -55 9Z'
   fill(hem,g(-52,0,51,1,'#955637','#c7834b','#e3a463','#c28049','#854732'))
   line('M-50 -1 Q4 8 50 -2',umber,1.7)
   line('M-49 1 Q2 10 50 0','#ffdda0',1.5)
   stitches('M-49 5 Q4 14 51 4',thread,2.25)
   stitches('M-41 -91 Q-35 -76 -49 -54 M41 -91 Q35 -76 49 -56','#a77553')
 }
 function neck(){
   fill('M-26 -115 L-21 -118 L-13 -111Z',ink)
   // Inset neck binding and a shadow under the folded edge.
   line('M-24 -111 Q-9 -99 9 -93 M20 -94 Q28 -98 30 -107','#ac6945',2.7)
   line('M-21 -106 Q-6 -95 9 -90 M21 -91 Q29 -96 32 -104','#ffebbc',1.5)
   const panel='M1 -86 L14 -81 L25 -86 L24 -62 Q15 -52 3 -60Z'
   fill('M1 -83 L25 -84 L25 -60 Q14 -50 3 -58Z','#8c4b3438')
   fill(panel,g(1,-73,24,-73,'#bb815a','#e5bb90','#ffddac','#ce966a'))
   line('M1 -84 L3 -60 Q15 -52 24 -62 L25 -86','#a06749',1.15)
   fill('M9 -83 L14 -81 L19 -84 L14 -62Z','#4d2a29')
   for(const x of [5,22])for(const y of [-80,-70,-60]){
     c.beginPath();c.arc(x,y,3.45,0,2*Math.PI)
     c.fillStyle='#4a2521';c.fill()
     c.beginPath();c.arc(x,y,2.45,0,2*Math.PI)
     c.strokeStyle='#e4a55c';c.lineWidth=1.2;c.stroke()
   }
   for(const y of [-80,-70])for(const sign of [1,-1]){
     const d='M'+(sign===1?5:22)+' '+y+' q'+(sign*9)+' 6 '+(sign*17)+' 10'
     line(d,ink,5.15)
     line(d,sign===1?'#8e4b2e':'#af633c',2.95)
     c.save();c.translate(0,-.65);line(d,'#f5b577',.83);c.restore()
   }
 }
 return {sleeve,cloth,neck}
}

// Compare against the owner's actual choice, including its original framing.
window.reviewA=async(face,chosen)=>{
 const render=scale=>window.renderBase(face,tools=>shirt(tools,'A',finishing(tools)),scale)
 const frame=render(1.6)
 if(JSON.stringify(frame.r)!==JSON.stringify(window.renderBase(face).r))throw Error('Pose')
 async function decode(src){
   const image=new Image()
   image.src=src
   await image.decode()
   return image
 }
 const cv=document.createElement('canvas')
 cv.width=640;cv.height=840
 const ctx=cv.getContext('2d',{willReadFrequently:true})
 async function pixels(src){
   ctx.drawImage(await decode(src),0,0)
   return ctx.getImageData(0,0,640,840).data
 }
 const before=await pixels(chosen),after=await pixels(frame.png)
 let changed=0
 for(let i=0;i<before.length;i++)if(before[i]!==after[i]){
   const x=Math.floor(i/4)%640,y=Math.floor(i/2560)
   if(x<174||x>485||y<348||y>564)throw Error('Outside A at '+[x,y])
   changed++
 }
 if(changed<9000)throw Error('Missing finishing layer')
 // Render the close view at source resolution without magnifying the full-body PNG.
 const close=await decode(render(4).png)
 cv.width=880;cv.height=600
 ctx.drawImage(close,370,852,880,600,0,0,880,600)
 const scale=.228*1.23*cameraScale(100)
 return {'classic-full':frame.png,'classic-detail':cv.toDataURL(),'classic-100':render(scale).png}
}
