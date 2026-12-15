import {ink,gold,ivory,brush,pivot} from './ink.mjs'

// Shade, local colour, sunlit plane, binding.
const cloth={A:['#202544','#354e88','#678fd3','#ffc775'],
  B:['#461e35','#863049','#c1595c','#ffd580'],
  C:['#173941','#206352','#67aa70','#efcf73'],
  base:['#705148','#b98b72','#ffe8ba','#fbe5be']}
function fabric(c,key){
  const [shade,mid,sun,edge]=cloth[key]||cloth.base
  const g=brush(c)
  return {...g,shade,mid,sun,edge,bolt:g.grad(-59,-65,56,-22,shade,mid,sun,mid,shade)}
}
export function leg(c,b,key,near){
  pivot(c,b.hip,()=>{
    const {p,f,grad}=brush(c)
    const pants=key==='C'?['#55342b','#b47748','#72432e']:key==='B'?['#2a2534','#60425c','#33293d']:['#252538','#555d80','#27263c']
    p('M-24 0 Q-25 -18 3 -18 Q28 -19 26 10 L28 61 Q35 90 -1 90 Q-31 91 -27 64Z',grad(-27,40,26,47,...pants))
    f('M-22 25 Q-11 36 11 33 L-4 42 L17 49 L-13 46 L-21 61Z','#281e344c')
    f('M20 34 L19 47 L5 43Z','#ffdfb340')
  },-90)
}
export function boot(c,b,key,near){
  // One unbroken upper from the shin to the foot. The contact Bézier is V99b's.
  const {p,f,line,grad,brass,oval,clip}=brush(c)
  const w=near?54:63
  const colors=key==='B'?['#402731','#834c3e','#532a34']:['#522b2c','#ab6242','#582e2b']
  pivot(c,b.ankle,()=>{
    const rad=(b.knee.a-90-b.ankle.a)*Math.PI/180
    const legPoint=(x,y)=>[x*Math.cos(rad)-y*Math.sin(rad),x*Math.sin(rad)+y*Math.cos(rad)]
    const shape=new Path2D()
    shape.moveTo(...legPoint(-24,-62))
    shape.bezierCurveTo(...legPoint(-24,-41),-33,-14,-30,16)
    shape.bezierCurveTo(-20,22,w-16,22,w-1,16)
    shape.bezierCurveTo(w+3,-20,w-10,-20,22,-24)
    shape.quadraticCurveTo(...legPoint(24,-39),...legPoint(24,-62))
    shape.closePath()
    clip(shape,()=>{
      f(shape,grad(-32,-12,39,-17,...colors))
      f('M-45 -40 L22 -49 L13 -41 L23 -36 L-16 -30 L-25 -14 L0 -22 L-37 -2Z','#381e2888')
      p('M-15 11 Q-3 -34 51 -18 L71 14Z',grad(25,-21,25,4,'#d08a5a','#945033','#773b2a'),'#563029',2.5)
      f('M-9 3 Q0 -15 19 -17 Q7 -13 3 -3Z M21 -16 Q33 -18 38 -12 L25 -12Z','#f3b074')
      p('M-39 0 Q2 12 75 -1 V25 H-39Z',grad(-26,0,51,3,'#4c2c2b','#945037','#42252a'),ink,3)
      line('M-26 8 Q-18 11 23 10','#cc8054',2)
      if(!near){c.fillStyle='#35162b33';c.fillRect(-70,-86,149,120)}
    })
    line(shape,ink,4)
  })
  pivot(c,b.knee,()=>{
    const trim=key==='B'?ivory:key==='C'?'#ffc870':'#e7ab71'
    p('M-27 -7 Q0 -1 28 -8 L32 14 Q4 25 -18 15 L-26 22 L-31 11Z',grad(-32,9,29,5,...colors))
    line('M-24 -2 Q-7 3 25 -3',trim,4)
    f('M-23 1 L-10 4 L-20 7 L-25 13Z','#f1b479')
    oval(-12,10,4.5,4.5,brass(10,4),ink,2)
  },-90)
}
export function tails(c,key){
  const {p,f,line,grad,mid,shade,edge,sun}=fabric(c,key)
  const back=grad(-110,25,19,-90,mid,shade,'#211e34')
  if(key==='A'){
    p('M-39 -113 Q-58 -35 -134 7 L-101 11 L-102 36 Q-50 25 -16 -28 L28 23 L87 13 L39 -89Z',back)
    line('M-116 2 L-95 6 L-96 27 Q-55 16 -28 -18',edge,4)
    f('M-66 -44 Q-70 -16 -110 -1 Q-86 -17 -66 -44Z',sun)
  }else if(key==='B'){
    p('M-52 -73 Q-39 -21 -85 56 Q-14 84 96 52 L33 -85Z',back)
    line('M-76 50 Q-25 70 83 50',edge,4)
  }else if(key==='C'){
    p('M-28 -108 C-99 -81 -101 16 -211 44 Q-175 59 -132 46 L-159 82 Q-84 60 -59 9 Q-69 44 -83 62 Q-6 35 19 -7 L46 -97Z',back)
    p('M-38 -101 Q-100 -81 -104 -10 Q-76 -36 -42 -13 L-52 -27 Q-17 -18 7 -61Z',mid)
    f('M-94 -10 Q-128 32 -187 43 Q-103 39 -67 -14Z M-96 28 L-135 68 Q-90 46 -82 13Z',sun)
    line('M-180 46 Q-113 34 -80 -10 M-74 51 Q-30 20 -23 -11',edge,3)
  }
}
export function shirt(c,key){
  const {p,f,line,bolt,shade,sun,edge,grad,leather,brass,oval,star}=fabric(c,key)
  p('M-56 -95 Q-13 -127 50 -102 Q69 -67 50 -32 L53 -6 L-52 -6 L-60 -55Z',bolt)
  p('M-31 -127 L35 -126 L41 -99 Q0 -80 -40 -103Z',shade,ink,3)
  if(!key)return
  if(key==='A'){
    p('M-49 -26 Q-52 -6 -86 22 Q-56 41 -2 37 L18 -10 L31 34 L76 18 L47 -28Z',bolt)
    line('M-72 20 Q-44 34 -8 30 L12 -14 M24 -11 L36 26 L65 16',edge,5)
    f('M-30 0 L-36 20 L-21 8 L-9 16 L1 -6Z',shade)
    p('M-27 -96 L21 -27 L53 -91Z','#fae1b2',ink,3)
    line('M-47 -76 L11 -22 M54 -72 L30 -25',edge,4)
  }
  if(key==='B'){
    p('M-46 -27 Q-57 17 -82 57 Q-24 89 13 83 L23 1 L43 79 L85 57 L48 -33Z',bolt)
    f('M-42 1 L-56 56 L-15 65 L-24 57 L4 16 L-34 50Z M32 1 L60 61 L83 55 L50 -8Z',shade)
    line('M-69 53 Q-28 73 6 74 L18 -9 M28 1 L49 67 L73 54',edge,4)
    p('M-31 -91 L8 -8 L27 -10 L50 -92Z',grad(0,-79,0,-8,'#ae7c5c',ivory,'#dfb696'))
    p('M-1 -86 L11 -68 L6 -27 L19 -16 L26 -30 L17 -69 L26 -89Z','#384263',ink,3)
    line('M-40 -77 L-22 -41 M46 -69 L38 -43',gold,3.2)
  }
  if(key==='C'){
    p('M-56 -33 Q-69 -8 -89 27 L-74 24 L-77 40 Q-23 30 -1 4 Q17 37 45 41 L44 21 L71 28 L46 -40Z',grad(-55,20,43,-21,'#277263','#86bd62','#46754c'))
    line('M-70 26 Q-43 16 -17 -7 M9 0 L34 25',edge,3)
    p('M-39 -73 L23 -9 L55 -67Z',grad(-7,-55,42,-45,'#ffeca7','#cf7833'),ink,3)
    p('M-23 -14 Q-32 30 -14 62 Q18 39 22 -10Z',bolt,ink,3)
    line('M-7 1 L-12 47',edge,3)
  }
  p('M-54 -37 Q2 -24 53 -33 L55 -13 Q16 -2 -55 -16Z',leather,ink,3.5)
  line('M-44 -32 Q-20 -25 34 -27','#d99964',2)
  p('M4 -32 L29 -33 L30 -11 L5 -9Z',brass(-23,11),ink,2.7)
  f('M10 -26 L23 -27 L24 -16 L11 -15Z','#5e322b')
  if(key==='B'){
    p('M-60 -35 L-21 -32 L-16 7 Q-44 14 -71 0Z',leather)
    p('M-62 -38 L-18 -32 L-22 -14 Q-36 -4 -68 -21Z','#ae6847',ink,3)
    oval(-40,-17,5,5,brass(-17,5),ink,2)
  }else star(17,-21,8)
}
export function mantle(c,key){
  const {p,f,line,grad,brass,star,bolt,edge,sun,mid,oval}=fabric(c,key)
  if(key==='A'){
    p('M-49 -121 Q-76 -114 -91 -63 Q-42 -61 -18 -81 L10 -59 L27 -82 Q54 -69 83 -74 L52 -114Z',bolt)
    line('M-81 -70 Q-63 -67 -41 -77 M51 -85 L71 -81',edge,4)
    p('M-63 -114 Q-5 -93 55 -112 L44 -86 Q24 -66 -30 -86 L-51 -86Z',grad(-53,-96,46,-70,'#ffdd89','#f29a48','#a64e38'))
    f('M-46 -104 Q-13 -89 31 -91 Q-26 -83 -46 -104Z',ivory)
  }else if(key==='B'){
    p('M-48 -123 Q-63 -109 -82 -83 L-54 -84 L-55 -68 Q-10 -70 14 -46 Q-6 -88 -48 -123Z M13 -47 Q28 -85 50 -110 L73 -80 L57 -80 L57 -69 Q40 -69 13 -47Z',grad(0,-108,1,-55,'#d1996c',ivory,'#f0c98d'))
    line('M-66 -89 Q-36 -95 -7 -69 M32 -69 L56 -85','#b1764a',2.8)
    f('M-52 -80 Q-26 -82 -4 -62 L-48 -77Z','#c4926a')
  }else if(key==='C'){
    p('M-41 -112 Q-98 -126 -120 -52 Q-89 -54 -68 -65 L-78 -46 Q-36 -40 -2 -83 L12 -52 L25 -76 Q55 -51 94 -62 L80 -76 L103 -74 Q87 -106 50 -111Z',bolt)
    p('M-52 -116 Q-74 -106 -99 -74 Q-77 -70 -54 -84 L-55 -72 Q-29 -70 -10 -93 Q16 -52 53 -68 L41 -82 L75 -79 L46 -115Z',grad(-31,-115,-16,-65,'#d2dc73',sun,mid))
    line('M-108 -59 L-69 -84 M-80 -81 L-45 -106 M-65 -52 L-23 -89 M36 -92 L78 -68',edge,3)
    p('M-58 -114 Q-13 -93 50 -115 L41 -90 Q17 -70 -37 -86Z','#f0ac51',ink,3)
  }
  if(key){
    const y=key==='B'?-72:-83
    oval(15,y,13,13,brass(y,14),ink,3.3)
    oval(15,y,8,8,grad(11,y-6,16,y+7,'#bcffeb','#40b8bf','#264965'),ink,2)
    oval(12,y-4,3,3,'white')
  }
}
export function sleeve(c,b,key){
  pivot(c,b.shoulder,()=>{
    const {p,f,grad,mid,shade,sun}=fabric(c,key)
    p('M-23 -2 Q-23 -23 -3 -23 Q23 -27 25 -5 L24 40 Q25 55 16 63 L-18 62 Q-28 54 -23 -2Z',grad(-24,5,29,18,shade,sun,mid,shade))
    f('M-20 27 Q-11 35 21 29 L4 37 L18 43 Q-10 45 -20 39Z',shade)
  },-90)
  pivot(c,b.elbow,()=>{
    const {p,f,line,shade,mid,sun,grad,edge,leather}=fabric(c,key)
    const width=key==='B'?36:key==='C'?25:29
    c.scale(width/29,1)
    p('M-22 -7 Q-9 -16 22 -8 Q22 14 30 36 Q-3 54 -30 36Z',grad(-25,0,24,0,shade,mid,sun,mid,shade),ink,3.4)
    f('M-18 2 L-24 29 L-15 27 L-18 24 L-5 15 L-16 20Z',shade)
    p('M-20 31 L20 29 L16 51 H-16Z',leather,ink,3)
    p('M-28 24 Q0 36 28 24 L31 37 Q3 50 -31 37Z',grad(-27,28,30,34,'#a36944',ivory,edge,'#a0704a'),ink,3)
    line('M-25 29 Q-14 33 1 33',ivory,2.5)
  },-90)
}
