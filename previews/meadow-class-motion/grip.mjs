// All lengths in local rig units. The staff gem, projectile, grip and sleeve share one joint.
export const rad=Math.PI/180
export const at=(h,x,y)=>({x:h.x+x*Math.cos(h.a*rad)-y*Math.sin(h.a*rad),y:h.y+x*Math.sin(h.a*rad)+y*Math.cos(h.a*rad)})
export function focus(r){
  const h=r.right.hand,p=r.projection??1
  return at(h,4.6,-168*p)
}
export function equipment(img){
  // Clip out the printed string. Bend only the limbs, keeping the wrapped grip rigid.
  const limb=document.createElement('canvas')
  limb.width=324;limb.height=984
  const ctx=limb.getContext('2d')
  ctx.scale(3,3)
  ctx.drawImage(img.bow,0,0,108,328)
  ctx.clearRect(0,49,29.5,230)
  ctx.clearRect(0,64,34,200)
  const mesh=new Map()
  function flexed(v){
    const key=Math.round(v*48)
    if(mesh.has(key))return mesh.get(key)
    const k=key/48,tex=document.createElement('canvas')
    tex.width=432;tex.height=984
    const g=tex.getContext('2d')
    for(let i=0;i<984;i++){
      const y=i/3-164,u=Math.max(0,(Math.abs(y)-20)/144)
      const x=108-100*k*u*u
      g.drawImage(limb,0,i,324,1,x,i,324,1)
    }
    mesh.set(key,tex)
    return tex
  }
  return {
    staff(c){c.rotate(.027);c.drawImage(img.staff,-66,-221,132,402)},
    bow(c,r){
      const depth=Math.max(35,-(r.string?.x??-35))
      const flex=(depth-35)/113
      const tipX=-34.7-33.33*flex*(96/144)**2
      const vy=1-.12*flex
      const age=r.shot-444
      const vibrate=age>=0?6*Math.sin(age*.119)*Math.exp(-age/26):0
      c.beginPath()
      c.moveTo(tipX,-116*vy);c.lineTo(-depth+vibrate,-24);c.lineTo(tipX,116*vy)
      c.strokeStyle='#351c1a';c.lineWidth=2.35;c.stroke()
      c.strokeStyle='#bf8961';c.lineWidth=.8;c.stroke()
      c.drawImage(flexed(flex),-96,-164*vy,144,328*vy)
    },
    book(c){
      // Keep the page block visible on the left. Project the approved cover into
      // the same book plane as the class grimoire, underneath the original glove.
      c.save()
      c.translate(-16,-53)
      c.transform(1,-.48,0,1,0,0)
      const {book}=img
      c.beginPath();c.roundRect(0,0,42,64,3)
      c.fillStyle='#6c3026';c.fill()
      c.save();c.clip()
      c.drawImage(book,book.width*.305,book.height*.097,book.width*.50,book.height*.63,0,0,42,64)
      c.restore()
      c.strokeStyle='#331d24';c.lineWidth=3
      c.beginPath();c.roundRect(0,0,42,64,3);c.stroke()
      c.restore()
    }
  }
}
