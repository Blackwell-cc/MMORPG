// All lengths in local rig units. The staff gem, projectile, grip and sleeve share one joint.
export const rad=Math.PI/180
export const at=(h,x,y)=>({x:h.x+x*Math.cos(h.a*rad)-y*Math.sin(h.a*rad),y:h.y+x*Math.sin(h.a*rad)+y*Math.cos(h.a*rad)})
export function focus(r){
  const h=r.right.hand,p=r.projection??1
  return at(h,4.6,-168*p)
}
export function makeBow(img, fitted=false){
  const width=fitted?160:108
  // Clip out the printed string. Bend only the limbs, keeping the wrapped grip rigid.
  const limb=document.createElement('canvas')
  limb.width=width*3;limb.height=984
  const ctx=limb.getContext('2d')
  ctx.scale(3,3)
  ctx.drawImage(img.bow,0,0,width,328)
  if(!fitted){
    ctx.clearRect(0,49,29.5,230)
    ctx.clearRect(0,64,34,200)
  }
  const mesh=new Map()
  function flexed(v){
    const key=Math.round(v*48)
    if(mesh.has(key))return mesh.get(key)
    const k=key/48,tex=document.createElement('canvas')
    tex.width=limb.width+108;tex.height=984
    const g=tex.getContext('2d')
    for(let i=0;i<984;i++){
      const y=i/3-164,u=Math.max(0,(Math.abs(y)-20)/144)
      const x=108-100*k*u*u
      g.drawImage(limb,0,i,limb.width,1,x,i,limb.width,1)
    }
    if(mesh.size>=8)mesh.delete(mesh.keys().next().value)
    mesh.set(key,tex)
    return tex
  }
  return function bow(c,r){
      const depth=Math.max(35,-(r.string?.x??-35))
      const flex=Math.min(1,(depth-35)/113)
      const tipX=(img.nockX??-34.7)-33.33*flex*(96/144)**2
      const vy=(img.stormLength??1)*(1-.12*flex)
      const age=r.shot-444
      const vibrate=age>=0?6*Math.sin(age*.119)*Math.exp(-age/26):0
      c.beginPath()
      c.moveTo(tipX,-116*vy);c.lineTo(-Math.max(depth,-(img.nockX??-35))+vibrate,-24);c.lineTo(tipX,116*vy)
      c.strokeStyle='#351c1a';c.lineWidth=2.35;c.stroke()
      c.strokeStyle='#bf8961';c.lineWidth=.8;c.stroke()
      c.drawImage(flexed(flex),-96,-164*vy,width+36,328*vy)
    }
}
// Wrist faces left in local space. Keep the same cuff on the staff and book
// arms even though the book-side forearm is painted after the cover.
export function towerCuff(c,dye){
  c.save()
  const gold=c.createLinearGradient(0,-17,0,17)
  ;['#945126','#f8b949','#fff2ae','#d78a37','#764125'].forEach((v,i)=>gold.addColorStop(i/4,v))
  const edge=new Path2D('M16 -15 Q24 -15 32 -17 L38 0 L32 17 Q24 16 16 15 Q21 0 16 -15Z')
  c.fillStyle=gold;c.fill(edge);c.lineWidth=2.2;c.strokeStyle='#341e17';c.stroke(edge)
  c.fillStyle=dye?.[1]||'#6b3427';c.fill(new Path2D('M19 -13 L28 -14 L34 0 L28 14 L19 13 Q24 0 19 -13Z'))
  c.fillStyle=gold;c.fill(new Path2D('M24 0 L27 -6 L31 0 L27 6Z'))
  c.restore()
}
export function makeBook(img, drawCover){
  return function book(c,{elbow:e,hand:h,cover:b},wrap=true,fabric,skin,bracer,dye){
      const path=(s,fill,edge='#351e21',width=2.8)=>{
        const p=new Path2D(s)
        if(fill){c.fillStyle=fill;c.fill(p)}
        if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
      }
      const gradient=(x,y,u,v,colors)=>{
        const g=c.createLinearGradient(x,y,u,v)
        colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
        return g
      }
      c.save()
      c.translate(b.x,b.y);c.rotate(b.a*rad);c.transform(.97,0,-.14,.85,0,0)
      if(drawCover)drawCover(c)
      else {
        path('M-29 -36 H25 Q31 -36 31 -30 V32 Q31 37 26 37 H-28Z','#341a1870',null)
        path('M-28 -36 Q-26 -39 -20 -39 H21 V34 H-27Z','#673823')
        path('M-24 -33 H-13 V28 H-25Z','#ffe6b2','#5d3224',1.8)
        path('M-21 -30 V23',null,'#cc8e53',1.3)
        c.beginPath();c.roundRect(-19,-37,49,70,4)
        c.fillStyle='#76252e';c.fill()
        c.save();c.clip()
        const {book}=img
        c.drawImage(book,book.width*.305,book.height*.106,book.width*.505,book.height*.682,-19,-37,49,70)
        c.restore()
        c.strokeStyle='#381b20';c.lineWidth=2.8;c.stroke()
      }
      c.restore()
      // Forearm passes in front of the lower cover. Point from the wrist to the outside elbow.
      c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x))
      path('M7 -14 Q28 -12 39 -15 Q56 -17 60 -7 Q69 17 43 17 L8 16Z',
        gradient(0,-16,0,17,fabric||(skin?[skin[0],skin[2],skin[1],skin[0]]:['#cb8057','#ffdbb5','#f9b788','#bd6744'])))
      if(bracer){
        c.save(); c.rotate(Math.PI*.36)
        c.drawImage(bracer,112,225,88,80,-15,-47,54,50);c.restore()
      }else if(fabric) towerCuff(c,dye)
      if(wrap){
      path('M11 -14 Q24 -11 41 -16 Q49 -5 42 17 L11 16Z',
        gradient(0,-14,0,16,['#b67853','#ffe1bb','#ffd3aa','#b87653']),'#784234',1.6)
      path('M30 -13 Q36 -4 31 16 M21 -13 Q27 -3 22 16',null,'#995744',1.7)
      path('M27 -9 Q30 -5 29 -2 M38 -10 Q40 -6 39 -3',null,'#fff2d7',2.3)
      }
      c.restore()
      // A closed glove silhouette and two short creases keep the grip readable at 100%.
      c.save();c.translate(h.x,h.y);c.rotate(h.a*rad)
      path('M12 -12 Q17 -16 21 -13 Q28 0 21 15 L12 14Z',dye?.[1]||'#713725',dye?.[0]||'#422522',2.2)
      path('M19 9 Q16 17 5 17 L-9 16 Q-21 15 -20 6 Q-23 1 -20 -5 Q-21 -11 -17 -13 C-18 -23 -4 -21 6 -17 Q23 -13 19 9Z',
        gradient(-6,-19,4,17,dye?[dye[2],dye[3],dye[1],dye[0]]:['#ad6542','#8a472f','#6c3425','#462222']))
      path('M-17 -13 Q-13 -10 -1 -11 M-19 -4 Q-15 -1 -9 -1 M-19 5 Q-16 8 -11 8',null,dye?.[0]||'#4a251e',2.2)
      path('M-14 -16 Q-5 -21 6 -14 Q-5 -16 -14 -16',dye?'#fffbef59':'#d78f61',null)
      c.restore()
    }
}

export function hug(r){
  const {chest,left}=r,s=left.shoulder
  // Roll the book-side shoulder forward to keep the pauldron clear of the spine.
  const offset=at(chest,9,0)
  s.x+=offset.x-chest.x;s.y+=offset.y-chest.y
  const h=left.hand={...at(chest,17,-38),a:chest.a}
  const dx=h.x-s.x,dy=h.y-s.y,d=Math.hypot(dx,dy)
  const bend=Math.atan2(dy,dx)-Math.acos(Math.min(1,(50*50+d*d-47*47)/(100*d)))
  s.a=bend*180/Math.PI
  const e=left.elbow={x:s.x+50*Math.cos(bend),y:s.y+50*Math.sin(bend)}
  e.a=Math.atan2(h.y-e.y,h.x-e.x)*180/Math.PI
  left.cover={...at(chest,27,-59),a:chest.a+3}
}

const bowCache=new WeakMap()
export function equipment(img){
  let bow
  if(img.bow){
    bow=bowCache.get(img.bow)
    if(!bow){bow=makeBow(img);bowCache.set(img.bow,bow)}
  }
  return {
    bow,
    staff:img.staff ? c=>{c.rotate(.027);c.drawImage(img.staff,-66,-221,132,402)} : undefined,
    book:img.book ? makeBook(img) : undefined,
  }
}
