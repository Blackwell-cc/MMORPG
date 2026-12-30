// Drake Ranger: a burning fang leaves molten fissures, then the wings unfurl.
// The renderer receives only confirmed impact coordinates, never a target lock.
function gatherFire(c,r,u,calm){
  if(!r.arrow||u>=1)return
  joint(c,r.arrow,()=>{
    c.save()
    c.translate(205,0)
    c.globalAlpha*=ramp(u,.34,.8)*(calm?.55:1)
    bloom(c,0,0,224,129,'#ff3607')
    for(let i=0;i< (calm?4:16);i++){
      const k=(i*.618+u*2)%1,a=i*2.4+u,r=34+155*(1-k)**2
      diamond(c,r*Math.cos(a),r*Math.sin(a),20*k,6,a,gold)
    }
    diamond(c,0,0,118,26,0,'#ff8b13')
    diamond(c,6,0,84,13,0,pearl)
    c.restore()
  })
}
export function flareSeal(c,t,calm,release){
  fx(c,t/(release+.27),()=>{
    const u=Math.min(1,t/release),r=132-39*u
    c.scale(1,.46)
    c.globalAlpha*=Math.min(1,4*u,1-(t-release)/.27)*(calm?.44:.95)
    bloom(c,0,0,176,176,'#fe3606',.8)
    c.rotate(calm?0:u*.8)
    circleF(c,r,0,tau,'#f84b0f',9)
    circleF(c,r,0,tau,pearl,2)
    for(let i=0;i<8;i++){
      c.rotate(tau/8)
      circleF(c,r-14,.08,.71,gold,3)
      plate(c,[r+22,0,r-9,-12,r-3,0,r-9,12],'#be2318',gold,3)
      diamond(c,r+5,0,8,4,0,pearl)
      line(c,[r-23,4,r-57,0,r-23,-4],gold,2)
    }
  })
}
export function fireLance(c,d,age,calm){
  c.lineJoin='round'
  bloom(c,-29,0,116,56,'#f93a09')
  for(const s of [-1,1]){
    c.save();c.scale(1,s)
    const n=calm?6:8+5*Math.sin(age*.034+s)
    plate(c,[23,0,-29,21,-18,12,-86,18+n,-61,8,-132,n,-74,0],'#ea300be0','#ff9b15',2)
    plate(c,[10,0,-36,10,-29,5,-103,n*.6,-52,0],gold)
    c.restore()
  }
  diamond(c,-22,0,66,7,0,pearl)
  plate(c,[43,0,-4,-15,7,0,-4,15],pearl,gold,3)
}
function emberWing(c,k,side){
  c.save()
  c.scale(side*(.42+.58*k),.52+.48*k)
  c.translate(0,-26*k)
  // Sweep the leading edge first, followed by three pointed membranes.
  cutFX(c,'#fa370ac9',p=>{
    p.moveTo(0,8);p.bezierCurveTo(50,-104,83,-53,161,-140)
    p.quadraticCurveTo(152,-105,119,-77)
    p.lineTo(143,-86);p.quadraticCurveTo(119,-46,84,-40)
    p.lineTo(111,-44);p.quadraticCurveTo(86,-19,50,-19)
    p.lineTo(71,-16);p.quadraticCurveTo(27,2,0,8)
  },'#ff981e',4)
  cutFX(c,'#ffbe25',p=>{
    p.moveTo(0,5);p.quadraticCurveTo(42,-64,102,-78)
    p.lineTo(137,-107);p.lineTo(96,-65);p.lineTo(116,-68)
    p.lineTo(60,-38);p.lineTo(82,-41);p.lineTo(32,-13)
  })
  line(c,[7,-6,42,-47,96,-73,65,-51,58,-36,54,-42,25,-18],pearl,3)
  c.restore()
}
function firePulse(c,u,second,calm){
  fx(c,u,()=>{
    const k=1-(1-u)**4
    c.globalAlpha*=(1-u*u)*(calm?.57:.98)
    bloom(c,0,-24,142+34*k,99,'#ff420a',.95)
    if(second&&!calm)for(const side of [-1,1])emberWing(c,k,side)
    for(let i=0;i<(calm?5:13);i++){
      const a=i*2.4,x=Math.sin(a)*104*k,y=Math.cos(a)*47*k
      const h=(second?130:84)*(1-Math.abs(x)/176)*(.8+.19*Math.cos(a*3))*Math.sin(Math.PI*(u**.65))
      const dx=x*.25+10*Math.sin(a+u*6)
      plate(c,[x-19,y,x+dx*.23-7,y-h*.58,x+dx,y-h,x+dx*.37+14,y-h*.44,x+17,y],'#fd540ac7')
      diamond(c,x+dx*.29,y-h*.31,9,4+h*.36,dx/105,gold)
      diamond(c,x,y-h*.16,5,3+h*.21,dx/90,pearl)
    }
    if(!calm)for(let i=0;i<34;i++){
      const a=i*2.4,r=k*(56+i*19%124)
      diamond(c,r*Math.cos(a),r*Math.sin(a)*.58-96*k+48*u*u,3*(1-u),8*(1-u),a,i%2?pearl:gold)
    }
  })
}
export function drawFlare(c,events,calm){
  const now=performance.now()
  for(const [id,f] of events){
    const ms=now-f.start,after=ms-f.delay
    if(after>=690){events.delete(id);continue}
    c.save()
    c.translate(f.x,f.y-12)
    c.scale(f.radius/164,f.radius/164)
    c.save()
    c.scale(1,.54)
    c.globalAlpha*=Math.min(1,1-after/690)*(calm?.52:.87)
    bloom(c,0,0,190,190,'#d92905',.77)
    const t=Math.min(1,ms/f.delay)
    for(let i=0;i<10;i++){
      c.rotate(tau/10)
      const l=(129+26*Math.sin(i*52))*(.42+.58*t)
      const vein=[0,0,l*.42,9,l*.61,-11,l*.77,-5,l,1]
      line(c,vein,'#ae210d',6)
      line(c,vein,gold,2.6)
      diamond(c,l,0,9,4,.8,pearl)
    }
    c.restore()
    firePulse(c,ms/f.delay,false,calm)
    firePulse(c,after/690,true,calm)
    c.restore()
  }
}
