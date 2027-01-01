export const prep=48, flight=240, recovery=102, cooldown=1400, range=290
export const cost=rank=>12+Math.round((rank-1)*6/9)
export const damage=rank=>150+Math.round((rank-1)*105/9)
export const clamp=n=>Math.max(0,Math.min(1,n))
export function curve(p,target,side){
  const x=target.x-p.x,y=target.y-p.y,r=Math.hypot(x,y)
  const a=r>1?Math.atan2(y,x):p.facing
  return {x:p.x,y:p.y,dx:Math.cos(a),dy:Math.sin(a),distance:r,side}
}
export function at(path,t){
  const {x,y,dx,dy,side,distance:r}=path
  const u=clamp(t), f=u*(1.45-.45*u)
  // Keep the near side of the swoop within blade reach, then hook past the flank.
  const along=(r+38)*f, across=side*((path.returning?0:60*f)-76*Math.sin(Math.PI*f))
  return {x:x+dx*along-dy*across,y:y+dy*along+dx*across}
}
export function sweep(path,from,to,visit){
  const steps=Math.max(1,Math.ceil((to-from)*(path.distance+340)*.5))
  for(let k=0;k<=steps;k++)if(visit(at(path,from+(to-from)*k/steps))===false)return false
  return true
}
export function decay(g,now){
  while(g.wings && now>=g.decay){g.wings--;g.decay+=3000}
}
export function earn(g,id,now){
  if(g.recent.includes(id))return
  g.recent=[id,...g.recent.slice(0,23)]
  g.wings=Math.min(3,g.wings+1)
  g.decay=now+10000
}
