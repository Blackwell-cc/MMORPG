import layout from './short-sleeve.json'
const rad=Math.PI/180
// Each fit is immutable during playback. The class only supplies a solved rig.
export function fit(image,item){
 const [w,h]=layout.canvas
 // PNG export may round the two axes independently by a pixel.
 if(!image.width||!image.height||Math.abs(image.width*h-image.height*w)>(w+h))
   throw Error('ใช้ภาพโปร่งใสตามสัดส่วน '+w+' × '+h)
 const [ox,oy]=layout.origin
 const texture=prepare(image,item.tint)
 const parts={}
 for(const [name,base] of Object.entries(layout.parts)){
   const p={...base,...item.parts?.[name]}
   const [ax,ay]=p.anchor
   const colors=item.colors?.[name]??layout.colors[name]
   if(![p.angle,ax,ay,p.reach].every(Number.isFinite)||p.reach<=0||colors.length!==4)throw Error('Invalid '+name)
   const cut=new Path2D(p.cut),mask=new Path2D(p.mask),seam=new Path2D(p.seam)
   const sx=ox+ax/layout.scale,sy=oy+ay/layout.scale
   // Keep the shoulder pivot fixed while rotating the material in bone space.
   parts[name]=(c,r,lining=false)=>{
     const b=name==='chest'?r.chest:r[name].shoulder
     c.save()
     c.translate(b.x,b.y)
     c.rotate(b.a*rad)
     if(lining){
       const g=c.createLinearGradient(...p.gradient)
       g.addColorStop(0,colors[1]);g.addColorStop(p.middle,colors[2]);g.addColorStop(1,colors[3])
       c.fillStyle=g;c.strokeStyle=colors[0];c.lineWidth=p.stroke
       c.fill(seam);c.stroke(seam)
     }else{
       c.clip(mask)
       c.scale(p.reach,1)
       c.rotate(-p.angle*rad)
       c.scale(layout.scale,layout.scale)
       c.translate(-sx,-sy)
       c.clip(cut)
       c.drawImage(texture,0,0,w,h)
     }
     c.restore()
   }
 }
 return Object.freeze({key:item.key,slot:layout.slot,...parts})
}
// Optional equipment dye, applied once when loading. Original art stays unchanged.
function prepare(image,color){
 const out=document.createElement('canvas')
 out.width=image.width;out.height=image.height
 const c=out.getContext('2d',{willReadFrequently:true})
 c.drawImage(image,0,0)
 if(!color)return out
 c.globalCompositeOperation='multiply'
 c.fillStyle=color;c.fillRect(0,0,out.width,out.height)
 c.globalCompositeOperation='destination-in';c.drawImage(image,0,0)
 return out
}
