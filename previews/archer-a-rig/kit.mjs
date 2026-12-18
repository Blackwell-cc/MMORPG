// Local coordinates of the owner's A artwork. Contours are drawn on the shared skeleton.
// We never rescale an item to suit a class. Hidden surfaces use continuous underdrawing.
import {brush,joint,ink} from '../mage-folio/brush.mjs'
import {RAD} from '../warrior-rig-v99/skeleton.mjs'
const masks=new Map()
function contour(key){
 if(!masks.has(key))masks.set(key,new Path2D(key))
 return masks.get(key)
}
function texture(c,img,outline,x,y,unit=.35,details){
 c.save();c.scale(unit,unit);c.translate(-x,-y)
 c.clip(contour(outline))
 c.drawImage(img.archer,0,0)
 if(details)details()
 c.restore()
}
const hair='M114 61 H808 L817 425 L826 512 L752 566 L718 610 L677 685 Q648 679 624 657 Q569 671 501 644 L475 637 L492 691 Q455 682 438 661 L416 661 Q389 689 359 692 L369 667 Q347 666 338 644 L300 646 L296 626 L300 604 L277 557 L265 567 L242 550 L134 515Z'
export function hunter(c,img,r){
 const {p,g}=brush(c)
 p('M-81 -49 Q-77 -26 -95 -23 Q-91 -16 -80 -19 Q-88 -5 -94 -7 Q-90 1 -78 -3 Q-82 5 -86 7 Q-70 11 -63 -3 L-44 -15Z',g(-95,-38,-80,0,'#55424a','#231e27'),ink,3)
 texture(c,img,hair,523,645,.35,()=>{
  if(r.blink>.02){
   const {p,f,g}=brush(c)
   for(const [cover,lid] of [
    ['M475 512 Q550 520 611 554 L604 597 L510 602Z','M489 551 Q540 590 594 564'],
    ['M650 552 Q673 527 698 520 L686 593 L652 599Z','M655 568 Q674 584 689 550']
   ]){
    c.save();c.globalAlpha*=r.blink
    f(cover,g(501,524,500,595,'#f8c8aa','#ffdbbc','#ffddbf'))
    p(lid,null,'#27171d',8);c.restore()
   }
  }
 })
}
export function quiver(c,r){
 const {p,g,f,brass,hide}=brush(c)
 joint(c,r.chest,()=>{
  c.save();c.translate(-80,-85);c.rotate(-.47+.12*r.cape*RAD)
  for(let i=0;i<3;i++){
   if(i===1&&r.loaded)continue
   c.save();c.translate((i-1)*12,[-2,-10,-4][i]);c.rotate((i-1)*.078)
   p('M-2 14 V-42 H2 V14Z','#9c6a49',ink,2.6)
   p('M-6 -21 V-51 L0 -45 L6 -51 V-21 L0 -16Z',g(-6,-48,7,-21,'#956850','#fff0cc','#fff7e6','#af856d'),ink,2.2)
   p('M0 -45 V-15 M-6 -39 L0 -34 L6 -39 M-6 -30 L0 -25 L6 -30',null,'#876353',1.6)
   c.restore()
  }
  p('M-22 -3 L-16 108 Q1 115 16 108 L22 -3Z',g(-20,5,21,5,'#42252a','#794934','#532d24','#361e1e'))
  f('M-9 8 L-4 10 L-3 97 L-6 100Z','#ac704a')
  p('M-24 -4 H24 V6 Q0 10 -24 6Z',hide(-23,0,22,0))
  p('M-20 22 L19 22 L19 26 L-20 26Z',brass(-20,20,20,28),ink,2)
  c.restore()
 })
}
export function cape(c,r){
 const {p,g,f}=brush(c)
 joint(c,r.neck,()=>{
  c.rotate((-r.neck.a+r.chest.a*.42-1.65*r.cape)*RAD)
  const lag=r.fold
  const d=new Path2D()
  d.moveTo(-11,19);d.bezierCurveTo(-74,15,-77,78,-119,113)
  d.bezierCurveTo(-168,161,-159+lag,194,-124+lag,226)
  d.bezierCurveTo(-108+lag,180,-42,200,0,161)
  d.lineTo(45,133);d.lineTo(25,25);d.closePath()
  p(d,g(-148,116,-33,169,'#62723c','#384931','#142921','#172520'))
  c.save();c.clip(d)
  f('M-133 229 Q-135 170 -98 151 L-24 60 L-48 176 Q-95 163 -115 205Z',g(-118,176,-74,198,'#425236','#354732','#182d23'))
  f('M-44 85 Q-40 143 -86 184 L7 162 L20 90Z','#091b1b77')
  const rim=new Path2D()
  rim.moveTo(-48,24);rim.bezierCurveTo(-68,99,-151+lag,124,-123+lag,229)
  rim.lineTo(-201,226);rim.lineTo(-185,114);rim.closePath()
  p(rim,g(-160,160,-99,181,'#a9a04e','#82833c','#5d692f','#39472a'))
  f('M-148 195 Q-150 144 -95 100 Q-140 144 -148 195Z','#dacf75')
  c.restore()
 })
}
export function bow(c,r,upperStringOnly=false){
 // The wrist anchors a rigid recurve. One uninterrupted string between its two nocks.
 joint(c,r.left.hand,()=>{
  const {p,f,g,hide}=brush(c)
  if(r.string){
   const {top,bottom,x,y}=r.string,d=new Path2D()
   if(upperStringOnly){d.moveTo(top.x,top.y);d.lineTo(x,y)}
   else{d.moveTo(x,y);d.lineTo(bottom.x,bottom.y)}
   p(d,null,'#301d1c',upperStringOnly?2.45-.8*Math.min(1,r.string.flex/12):2.45)
  }else p('M-9 -143 L-9 122',null,'#301d1c',2.45)
  if(upperStringOnly)return
  for(const sign of [-1,1]){
   c.save()
   if(r.string){
    const y=sign===1?-25:21.25
    c.translate(0,y);c.rotate(-sign*r.string.flex*RAD);c.translate(0,-y)
   }
   c.transform(1,0,.13,sign===1?1:-.85,0,0)
   p('M-2 -25 C-1 -41 23 -45 19 -74 C17 -92 -2 -115 10 -143 L18 -143 C11 -114 46 -96 33 -52 Q11 -38 9 -23Z',g(1,-103,39,-87,'#824529','#d1813d','#ffcc6d','#f5aa4b','#934b26'),ink,3)
   f('M13 -137 C17 -114 40 -90 31 -61 Q38 -86 21 -110Z','#ffed99')
   f('M8 -34 C12 -51 32 -45 27 -76 Q20 -68 26 -58 Q16 -53 8 -34 M21 -51 Q24 -58 18 -62Z','#904325')
   p('M5 -139 Q11 -159 22 -158 Q30 -156 20 -147 L17 -137Z',g(7,-148,22,-142,'#7f3828','#e29862','#ffcc82','#a24d2e'),ink,2.7)
   p('M-4 -17 L-5 -29 Q0 -34 12 -29 L10 -16Z',hide(-6,-26,13,-23),ink,2.7)
   c.restore()
  }
  p('M-7 -27 L8 -25 L7 25 L-8 26Z',hide(-5,-20,11,-22))
 })
}
