// Wearable leather cap. All paths are local to the neck, in V99g art pixels.
// The brim follows the forehead. Its lower edge is open to the wearer's bangs.
import {shape,gradient} from '../mage-b-fit/cutouts.mjs'
const ink='#301b20'
export function leatherCap(c){
 const p=(d,f,w=3.4)=>shape(c,d,f,ink,w)
 const g=(...colors)=>gradient(c,-106,-94,87,-171,...colors)
 const f=(d,fill)=>shape(c,d,fill,null)
 const gold=gradient(c,0,-131,0,-100,'#fff7ad','#ffce52','#c87521')
 const stud=(x,y,r)=>{
   const ring=new Path2D()
   ring.arc(x,y,r,0,Math.PI*2)
   const shine=gradient(c,x,y-r,x,y+r,'#fff8b9','#ffc33b','#a74e18')
   p(ring,shine,2.8)
   c.beginPath();c.arc(x-2,y-2,r*.32,0,Math.PI*2);c.fillStyle='#fff';c.fill()
 }
 // A shallow shadow and a single near-side ear guard. The far guard is behind the face.
 f('M-108 -73 Q-18 -119 103 -94 L101 -87 Q7 -106 -101 -63Z','#34152262')
 p('M-108 -93 Q-119 -183 -30 -199 Q86 -215 104 -116 L102 -96 Q-3 -115 -108 -71Z',
    g('#542626','#9e4f37','#c4754d','#a7543b','#81392b'))
 f('M-106 -91 Q-88 -97 -81 -145 Q-70 -112 -34 -123 Q20 -146 89 -134 L104 -109 L-105 -78Z','#64232166')
 f('M-91 -151 Q-60 -206 18 -191 Q39 -189 54 -174 Q28 -187 -2 -183 Q-48 -185 -91 -151Z','#f8b986aa')
 f('M1 -177 Q-3 -184 19 -179 Q42 -172 44 -161 Q35 -151 1 -177Z','#ec996e')
 shape(c,'M-72 -176 Q-42 -178 -28 -110 M60 -179 Q83 -150 82 -114',null,'#572721',3)
 shape(c,'M-69 -179 Q-41 -178 -24 -119 M57 -177 Q78 -152 78 -124',null,'#edb080aa',2)
 p('M-108 -79 L-65 -90 L-71 -47 Q-74 -36 -70 -25 Q-71 -11 -84 -13 Q-107 -18 -118 -39Z',
    gradient(c,-108,-49,-72,-51,'#85412d','#be6d44','#87402c'))
 f('M-107 -73 L-73 -84 L-76 -68 L-97 -59 L-110 -40 L-115 -41Z','#54252988')
 shape(c,'M-110 -42 Q-102 -30 -85 -25 L-81 -48',null,'#eaa570',2.5)
 stud(-85,-34,6)
 p('M-115 -95 Q-19 -145 102 -121 Q112 -117 108 -94 Q16 -117 -112 -70 Q-119 -78 -115 -95Z',
   gradient(c,-111,-95,98,-114,'#80636a','#f8e7dc','#ab969b','#fff4e2','#a99293'))
 f('M-113 -79 Q-13 -121 106 -101 L106 -95 Q17 -115 -110 -72Z','#65505b8c')
 shape(c,'M-110 -93 Q-20 -138 101 -118',null,'#fff9e6',2.6)
 stud(-78,-98,8)
 p('M34 -108 Q10 -111 9 -137 Q28 -139 36 -121 Q42 -138 64 -136 Q63 -114 41 -108 L40 -103 L35 -103Z',gold,3)
 f('M14 -133 Q26 -132 32 -119 Q25 -128 15 -126Z M43 -122 Q49 -132 60 -132 Q47 -126 43 -122Z','#fff6b6')
}
