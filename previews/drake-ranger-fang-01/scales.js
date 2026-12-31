// Only confirmed restoration events get a return flight. Coordinates follow the
// shooter's live world position, even when the archer runs through the crowd.
function returnScale(c,x,y,a,k,blue){
  c.save();c.translate(x,y);c.rotate(a);c.scale(k,k)
  const edge=blue?'#43d7ff':'#a1ff62'
  bloom(c,0,0,38,34,blue?'#148aff':'#48ff86',.8)
  plate(c,[-16,-2,-10,-12,4,-10,21,0,4,10,-10,12],blue?'#12368e':'#01544b',pine,5)
  plate(c,[-16,-2,-10,-12,4,-10,21,0,4,10,-10,12],blue?'#185cda':'#049751',gold,2.4)
  plate(c,[-12,-2,-8,-9,3,-8,19,0,2,3],edge)
  line(c,[-6,6,3,1,16,0,2,-3,-6,-7],pearl,2.2)
  diamond(c,-7,-2,4,4,0,pearl)
  c.restore()
}
function scaleLabel(c,y,label,num,color){
  const text=label+(num?' +'+num:' เต็ม')
  c.save();c.translate(0,y)
  c.textAlign='center';c.textBaseline='middle';c.font='900 31px Tahoma, sans-serif'
  c.lineJoin='round';c.lineWidth=8;c.strokeStyle='#071725'
  c.strokeText(text,0,0);c.fillStyle=color;c.fillText(text,0,0)
  c.restore()
}
export function drawScales(c,events,players,calm){
  const now=performance.now()
  for(const [id,g] of events){
    const t=(now-g.start)/1000,p=players.get(id)
    if(t>=2.15||!p){events.delete(id);continue}
    const x=p.wx,y=p.wy-61
    // High golden-green arc for health, lower azure arc for mana.
    c.save();c.lineCap=c.lineJoin='round'
    for(let i=0;i<(calm?2:6);i++){
      const blue=i%2,delay=i*.049,u=(t-delay)/.61
      if(u<=0||u>=1)continue
      const curve=1-(1-u)**1.54
      const height=(blue?58:183)+(i>>1)*24
      const trail=[]
      for(let j=0;j<=18;j++){
        const q=Math.max(0,curve-(18-j)*.021)
        trail.push(g.x+(x-g.x)*q+Math.sin(q*Math.PI)*(blue?17:-17),
          g.y-15+(y-g.y+15)*q-4*height*q*(1-q))
      }
      c.save()
      c.globalAlpha*=Math.min(1,5*u,(1-u)*7)*(calm?.65:1)
      line(c,trail,blue?'#186aff65':'#00c56077',13)
      line(c,trail.slice(10),blue?'#46d6ff':'#76ff85',6)
      line(c,trail.slice(20),pearl,2)
      returnScale(c,trail[36],trail[37],Math.atan2(trail[37]-trail[35],trail[36]-trail[34]),1.1-.08*i,blue)
      c.restore()
    }
    if(t>.48){
      const a=t-.48,k=Math.min(1,a*4)
      c.translate(x,y)
      c.save()
      c.globalAlpha*=k*Math.max(0,1-a*.88)*(calm?.45:1)
      bloom(c,0,5,116,136,'#51ed97',.58)
      c.save();c.translate(0,60);c.scale(1,.4)
      for(let j=0;j<4;j++){
        const b=(calm?0:a*2.4)+j*tau/4
        circleF(c,65+k*28,b,b+1.28,j%2?'#57ceff':'#baff71',6)
        circleF(c,65+k*28,b,b+1.15,pearl,2)
      }
      c.restore()
      for(let j=0;j<(calm?4:14);j++){
        const b=j*2.4+a*2.3,r=59+27*Math.cos(j)
        const sx=Math.cos(b)*r,sy=63-158*((a*.9+j*.31)%1)
        if(j%3===0)returnScale(c,sx,sy,-1.4,.65,j%2)
        else {diamond(c,sx,sy,4,12,0,j%2?'#62d6ff':sap);diamond(c,sx,sy,9,2.5,0,pearl)}
      }
      c.restore()
      if(g.self){
        const side=g.x>x?-1:1
        c.translate(side*135,-3-(calm?0:31*k+12*a))
        c.globalAlpha*=Math.min(k*1.8,1,(2.15-t)*3)
        scaleLabel(c,-18,'HP',g.hp,'#8eff83')
        scaleLabel(c,21,'MP',g.mp,'#74e6ff')
      }
    }
    c.restore()
  }
}
