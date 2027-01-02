// Coordinates are relative to the ground anchor, separate from the HUD.
const clip=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clip(x))**3,tau=2*Math.PI
const shapes=new Map()
export function glyph(c,d,fill,stroke,width=1.5){
 if(!shapes.has(d))shapes.set(d,new Path2D(d))
 const p=shapes.get(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
export function halo(c,r,core,mid){
 const g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,core);g.addColorStop(.46,mid);g.addColorStop(1,'#6102ff00')
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
}
function sigil(c,x,y,r,age,fade,calm){
 if(!fade)return
 c.save();c.translate(x,y);c.scale(1,.53);c.globalAlpha=fade
 const s=r/100*(calm?1:.48+.52*out(age/190));c.scale(s,s)
 halo(c,137,'#200934f2','#450785be')
 c.rotate(calm?0:age*.0014)
 for(const n of [96,88,62]){
  c.beginPath();c.arc(0,0,n,0,tau);c.lineWidth=n===96?3:1.8
  c.strokeStyle=n===88?'#b86aff':'#e9bdff';c.stroke()
 }
 for(let i=0;i<8;i++){
  c.rotate(tau/8)
  glyph(c,'M0 -114L9 -91L0 -72L-9 -91Z','#40115e','#fbe2ff',2)
  glyph(c,'M0 -105L4 -90L0 -82L-4 -90Z','#ffb6f8')
  glyph(c,'M15 -79L23 -68L25 -79L31 -69L39 -73M-54 -45L0 -68L54 -45',null,'#ebaaff',2)
 }
 c.rotate(calm?0:-age*.003)
 for(let i=0;i<3;i++){
  c.rotate(tau/3)
  glyph(c,'M-54 -16Q-20 -75 46 -28Q-12 -46 -29 -4L-32 -17Z','#b572ff','#ffe2ff')
 }
 c.restore()
}
export function executionGround(c,unit,calm,t,e,units){
 const a=t-e.at,b=t-e.impact
 c.save();c.scale(1/unit,1/unit)
 sigil(c,e.x,e.y,98,a,clip(a/80)*clip((670-a)/240),calm)
 sigil(c,e.tx,e.ty,76,a,.88*clip(a/125)*clip((180-b)/220),calm)
 if(!calm&&b<160)for(const v of e.movers){
  const u=units.get(v.id)
  if(!u)continue
  const d=Math.hypot(u.x-v.x,u.y-v.y)
  if(d<12)continue
  c.save();c.translate(u.x,u.y-18);c.rotate(Math.atan2(u.y-v.y,u.x-v.x))
  c.globalAlpha=.85*clip((160-b)/250)
  c.scale(Math.min(d,180)/150,1)
  glyph(c,'M-150 0Q-50 -8 0 -22L-7 18Q-50 4 -150 0','#35054ca8')
  glyph(c,'M-142 1Q-51 -6 -5 -19L-15 -8ZM-110 4L-10 9L-2 17Z','#c276ff')
  glyph(c,'M-116 0L-12 -8L-9 -4Z','#fff4ff')
  c.restore()
 }
 c.restore()
}
function arc(c,size,angle,calm){
 c.save();c.rotate(angle);c.scale(size,size)
 if(!calm){c.shadowColor='#b020ff';c.shadowBlur=10}
 glyph(c,'M-32 -87Q76 0 -32 87Q26 24 -5 3L-15 14Q24 -31 -32 -87','#28053e','#9300ec',5)
 glyph(c,'M-32 -87Q76 0 -32 87Q53 0 -32 -87','#dd8aff','#ffe2ff',2)
 glyph(c,'M-49 -81Q-1 -63 2 -16Q-14 -62 -49 -81M4 22Q-4 61 -49 78Q-8 54 4 22','#ee99ff')
 c.restore()
}
export function executionFront(c,unit,calm,t,e){
 const a=t-e.at,b=t-e.impact
 if(e.miss||b>650)return
 c.save();c.scale(1/unit,1/unit)
 c.lineJoin='round'
 const theta=Math.atan2(e.ty-e.y,e.tx-e.x)
 if(a>238&&b<0){
  const f=clip((a-238)/(e.impact-e.at-238)),p=f*f*(3-2*f)
  c.save();c.translate(e.x+(e.tx-e.x)*p,e.y+(e.ty-e.y)*p-34)
  c.globalAlpha=clip(f*6)
  arc(c,.68+.38*p,theta,calm)
  c.restore()
 }
 c.translate(e.tx,e.ty-32)
 if(!e.done){
  c.globalAlpha=clip(a/120)
  for(let i=0;i<3;i++){
   c.rotate(tau/3)
   c.save();c.translate(0,calm?-47:-70+26*out(a/420))
   glyph(c,'M-11 -13L0 -7L11 -13L0 10Z','#380851','#ffb5ff',2)
   glyph(c,'M-6 -8L0 -5L6 -8L0 3Z','#ffdebe')
   c.restore()
  }
 }else{
  const f=clip(b/610),strength=1-f*f
  c.globalAlpha=strength
  halo(c,155,'#fff8fe','#b63dff90')
  if(!calm)for(let i=0;i<26;i++){
   c.save();c.rotate(i*2.399);c.translate((42+14*(i%7))*out(b/470),0)
   c.scale((1-f)*(i%3+1)*.5,1-f)
   glyph(c,'M-24 0L1 -3L10 0L2 3Z',i%3?'#f9c9ff':'#521299','#fcf1ff',.8)
   c.restore()
  }
  for(const h of e.hits.slice(1)){
   c.save();c.translate(h.x-e.tx,h.y-e.ty);c.scale(.52,.52)
   halo(c,90,'#fff6ff','#bb4dff95')
   arc(c,.9,-.65,calm);c.restore()
  }
  const hits=e.blades.length
  // Paired scythe sweeps open out from the strike and leave a hollow center.
  if(hits&&!calm){
   for(const side of [-1,1]){
    c.save()
    c.globalAlpha=.92*(1-f)
    c.rotate(side*(.45+out(b/420)*1.28))
    c.scale(side*(.42+out(b/315)*.62),.52+out(b/325)*.54)
    glyph(c,'M-104 40Q-16 103 103 -50Q72 25 -8 54L12 39Q-34 72 -104 40','#461173','#b44fff',3)
    glyph(c,'M-104 40Q-16 103 103 -50Q-7 119 -104 40','#ffedff','#ffaeff',2)
    c.restore()
   }
  }
  for(let i=0;i<=hits;i++){
   const age=b-i*37
   if(age<0)continue
   c.save();c.globalAlpha=clip((485-age)/270)
   c.rotate(i?[-.74,.76,-1.5][i-1]:theta+Math.PI*.5)
   const length=calm?1:.63+.58*out(age/108)
   c.scale(length,.5+.65*clip(1-age/440))
   glyph(c,'M-128 0Q-9 -15 126 -2L32 4L43 0L-12 10Z','#410765','#c24dff',4)
   glyph(c,'M-128 0L-4 -4L126 -2L5 4Z','#fff4ff')
   c.restore()
  }
  c.globalAlpha=clip((300-b)/200)*(calm?.45:.95)
  halo(c,64,'#fff','#ffddff80')
 }
 c.restore()
}
