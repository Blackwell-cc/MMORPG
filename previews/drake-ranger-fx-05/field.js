// Use the server's release beat and the client's existing per-attack playback rate.
export const enabled=!new URLSearchParams(location.search).has('classic')
export {muzzle,flightFX,impactFX}
export function body(c,pose,k,side,ms,casting,moving,weight,now,calm,shadow){
  c.save()
  c.scale(side*k,k)
  c.lineCap=c.lineJoin='round'
  c.imageSmoothingQuality='high'
  if(shadow?.naturalWidth)c.drawImage(shadow,-171,-34,355,69)
  if(!casting){
    const r=Object.assign(pose,{clock:now*1000,lean:weight,gloves:'dragon'})
    cape(c,r)
    A.actor(c,layersFor(31,true,r),'archer',{...A.defaults.archer,wrists:'dragon'},0,0,1,1,false,{pose:r})
  }else{
    const t=ms<=444?ms*440/444:440+(ms-444)*360/356
    const r=drakePose(t,true)
    r.clock=now*1000;r.lean=0
    if(moving){
      const dx=pose.root.x-r.root.x,dy=pose.root.y-r.root.y
      for(const j of [r.root,r.chest,r.neck,r.head,...Object.values(r.right),...Object.values(r.left),r.arrow]){
        if(j){j.x+=dx;j.y+=dy}
      }
      r.near=pose.near;r.far=pose.far
    }
    // Finish the draw at the same anchor and elevation used for live projectiles.
    const w=ramp(t,402,440)*(1-ramp(t,440,520))
    if(w>0){
      const h=r.left.hand
      h.x=lerp(h.x,pose.left.hand.x+3,w)
      h.y=lerp(h.y,pose.left.hand.y,w)
      h.a=lerp(h.a,pose.left.hand.a,w)
      r.left.elbow.a=angle(r.left.elbow,h)
      attach(r,loadDepth(t),true)
      if(t<free)r.arrow={...r.serving,a:r.serving.a+.35*w*(pose.elevation||0)}
    }
    if(t>=free)r.arrow=null
    shoot(c,t,true,31,r)
    if(t>=194&&t<free)chargeFX(c,r,t,calm)
  }
  c.restore()
}
