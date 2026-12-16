import {RAD} from '../warrior-rig-v99/skeleton.mjs'

export const ink='#2a1e2b', gold='#ffc66f', ivory='#fff2cf'
const shapes=new Map()
function shape(d){
  if(typeof d!=='string')return d
  if(!shapes.has(d))shapes.set(d,new Path2D(d))
  return shapes.get(d)
}
export function pivot(c,{x,y,a=0},fn,offset=0){
  c.save()
  c.translate(x,y)
  c.rotate((a+offset)*RAD)
  fn()
  c.restore()
}
export function brush(c){
  function p(d,fill,edge=ink,w=3.8){
    const path=shape(d)
    if(fill){c.fillStyle=fill;c.fill(path)}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(path)}
  }
  const f=(d,color)=>p(d,color,null)
  const line=(d,color,w=2)=>p(d,null,color,w)
  function oval(x,y,rx,ry,fill,edge=null,w){
    const path=new Path2D()
    path.ellipse(x,y,rx,ry,0,0,Math.PI*2)
    p(path,fill,edge,w)
  }
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  function clip(d,fn){c.save();c.clip(shape(d));fn();c.restore()}
  const brass=(y,r)=>grad(0,y-r,6,y+r,'#fff7c3','#ffcc69','#bc6a34')
  const leather=grad(-22,-30,21,13,'#b96d49','#87432f','#562b2b')
  function star(x,y,r,tone=gold){
    pivot(c,{x,y},()=>{
      c.scale(r/12,r/12)
      p('M0 -15 Q2 -4 12 0 Q3 2 0 15 Q-3 3 -12 0 Q-2 -3 0 -15Z',tone,'#562e2a',2.6)
      f('M0 -11 L0 0 L-8 0 L-2 -3Z M0 1 L8 0 L2 3 L0 10Z',ivory)
    })
  }
  return {p,f,line,grad,oval,brass,leather,star,clip}
}
