// Inside createFang. Use the same portrait, hand visibility and wardrobe in both views.
const venom=makeVenom(combo)
const info=window.__fang06={mode:'idle',swap:false,armed:false,ms:0}
function draw(c,img,worn,{x,y,size,side,mode,cycles,ms,calm,swap}){
 const k={...rigs.fang}
 if(swap)for(const part of ['body','legs','gloves','boots','cape'])k[part]=rigs.assassin[part]
 for(const key of ['left','right'])if(worn[key]==='none')k[key]='none'
 const attack=mode==='attack'
 const r=attack?combo.sample(ms):motionAt(ms,cycles,mode)
 const armed=k.left!=='none'&&k.right!=='none'
 const light=attack&&armed&&!calm
 if(x===0&&y===0)Object.assign(info,{mode,swap,armed,side,ms,light})
 c.save()
 c.translate(x,y);c.scale(side*size,size)
 if(light)venom.blades(c,ms,true)
 renderF(c,'fang',k,r,0,0,1,1)
 if(light)venom.blades(c,ms,false)
 c.restore()
}
return {
 draw,impact:venom.impact,beats:combo.beats,duration:combo.end,
 stride:walking=>(walking?profiles.walk:profiles.jog).stride*scale
}
