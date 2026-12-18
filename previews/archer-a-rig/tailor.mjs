// Original garments for the two sets. Units relative to the shared V99g joint centres.
// The fold and the vamp belong to the boot slot. The cloth has no knee hardware.
import {brush,ink,joint} from '../mage-folio/brush.mjs'
import {RAD} from '../warrior-rig-v99/skeleton.mjs'
const cloth={
 grove:['#1e2420','#454834','#606345','#494c34','#252c22'],
 dusk:['#191932','#343359','#535285','#34345b','#1c1c38'],
 plain:['#24212a','#464046','#716765','#4f4446','#30282f']
}
export function trouser(c,b,kind){
 const {p,g,f}=brush(c),tone=cloth[kind]||cloth.plain
 joint(c,b.hip,()=>{
  p('M-24 -10 Q-4 -19 20 -10 Q29 -7 29 14 L28 38 Q34 51 27 58 C29 64 25 71 23 80 Q0 91 -24 78 L-26 62 Q-32 59 -29 51 L-26 43 Q-30 26 -24 -10Z',g(-31,18,29,34,...tone),ink,3.65)
  f('M-26 29 Q3 36 18 27 Q6 39 -10 41 Q-2 52 14 48 Q1 56 -26 45 L-23 41Z M-26 55 Q-10 67 19 59 L23 80 L-21 79Z','#14132360')
  f('M-6 19 Q13 26 26 17 L26 26 Q9 32 -6 19 M-19 50 Q-3 57 7 56 Q-16 63 -24 54Z','#fff6d41c')
 },-90)
}
const leather={
 trail:['#402421','#70402a','#9c5d37','#74402c','#4a2821'],
 inkboot:['#251c28','#56342f','#89503b','#61382e','#38222a'],
 plain:['#33232c','#554045','#735455','#4b3741','#30212a']
}
export function boot(c,b,kind,near){
 const {p,g,f,e}=brush(c),tone=leather[kind]||leather.plain
 const dark='#2c1920',blue=kind==='inkboot',w=near?54:63
 joint(c,b.ankle,()=>{
  const t=(b.knee.a-b.ankle.a-90)*RAD
  const q=(x,y)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]
  const s=new Path2D();s.moveTo(...q(-24,-64))
  s.bezierCurveTo(...q(-25,-35),-30,-33,-30,1)
  s.lineTo(-30,16);s.bezierCurveTo(-20,22,w-16,22,w-1,16)
  s.bezierCurveTo(w+5,-10,w-7,-21,28,-23)
  s.bezierCurveTo(24,-27,...q(22,-38),...q(25,-64));s.quadraticCurveTo(...q(0,-69),...q(-24,-64));s.closePath()
  c.save();c.clip(s)
  c.fillStyle=g(-24,-25,w-1,-35,...tone);c.fillRect(-112,-120,230,150)
  c.save();c.rotate(t)
  f('M-34 -69 H35 L34 -46 Q14 -35 -28 -42Z','#22171c69')
  f('M-26 -39 Q1 -28 16 -39 Q7 -31 -15 -30 L-23 -20Z','#24182260')
  f('M-15 -39 Q-1 -33 7 -37 L-5 -32Z','#ffcd8052')
  c.restore()
  const cap=new Path2D();cap.moveTo(-16,7);cap.bezierCurveTo(-13,-11,1,-24,26,-22);cap.quadraticCurveTo(w+9,-22,w+3,9);cap.closePath()
  p(cap,g(13,-23,18,12,...(blue?['#ae6950','#8e503e','#663329','#4b2926']:['#bd774a','#a9653a','#85442a','#562c20'])),null)
  p('M-18 5 Q-10 -23 22 -22',null,'#572e27',2.5)
  f('M-10 0 Q-4 -14 11 -16 Q1 -11 -4 0Z','#ffc48580')
  e(w-21,-13,7.5,2.9,'#ffce928f',null,0,-.06)
  const sole=new Path2D();sole.moveTo(-37,-2);sole.bezierCurveTo(-21,8,w-14,8,w+6,1);sole.lineTo(w+9,26);sole.lineTo(-36,26);sole.closePath()
  p(sole,g(-28,16,w,12,'#392122','#814535','#573028','#382025'),dark,3.1)
  f('M-26 7 Q-8 10 15 10 L-19 12Z','#eda56d66')
  if(!near)f('M-120 -110 H120 V26 H-120Z','#210e2614')
  c.restore();p(s,null,dark,3.9)
 })
 joint(c,b.knee,()=>{
  const d=blue?'M-29 -8 Q-6 -3 27 -9 L33 12 Q22 19 7 20 L1 11 L-1 20 Q-23 20 -34 11Z':'M-30 -10 Q5 -4 28 -9 L34 10 Q27 17 15 19 L11 9 L6 21 Q-20 21 -35 11Z'
  p(d,g(-30,-14,25,15,...tone),dark,3.8)
  f('M-27 -5 Q-5 -1 18 -5 Q-3 1 -15 0 L-29 8Z','#f1ae7961')
  f('M15 -3 L25 -5 L30 10 L22 12Z','#ffcf9319')
 },-90)
}
const glove={
 ink:['#151830','#2e3465','#4d5590','#2d325e','#191a35'],
 bark:['#2b1c1a','#56362b','#86523a','#5c3829','#301c1a'],
 steel:['#452220','#754128','#ac6b45','#82452f','#482122'],
 none:['#a05a40','#d18463','#ffd9b5','#f7bf9b','#b77554']
}
export function sleeve(c,b,kind){
 const {p,g,f,brass}=brush(c),dye=glove[kind],blue=kind==='ink'
 joint(c,b.elbow,()=>{
  if(kind==='none')return
  p('M-9 -15 Q-4 -19 5 -19 L43 -15 L46 15 L6 18 Q-1 19 -9 14 Q-13 0 -9 -15Z',g(6,-19,4,21,...dye),ink,3.4)
  f('M10 -13 L24 -11 Q6 -8 13 12 Q2 -3 10 -13Z','#ffffff1e')
  p('M-11 -18 Q-6 -2 -11 17 L2 19 Q8 0 2 -20Z',blue?g(0,-18,2,19,'#bd945e','#fff6e3','#e6d4af','#ae844b'):g(0,-18,4,21,'#663922','#ab6b42','#77432b'),ink,2.4)
  p('M7 -17 Q12 -1 7 17',null,blue?brass(1,-17,3,19):'#c88752',2)
  f('M36 -14 Q26 -4 32 14 L41 12 L43 -13Z','#110e1a46')
 })
}
export function fist(c,b,kind,gripping=false,mirror=false){
 const {p,f,g}=brush(c),dye=glove[kind]
 joint(c,b.hand,()=>{
  if(mirror)c.scale(-1,1)
  if(gripping){
   p('M-14 -16 Q-6 -22 10 -19 Q23 -16 23 -4 L18 15 Q14 23 -10 19 Q-21 10 -14 -16Z',g(-16,-15,16,18,...dye),ink,3.1)
   for(let i=0;i<4;i++){
    c.save();c.translate(i===0?1:0,-15+i*9.5)
    p('M-13 -5 Q-3 -6 5 -4 C10 -3 9 4 5 5 L-14 5 Q-21 3 -18 -2 Q-17 -5 -13 -5Z',g(-18,2,9,-4,...dye),ink,2.35)
    f('M-13 -3 Q-3 -5 0 -2 L-13 -1Z','#fff9ea38')
    c.restore()
   }
   p('M7 -19 Q18 -21 21 -11 Q21 -3 15 -2 Q8 0 6 -7Z',g(4,-20,19,1,...dye),ink,2.6)
  }else{
   p('M-21 -12 Q-18 -23 2 -21 Q18 -21 21 -8 C25 1 20 11 14 15 Q8 22 1 19 Q-13 24 -20 11 Q-25 3 -21 -12Z',g(-16,-18,6,21,...dye),ink,3.35)
   p('M-12 16 Q-15 8 -12 5 M-3 19 Q-7 11 -4 6 M7 18 Q4 12 6 7 M17 -6 Q7 -2 10 7 Q15 12 19 6',null,ink,2.3)
   f('M-17 -10 Q-9 -21 6 -17 L-8 -12 L-15 -4Z','#fff4d536')
  }
 })
}
export function cradled(c,b,kind){
 const {p,g,f}=brush(c)
 joint(c,b.hand,()=>{
  c.translate(2,0)
  p('M14 -24 Q29 -27 30 -9 Q30 12 10 17 Q0 21 -15 15 Q-19 11 -15 8 Q-22 5 -16 0 Q-21 -6 -12 -8 L4 -11 Q10 -16 1 -15 Q-9 -18 -1 -22Z',g(20,-22,16,20,...glove[kind]),ink,3)
  p('M-14 1 Q-6 3 6 -1 M-14 8 L7 7 M-10 -7 L6 -10',null,ink,2)
  f('M-1 -19 Q12 -26 21 -21 L9 -20Z','#fff7f04f')
 })
}
