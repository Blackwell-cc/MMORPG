function motionAt(ms,cycles,mode){
 const running=mode==='run', walking=mode==='walk', t=TAU*cycles
 const r=walking?locomotion('walk',cycles*profiles.walk.stride*scale):pose(ms,cycles*stride,running?1:0,running?1:0,'assassin')
 if(walking){
   const a=Math.cos(t-.14),b=Math.cos(t-.51)
   r.right=armPose(r.right.shoulder,109+16*a,91+17*b,4*b)
   r.left=armPose(r.left.shoulder,77-14*a,61-14*b,-4*b)
   r.grip=.53
   r.cape=-5+3*Math.sin(t-.9)
   r.fold=4*Math.sin(t-1.15)
   r.blink=0
 }
 r.breeze=running?Math.sin(t-.85)*5-9:walking?3*Math.sin(t-1.1)-3:Math.sin(ms/630)
 r.moving=running||walking
 return r
}
