import {solve} from '../warrior-rig-v99/skeleton.mjs'
import {head,leg} from '../warrior-rig-v99b/wardrobe.mjs'

// Static study only. Lower the forearms without moving either shoulder.
// The body slot replaces the starter top. The legacy callback is for G7.35 studies.
window.renderBase=(face,drawShirt,scale=1.6,body=null,portrait=null)=>{
 if(body && (body.slot!=='body'||typeof body.draw!=='function'||drawShirt))throw Error('Expected one body item')
 const r=solve({arm:[112,-16,0],off:[60,16,0]})
 const cv=document.createElement('canvas')
 cv.width=Math.round(400*scale)
 cv.height=Math.round(525*scale)
 const c=cv.getContext('2d')
 c.scale(scale,scale)
 c.translate(200,488)
 c.lineJoin=c.lineCap='round'
 c.imageSmoothingQuality='high'
 const ink='#361f24'
 function gradient(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v)
   colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
   return g
 }
 function p(d,color,border=ink,w=3.6){
   const path=new Path2D(d)
   if(color){c.fillStyle=color;c.fill(path)}
   if(border){c.strokeStyle=border;c.lineWidth=w;c.stroke(path)}
 }
 const fill=(d,color)=>p(d,color,null)
 const line=(d,color,w)=>p(d,null,color,w)
 const ground=c.createRadialGradient(0,-245,40,0,-245,380)
 ground.addColorStop(0,'#fcf9f2')
 ground.addColorStop(1,'#e0dcd3')
 c.fillStyle=ground
 c.fillRect(-200,-488,400,525)
 function shadow(x,y,a,b){
   c.save();c.translate(x,y);c.scale(a,b)
   const g=c.createRadialGradient(0,0,.1,0,0,1)
   g.addColorStop(0,'#38232150');g.addColorStop(1,'#38232100')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 shadow(7,-1,155,17)
 shadow(-47,-1,60,7)
 shadow(65,-3,62,7)

 // A single contour from shoulder to fingertips keeps the elbows continuous.
 function arm(b,near){
   c.save()
   c.translate(b.shoulder.x,b.shoulder.y)
   if(!near)c.scale(-1,1)
   const x=b.shoulder.x-b.hand.x
   const y=b.hand.y-b.shoulder.y
   c.transform(1,0,(24-Math.abs(x))/93,y/93,0,0)
   const skin=gradient(-40,5,13,23,...(near?
     ['#e89c78','#ffe0bb','#ffdbb8','#f4b48e','#c27960']:
     ['#edb58b','#ffdbad','#efaa83','#bd735b']))
   p('M15 -4 Q11 -20 -4 -17 Q-17 -16 -22 2 Q-29 23 -32 39 Q-42 58 -38 78 L-42 89 Q-44 97 -39 103 L-33 110 Q-30 113 -26 111 Q-20 115 -16 111 Q-10 111 -9 103 Q-2 100 -7 89 L-11 81 Q-10 66 -6 52 Q-2 43 -1 28 Q10 22 15 -4Z',skin)
   fill('M-38 86 Q-30 89 -16 84 Q-13 64 -10 52 Q-17 48 -17 40 Q-9 45 -4 34 L-6 49 Q-13 72 -12 82 L-8 90 L-10 100 L-16 109 L-23 110 Q-21 104 -19 94 Q-29 89 -38 91Z','#c56e535c')
   fill('M-19 2 Q-14 -14 -3 -14 Q-13 -10 -19 2 M-33 52 Q-39 64 -35 73 Q-35 62 -29 54Z','#fff0d9')
   line('M-10 102 Q-15 103 -17 98 L-19 93 M-16 109 Q-20 106 -22 102 M-26 110 Q-30 106 -30 103','#7d4034',2)
   line('M-10 51 Q-12 48 -16 48','#b86850',1.6)
   fill('M-39 94 Q-37 90 -30 92 L-34 95Z','#fff0dc')
   c.restore()
 }
 arm(r.left,false)
 c.save()
 c.beginPath()
 c.rect(-150,r.root.y,300,180)
 c.clip()
 leg(c,r.far,false,false)
 leg(c,r.near,false,true)
 c.restore()
 c.save()
 c.translate(r.chest.x,r.chest.y)
 // Join the two original trouser legs at the waist.
 p('M-53 -6 Q-50 -15 -30 -16 L45 -16 Q53 -15 57 -6 L67 19 Q45 27 7 24 L0 31 Q-28 30 -52 20Z',gradient(-52,0,67,2,'#a5775d','#d7ac89','#e2bea0','#af8067'),null)
 line('M-53 -6 Q-50 -15 -30 -16 L45 -16 Q53 -15 57 -6 L67 19 M-53 -6 L-54 21',ink,3.8)
 fill('M-50 0 Q-6 10 54 0 L58 11 Q17 20 -49 11Z','#a4765a')
 fill('M-52 11 Q-32 18 -21 28 L-46 18Z M52 15 L27 26 L63 18Z','#b6886a')
 line('M-3 35 L3 23 Q8 20 14 20 M3 23 L-3 18','#714c3a',2.7)
 // Skin at the neck belongs to the wearer.
 p('M-27 -103 L-16 -113 L-16 -119 L21 -119 L22 -108 L39 -100 L41 -72 L-34 -72Z',gradient(0,-122,0,-89,'#a15946','#f2ab83','#ffd8b2'))
 if(!body){
   p('M-48 -98 L-20 -111 Q-5 -87 13 -88 Q28 -88 28 -106 L48 -97 Q40 -75 54 -55 L47 -15 L51 3 Q6 16 -49 4 L-45 -12 L-53 -54 Q-38 -76 -48 -98Z',gradient(-50,-43,54,-59,'#2b2c3a','#465167','#626f83','#4d596c','#292e40'))
   fill('M-44 -55 Q-18 -43 21 -50 L-17 -42 Q-3 -26 29 -23 L-36 -28 Q-26 -18 6 -11 L-42 -15Z','#2e344777')
   fill('M-24 -70 Q7 -54 37 -70 Q19 -56 -10 -60Z','#b9cce345')
   line('M-24 -108 Q-9 -81 14 -82 Q32 -83 33 -102 M-42 -95 Q-31 -69 -47 -52 M43 -95 Q36 -71 50 -54','#252837',2.6)
   line('M-17 -101 Q1 -81 17 -86 M-37 -3 Q2 4 42 -4','#a8b2c8',1.7)
   fill('M-43 -14 Q-37 -6 15 -6 L-23 -12Z M49 -16 L26 -11 L47 -22Z','#222637')
 }
 c.restore()
 arm(r.right,true)
 if(body){
   c.save()
   c.translate(r.chest.x,r.chest.y)
   fill('M-27 -103 L-23 -116 L-18 -119 L21 -119 L22 -108 L39 -100 L41 -72 L-34 -72Z',gradient(0,-122,0,-89,'#a15946','#f2ab83','#ffd8b2'))
   c.translate(-r.chest.x,-r.chest.y)
   body.draw(c,r)
   c.restore()
 }
 if(drawShirt){
   c.save()
   c.translate(r.chest.x,r.chest.y)
   drawShirt({c,p,fill,line,gradient,ink})
   c.restore()
 }
 c.save()
 c.translate(r.neck.x,r.neck.y)
 head(c,{face})
 if(portrait && scale===1.6){
   // Use the approved opaque portrait at its native 640 px framing. Its
   // antialiased ink would otherwise blend slightly with different collars.
   c.setTransform(1,0,0,1,0,0)
   c.clip(new Path2D('M0 0H640V346H409L381 369L369 371H352L333 366L310 361L292 355L273 351H0Z'))
   c.drawImage(portrait,0,0)
 }
 c.restore()
 return {png:cv.toDataURL(),r}
}
