// Jade fletching, entwined briars and a gold heart. All positions in field units.
const sap='#d4ff74',jade='#22e697',pine='#053b39'
function vineLeaf(c,x,y,angle,n,bright=false){
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(n,n)
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(7,-12,22,-11,34,0)
  c.quadraticCurveTo(13,17,0,0)
  c.fillStyle=bright?'#ffdf5d':'#04a865';c.fill()
  c.strokeStyle=pine;c.lineWidth=2.6;c.stroke()
  plate(c,[0,0,12,-6,30,0,9,2],bright?pearl:sap)
  line(c,[0,1,22,0],bright?'#bd7924':'#128854',1.5)
  c.restore()
}
function gatherVine(c,r,u,calm){
  if(!r.arrow||u>=1)return
  joint(c,r.arrow,()=>{
    c.save();c.translate(198,0);c.globalAlpha*=ramp(u,.28,.8)*(calm?.6:1)
    bloom(c,0,0,210,132,'#84ff30')
    for(let i=0;i<(calm?4:12);i++){
      const k=(i*.61+u*1.8)%1,a=i*2.4+u*2,r=26+132*(1-k)**2
      vineLeaf(c,r*Math.cos(a),r*Math.sin(a),a+2,k,i%4===0)
    }
    diamond(c,0,0,120,24,0,jade)
    diamond(c,12,0,103,10,0,pearl)
    c.restore()
  })
}
export function vineSeal(c,t,calm,release){
  fx(c,t/(release+.27),()=>{
    const u=Math.min(1,t/release),r=125-u*23
    c.scale(1,.48)
    c.globalAlpha*=Math.min(1,u*5,1-(t-release)/.27)*(calm?.6:1)
    bloom(c,0,0,171,171,'#0fea88',.7)
    c.rotate(calm?0:u*.75)
    circleF(c,r,0,tau,pine,9);circleF(c,r,0,tau,sap,4)
    for(let i=0;i<8;i++){
      c.rotate(tau/8)
      circleF(c,r-12,.08,.7,jade,4)
      vineLeaf(c,r-8,0,.25,.95,i%2===0)
      line(c,[r-15,-8,r-49,0,r-15,8],pearl,2)
      diamond(c,r-15,0,7,6,0,gold)
    }
  })
}
export function vineArrow(c,age,calm){
  bloom(c,-28,0,135,70,'#71ff38')
  for(const side of [-1,1]){
    const p=[]
    for(let i=0;i<=24;i++)p.push(12-i*7,side*Math.sin(i*.41-(calm?0:age*16))*(9+i*.5))
    line(c,p,pine,10);line(c,p,jade,6);line(c,p,sap,2)
    vineLeaf(c,-43,side*10,side*2.7,.94)
    vineLeaf(c,-90,side*16,side*2.8,.69,true)
  }
  diamond(c,-18,0,87,7,0,pearl)
  plate(c,[59,0,-8,-19,6,0,-8,19],jade,pine,3)
  plate(c,[51,0,2,-12,15,0,2,12],pearl,gold,2)
}
// Arc runs from the point of impact to each struck monster. Show the original
// spread briefly, then reel the tips to the authoritative moving bodies.
function briar(c,x,y,phase,extent,thick){
  const p=[],a=Math.atan2(y,x),len=Math.hypot(x,y)
  c.save();c.rotate(a)
  for(let i=0;i<=22;i++){
    const t=i/22*extent
    p.push(t*len,Math.sin(t*Math.PI)*(32+14*Math.sin(phase+5*t))*Math.sin(phase+t*5))
  }
  line(c,p,pine,thick+5);line(c,p,'#058a55',thick+1)
  line(c,p.map((v,i)=>i%2?v-thick*.2:v),jade,thick*.46)
  line(c,p.map((v,i)=>i%2?v-thick*.27:v),sap,1.8)
  for(let j=6;j<42;j+=10){
    const side=j%4?1:-1
    plate(c,[p[j]-7,p[j+1],p[j]-12,p[j+1]+side*16,p[j]+6,p[j+1]],gold,pine,1.6)
  }
  vineLeaf(c,p[30],p[31],phase%2>1?-2.4:2.4,.8)
  c.restore()
}
// Unfurl long hooked vines over the soil, then pull the tips inward.
function vineCrown(c,t,u,calm){
  const n=calm?4:7
  for(let j=0;j<n;j++){
    const a=j*tau/n+.23
    const reach=(j%2?237:286)*(1-.26*ramp(t,.36,.96))
    const p=[]
    for(let i=0;i<=28;i++){
      const f=i/28*u,r=46+f*reach*.86
      const theta=a+f*.58-f**4*.68+(calm?0:t*.55)
      p.push(Math.cos(theta)*r,Math.sin(theta)*r*.59-f**5*(34+12*(j%3)))
    }
    const key=j%2?'#139952':'#00b482'
    line(c,p,'#082f29cc',14)
    line(c,p,key,10)
    line(c,p.map((v,i)=>i%2?v-2:v),'#85f35b',4)
    for(let i=16;i<=48;i+=10){
      const x=p[i],y=p[i+1],b=Math.atan2(y-p[i-1],x-p[i-2])
      c.save();c.translate(x,y);c.rotate(b)
      const s=i%4?1:-1
      plate(c,[-10,s*4,6,s*18,2,s*4],sap,pine,2)
      vineLeaf(c,0,-s*2,-s*.96,.63)
      c.restore()
    }
    const x=p[56],y=p[57]
    c.save();c.translate(x,y);c.rotate(Math.atan2(y-p[53],x-p[52]))
    bloom(c,0,0,47,26,'#d8ff33',.74)
    plate(c,[-22,-8,2,-14,37,0,2,14,-22,8,-9,0],key,pine,3)
    plate(c,[-4,-10,36,0,-4,10,3,0],gold)
    line(c,[-12,0,22,0],pearl,3)
    c.restore()
  }
}
function vineCoil(c,x,y,k,calm){
  c.save();c.translate(x,y)
  const spin=calm?0:k*6
  for(let j=0;j<2;j++){
    const p=[]
    for(let i=0;i<=24;i++){
      const a=i/24*Math.PI*1.28+j*Math.PI+spin
      p.push(Math.cos(a)*40,Math.sin(a)*13-9*j+i*.31)
    }
    line(c,p,pine,7);line(c,p,jade,4);line(c,p,sap,1.6)
    vineLeaf(c,p[44],p[45],spin+j*Math.PI+4,.63,j===1)
  }
  c.restore()
}
export function drawVines(c,events,monsters,calm){
  const now=performance.now()
  for(const [id,f] of events){
    const t=(now-f.start)/1000
    if(t>=2){events.delete(id);continue}
    c.save();c.translate(f.x,f.y-10)
    c.lineCap=c.lineJoin='round'
    const life=Math.max(0,Math.min(1,(1.06-t)*2.2))
    if(life){
      c.save();c.globalAlpha*=life*(calm?.55:1)
      const u=1-(1-Math.min(1,t*4))**3
      bloom(c,0,0,95+220*u,65+100*u,'#0da558',.59)
      bloom(c,0,0,112,73,'#bcff26',.83)
      vineCrown(c,t,u,calm)
      // A crown of hooked thorns erupts from broken soil, with soft outer edges.
      for(let i=0;i<(calm?3:6);i++){
        const a=i*2.4,r=(112+(i*73)%94)*u
        c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r*.62)
        c.scale(Math.cos(a)<0?-1:1,1)
        const k=u*(.54+(i%3)*.13)
        c.scale(k,k)
        bloom(c,0,0,53,26,'#9bff19',.9)
        plate(c,[-11,6,-20,-18,-19,-44,-11,-64,15,-83,1,-54,2,-34,14,-6],pine,pine,4)
        plate(c,[-10,2,-17,-21,-14,-50,12,-80,-6,-47,-4,-24,9,-4],'#14cc73')
        line(c,[-12,-7,-15,-29,-10,-52,11,-79],sap,3)
        plate(c,[-10,-55,15,-83,1,-54],gold)
        vineLeaf(c,0,0,-.71,.96)
        vineLeaf(c,-8,-13,-2.65,.67)
        c.restore()
      }
      const fold=ramp(t,.09,.48)
      let i=0
      for(const [key,v] of f.victims){
        const m=monsters.get(key)
        const x=(v.tx-f.x)*(1-fold)+((m?.wx??v.toX)-f.x)*fold
        const y=(v.ty-f.y)*(1-fold)+((m?.wy??v.toY)-f.y)*fold
        if(Math.hypot(x,y)>28)briar(c,x,y-12,++i*2.36+(calm?0:t*3),Math.min(1,t*10),11)
      }
      c.save();c.scale(u*.73,u*.54)
      if(!calm)c.rotate(t*1.4)
      for(let j=0;j<8;j++){
        c.rotate(tau/8)
        vineLeaf(c,17,0,.34,1.75)
        vineLeaf(c,6,0,-.1,1.2,true)
      }
      diamond(c,0,0,22,28,0,pearl)
      c.restore()
      for(let i=0;i<(calm?6:29);i++){
        const a=i*2.4+t*.65,r=35+(i*83%240)*Math.min(1,t*2.6)
        const x=Math.cos(a)*r,y=Math.sin(a)*r*.62-166*Math.sin(t*3)*(i%6/6)
        if(i%3===0)vineLeaf(c,x,y,a+4*t,.52)
        else {diamond(c,x,y,3,11,0,pearl);diamond(c,x,y,7,2,0,gold)}
      }
      c.restore()
    }
    c.globalAlpha*=Math.min(.87,t*6,(2-t)*4)
    for(const [key,v] of f.victims){
      const m=monsters.get(key)
      if(m?.hp>0&&v.slow)vineCoil(c,m.wx-f.x,m.wy-f.y-2,t,calm)
    }
    c.restore()
  }
}
