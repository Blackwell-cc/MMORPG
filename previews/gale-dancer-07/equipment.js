// Inside createGale. Gear and joints are per draw, textures are shared.
const wind=makeWind(combo)
function clothing(img,worn,swap){
 const layers=img.layers
 const k={...rigs.gale,img,layers}
 if(swap)for(const part of ['body','legs','gloves','boots','cape'])k[part]=rigs.assassin[part]
 // A starter dagger uses the class art. Custom daggers keep their own blades.
 for(const key of ['right','left']){
  const blade=key==='right'?layers?.dagger:layers?.offDagger
  if(worn[key]==='none')k[key]='none'
  else if(blade||layers?.guardianKnife)k[key]='equipped'
 }
 if(layers?.head||layers?.headId)k.customHead=img.customHead
 return k
}
function draw(c,img,worn,options){
 const {x,y,size,side,mode,cycles,ms,calm,swap}=options
 const k=clothing(img,worn,swap)
 const attack=mode==='attack'
 const r=attack?combo.sample(ms):motionAt(ms,cycles,mode)
 const fx=attack&&!calm&&k.left!=='none'&&k.right!=='none'
 c.save()
 c.translate(x,y);c.scale(side*size,size)
 if(fx)wind.blades(c,ms,true)
 renderG(c,'gale',k,r,0,0,1,1)
 if(fx)wind.blades(c,ms,false)
 c.restore()
}
return {draw,impact:wind.impact,beats:combo.beats,duration:combo.end,
        stride:walking=>(walking?profiles.walk:profiles.jog).stride*scale}
