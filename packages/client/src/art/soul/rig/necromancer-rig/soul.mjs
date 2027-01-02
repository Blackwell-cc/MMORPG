// Local-space contours measured on the approved 1024x1536 painting.
// Only rigid parts are sampled. The hood, bell, grip and shaft have separate pivots.
import {joint,brush} from '../../../../../../../previews/mage-folio/brush.mjs'
import {RAD} from '../../../../../../../previews/warrior-rig-v99/skeleton.mjs'
const opening=new Path2D('M224 846 Q233 811 283 752 Q324 691 343 644 L415 623 Q551 492 596 520 L662 589 L712 765 L666 826 Q592 921 514 907 L457 881 Q412 861 324 895 Q238 921 224 846Z')
const faceCut=new Path2D('M437 516 Q464 428 518 395 L610 373 Q657 402 664 476 L660 562 Q671 619 585 663 Q523 653 460 610 L417 577Z')
const bell=new Path2D('M890 241 L912 231 Q951 247 927 302 Q956 309 973 390 Q956 399 933 399 Q919 432 902 399 L856 390 Q869 325 898 305 Q871 289 890 241Z')
const grip=new Path2D('M758 789 Q747 709 784 720 L804 712 Q859 710 851 750 Q855 781 843 793 Q846 824 808 817 L776 816Z')
function clip(c,img,path){
 c.save();c.clip(path);c.drawImage(img.concept,0,0);c.restore()
}
export function hood(c,img,r,id,draw){
 c.save()
 c.drawImage(img.gear,39,410,643,524,-157,-202,283,222)
 c.scale(283/643,222/524);c.translate(-396,-887)
 c.clip(opening)
 if(id==='necro') {
  c.save()
  c.translate(410,883);c.scale(2.13,2.14);draw()
  c.restore()
  c.translate(410,884);c.scale(1.08,1.068);c.translate(-510,-649)
  clip(c,img,faceCut)
  if(r.blink>0) {
   const {p,g}=brush(c)
   c.globalAlpha*=r.blink
   p('M482 519 Q519 521 578 539 L573 579 Q510 594 482 519Z M611 541 L653 516 L645 574 Q608 582 611 541Z',g(0,520,0,581,'#fac89f','#ffdcc4'),null)
   p('M499 544 Q528 569 566 555 M618 553 Q630 560 646 539',null,'#382227',6)
  }
  c.restore()
  return
 }
 c.translate(410,868);c.scale(2.10,2.14);draw()
 c.restore()
}
export function bare(c,img){c.drawImage(img.souls,20,50,402,340,-120,-179,225,191)}
export function cape(c,img,r){
 joint(c,r.chest,()=>{
  c.translate(0,-97);c.rotate((-r.cape-.48*r.chest.a)*RAD)
  c.drawImage(img.souls,843,49,402,361,-179,-21,241,229)
 })
}
export function collar(c,img,r){
 joint(c,r.chest,()=>c.drawImage(img.souls,20,520,405,237,-102,-128,190,96))
}
export function tunic(c,img){c.drawImage(img.souls,490,24,292,396,-84,-122,155,199)}
export function sleeve(c,img,b){
 joint(c,b.shoulder,()=>{c.rotate(-.25);c.drawImage(img.souls,530,474,214,306,-29,-20,55,89)},-90)
}
export function bracer(c,img,b){
 joint(c,b.elbow,()=>{
  brush(c).p('M-16 0Q0 -26 16 0L15 44H-15Z','#392734','#291922',3)
  c.rotate(-.101);c.drawImage(img.souls,950,483,184,301,-23,-12,45,74)
 },-90)
}
export function thigh(c,img,b){
 joint(c,b.hip,()=>{
  c.rotate(.19)
  c.drawImage(img.souls,480,848,275,372,-35,-19,72,105)
 },-90)
}
// The toe tracks the rolling foot. The cuff follows the shin even in flight.
export function boot(c,img,b,near){
 const {p,g}=brush(c)
 const t=(b.knee.a-b.ankle.a-90)*RAD
 const q=(x,y)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]
 joint(c,b.ankle,()=>{
  const shaft=new Path2D()
  shaft.moveTo(...q(-22,-62));shaft.bezierCurveTo(...q(-24,-38),-29,-28,-28,4)
  shaft.lineTo(25,4);shaft.bezierCurveTo(25,-23,...q(23,-38),...q(22,-62));shaft.closePath()
  p(shaft,g(-28,-20,25,-17,'#372322','#805748','#654136','#402423'),'#27181d',3)
  c.save();c.clip(new Path2D('M-36 26V-8 Q-28 -19 -14 -23 Q14 -30 37 -18 L58 -4V26Z'))
  c.drawImage(img.souls,894,985,307,198,-36,-36,near?86:94,61)
  c.restore()
 })
 joint(c,b.knee,()=>{
  const bend=(b.hip.a-b.knee.a)*RAD
  c.rotate(.26*Math.atan2(Math.sin(bend),Math.cos(bend)))
  if(!near)c.scale(-1,1)
  p('M-27 2 Q0 9 26 2 L33 21 Q28 24 15 26 L10 17 L8 28 Q-14 28 -33 22Z',
   g(-30,8,32,11,'#482826','#88604f','#996853','#684133','#492d2a'),'#28171b',3.2)
  p('M-25 4 Q-3 10 23 4 Q5 13 -26 8Z','#d2926d',null)
  p('M-27 12 Q-7 22 11 11 L6 24 Q-11 24 -29 20Z','#ad776052',null)
 },-90)
}
export function glove(c,img,item){
 if(item==='reaper'){
  c.save();c.scale(.43,.43);c.translate(-802,-765);clip(c,img,grip);c.restore()
 }else c.drawImage(img.souls,126,920,224,228,-26,-25,53,53)
}
const scytheScale=.358, gripY=957
export const shaftBelowGrip=(1518-gripY)*scytheScale
export function weapon(c,img,r,item){
 c.save()
 if(item==='reaper'&&r.swing) sweptWeapon(c,img,r.swing)
 else if(item==='reaper'){
  c.scale(scytheScale,scytheScale);c.translate(-807,-gripY)
  c.drawImage(img.gear,26,12,968,398,26,12,968,398)
  c.drawImage(img.gear,745,410,134,1126,745,410,134,1126)
  c.translate(882,278);c.rotate((r.fold-r.left.hand.a*.82)*RAD);c.translate(-905,-249)
  clip(c,img,bell)
 }else if(item==='vessel'){
  c.rotate(((r.swing?.sway??r.fold*.75)-r.right.hand.a)*RAD)
  c.drawImage(img.gear,230,985,255,486,-28,-12,56,107)
 }
 c.restore()
}

// Keep the round haft full width. The blade and setting have different depths.
function sweptWeapon(c,img,{angle,sx,sy,bx,by,bell:lag}){
 const yaw=angle*RAD, length=Math.hypot(sx,sy)
 const width=-(Math.cos(yaw)*bx+Math.sin(yaw)*by)
 const along=Math.sin(yaw)*bx-Math.cos(yaw)*by
 c.scale(scytheScale,scytheScale)
 c.save()
 c.scale(1,length);c.translate(-807,-gripY)
 c.drawImage(img.gear,745,325,134,1211,745,325,134,1211)
 c.restore()
 c.save()

 // Render the back edge separately near tangency, retaining the thickness of
 // the forged metal. Its tip and contact face still use the projected edge.
 const thickness=Math.max(0,1-Math.abs(width)/.46)
 if(thickness>0){
  const at=(out,up)=>[-out*width/scytheScale,(-up*length-out*along)/scytheScale]
  const a=at(0,281),b=at(268,204)
  const dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.max(1,Math.hypot(dx,dy))
  const nx=-dy/dist*thickness,ny=dx/dist*thickness
  const v=(o,u,f)=>{const p=at(o,u);return [p[0]+nx*f,p[1]+ny*f]}
  const shell=new Path2D()
  shell.moveTo(...v(0,276,-18));shell.bezierCurveTo(...v(96,300,-6),...v(227,282,-1),...b)
  shell.bezierCurveTo(...v(225,282,35),...v(120,325,42),...v(0,307,10))
  shell.closePath()
  const {p,g}=brush(c)
  p(shell,g(...a,...b,'#211925','#564551','#403440','#b8a9ad','#453341'),'#2a1c21',6*thickness)
  const bevel=new Path2D()
  bevel.moveTo(...v(38,285,1));bevel.bezierCurveTo(...v(111,301,2),...v(227,282,1),...b)
  p(bevel,null,'#ede3db',5*thickness)
 }
 c.transform(width,along,0,length,0,0)
 c.translate(-807,-gripY)
 c.clip(new Path2D("M25 410 L26 12 H726 L776 101 L798 183 L690 199 L643 236 H406 V410Z"))
 c.drawImage(img.gear,26,12,781,398,26,12,781,398)
 c.restore()
 // Preserve the socket and its gem while the plane of the blade turns.
 const rim=(width<0?-1:1)*Math.hypot(width,.73*Math.sqrt(Math.max(0,1-width*width)))
 c.save()
 c.scale(rim,length);c.translate(-807,-gripY)
 c.clip(new Path2D('M687 14 L705 90 Q762 131 749 166 L721 229 L728 390 H991 V14Z'))
 c.drawImage(img.gear,687,12,307,398,687,12,307,398);c.restore()
 c.translate(75*rim,-679*length)
 c.rotate((lag-angle)*RAD);c.translate(-905,-249)
 clip(c,img,bell)
}
