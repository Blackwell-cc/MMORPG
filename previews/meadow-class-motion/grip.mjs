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
      // Palm behind the back cover. Thumb pinches the fore-edge, fingertips curl up beneath pages.
      const path=(s,fill,edge='#341e22',width=2.6)=>{
        const p=new Path2D(s)
        if(fill){c.fillStyle=fill;c.fill(p)}
        if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
      }
      const hide=(x,y,w,h)=>{
        const g=c.createLinearGradient(x,y,x+w,y+h)
        ;['#cf8852','#975237','#643327','#482420'].forEach((v,i)=>g.addColorStop(i/3,v))
        return g
      }
      path('M-23 -20 Q-33 1 -16 12 C-5 20 19 16 28 6 Q40 -5 37 -25 Q32 -38 20 -32 L-4 -27Z',hide(-8,-24,6,40))
      c.save()
      c.translate(-6,-44);c.rotate(-.105)
      c.drawImage(img.book,-56,-56,112,112)
      c.restore()
      path('M-23 1 Q-8 6 14 -2 L27 -8 Q36 5 18 12 Q-7 24 -23 9Z',hide(-6,-4,4,22))
      path('M20 6 Q31 -2 30 -13 Q28 -21 23 -24 C17 -31 21 -37 28 -35 Q38 -33 40 -20 Q43 -5 36 4 Q32 9 23 11',hide(29,-30,9,34))
      path('M23 -31 Q26 -36 33 -28 L35 -24 Q29 -29 23 -31','#f6b378',null)
      path('M30 -17 Q35 -20 39 -20',null,'#572a23',1.6)
      for(const [x,y,len] of [[9,3,14],[-2,4,13],[-12,4,10],[-21,3,7]]){
        c.save();c.translate(x,y);c.rotate(.18)
        path('M-5 5 L-6 '+(-len+5)+' Q-5 '+(-len-2)+' 1 '+(-len)+' Q6 '+(-len+1)+' 5 -2 L5 4 Q2 9 -5 5Z',hide(-3,-len,4,len+5),'#3b2020',2)
        path('M-3 '+(-len+5)+' q2 -4 5 -2',null,'#df9464',1.5)
        c.restore()
      }
    }
  }
}
