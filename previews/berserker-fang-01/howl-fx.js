// Compress, throw the shoulders back and lift both axe heads into a V.
const howlKeys=[
 fangKeys[0],
 [10,7,28,21,12,14,-4,121,101,7,65,67,-5,-8,0],
 [17,8,35,23,15,17,-4,118,92,2,70,83,-1,-11,0],
 [30,-9,-10,-11,-18,19,0,192,222,58,-17,-48,-61,-38,0],
 [40,-12,-5,-9,-16,19,0,194,216,54,-20,-43,-58,-29,0],
 [65,-9,-6,-8,-15,17,1,191,211,51,-16,-40,-56,-21,0],
 [82,2,8,9,5,9,0,150,140,20,39,18,-21,-11,0],
 [94,...fangKeys[0].slice(1)]
]
function paintHowl(c,rig,a,now,calm){
 const age=Math.max(0,(now-a.startAt)*1000)
 sigil(c,age*.84,calm,true)
 rig.paint(c,1,strike(1,age/10,howlKeys))
}
// Muzzle points right in local coordinates. Tilt the whole profile up as the jaws part.
const wolfFlare=[
 ['#ffbe37','M-289 233 Q-109 135 -161 119 L-247 144 Q-151 78 -187 60 L-286 65 Q-183 26 -174 -23 L-246 -43 Q-146 -56 -107 -101 L-173 -202 Q-69 -195 -2 -136 L50 -134 Q110 -123 128 -76 L240 -56 L267 -65 Q281 -25 244 -4 L131 8 L237 63 Q242 86 208 93 L126 76 Q87 135 120 191 L62 160 Q56 239 -33 308 L-15 190 Q-90 262 -181 292 L-101 180Z'],
 ['#af160c','M-244 207 Q-68 97 -124 99 L-184 115 Q-101 47 -153 36 L-210 47 Q-127 4 -146 -32 L-183 -41 Q-80 -62 -86 -101 L-152 -188 Q-59 -173 -8 -128 Q102 -137 120 -69 L245 -46 L260 -55 L237 -15 L81 1 L221 69 L209 81 L122 63 Q79 90 94 163 L52 131 Q40 221 -8 259 L5 127 Q-35 214 -144 260 L-64 135Z'],
 ['#ff5e16','M-112 178 Q-26 54 -102 72 L-62 40 L-127 47 Q-43 -50 3 -68 L-81 -71 Q44 -144 91 -88 L59 -90 L120 -43 L195 -23 L86 -6 L41 -27 L-1 -14 L27 0 L-27 29 L44 20 Q44 84 -112 178Z'],
 ['#ffea91','M-145 -184 Q-53 -157 -18 -102 L-62 -112 L-43 -92Z M36 -122 Q91 -120 113 -63 L84 -73 L135 -42 L90 -51Z M129 -56 L239 -46 L213 -30 L182 -35Z M103 34 L220 69 L204 74 L124 57 L77 103Z M-80 171 Q7 98 15 53 L-33 68 L36 16 Q43 92 -80 171Z'],
 ['#4a1313','M-13 -55 L76 -33 L95 -14 L44 -19Z M235 -45 L266 -57 L258 -33 L240 -27Z'],
 ['#fffde0','M16 -44 L71 -34 L79 -24 L49 -27Z M235 -6 L218 21 L216 -4Z M197 -1 L183 16 L181 0Z M182 50 L205 30 L201 61Z M-155 78 L-19 -32 L-32 -3Z']
].map(([color,path])=>[color,new Path2D(path)])
function howlSpirit(c,t,calm){
 const reveal=sat((t-125)/188),fade=sat((1400-t)/535)
 if(!reveal||!fade)return
 c.save()
 c.globalAlpha*=fade*reveal
 const rise=1-(1-reveal)**3
 c.translate(235+445*rise,-210-350*rise-(calm?0:t*.069))
 c.rotate(-.42-.4*rise)
 const size=.43+.8*rise
 c.scale(size,size)
 flameGlow(c,0,0,387,'#fa3b00')
 c.save()
 c.shadowColor='#ff580e';c.shadowBlur=calm?0:16;c.lineJoin='round'
 c.lineWidth=8;c.strokeStyle='#ffeca3';c.stroke(wolfFlare[0][1])
 c.restore()
 for(const [color,p] of wolfFlare){c.fillStyle=color;c.fill(p)}
 c.fillStyle='#fff9ae'
 c.fill(new Path2D('M-131 -84 Q-204 -138 -262 -120 Q-176 -122 -131 -84 M-76 133 Q-126 227 -228 250 Q-124 211 -76 133 M-180 0 Q-222 22 -314 3 Q-244 43 -180 0 M-69 -116 Q-70 -148 -105 -164 L-55 -121Z'))
 c.fillStyle='#ff7814'
 c.fill(new Path2D('M-74 -102 Q-141 -173 -237 -167 Q-157 -145 -172 -132 Q-115 -146 -74 -102 M-125 69 Q-285 174 -269 211 Q-252 166 -125 69 M-136 5 Q-259 -3 -302 -42 Q-281 18 -136 5'))

 c.globalCompositeOperation='lighter'
 flameGlow(c,53,-32,49,'#ffc73b')
 for(let j=0;j<3;j++){
  const u=(t-280-j*159)/580
  if(u<0||u>=1)continue
  c.save();c.globalAlpha*=1-u;c.lineWidth=12-9*u
  c.strokeStyle='#ffb641';c.beginPath();c.arc(247,12,50+223*u,-1.15,1.2);c.stroke();c.restore()
 }
 c.restore()
}
function howlRing(c,t,calm,front){
 if(!front&&t<1400)howlSpirit(c,t,calm)
 const f=sat((t-125)/150)*sat((12000-t)/450)
 if(!f)return
 c.save()
 c.globalAlpha*=f*(calm?.64:1)
 const burst=sat((1200-t)/920)
 const r=250+burst*108+7*Math.sin(t*.007)
 const rot=t*(calm?.001:.00265)
 if(!front){
  c.save();c.scale(1,.38)
  flameGlow(c,0,-50,285,'#ff4d04')
  c.restore()
 }
 // Split the orbit into back and front halves so the body masks the far trail.
 for(let j=0;j<3;j++){
  const a=rot+j*tau/3
  const point=u=>[r*Math.cos(u),-91+66*Math.sin(u)+29*Math.sin(2*u-rot)-burst*68]
  for(const [width,color] of [[24,'#f83e0088'],[12,'#ff8d19'],[5,'#fff6b4']]){
   c.beginPath();c.strokeStyle=color
   for(let k=0;k<28;k++){
    const u=a-k*.045
    if((Math.sin(u)>=0)!==front)continue
    const [x,y]=point(u),[x1,y1]=point(u-.046)
    c.lineWidth=width*(1-k/29);c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()
   }
  }
  if((Math.sin(a)>=0)!==front)continue
  const [x,y]=point(a)
  c.save();c.translate(x,y);c.scale(1.24,1.24);flameGlow(c,0,-14,58,'#ff7d00')
  c.scale(Math.sin(a)>0?1:-1,1)
  c.fillStyle='#ff6111';c.beginPath();c.moveTo(1,11);c.quadraticCurveTo(42,0,45,-64)
  c.bezierCurveTo(36,-35,15,-48,10,-23);c.lineTo(5,-38);c.quadraticCurveTo(-20,-3,1,11);c.fill()
  c.fillStyle='#fff4b3';c.beginPath();c.moveTo(-4,6);c.quadraticCurveTo(15,13,23,-27);c.lineTo(2,-12);c.fill();c.restore()
 }
 if(!calm)for(let i=0;i<(burst?46:15);i++){
  const u=(t/858+i*.382)%1,a=i*2.4+u
  if((Math.sin(a)>0)!==front)continue
  const x=(r+45*u)*Math.cos(a),y=-45+60*Math.sin(a)-u*(212+burst*392)
  c.fillStyle=i%2?'#ff9822':'#fff89c'
  c.beginPath();c.ellipse(x,y,4*(1-u),13*(1-u),.38,0,tau);c.fill()
 }
 c.restore()
}
