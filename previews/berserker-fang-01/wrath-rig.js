// Brace, draw both axe heads overhead, chop, hold the bind, then recoil.
// The original articulated arms and axe grips follow a continuous rotation.
const wrathKeys=[
 fangKeys[0],
 [8,-9,12,15,7,8,-5,137,116,18,54,40,8,-8,0],
 [18,-16,5,-6,-3,21,-9,176,183,38,4,-33,-55,-19,0],
 [28,-16,-11,-15,-12,26,-13,207,236,71,-35,-62,-93,-26,0],
 [35,-12,-15,-14,-9,26,-9,211,249,78,-43,-70,-101,-23,0],
 [39,1,-8,-3,-3,26,6,238,269,94,-52,-77,-90,-11,.02],
 [43,21,2,12,5,26,25,294,310,110,-38,-58,-69,7,.44],
 [47,48,29,27,16,26,30,368,360,369,-8,-16,12,34,1],
 [50,54,52,35,20,26,20,399,392,387,12,21,29,46,1],
 [58,53,53,35,21,26,20,400,391,386,13,20,29,32,1],
 [68,47,46,30,17,26,14,401,391,383,17,19,25,26,1],
 [76,35,31,22,11,26,7,395,388,372,15,9,13,12,1],
 [83,14,16,9,4,26,1,389,368,349,8,-8,-12,-12,1],
 [94,2,10,7,3,26,-4,410,391,360,26,10,-7,-15,1],
 [108,-1,8,6,2,17,-3,437,431,376,46,24,-6,3,.68],
 [120,0,0,8,3,0,0,501.2,488,374,45.2,31,-14,0,0]
]
function paintWrath(c,rig,attack,actor,now,calm){
 const ms=Math.max(0,(now-attack.startAt)*1000)
 const t=ms<=650?ms*50/650:50+(ms-650)*70/990
 const r=strike(1,t,wrathKeys)
 const empowered=Fang.cast(actor)?.full
 if(t<50)sigil(c,ms,calm,empowered)
 const weight=sat((ms-115)/240)*sat((1360-ms)/360)
 c.save()
 if(!calm&&ms>=650&&ms<810)c.translate(0,Math.sin((ms-650)*.132)*9*(810-ms)/160)
 rig.paint(c,1,r)
 if(r.attack){
  edge(c,r,true,weight);edge(c,r,false,weight)
 }
 c.restore()
 if(ms<466||ms>802)return
 const p=sat((ms-466)/193),fade=sat((802-ms)/130)
 for(const j of [-1,1]){
  c.save();c.globalAlpha*=fade*(calm?.42:.91)
  c.translate(39+j*64,-144)
  c.scale(j>0?1:.88,1)
  const end=-2.23+p*2.78
  for(const [width,color] of [[88,'#ff260057'],[49,'#ff6a11'],[22,'#ffcb42'],[8,'#ffffd5']]){
   c.beginPath()
   for(let i=0;i<=23;i++){
    const a=end-(1-i/23)*1.96*p
    c.lineTo(Math.cos(a)*(319+width*i/23),Math.sin(a)*(303+width*i/23))
   }
   c.arc(0,0,288,end,end-1.96*p,true);c.closePath()
   c.fillStyle=color;c.fill()
  }
  c.restore()
 }
}
