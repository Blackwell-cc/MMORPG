// All layers follow the same launch time and fixed world point as the four server hits.
export function cataclysmSeal(c,t,calm,release){
  flareSeal(c,t,calm,release)
  fx(c,t/(release+.32),()=>{
    const charge=Math.min(1,t/release)
    c.globalAlpha*=Math.min(1,t*5,(release+.32-t)*3)*(calm?.5:1)
    c.scale(1,.46)
    c.rotate(calm?0:-charge*1.2)
    for(let i=0;i<6;i++){
      c.rotate(tau/6)
      const r=122+charge*21
      circleF(c,r,.05,.94,'#b02a14',9)
      circleF(c,r,.05,.94,gold,3)
      plate(c,[r-13,0,r+14,-16,r+37,0,r+14,16],'#8b1513',gold,3)
      diamond(c,r+13,0,13,6,0,pearl)
    }
  })
}
function lastImpact(shot,now,area){
  return (now-shot.start)*1000-shot.flightMs-area.intervalMs*3
}
export function cataclysmGround(c,shot,now,calm,area){
  const last=lastImpact(shot,now,area)
  if(last>=1060)return false
  if(now<shot.start)return true
  const heat=Math.min(1,(now-shot.start)*3,1-last/1060)
  const beat=Math.max(0,last/area.intervalMs+3)
  c.save()
  c.translate(shot.x,shot.y)
  c.globalAlpha*=heat*(calm?.46:.88)
  c.lineJoin=c.lineCap='round'
  const r=area.radius
  bloom(c,0,0,r*1.16,r,'#de2510',.72)
  for(let i=0;i<12;i++){
    const a=i*2.4
    const reach=r*(.44+.35*Math.sin(i*1.73)**2)
    bloom(c,reach*Math.cos(a),reach*Math.sin(a),126,85,'#f6440d',.5)
    c.save()
    c.rotate(a)
    const length=reach*Math.min(1.28,.22+beat*.3)
    const seam=[0,0,length*.45,-19,length*.62,3,length*.7,-11,length,4]
    line(c,seam,'#77201a',10)
    line(c,seam,'#ff6c0a',5)
    line(c,seam,pearl,1.7)
    line(c,[length*.62,3,length*.77,19,length*.84,26],gold,2)
    c.restore()
  }
  c.restore()
  return true
}
function meteorArrow(c,phase,tilt,calm){
  if(phase<0){
    const fall=1+phase/355
    c.rotate(tilt)
    c.translate(0,(fall*fall-1)*(calm?155:415))
    c.globalAlpha*=Math.min(1,fall*5)
    bloom(c,0,-37,28,108,'#ff4000',.95)
    plate(c,[-6,-22,-11,-72,-3,-58,0,-150,5,-79,8,-94,6,-17],'#ff5816')
    line(c,[0,-101,0,-15],pearl,4)
    plate(c,[0,0,-12,-34,0,-25,12,-34],'#ff8c1b',pearl,2)
    return
  }
  const u=phase/365
  c.globalAlpha*=1-u
  bloom(c,0,0,56+42*u,23+13*u,'#ff5108')
  const h=48+42*u
  plate(c,[-19,0,-30,-h*.69,-12,-h*.38,0,-h,8,-h*.3,22,-h*.68,17,0],'#ff540d',gold,2)
  diamond(c,0,-h*.28,10,h*.36,0,pearl)
}
export function cataclysmArrows(c,shot,now,calm,area){
  const elapsed=(now-shot.start)*1000
  if(elapsed<0)return
  if(!calm&&elapsed<285){
    const t=elapsed/285,dx=shot.x-shot.bow.x
    c.save()
    c.translate(shot.bow.x+dx*t*.7,shot.bow.y-420*t*t-77*t)
    c.rotate(Math.atan2(-840*t-77,dx*.7))
    fireLance(c,0,elapsed,false)
    c.restore()
  }
  for(let wave=0;wave<3;wave++){
    const phase=elapsed-shot.flightMs-wave*area.intervalMs
    if(phase< -355 || phase>=365)continue
    const count=calm?6:12+wave*3
    for(let i=0;i<count;i++){
      const a=i*2.4+wave*1.6
      const dist=area.radius*.94*Math.sqrt(i/count)
      c.save()
      c.translate(shot.x+Math.cos(a)*dist,shot.y+Math.sin(a)*dist)
      meteorArrow(c,phase,[.42,-.42,.05][wave],calm)
      c.restore()
    }
  }
}
// Side profile. The head pivots along the falling neck, with a separate hinged jaw.
function infernoHead(c,mouth){
  const outline='#5b101a'
  function armor(path,fill,edge=outline,width=3){
    const p=new Path2D(path)
    c.fillStyle=fill
    c.fill(p)
    c.strokeStyle=edge
    c.lineWidth=width
    c.stroke(p)
  }
  bloom(c,-44,-8,183,143,'#ff3208',.93)
  armor('M-52 -34 Q-133 -100 -210 -83 L-153 -50 L-222 -61 Q-187 -23 -134 -16 L-188 6 L-130 14 L-174 64 Q-108 62 -46 24Z','#e3290e','#ff9c13',5)
  armor('M-52 -26 L-167 -71 L-119 -33 L-165 -41 L-111 -4 L-149 6 L-101 15 L-126 45 L-55 21Z','#ffb311',pearl,2)
  armor('M-26 -33 L-81 -110 L-74 -82 L-143 -120 Q-102 -52 -62 -31Z',gold)
  armor('M-50 -30 L-90 -55 L-56 -52 L-79 -84 L-22 -48 L-6 -73 L8 -31Z','#d73816',gold)
  c.save()
  c.translate(-54,7)
  c.rotate(mouth*.38)
  armor('M-34 6 Q-5 13 37 10 L93 15 L71 38 L19 39 L-25 26Z','#a72017')
  armor('M-4 24 L38 31 L78 26 L64 40 L4 37 L-28 21Z','#f8731b',gold)
  plate(c,[10,13,16,-3,24,13,48,16,54,-1,61,17,72,20,82,4,84,22],pearl,outline,2)
  c.restore()
  armor('M-111 -30 L-67 -24 L-40 -49 L-9 -35 L10 -18 L38 -21 L58 -8 L48 8 L16 6 L-11 0 L-42 10 L-61 25 L-94 17 L-76 0Z','#d7360e',outline,4)
  armor('M-74 -17 L-43 -27 L-12 -7 L-42 -1 L-62 -8Z','#42101b')
  plate(c,[-55,-19,-24,-8,-43,-7],pearl,'#ffc025',2)
  armor('M-99 -52 L-55 -38 L-30 -39 L-5 -15 L-49 -26 L-64 -20Z','#ff9d1e',gold)
  armor('M-63 -26 Q-132 -81 -201 -80 L-153 -58 L-164 -44 L-99 -28 L-77 -15Z',gold,outline)
  line(c,[-186,-75,-132,-49,-87,-30],pearl,4)
  armor('M-83 -6 L-49 3 L-71 17 L-110 25 L-85 7 L-116 3Z','#ff8114',gold)
  armor('M0 -18 L25 -27 L51 -26 L60 -12 L42 -14 L26 -8Z',gold)
  plate(c,[29,-16,43,-19,37,-11],outline)
  plate(c,[-19,1,-9,18,1,2,12,5,19,16,23,6,35,7,43,30,50,6],pearl,outline,2)
  bloom(c,-39,-11,31,17,'#ffbb13')
  bloom(c,50,13,35,28,'#ff7213')
}
function plunge(c,u,calm){
  const drop=calm?u:u*u
  // Enter from the far flank, clear of the target portrait and archer's nameplate.
  const x=-249*(1-drop)
  const y=-246+214*drop-22*Math.sin(Math.PI*u)
  c.translate(x,y)
  c.rotate(.2+.72*drop)
  c.scale(1.08,1.08)
  for(let i=13;i>=0;i--){
    const s=i/13
    const bend=Math.sin(s*5-u*4)*s*101
    c.save()
    c.translate(-74-23*i,bend)
    c.rotate(-s*.66)
    c.scale(1-s*.61,1-s*.71)
    plate(c,[-25,-35,-8,-62,14,-38,35,1,0,41,-27,36,-7,4],'#9d181b','#ff8e13',3)
    plate(c,[-42,-35,-70,-80,3,-38,17,-18,-6,-12],'#ff6510',gold,2)
    plate(c,[-33,-16,-1,-22,25,2,-3,18,-31,11,-17,-2],'#ef4917','#ffda68',2)
    c.restore()
  }
  for(const side of [-1,1]){
    c.save()
    c.scale(.96,side*(.45+.3*Math.sin(u*3)))
    c.translate(-153,0)
    c.rotate(-1.86)
    emberWing(c,1,1)
    c.restore()
  }
  infernoHead(c,.32+.68*u)
}
function volcanicBurst(c,t,calm,r){
  fx(c,t,()=>{
    const k=1-(1-t)**5
    c.globalAlpha*=1-t*t
    bloom(c,0,-28,r*1.16,213,'#ff4108',.91)
    if(!calm){
      for(const side of [-1,1]){
        c.save()
        c.scale(1.55,1.4)
        emberWing(c,k,side)
        c.restore()
      }
    }
    const count=calm?9:23
    for(let i=0;i<count;i++){
      const a=i*2.4
      const reach=r*k*(.45+.54*((i*.618)%1))
      const x=Math.cos(a)*reach,y=Math.sin(a)*reach*.66
      const height=(calm?55:94+64*Math.cos(a*3))*Math.sin(Math.PI*Math.sqrt(t))
      const lean=x*.29
      c.save()
      c.translate(x,y)
      c.transform(1,0,-lean/150,1,0,0)
      const glow=c.createLinearGradient(0,0,0,-height)
      glow.addColorStop(0,'#eb280400')
      glow.addColorStop(.45,'#f33409ed')
      glow.addColorStop(1,'#ffcb14')
      cutFX(c,glow,p=>{
        p.moveTo(-24,0)
        p.quadraticCurveTo(-34,-height*.37,-13,-height*.59)
        p.lineTo(-9,-height*.38)
        p.quadraticCurveTo(9,-height*.69,-7,-height)
        p.bezierCurveTo(26,-height*.76,5,-height*.53,20,-height*.41)
        p.lineTo(25,-height*.62)
        p.quadraticCurveTo(39,-height*.29,22,0)
      })
      cutFX(c,'#ffe988',p=>{
        p.moveTo(-9,0)
        p.quadraticCurveTo(-14,-height*.24,3,-height*.56)
        p.quadraticCurveTo(1,-height*.35,14,-height*.18)
        p.lineTo(5,0)
      })
      c.restore()
      if(!calm){
        const lift=Math.sin(t*Math.PI)*(85+98*Math.sin(i*4)**2)
        diamond(c,x*1.24,y-lift,6,13,i+t*4,'#98271e')
        diamond(c,x*1.24+6,y-lift,3,11,i+t*4,gold)
      }
    }
    bloom(c,0,-49,127,145,'#ffa119',.85)
    diamond(c,0,-54,13*(1-k),224*(1-t),0,pearl)
  })
}
export function cataclysmDragon(c,shot,now,calm,area){
  const ms=lastImpact(shot,now,area)
  if(ms< -1050||ms>=120)return
  const u=Math.min(1,1+ms/1050)
  c.save()
  c.translate(shot.x,shot.y)
  c.lineJoin=c.lineCap='round'
  c.globalAlpha*=(calm?.63:1)*Math.min(1,u*5,1-ms/120)
  if(shot.x>shot.bow.x)c.scale(-1,1)
  plunge(c,u,calm)
  c.restore()
}
export function cataclysmImpact(c,shot,now,calm,area){
  const ms=lastImpact(shot,now,area)
  if(ms<0||ms>=950)return
  c.save()
  c.translate(shot.x,shot.y)
  c.globalAlpha*=calm?.66:1
  volcanicBurst(c,ms/950,calm,area.radius)
  c.restore()
}
