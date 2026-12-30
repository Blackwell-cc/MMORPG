// A continuous, articulated wind stream with a horned head at the server ray's tip.
export function skySeal(c,t,calm,release){
  fangSeal(c,t,calm,release)
  const u=Math.min(1,t/release)
  if(t>release+.25)return
  c.save()
  c.scale(1,.47)
  c.globalAlpha*=Math.min(1,u*4,1-(t-release)*4)*(calm?.42:.94)
  const r=130+42*(1-u)
  for(let i=0;i<6;i++){
    c.rotate(tau/6)
    const a=calm?0:u*1.65
    circleF(c,r,a,a+.8,gold,3)
    c.save();c.rotate(a)
    plate(c,[r+20,0,r-4,-14,r-10,0,r-4,14],ink,gold,3)
    diamond(c,r,0,10,5,0,ice)
    c.restore()
  }
  c.restore()
}
export function skyDragon(c,length,age,fade,calm){
  c.save()
  c.lineCap=c.lineJoin='round'
  c.globalAlpha*=(1-fade)*(calm?.82:1)
  const size=.6+.4*Math.min(1,length/200)
  c.scale(size,size)
  const n=Math.min(450,length/size+22)
  const wave=x=>(calm?8:24)*Math.sin(x/57-age*14)*Math.min(1,x/170)
  bloom(c,-65,0,185,124,'#188fff',.81)
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const tail=[]
      for(let x=0;x<=n;x+=8){
        const f=x/n
        tail.push(-x,wave(x)+side*(16+12*j+56*Math.sin(f*3.14))*(1-.66*f))
      }
      line(c,tail,'#2365d499',11-j*3)
      line(c,tail,j===1?'#ffc959':ice,3-j*.8)
    }
  }
  // Individual overlapping scales follow the tangent of the wake.
  for(let x=n;x>58;x-=18){
    const f=x/n,w=(1-f)*.96+.09
    c.save();c.translate(-x,wave(x));c.rotate(Math.atan2(wave(x-4)-wave(x+4),8))
    c.scale(1,w)
    plate(c,[-35,-31,0,-42,32,-15,32,16,0,41,-35,32,-19,0],'#193c96',sky,3)
    plate(c,[-23,-27,-49,-65,9,-33,26,-7,-15,5],'#267ade',ice,2)
    plate(c,[-26,4,15,-15,32,1,1,23,-29,16],'#59e5ff','#d7ffff',2)
    line(c,[-23,27,3,34,16,25],gold,3)
    c.restore()
  }
  if(!calm)for(let i=0;i<24;i++){
    const f=(i*.618+age*1.6)%1
    diamond(c,-n*f,wave(n*f)+(i%2?1:-1)*(43+42*Math.sin(2.8*f)+i%6*5),5+18*(1-f),2,.03,i%3?sky:gold)
  }
  // Keep the eye above the jaw in both horizontal directions.
  if(c.getTransform().a<0)c.scale(1,-1)
  const path=(d,fill,edge=ink,width=3)=>{
    const p=new Path2D(d)
    c.fillStyle=fill;c.fill(p);c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)
  }
  c.scale(1.16,1.16)
  path('M-33 -23 Q-93 -79 -196 -65 L-120 -38 L-163 -35 L-105 -11 L-184 23 L-122 24 L-153 56 Q-102 53 -42 21Z','#1656bb',ice,4)
  path('M-52 -21 Q-110 -58 -149 -55 L-99 -24 L-121 -18 L-79 -7 L-124 18 L-89 16 L-113 35 L-46 17Z','#56e6ff',sky)
  path('M-74 -21 L-117 -82 L-92 -63 L-97 -89 L-73 -55 L-42 -30Z',pearl,gold)
  path('M-72 -14 L-56 -41 L-15 -24 L-2 -14 L22 -11 L31 1 L14 12 L-8 5 L-33 11 L10 35 L-6 43 L-52 31 L-89 2Z','#102660',ice,4)
  path('M-53 5 Q-16 7 12 34 L-17 29Z','#1589de',sky)
  path('M-66 15 L-39 13 L-13 33 L10 33 L-5 46 L-57 33 L-85 9Z','#336dc8',ice)
  plate(c,[-30,23,-26,10,-17,29,0,34,-2,24,9,35],pearl,ink,1.6)
  path('M-106 -34 L-68 -29 L-54 -43 L-15 -24 L-3 -13 L21 -13 L33 -3 L24 7 L-5 3 L-37 8 L-62 21 L-88 14 L-65 -6Z','#298eee',ice,3)
  path('M-52 -26 L-135 -77 L-118 -50 L-166 -63 L-112 -34 L-72 -16Z',gold,ink)
  line(c,[-135,-77,-111,-43,-72,-26],pearl,3)
  path('M-78 -18 L-45 -23 L-13 -8 L-42 0 L-61 -4Z',ink)
  plate(c,[-53,-18,-21,-9,-38,-6,-46,-9],gold,pearl,2)
  plate(c,[-67,-28,-39,-38,-7,-14,-40,-22,-72,-18],pearl,gold,2)
  plate(c,[-77,4,-44,0,-61,17,-99,28],sky,ice,2)
  plate(c,[-5,-13,24,-15,34,-2,16,-6],pearl,gold,2)
  plate(c,[10,-5,21,-4,17,0],ink,ink,1)
  plate(c,[-16,5,-9,17,-6,4,4,5,10,22,17,6],pearl,ink,1.7)
  bloom(c,-38,-12,21,11,'#ff9c09',.82)
  for(const sign of [-1,1]){
    c.beginPath();c.moveTo(14,1)
    c.bezierCurveTo(84,sign*53,-49,sign*92,-123,sign*62)
    c.strokeStyle=gold;c.lineWidth=2;c.stroke()
  }
  c.restore()
}

export function skyStrike(c,t,calm){
  fx(c,t,()=>{
    c.globalAlpha*=(1-t)*(calm?.5:1)
    diamond(c,0,0,12,62,-.34,sky)
    diamond(c,0,0,6,53,-.34,ice)
  })
}

// Never simulate damage here. Each burst is queued from a confirmed hit, including lethal hits.
export function skyBursts(c,events,calm){
  const now=performance.now()
  for(let i=events.length-1;i>=0;i--){
    const {x,y,start}=events[i],u=(now-start)/760
    if(u>=1){events.splice(i,1);continue}
    const k=1-(1-u)**3
    c.save();c.translate(x,y-30)
    c.globalAlpha*=Math.min(1,(1-u)*2)*(calm?.65:.94)
    bloom(c,0,0,65+k*60,85+k*100,'#4180ff',.83*(1-u))
    bloom(c,0,0,39,95,'#ffab27',.94*(1-k))
    c.save();c.scale(1,.48)
    for(let j=0;j<3;j++){
      c.rotate(tau/3)
      circleF(c,10+98*k,0,1.63,gold,5-4*u)
      circleF(c,8+88*k,.28,1.92,ice,3-2*u)
    }
    c.restore()
    for(let j=0;j<(calm?6:13);j++){
      c.save();c.rotate(j*2.4)
      const r=(calm?46:78+j%4*16)*k
      const w=8*(1-u)
      line(c,[0,0,r*.45,6,r,-4],j%2?'#ffdf79':'#8bf7ff',Math.max(.4,3*(1-k)))
      c.translate(r,0);c.rotate(u*3)
      plate(c,[-w,0,3*w,-w,w,w],j%2?gold:'#3083ea',ice,1.5)
      c.restore()
    }
    // Second beat: two halves of the golden fracture crest split apart.
    for(const sign of [-1,1]){
      c.save()
      c.scale(sign,1);c.translate(4+34*k,-12-44*k+26*u*u);c.rotate(.55*k)
      plate(c,[0,-26,24,-11,15,13,-2,27,4,4,-3,-3,4,-9],ink,gold,3)
      plate(c,[5,-18,19,-10,11,8,4,16,9,-2],gold,pearl,2)
      c.restore()
    }
    diamond(c,0,0,7*(1-u),112*(1-k),.21,pearl)
    c.restore()
  }
}
