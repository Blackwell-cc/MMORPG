import {joint,shape as p,gradient as g,ink} from './cutouts.mjs'
const blue=(c,x,y,u,v)=>g(c,x,y,u,v,'#20203f','#414781','#333674','#212443')
const gold=(c,x,y,u,v)=>g(c,x,y,u,v,'#966139','#ffdf97','#e9ba72','#a06b3d')
const cream=(c,x,y,u,v)=>g(c,x,y,u,v,'#ba9885','#f6ddbf','#fff3df','#eee0cf','#b58d7b')
export function pant(c,b,near){
  joint(c,b.hip,()=>{
    p(c,'M-25 -6 Q-21 -21 5 -22 Q27 -23 28 -6 L30 50 Q35 78 22 86 Q2 101 -22 84 Q-31 72 -27 53Z',
      g(c,-29,0,27,9,'#211a2c',near?'#433853':'#383147','#30273e'),ink,3.8)
    p(c,'M-26 23 Q-14 33 12 36 L-5 41 L12 49 Q-13 45 -25 40 L-22 56 L-28 59Z','#211a2a',null)
    p(c,'M19 21 L26 44 L3 65 L12 48Z','#514760',null)
  },-90)
}
export function lining(c,r){
  joint(c,r.chest,()=>{
    const x=-5*r.sway
    p(c,'M-39 -32 Q-72 22 '+(x-65)+' 61 Q'+x+' 89 '+(x+64)+' 58 L44 -35Z','#7c5846')
  })
}
export function coat(c,r){
  joint(c,r.chest,()=>{
    p(c,'M-42 -97 L-20 -133 L29 -126 L51 -87 L39 -38 L58 22 Q11 40 -54 22 L-42 -46Z',blue(c,-22,-44,41,-36))
    p(c,'M13 -82 L18 28',null,'#211a2d',2)
    // Independent front panels overlap the thigh tops. Their motion trails the gait.
    for(const side of [1,-1]){
      c.save();c.translate(9,-32);c.scale(side,1)
      c.rotate(side*(.044*r.sway+.018*side*r.cloth))
      const outer='M3 -3 L33 -8 Q51 26 80 98 Q58 116 25 117 L6 25Z'
      p(c,outer,cream(c,7,48,75,78))
      p(c,'M18 0 Q20 17 32 34 L31 18 L52 67 Q49 33 30 0Z M53 96 L66 92 L38 43Z','#a781715e',null)
      p(c,'M3 5 L11 0 L31 105 Q49 104 76 90 L80 98 Q55 115 25 117Z',gold(c,8,59,74,104),'#6f432d',2)
      p(c,'M11 3 L31 105',null,'#ffedc4',1.6)
      p(c,outer,null,ink,3.4)
      c.restore()
    }
    p(c,'M-53 -95 Q-51 -124 -14 -119 L38 -116 L53 -84 L46 -41 L-39 -38 L-46 -52 L-43 -58Z',cream(c,-47,-72,48,-68))
    p(c,'M-48 -87 Q-42 -66 -36 -53 L-27 -62 L-31 -50 L-18 -42 L-40 -43Z M32 -78 L46 -94 L41 -51 L31 -42Z','#bc9687',null)
    p(c,'M7 -91 L27 -94 L29 -44 L8 -43Z',gold(c,6,-81,28,-81),ink,2)
    p(c,'M13 -94 L21 -93 L24 -42 L14 -42Z',blue(c,12,-82,26,-82),ink,1.8)
    p(c,'M-45 -50 Q0 -48 47 -52 L47 -35 Q6 -30 -48 -34Z',g(c,-45,0,45,0,'#57352e','#92583e','#77412e','#40272a'))
    p(c,'M-22 -48 L-24 -36 M33 -50 L34 -35',null,'#48272b',2)
    p(c,'M5 -51 Q5 -56 10 -56 H26 Q31 -56 31 -51 V-37 Q31 -32 26 -32 H10 Q5 -32 5 -37Z',gold(c,4,-50,31,-32),ink,2.6)
    p(c,'M11 -50 H25 V-38 H11Z','#633930',ink,2)
    p(c,'M7 -44 H15',null,'#f6ca78',3)
  })
}
export function collar(c,r){
  joint(c,r.chest,()=>{
    p(c,'M-62 -89 Q-50 -106 -28 -105 L-37 -122 Q-26 -132 6 -125 L18 -117 L40 -119 L34 -103 Q49 -97 58 -87 L31 -74 L20 -90 L4 -68 Q-27 -72 -62 -89Z',gold(c,-55,-105,55,-83))
    p(c,'M-56 -91 Q-46 -102 -25 -102 L-32 -119 Q-16 -124 7 -117 L10 -103 L15 -97 L1 -75 Q-20 -78 -56 -91Z',blue(c,-55,-101,13,-87),'#43292e',1.9)
    p(c,'M25 -98 L31 -112 L38 -114 L32 -101 Q48 -97 51 -89 L34 -81Z',blue(c,28,-91,54,-88),'#43292e',2)
    p(c,'M6 -123 L34 -121 L25 -107 L20 -98 L12 -106Z','#292848',ink,2.2)
    p(c,'M-47 -92 Q-32 -101 -19 -100 L-28 -91Z','#565995',null)
    p(c,'M-28 -103 Q-6 -102 12 -94',null,'#222038',2.1)
  })
}
export function sleeve(c,arm,right){
  const {shoulder:s,elbow:e,hand:h}=arm
  // A single continuous shoulder-to-wrist sleeve, with a cuff normal to the forearm.
  const path=new Path2D()
  const angle=Math.atan2(h.y-e.y,h.x-e.x),dx=Math.cos(angle),dy=Math.sin(angle)
  const a=Math.atan2(e.y-s.y,e.x-s.x),u=Math.cos(a),v=Math.sin(a)
  const X=h.x-11*dx,Y=h.y-11*dy
  path.moveTo(s.x+21*v,s.y-21*u)
  path.quadraticCurveTo(e.x+30*v,e.y-30*u,X+27*dy,Y-27*dx)
  path.lineTo(X-27*dy,Y+27*dx)
  path.quadraticCurveTo(e.x-30*v,e.y+30*u,s.x-21*v,s.y+21*u)
  path.bezierCurveTo(s.x-36*u-21*v,s.y-36*v+21*u,s.x-36*u+21*v,s.y-36*v-21*u,s.x+21*v,s.y-21*u)
  path.closePath()
  p(c,path,g(c,s.x,s.y-14,e.x,e.y+14,'#bc9882','#ffecd6','#fff6e7','#daba9e','#9d796e'))
  c.save();c.clip(path)
  c.translate(s.x,s.y);c.rotate(a)
  p(c,'M-3 -4 Q24 -5 37 9 Q25 -2 7 7 L13 1Z M21 -16 Q38 -7 44 -1 L39 -11Z','#b38e776e',null)
  c.restore()
  c.save();c.clip(path)
  c.translate(e.x,e.y);c.rotate(angle)
  p(c,'M10 -23 Q24 -12 25 14 Q13 -3 -5 -4 Q11 -5 10 -23Z','#b58f7a91',null);c.restore()
  c.save();c.translate(X,Y);c.rotate(angle)
  p(c,'M-10 -29 Q6 -35 12 -22 Q17 -7 13 18 Q11 33 -4 31 Q-25 24 -21 2 Q-21 -22 -10 -29Z',gold(c,0,-34,0,29),ink,3)
  p(c,'M-4 -26 Q16 -26 14 4 Q13 32 -3 26 Q-13 16 -12 0 Q-12 -22 -4 -26Z',blue(c,0,-23,0,28),ink,2.4)
  p(c,'M5 -22 Q13 -9 8 4 L-1 -19Z','#474e92',null)
  c.restore()
}
