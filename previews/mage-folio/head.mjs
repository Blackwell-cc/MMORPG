import {brush,edge,ink,jewel} from './brush.mjs'
import * as warrior from '../warrior-rig-v99b/wardrobe.mjs'
// Warrior's neutral jaw, gaze and ear landmarks in neck space. The eyes,
// lashes and relaxed mouth are separate from the hair and wearable parts.
function eye(c,x,y,far,blink){
 const {p,f,e,g}=brush(c)
 c.save();c.translate(x,y)
 if(far)c.scale(.68,1)
 c.translate(0,6*blink);c.scale(1,1-.98*blink)
 const rim=far?'M-13 -6 Q-3 -17 13 -11 Q16 12 3 14 Q-11 16 -13 -6Z':'M-18 -9 Q-6 -18 15 -7 Q14 12 5 14 Q-12 14 -18 -9Z'
 f(rim,g(1,-10,0,11,'#b79892','#fff2ea','#fffaf3'))
 c.save();c.clip(new Path2D(rim))
 const u=far?0:5
 e(u,.7,9.6,13.8,g(u,-10,u,14,'#1e1a29','#192935','#166167','#41b6a5'),'#27191f',1.75)
 e(u+1,-1.2,4.9,8.7,g(1,-8,2,8,'#120f19','#1b2932'))
 e(u-1,10,4.4,2,'#86e4ca94',null,1,.1)
 e(u+4,-5.6,2.65,2.8,'#fffdf9')
 e(u-4,5,1.15,1.3,'#9ef4dd')
 c.restore()
 c.restore()
 c.save();c.translate(x,y+blink*5)
 if(far)c.scale(.68,1)
 if(blink<.83){
  c.scale(1,1-.9*blink)
  f(far?'M-15 -3 Q-4 -19 12 -14 L18 -17 L15 -11 Q16 -3 12 4 L11 -9 Q-1 -11 -15 -3Z':'M17 -6 Q1 -21 -19 -13 L-24 -12 L-20 -9 Q-18 0 -11 6 Q-15 -2 -14 -9 Q-1 -14 17 -6Z','#261718')
 }else p('M-15 0 Q0 6 13 -1',null,'#3b2222',2.4)
 c.restore()
}
export function portrait(c,blink=0,focus=0){
 const {p,f,e,g}=brush(c)
 const brown='#2c1b1f',mid='#7b463a'
 const hair=g(-33,-149,4,-8,'#56302d','#9e5e48','#774135','#3a2226')
 // Back locks also fill the crown revealed when the hat is removed.
 p('M-62 -130 Q-85 -129 -93 -117 Q-86 -141 -57 -147 Q-65 -160 -55 -166 Q-53 -153 -30 -156 Q-2 -163 17 -150 Q10 -169 -14 -173 Q35 -182 48 -146 Q75 -153 79 -124 Q101 -108 94 -77 Q105 -65 93 -44 L72 -21 L24 -9 L-23 2 L-34 -4 Q-54 2 -70 -8 L-62 -15 Q-83 -10 -93 -27 L-80 -31 Q-103 -27 -113 -48 Q-103 -43 -94 -53 Q-112 -62 -109 -81 Q-99 -73 -94 -84 Q-95 -112 -62 -130Z',hair,brown,3)
 f('M-101 -51 Q-80 -53 -59 -84 L-34 -44 L-15 -8 L-38 -10 Q-65 -4 -73 -28 Q-61 -21 -52 -34 L-77 -28 L-69 -37Z','#382026')
 f('M-52 -157 Q-43 -142 -22 -146 Q12 -154 37 -135 Q30 -155 4 -164 Q13 -155 16 -150 Q-8 -164 -29 -154Z M-92 -122 Q-78 -139 -53 -141 L-43 -129Z','#e998689c')
 // A rounded cheek, a short jaw and a warm reflected edge under the chin.
 p('M-42 -68 Q-17 -100 40 -95 Q70 -84 74 -58 Q79 -43 74 -28 C75 -13 72 -5 60 2 Q45 16 10 9 Q-12 4 -24 -4 Q-43 -1 -54 -15 Q-69 -42 -42 -68Z',g(-22,-45,34,8,'#edaa84','#ffccaa','#ffddc2','#ffe5d1','#ffdbc0'),brown,3.1)
 f('M-29 -35 Q-19 -40 -13 -53 Q-1 -45 10 -55 L25 -60 L29 -40 Q40 -46 47 -50 L46 -39 L70 -55 L75 -51 L66 -78 L6 -85 L-43 -58Z','#cc764d55')
 f('M-22 -15 Q-2 7 40 9 Q8 12 -19 -4 L-31 -8Z','#ecab8d')
 p('M-28 -32 C-41 -44 -58 -38 -56 -23 Q-54 -5 -30 -5 L-25 -9',g(-55,-30,-22,-19,'#fff0d4','#ffd5b8','#f4ad86'),brown,3)
 f('M-48 -19 Q-53 -27 -45 -31 Q-38 -35 -32 -24 Q-42 -28 -39 -21 Q-37 -17 -33 -17 Q-46 -16 -44 -26 Q-49 -24 -48 -19Z','#a65843')
 const cheek=c.createRadialGradient(5,-12,0,5,-12,17)
 cheek.addColorStop(0,'#f68e693b');cheek.addColorStop(1,'#f5998100')
 e(5,-12,18,9,cheek)
 eye(c,12,-30,false,blink);eye(c,62,-30,true,blink)
 // Soften the brows at rest. At the release the gaze stays on the target.
 c.save();c.translate(0,focus*2)
 f('M-8 -51 Q2 -56 16 -49 L31 -41 Q22 -44 11 -47 Q1 -50 -8 -47Z M51 -42 Q64 -56 73 -52 L71 -49 Q63 -50 51 -42Z','#321c1e')
 c.restore()
 f('M50 -21 Q55 -18 51 -15 Q52 -18 50 -21Z','#814734')
 const smile=new Path2D()
 smile.moveTo(30,-5.5);smile.bezierCurveTo(34,-3+focus*-1.7,43,-1.5-focus*3.1,47,-5.7)
 p(smile,null,'#5a2d28',1.85)
 f('M33 -2 L44 -1 Q39 1 33 -2Z','#fff2dd92')
 // Auburn locks with one moonlit forelock.
 p('M-97 -92 Q-81 -135 -8 -139 Q50 -152 66 -123 Q77 -118 86 -106 Q98 -98 105 -109 Q106 -86 84 -87 Q103 -67 90 -47 L86 -55 Q85 -34 72 -24 Q84 -57 65 -77 Q65 -59 51 -53 Q57 -62 51 -74 Q43 -48 28 -42 Q34 -52 31 -68 Q15 -54 -15 -55 Q-20 -32 -8 -22 L-20 -26 L-14 -15 Q-33 -22 -40 -42 Q-59 -47 -72 -29 Q-74 -43 -58 -56 Q-78 -45 -97 -58 Q-110 -64 -112 -75 Q-92 -67 -83 -84Z',hair,brown,3)
 f('M-104 -71 Q-86 -61 -52 -93 Q-76 -71 -53 -67 Q-81 -51 -104 -71Z M-44 -43 Q-36 -38 -27 -26 L-37 -31Z','#b86c50')
 p('M-40 -42 Q-48 -55 -40 -68 M-25 -52 Q-27 -38 -20 -28 M77 -96 Q81 -91 87 -87',null,'#47252a',1.8)
 p('M-81 -101 Q-91 -88 -68 -78 Q-47 -70 -25 -92 Q-51 -83 -57 -106 Q-26 -97 -7 -120 Q21 -140 39 -118 Q22 -61 -25 -54 Q-45 -55 -54 -70 Q-82 -72 -81 -101Z',g(-52,-117,-28,-50,'#8c503e','#bc7855','#7e4536','#522932'),brown,2.8)
 f('M-76 -87 Q-57 -70 -28 -94 L-40 -81 L-29 -86 Q-48 -67 -76 -87Z M-48 -69 Q-22 -60 4 -97 L-1 -84 L18 -98 Q-11 -53 -48 -69Z','#e5996899')
 f('M-68 -85 L-61 -85 L-57 -81 L-63 -81Z M-32 -70 L-21 -74 L-24 -68 L-30 -67Z M0 -86 L9 -91 L5 -85 L-2 -81Z','#ffd09d92')
 p('M1 -120 Q25 -111 41 -121 Q72 -94 44 -60 L36 -53 L40 -62 Q35 -50 23 -47 Q37 -71 29 -87 Q20 -107 1 -120Z',g(23,-107,59,-56,'#9a746d','#e4cbba','#fff9ed','#e8d6d3','#af8882'),brown,2.65)
 f('M34 -105 Q53 -91 35 -64 L42 -70 L41 -65 Q64 -93 34 -105Z','#fff8eb')
 f('M59 -116 Q82 -86 103 -102 Q90 -82 74 -97 Q92 -81 91 -63 Q86 -77 72 -82 L72 -89 L59 -98Z','#da8d628a')
}
function hood(c){
 const {p,f,navy,brass,g}=brush(c)
 // Concertina fold on the left, curled band, two gold tabs and a brooch.
 p('M-89 -95 Q-86 -129 -62 -153 Q-82 -143 -93 -151 Q-107 -158 -121 -137 Q-128 -178 -101 -181 L-76 -177 Q-53 -182 -27 -202 Q-8 -218 13 -201 Q60 -181 79 -138 L96 -111Z',g(-41,-205,3,-112,'#6f70aa','#484a83','#303355','#1c1937'))
 f('M-119 -148 Q-105 -178 -85 -164 Q-71 -154 -56 -168 L-31 -187 Q-47 -164 -62 -151 Q-80 -145 -92 -154 Q-106 -160 -119 -148Z','#261f45')
 f('M-51 -180 Q-13 -215 3 -204 L23 -191 Q-2 -199 -14 -189 L-8 -190 Q-30 -168 -51 -180Z M-39 -141 Q-27 -167 -3 -181 L-13 -165 Q8 -167 22 -160Z','#aaa0da59')
 f('M75 -140 L12 -158 Q22 -151 35 -145 L-13 -132Z','#231d42')
 p('M-119 -148 Q-117 -172 -100 -177 L-92 -176 Q-113 -166 -119 -148Z',brass(-118,-157,-101,-177),edge,1.4)
 p('M-91 -115 Q-13 -151 72 -153 L84 -131 Q-17 -127 -92 -99Z',brass(-90,-110,65,-152),edge,2.8)
 f('M-60 -125 Q-25 -140 28 -144 Q-19 -136 -60 -125Z','#fff3ba')
 p('M-115 -67 Q-137 -102 -67 -118 Q-35 -125 2 -134 L40 -143 Q68 -151 93 -138 Q127 -125 122 -100 Q111 -121 77 -116 L44 -118 Q-6 -96 -53 -97 Q-107 -95 -115 -67Z',g(-55,-141,-38,-82,'#202249','#413d75','#595b9b','#282646'))
 f('M-97 -101 Q-57 -119 20 -133 Q-8 -111 -53 -108Z M82 -137 Q113 -128 116 -114 L101 -124Z','#a398d554')
 p('M-115 -69 Q-114 -105 -49 -105 Q5 -105 47 -128 Q89 -126 102 -122 Q119 -118 122 -103 Q113 -119 76 -114 L45 -117 Q-5 -94 -50 -96 Q-105 -97 -115 -69Z',brass(-105,-75,104,-119),edge,2)
 p('M42 -142 Q31 -158 22 -157 L30 -144 L23 -144 L42 -133 M64 -139 L81 -153 L81 -146 L87 -143 L67 -130Z',brass(27,-152,76,-132),edge,2)
 jewel(c,53,-137,1.36)
}
// Same brim mask and same anchors on both characters.
export function head(c,img,actor,kit,r){
 const {p,f,e,brass,navy}=brush(c)
 const hat=kit.head==='fold'
 if(hat){
   p('M-114 -69 Q-131 -112 -19 -138 Q94 -165 121 -112 Q125 -89 82 -76 L-83 -58 Q-104 -58 -114 -69Z',navy(-106,-65,98,-118))
   c.save();c.clip(new Path2D('M-116 -60 Q-104 -104 -62 -111 L45 -136 L97 -124 L112 -94 L119 20 H-123Z'))
 }
 if(img.customHead)img.customHead.front(c)
 else if(actor==='mage')portrait(c,r.blink,r.focus)
 else if(img.outfit03?.guardianCoat){
   // The stock V8 sheet includes a few pixels of its old neck under the chin.
   // Leave the jaw intact and let the guardian collar supply the throat.
   c.save()
   c.clip(new Path2D('M-180 -260 H180 V32 H40 L24 11 Q-3 9 -21 -4 L-29 8 H-180Z'))
   warrior.head(c,img)
   c.restore()
   c.save()
   c.strokeStyle='#311a14';c.lineWidth=2.3;c.lineCap='round'
   c.stroke(new Path2D('M-9 2 Q4 8 19 10'))
   c.restore()
 }
 else warrior.head(c,img)
 if(hat){c.restore();hood(c)}
 else if(kit.head==='band'){
  p('M-90 -109 Q-46 -80 60 -112 L78 -110 Q-17 -70 -90 -97Z',brass(-70,-100,70,-112),edge,2.6)
  jewel(c,22,-94,.9)
 }
 if(kit.fashion==='glass'){
  p('M-36 -39 L-4 -32 M30 -33 Q40 -38 49 -32',null,ink,2.5)
  for(const [x,w] of [[12,18],[61,12]]){
    e(x,-29,w,16,'#7ce5ff30',ink,3.8)
    e(x,-29,w,16,null,'#deb169',1.8)
    p('M'+(x-w*.62)+' -33 l6 -6',null,'#fff8e6bc',2)
  }
 }
 if(kit.fashion==='veil'){
   p('M-25 -22 L20 -16 L52 -21 L74 -16 Q62 12 28 12 L-13 1Z',navy(-8,-17,58,10),ink,2.6)
   p('M2 -9 L44 2 L65 -7',null,'#f3cf85',2.8)
 }
}