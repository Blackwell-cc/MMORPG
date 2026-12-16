// Original vector parts, in local art pixels. One outline palette at all zooms.
import {gradient} from '../mage-b-fit/cutouts.mjs'
export {joint} from '../mage-b-fit/cutouts.mjs'
export const ink='#241724',edge='#38212a'
const cache=new Map()
export function brush(c){
 function p(path,fill=null,line=ink,width=3.6){
   let a=path
   if(typeof path==='string'){
     if(!cache.has(path))cache.set(path,new Path2D(path))
     a=cache.get(path)
   }
   if(fill){c.fillStyle=fill;c.fill(a)}
   if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(a)}
 }
 const f=(d,col)=>p(d,col,null)
 const g=(...args)=>gradient(c,...args)
 const e=(x,y,w,h,col,stroke=null,l=2,angle=0)=>{
   const a=new Path2D();a.ellipse(x,y,w,h,angle,0,Math.PI*2);p(a,col,stroke,l)
 }
 const ramp=(...col)=>(...coords)=>g(...coords,...col)
 const brass=ramp('#8c4b2c','#df9947','#fff1a1','#f0b158','#98502f')
 const navy=ramp('#25203e','#504786','#393666','#201e40')
 const ivory=ramp('#a47767','#f5d9ba','#fff8e5','#f7dab9','#ae7b66')
 const hide=ramp('#42202a','#985337','#bc7244','#7d3b2a','#421d21')
 return {p,f,e,g,brass,navy,ivory,hide}
}
export function jewel(c,x,y,size){
 c.save();c.translate(x,y);c.scale(size,size)
 const {p,f,brass,g}=brush(c)
 p('M0 -16 Q5 -9 13 0 Q7 9 0 16 Q-9 7 -13 0Z',brass(-13,-4,12,7),ink,2.5)
 p('M0 -10 L7 0 L0 10 L-7 0Z',g(-3,-5,4,8,'#c2fff3','#43e3ce','#027982','#153451'),'#543326',1.5)
 f('M-6 0 L0 -9 L-1 -1Z','#f3fff0')
 f('M-1 -1 L6 0 L0 9Z','#009493')
 c.restore()
}