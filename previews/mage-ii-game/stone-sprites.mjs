import url from './thunderstone-atlas.png?url'

// ImageGen atlas. Bounds inside each transparent quadrant, anchor at bottom centre.
const atlas=new Image()
atlas.src=url
await atlas.decode()
const bounds={
 pillar:[92,30,449,567],rubble:[638,224,603,324],
 cloud:[2,761,625,331],boulder:[679,682,507,490]
}
export function sprite(c,name,x,y,width,height,mirror=false,angle=0){
 c.save();c.translate(x,y);c.rotate(angle)
 if(mirror)c.scale(-1,1)
 c.drawImage(atlas,...bounds[name],-width/2,-height,width,height)
 c.restore()
}

// The existing root renderer supplies remaining time, depth, body size and life checks.
export function stoneHold(c,left,calm,front){
 const u=calm?1:Math.max(0,Math.min(1,(1.5-left)/.14,left/.15))
 c.globalAlpha*=Math.min(1,left*10)
 if(!front){
  c.fillStyle='#21182c77';c.beginPath();c.ellipse(0,1,43,12,0,0,2*Math.PI);c.fill()
  for(const d of [-1,1]){
   const h=(d<0?58:50)*u
   sprite(c,'pillar',d*(30+8*(1-u)),0,31,h,d>0,d*.09)
  }
 }else{
  sprite(c,'rubble',-17,9,52,23*u)
  sprite(c,'rubble',20,8,48,27*u,true)
  sprite(c,'boulder',1,11,21,17*u)
 }
}
