// Runs in the shared Drake renderer. Geometry in field units, time in seconds.
const sky='#65efff', gold='#ffcb55', pearl='#fff9dc', ice='#edffff', ink='#132956'
function line(c,points,color,width){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function plate(c,points,fill,edge,width){
  cutFX(c,fill,q=>{for(let i=0;i<points.length;i+=2)q.lineTo(points[i],points[i+1])},edge,width)
}
function circleF(c,r,a,b,color,w){
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
const tau=Math.PI*2
// Feed the approved bow rig its own frame clock. Nock, draw, hold full
// tension, then let the string travel for the final 40 ms before launch.
export function fangPose(ms,release,end){
  const snap=release-40
  if(ms<310)return ms*357/310
  if(ms<snap)return lerp(357,402*444/440,ramp(ms,310,snap))
  if(ms<release)return lerp(402*444/440,444,(ms-snap)/40)
  return lerp(444,800,Math.min(1,(ms-release)/(end-release)))
}
function gatherFang(c,r,u,calm){
  if(!r.arrow || u>=1)return
  const energy=ramp(u,.34,.88),pinch=ramp(u,.78,.95)
  const core=energy*(1-ramp(u,.93,1))
  // Follow the actual arrow through IK, walking, facing and elevation.
  joint(c,r.arrow,()=>{
    c.save()
    c.translate(205,0)
    c.lineCap=c.lineJoin='round'
    c.globalAlpha*=core*(calm?.62:1)
    const radius=155-83*pinch
    bloom(c,0,0,148+42*pinch,105,'#1765ff',.88)
    if(!calm){
      for(let i=0;i<18;i++){
        const t=(u*2.5+i*.618)%1,a=i*2.4+u*1.5
        const d=(1-t)**1.7*176+23
        const x=Math.cos(a)*d,y=Math.sin(a)*d
        diamond(c,x,y,26*Math.sin(t*Math.PI),3.5,a,i%3?sky:gold)
      }
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign)
        cutFX(c,'#89faffac',p=>{
          p.moveTo(-211,22)
          p.quadraticCurveTo(-79,radius*1.48,18,4)
          p.quadraticCurveTo(-64,radius,-211,22)
        })
        c.restore()
      }
    }
    c.save()
    c.scale(.42,1)
    for(let i=0;i<3;i++){
      const a=i*tau/3+(calm?0:u*4)
      circleF(c,radius,a,a+1.55,sky,7)
      circleF(c,radius*.81,-a,-a+1.7,pearl,4)
      diamond(c,radius*Math.cos(a),radius*Math.sin(a),15,9,a,gold)
    }
    c.restore()
    bloom(c,0,0,88,81,sky)
    diamond(c,0,0,92+42*pinch,10+7*pinch,0,ice)
    diamond(c,0,0,10+3*pinch,45+43*pinch,.08,pearl)
    diamond(c,0,0,32,31,0,gold)
    diamond(c,0,0,23,22,0,'#ffffff')
    c.restore()
  })
}
export function fangSeal(c,t,calm,release){
  const end=release+.295
  fx(c,t/end,()=>{
    const k=Math.min(1,t/.18)
    c.globalAlpha*=Math.min(k*2,1,(end-t)/.26)*(calm?.55:1)
    const compression=calm?1:1-.13*ramp(t,release-.18,release)+.23*ramp(t,release,release+.1)
    c.scale((.74+.26*k)*compression,(.38+.13*k)*compression)
    bloom(c,0,0,166,166,'#4f76ff',.68)
    c.rotate(calm?0:t*1.9)
    circleF(c,103,0,tau,'#6444ed99',10)
    circleF(c,107,0,tau,sky,2)
    circleF(c,100,0,tau,ice,2.8)
    circleF(c,76,0,tau,'#aaecff',2)
    for(let i=0;i<12;i++){
      c.rotate(tau/12)
      const odd=i%2
      plate(c,[69,-17,odd?101:120,0,69,17,84,0],odd?'#7464db':'#2464b6',odd?ice:gold,2)
      diamond(c,odd?92:104,0,odd?6:10,4,0,pearl)
      line(c,[74,13,83,22,74,30],sky,2)
      if(!odd)line(c,[72,0,0,72], '#cbdeffb0',1.6)
    }
  })
  if(!calm)fx(c,t/(release+.04),()=>{
    for(let i=0;i<12;i++){
      const u=(t*2+i*.381)%1,x=93*Math.cos(i*2.4),y=31*Math.sin(i*2.4)-86*u
      diamond(c,x,y,2,17*Math.sin(u*Math.PI),0,i%3?sky:gold)
    }
  })
}
export function fangArrow(c,length,age,fade,calm){
  fx(c,fade,()=>{
    c.globalAlpha*=1-fade**1.6
    const l=Math.min(length,345)
    c.lineJoin='round'
    const tail=c.createLinearGradient(-l,0,0,0)
    tail.addColorStop(0,'#685eff00');tail.addColorStop(.32,'#4560f8a0');tail.addColorStop(.8,'#56eeff');tail.addColorStop(1,ice)
    bloom(c,-63,0,128,64,'#2b8fff',.95)
    plate(c,[-l,0,-45,-28,10,0,-45,28],tail)
    diamond(c,-l*.48,0,l*.5,7,0,ice)
    const edge=c.createLinearGradient(-l,0,0,0)
    edge.addColorStop(0,'#298eff00');edge.addColorStop(.5,'#53eeff');edge.addColorStop(1,'#ffffff')
    const metal=c.createLinearGradient(-65,0,-65,42)
    for(const [u,col] of [[0,'#804012'],[.39,'#ffcb46'],[.65,'#fff7cb'],[.84,'#d5790b'],[1,'#fff8d8']])metal.addColorStop(u,col)
    for(const s of [-1,1]){
      c.save();c.scale(1,s)
      cutFX(c,edge,q=>{
        q.moveTo(-42,6);q.quadraticCurveTo(-l*.56,50,-l,20)
        q.quadraticCurveTo(-l*.52,38,-42,-3)
      })
      if(!calm)for(let i=0;i<3;i++){
        const y=42*Math.cos(age*17+i*2)
        cutFX(c,[edge,'#b599ffb8','#ffdc8db5'][i],q=>{
          q.moveTo(-20,12);q.bezierCurveTo(-l*.38,49+y,-l*.56,-21-y,-l,22+y)
          q.bezierCurveTo(-l*.61,-12-y,-l*.36,54+y,-20,12)
        })
        for(let j=0;j<4;j++){
          const u=(age*2+j*.25+i*.082)%1
          diamond(c,-u*l,(14+i*10)*(1+u*.45)+y,6*(1-u),1.8,0,i?ice:gold)
        }
      }
      // Two sweeping horns, swept cheek plates, a bright eye and an ivory fang.
      plate(c,[12,0,-12,12,-45,26,-95,18,-62,9,-112,0,-58,-4],ink,sky,2)
      plate(c,[-27,15,-62,36,-102,42,-67,25,-84,24,-49,12],'#1766cd',ice,2)
      cutFX(c,metal,q=>{
        q.moveTo(-20,14);q.quadraticCurveTo(-45,39,-103,45)
        q.quadraticCurveTo(-60,31,-56,22);q.lineTo(-68,17)
      },pearl,1.4)
      line(c,[-70,14,-48,12,-33,18],sky,2)
      plate(c,[-1,1,-25,20,-53,15,-42,7,-58,0,-12,-1],'#347bdf',ice,1.8)
      plate(c,[-19,10,-38,11,-48,6,-30,6],gold,pearl,2)
      plate(c,[12,0,-7,9,-28,5,-9,0],ice,gold,2)
      diamond(c,-31,10,6,1.9,-.27,pearl)
      bloom(c,-31,10,17,7,'#ff9825',.74)
      c.restore()
    }
    line(c,[-70,0,-25,0,15,0],ice,3)
    bloom(c,8,0,27,20,sky,.87)
  })
}
export function fangRelease(c,u,calm){
  fx(c,u,()=>{
    c.globalAlpha*=1-u
    const p=1-(1-u)**3
    bloom(c,10,0,100,60,sky,.82)
    for(const s of [-1,1]){
      c.save();c.scale(1,s)
      for(let i=0;i<(calm?1:5);i++){
        const x=18+p*(78-i*28)
        plate(c,[0,6,x-18,28,x,48+52*p-8*i,x+6,22],i%2?gold:ice)
      }
      c.restore()
    }
    c.translate(p*48,0);c.scale(.32,1)
    circleF(c,21+p*59,0,tau,ice,4)
    circleF(c,16+p*52,0,tau,gold,3)
  })
}
export function fangHit(c,t,calm,wing){
  fx(c,t,()=>{
    const p=1-(1-t)**3
    c.globalAlpha*=1-t
    if(wing)c.scale(.66,.66)
    bloom(c,0,0,70,67,'#38b9ff',.85)
    if(!calm&&!wing)for(const s of [-1,1]){
      c.save();c.scale(1,s);c.translate(0,p*148)
      for(const [i,color] of ['#8249f1ab','#b791ff',ice].entries()){
        c.translate(0,5)
        cutFX(c,color,q=>{
          q.moveTo(-79,-34);q.quadraticCurveTo(2,24,79,-34)
          q.quadraticCurveTo(7,-28+i*10,-79,-34)
        })
      }
      c.restore()
    }
    c.save();c.scale(.78,1);circleF(c,15+p*42,0,tau,sky,3*(1-t));c.restore()
    for(let j=0;j<(calm?4:12);j++){
      c.rotate(2.4)
      diamond(c,p*(38+11*(j%4)),0,16*(1-t),3,0,j%3?ice:gold)
    }
  })
}
function crack(c,k){
  const paths=[[-5,-16,1,-5,-4,1,4,5,0,17],[-3,1,-10,-3,-18,1],[3,5,11,-3,17,-4]]
  for(const path of paths.slice(0,k)){
    line(c,path,ink,4.2);line(c,path,k===3?pearl:ice,2.1)
  }
}
export function drawFractures(c,marks,position,calm){
  const now=performance.now()
  const occupied=[]
  for(const [id,m] of marks){
    const a=position(id),left=(m.end-now)/5000
    if(!a||left<=0){marks.delete(id);continue}
    const age=(now-m.start)/1000,full=m.count===3
    const col=full?gold:sky
    if(age<.47)fx(c,age/.47,()=>{
      c.translate(a.x,a.y)
      if(full&&!calm){
        c.save();c.globalAlpha*=1-age/.47
        circleF(c,12+86*age,0,tau,gold,2)
        for(let j=0;j<10;j++){
          c.rotate(tau/10)
          diamond(c,24+age*92,0,8,2,0,j%2?pearl:gold)
        }
        c.restore()
      }
      c.globalAlpha*=Math.min(1,(.47-age)*4)
      const k=calm?1:(full?2.15:1.6)-age
      c.scale(k,k)
      bloom(c,0,0,36,36,full?'#ff9a27':'#389cff',.72)
      crack(c,m.count)
    })
    let x=a.x+40,y=a.y-5
    for(const [ox,oy] of [[40,-5],[-40,-5],[24,30],[-24,30],[0,-40]]){
      x=a.x+ox;y=a.y+oy
      if(occupied.every(p=>Math.hypot(p.x-x,p.y-y)>42))break
    }
    occupied.push({x,y})
    c.save();c.translate(x,y)
    c.lineJoin=c.lineCap='round'
    const k=.89+(calm?0:Math.max(0,.28-age)*1.3)
    c.scale(k,k)
    if(full)bloom(c,0,0,39,39,'#ffae24',calm?.4:.68+.2*Math.cos(age*8))
    circleF(c,19,0,tau,'#10243b',5)
    circleF(c,19,-tau/4,tau*(left-.25),col,2.5)
    plate(c,[-16,-10,-9,-8,0,-15,9,-8,16,-10,13,6,0,18,-13,6],full?'#a55319':'#254693',col,2)
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      plate(c,[6,-7,21,-18,15,-3,6,2],full?gold:'#438ac6',pearl,1.4)
      line(c,[5,4,10,1],pearl,2.7)
      c.restore()
    }
    crack(c,m.count)
    for(let i=0;i<3;i++){
      diamond(c,12*(i-1),23,8,7,0,ink)
      diamond(c,12*(i-1),23,5,4.5,0,i<m.count?col:'#586480')
    }
    c.restore()
  }
}
