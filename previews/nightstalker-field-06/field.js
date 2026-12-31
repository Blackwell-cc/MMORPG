// The server owns the lock, firing beat, moving projectile and actual hit victim.
const params=new URLSearchParams(location.search)
export const enabled=!params.has('classic')
const swap=params.get('outfit')==='archer'
const brushes=new WeakMap()
function fx(c){
  if(!brushes.has(c))brushes.set(c,painter(c))
  return brushes.get(c)
}
function aimWeapon(r,angle,t){
  const h=r.right.hand
  const tilt=Math.max(-37,Math.min(37,angle))*ramp(t,40,125)*(1-ramp(t,free,315))
  // Rotate the rail about the trigger. The other hand follows the sliding grip.
  const dx=r.left.hand.x-h.x,dy=r.left.hand.y-h.y
  h.a+=tilt
  solve(r.left,{...point({...h,a:tilt},dx,dy),a:h.a})
}
export function body(c,pose,images,k,side,ms,casting,moving,weight,now,calm,walked){
  c.save()
  c.scale(side*k,k)
  c.lineCap=c.lineJoin='round'
  c.imageSmoothingQuality='high'
  if(images.shadow?.naturalWidth)c.drawImage(images.shadow,-171,-34,355,69)
  // Archer poseAt maps the server beat to 444/800. Match it to step 04's 196/560.
  const t=ms<=444?ms*free/444:free+(ms-444)*(duration-free)/356
  const r=casting?poseFor(t,swap):pose
  if(casting){
    if(moving){
      const dx=pose.root.x-r.root.x,dy=pose.root.y-r.root.y
      for(const j of new Set([r.root,r.chest,r.neck,r.head,...Object.values(r.right),...Object.values(r.left)])){
        j.x+=dx;j.y+=dy
      }
      r.near=pose.near;r.far=pose.far
    }
    aimWeapon(r,pose.elevation||0,t)
  }else{
    carry(r,walked,'jog',weight,now*1000)
    r.stroke=0;r.t=0
  }
  state.gait=moving?'jog':'idle'
  const kit={...A.defaults.archer,wrists:swap?'bark':'dusk','left-hand':'bow'}
  Object.assign(r,{clock:now*1000,lean:weight,gloves:kit.wrists})
  if(!swap){cape(c,r);tails(c,r)}
  // The unhooded head samples the client's loaded Archer face texture.
  if(swap)art.archer=images.archer
  const layers=layersFor(swap?16:31,true,r)
  A.actor(c,{...images,...layers,tailor:images.tailor},'archer',kit,0,0,1,1,false,{pose:r,drawHand:shotGrips})
  if(casting&&t<free&&!calm){
    fx(c).lightShot({age:t,charge:ramp(t,73,fire)*(1-ramp(t,fire,free)),right:r.right})
  }
  c.restore()
}
export function muzzle(c,dt,calm){
  if(dt<0||dt>=106)return
  c.save()
  // Live Archer launch origin is the serving. Shift to the crossbow muzzle.
  c.translate(48-shaft,0)
  if(calm)c.globalAlpha*=.42
  fx(c).lightShot({age:free+dt,flash:1-ramp(dt,0,106)})
  c.restore()
}
export function flight(c,distance,calm){
  // The client translates to the leading point of the server projectile.
  const length=shaft+distance
  const r={flight:{x:distance},age:free+Math.min(distance/5,95)}
  c.save();c.translate(-length,0)
  if(!calm)fx(c).lightShot(r)
  c.translate(distance,0);bolt(c);c.translate(-distance,0)
  fx(c).lightTip(r)
  c.restore()
}
export function impact(c,dt,calm){
  if(dt<0||dt>=248)return
  if(calm){c.scale(.65,.65);c.globalAlpha*=.72;dt*=2.2}
  fx(c).lightTip({flight:{x:-shaft},age:292+dt,hit:true})
}
