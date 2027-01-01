export const prep=48, flight=240, recovery=102, cooldown=1400, range=290
export const clamp=n=>Math.max(0,Math.min(1,n))
export function at(path,t){
  const {x,y,dx,dy,side,distance:r}=path
  const u=clamp(t), f=u*(1.45-.45*u)
  // Keep the near side of the swoop within blade reach, then hook past the flank.
  const along=(r+38)*f, across=side*((path.returning?0:60*f)-76*Math.sin(Math.PI*f))
  return {x:x+dx*along-dy*across,y:y+dy*along+dx*across}
}
export const THROW=420,CHANT=720,PULSE=2000
export const timings={0:[415,620],1:[360,610],2:[395,645],3:[480,710],7:[650,970]}
export const biteAt=timings[0][0], life=6000
