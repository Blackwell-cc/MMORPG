// Bone ivory / blue enamel / amber. All drawing is in local weapon coordinates.
// No timers, damage, sound or second hit. The caller owns the event clock.
function fx(c,p,paint){
  if(p<0||p>=1)return
  c.save()
  c.lineCap=c.lineJoin='round'
  paint()
  c.restore()
}
function bloom(c,x,y,w,h,color,alpha=1){
  c.save()
  c.translate(x,y);c.scale(w,h)
  c.globalAlpha*=alpha
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'#ffffff');g.addColorStop(.21,color+'e8')
  g.addColorStop(.52,color+'80');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}
function cutFX(c,color,fn,edge,w=1){
  c.beginPath();fn(c);c.closePath()
  c.fillStyle=color;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function diamond(c,x,y,w,h,a,col){
  c.save();c.translate(x,y);c.rotate(a)
  cutFX(c,col,q=>{q.moveTo(w,0);q.lineTo(-w*.12,-h);q.lineTo(-w,0);q.lineTo(-w*.12,h)})
  c.restore()
}
function arcFX(c,x,y,rx,ry,angle,a,b,width,color){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,a,b)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function chargeFX(c,r,t,calm){
  const p=ramp(t,194,382)
  c.save();c.globalAlpha*=p*(calm?.55:1)
  const h=r.left.hand
  for(const j of [r.nock,r.tail]){
    bloom(c,j.x,j.y,26,26,'#369bff')
    diamond(c,j.x,j.y,5,12,t*.003,'#fff3ae')
    if(!calm)for(let i=0;i<3;i++){
      const u=((t-194)/145+i/3)%1
      const x=lerp(j.x,h.x,u)+23*Math.sin(u*Math.PI),y=lerp(j.y,h.y-18,u)
      diamond(c,x,y,3,9,.25,i===1?'#ffdf87':'#a1fbff')
    }
  }
  joint(c,r.arrow,()=>{
    bloom(c,190,0,65,35,'#1399ff')
    diamond(c,170,0,42,4,0,'#f5ffff')
    if(!calm){
      diamond(c,194,0,5,21,.25,'#fff0b0')
      arcFX(c,191,0,9,25,0,-1.27,1.26,3,'#8beeff')
    }
  })
  c.restore()
}
function muzzle(c,u,calm){
  fx(c,u,()=>{
    const p=1-(1-u)**3
    c.globalAlpha*=1-u
    bloom(c,65,0,calm?105:205,calm?49:100,'#328aff',.88)
    diamond(c,82,0,104,10*(1-u),0,'#fff7cd')
    if(calm)return
    for(const s of [-1,1]){
      c.save();c.scale(1,s)
      const x=65+p*41
      cutFX(c,'#326effc9',q=>{q.moveTo(x,0);q.quadraticCurveTo(x-22,71*p,x-97,140*p);q.quadraticCurveTo(x+75,57*p,x,0)},'#65dbff',3)
      cutFX(c,'#ffefbc',q=>{q.moveTo(x+5,0);q.quadraticCurveTo(x+20,54*p,x-75,115*p);q.quadraticCurveTo(x+44,58*p,x+5,0)})
      for(let i=0;i<4;i++)diamond(c,48+p*(20+i*49),p*(111-i*18),22,4,-.5,i%2?'#ffc14e':'#c1fcff')
      c.restore()
    }
    arcFX(c,57+75*p,0,14+12*p,40+p*87,0,-1.4,1.4,5,'#eaffff')
  })
}
function flightFX(c,d,age,calm){
  c.save()
  const L=calm?220:Math.min(526,205+d*.91)
  const gradient=c.createLinearGradient(-L,0,0,0)
  gradient.addColorStop(0,'#164cff00');gradient.addColorStop(.46,'#2541f6d8')
  gradient.addColorStop(.78,'#219fff');gradient.addColorStop(1,'#d9ffff')
  bloom(c,-70,0,183,67,'#268aff',.88)
  for(const s of [-1,1]){
    c.save();c.scale(1,s)
    cutFX(c,gradient,q=>{q.moveTo(-L,0);q.bezierCurveTo(-L*.53,8,-138,36,-34,21);q.lineTo(0,0)})
    if(!calm){
      const f=14*Math.sin(age*39)*s
      cutFX(c,'#8aeaff',q=>{q.moveTo(-L*.88,6);q.bezierCurveTo(-L*.56,54+f,-115,-18,-36,17);q.bezierCurveTo(-125,-4,-L*.54,61+f,-L*.88,6)})
      diamond(c,-L*.55,22+f,62,3,.09,'#ffdd86')
    }
    c.restore()
  }
  diamond(c,-118,0,114,9,0,'#fafeff')
  // Profile of a swept dragon horn, with a bright gold leading bevel.
  for(const s of [-1,1]){
    c.save();c.scale(1,s)
    const {p,g}=brush(c)
    p('M0 0L-32 -21L-64 -23Q-89 -20 -119 -47L-93 -16L-114 -18L-89 -4L-31 1Z',g(-27,-23,-28,0,'#152878','#2aacff','#122963'),'#93efff',3)
    p('M-5 0L-50 -8L-83 -34L-53 -25L-35 -20Z',g(-22,-25,-28,1,'#fff8e4','#ffb12d','#fff5aa'),'#623513',1.75)
    diamond(c,-51,-10,12,3,.33,'#fff')
    c.restore()
  }
  diamond(c,-30,0,34,8,0,'#fffef1')
  c.restore()
}
function impactFX(c,u,calm){
  fx(c,u,()=>{
    const p=1-(1-u)**3, fade=1-ramp(u,.23,1)
    c.globalAlpha*=fade
    bloom(c,0,0,calm?80:164,calm?70:148,'#237aff',.95)
    if(!calm){
      for(let i=0;i<13;i++){
        const a=i*2.39996+.28, v=55+(i*47%92)
        const x=Math.cos(a)*p*v+34*p,y=Math.sin(a)*v*p+28*u*u
        diamond(c,x,y,(15+i%4*6)*(1-.6*u),5+i%3,a+.35*u,i%3?'#88ecff':'#ffd263')
      }
      // Opposed hooked slashes break into enamel and gold facets.
      for(const s of [-1,1]){
        c.save();c.scale(1,s)
        c.rotate(.4*p)
        const r=37+82*p
        cutFX(c,'#155adcc7',q=>{q.moveTo(-r*.8,-r*.2);q.bezierCurveTo(-r,-r,0,-r*1.35,r*1.3,-r*.68);q.bezierCurveTo(0,-r*.92,-r*.5,-r*.37,-r*.8,-r*.2)},'#69e5ff',3)
        cutFX(c,'#fff1a2',q=>{q.moveTo(-r*.88,-r*.12);q.quadraticCurveTo(-r*.66,-r*1.2,r*.99,-r*.78);q.quadraticCurveTo(-r*.55,-r*1.06,-r*.88,-r*.12)})
        c.restore()
      }
      arcFX(c,0,0,25+100*p,24+85*p,u*1.1,-1.8,2.6,6*(1-u),'#b6faff')
    }
    const a=(calm?45:120)*(1-u)
    diamond(c,0,0,a*1.25,a*.13,-.55,'#fff8cc')
    diamond(c,0,0,a*.9,a*.16,.95,'#fff')
    bloom(c,0,0,a*.65,a*.65,'#ffba46',1)
  })
}
