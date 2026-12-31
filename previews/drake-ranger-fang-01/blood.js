// Match the flank anchor of FireArt's brand. Only a confirmed bonus hit
// ignites the scale, with a fresh pulse for the delayed ground hit.
function dragonScale(c,size){
  c.save()
  c.scale(size,size)
  cutFX(c,'#71111f',p=>{
    p.moveTo(0,21)
    p.quadraticCurveTo(-20,10,-16,-12)
    p.lineTo(0,-19)
    p.lineTo(16,-12)
    p.quadraticCurveTo(20,10,0,21)
  },'#471425',5)
  plate(c,[0,-18,15,-11,12,7,0,20,-12,7,-15,-11],'#de3316',gold,2.5)
  plate(c,[0,-15,12,-9,9,5,0,16],'#ff8e12')
  plate(c,[0,13,-10,1,-8,-7,-4,-3,2,-14,4,-1,10,-5,8,3],pearl)
  diamond(c,0,6,3,7,0,'#ff6113')
  c.restore()
}
export function drawBlood(c,events,position,calm){
  const now=performance.now()
  for(const [id,event] of events){
    const t=(now-event.start)/1000
    if(t>=1.08){
      events.delete(id)
      continue
    }
    const anchor=position(id)??event
    c.save()
    c.translate(anchor.x+25,anchor.y+5)
    c.lineJoin='round'
    c.globalAlpha*=Math.min(1,(1.08-t)*4)
    const pulse=Math.max(0,1-t/.48)
    bloom(c,0,0,55,60,'#ff300c',calm?.38:.68)
    if(!calm){
      fx(c,t/.72,()=>{
        const u=t/.72
        c.globalAlpha*=1-u*u
        for(let i=0;i<8;i++){
          const angle=tau*i/8+u*.54
          const r=24+(1-(1-u)**3)*(i%2?46:66)
          c.save()
          c.translate(Math.cos(angle)*r,Math.sin(angle)*r*.67-29*u)
          c.rotate(angle+Math.PI/2)
          plate(c,[0,-12,7,-4,6,4,0,10,-6,4,-7,-4],'#cd2413',gold,1.7)
          diamond(c,0,-3,3,7,0,pearl)
          c.restore()
        }
      })
    }
    dragonScale(c,calm?1:1.12+.48*pulse*pulse)
    c.translate(0,34)
    c.fillStyle='#421128'
    c.strokeStyle='#ffbd51'
    c.lineWidth=1.8
    c.beginPath()
    c.roundRect(-30,-12,60,24,8)
    c.fill()
    c.stroke()
    c.fillStyle='#ffe893'
    c.font='bold 18px Tahoma,sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText('+'+event.pct+'%',0,0)
    c.restore()
  }
}
