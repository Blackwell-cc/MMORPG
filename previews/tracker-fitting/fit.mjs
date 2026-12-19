// G7.71: a still at frame zero. No changes to the game renderer or its kit.
export async function render(){
 const world='/packages/client/src/art/world/',art='/packages/client/public/art/'
 const {evaluate}=await import(world+'codex/warrior-v99g/warrior-rig-v99b/motion.mjs')
 const {draw,sets}=await import(world+'codex/mage/mage.mjs')
 const {cutOutfit,oak}=await import(world+'outfit03.mjs')
 const assets={
   face:art+'v62/warrior/idle.png',parts:art+'v99g/rig.png',
   body:art+'outfit03/travelBody.png',legs:art+'outfit03/travelLegs.png',
   atlas:art+'outfit03/travelAtlas.png',band:art+'outfit03/oakBand.png',
   blade:art+'v93-extra/tracker-sword.png',guard:art+'v93-extra/tracker-shield.png',
   round:art+'v93-extra/traveler-shield.png',
 }
 const img={}
 await Promise.all(Object.entries(assets).map(async([k,src])=>{
   const image=new Image();image.src=src;await image.decode();img[k]=image
 }))
 const {lower,pelvis,arm,chest}=cutOutfit(img)
 const rad=Math.PI/180,scale=2
 const output={}
 for(const mode of ['original','sword','shield','both']){
   const blade=mode==='sword'||mode==='both',guard=mode==='shield'||mode==='both'
   const rig=evaluate('idle',0),kit=sets().warrior
   if(blade){
     kit['right-hand']='none'
     rig.right.hand.a=27
   }
   kit['left-hand']='none'
   img.outfit03={
     head:c=>oak(c,img.band),
     legs(c,r){lower(c,r.far,1,true);lower(c,r.near,0,true);pelvis(c,r,true,true)},
     chest,
     arm(c,r,s){
       arm(c,r[s],s==='left'?1:0,true)
       if(s==='right'&&blade){
         const h=r.right.hand
         c.save()
         c.translate(h.x,h.y)
         // The line from the pommel through the grip goes up-right in the source.
         c.rotate(h.a*rad)
         // Extend only the hidden portion of the grip to clear both edges of the glove.
         // Both cut lines are fully inside the fist. The original guard and blade stay rigid.
         for(const [start,end,dx] of [[-85,0,-11],[0,250,8]]){
           c.save()
           c.beginPath();c.rect(start,-60,end-start,120);c.clip()
           c.translate(dx,0)
           c.rotate(Math.atan2(195,176))
           c.scale(.815,.815)
           c.drawImage(img.blade,-70,-192)
           c.restore()
         }
         c.restore()
       }
     },
     shield(c,r){
       const h=r.left.hand
       c.save()
       c.translate(h.x,h.y)
       c.rotate(h.a*rad)
       c.translate(guard?30:26,0)
       c.scale(guard?.805:.76,1)
       const stamp=x=>guard?c.drawImage(img.guard,x-100,-100,200,200):
         c.drawImage(img.round,32,30,194,194,x-75,-75,150,150)
       c.filter='brightness(.49)'
       for(let i=-9;i<0;i+=2)stamp(i)
       c.filter='none';stamp(0)
       c.restore()
     }
   }
   const cv=document.createElement('canvas')
   cv.width=400*scale;cv.height=480*scale
   const c=cv.getContext('2d',{willReadFrequently:true})
   c.scale(scale,scale)
   draw(c,img,'warrior',kit,rig,175,462,1,1)
   output[mode]=cv.toDataURL().split(',')[1]
 }
 return output
}
