export async function render() {
  const base = '/packages/client/src/art/world/'
  const mage = await import(base+'codex/mage/mage.mjs')
  const archer = await import(base+'codex/archer/archer.mjs')
  const {cutOutfit,oak} = await import(base+'outfit03.mjs')
  const art = '/packages/client/public/art/'
  const files = {
    face:art+'v62/warrior/idle.png',parts:art+'v99g/rig.png',
    archer:'/previews/archer-stills-v1/a.png',hunter:'/previews/archer-a-rig/hunter.png',mantles:'/previews/archer-a-rig/mantles.png',
    body:art+'outfit03/travelBody.png',legs:art+'outfit03/travelLegs.png',atlas:art+'outfit03/travelAtlas.png',
    band:art+'outfit03/oakBand.png',...Object.fromEntries(['bow','staff','book'].map(k=>[k,'/art/proposals/meadow-class-drops/'+k+'.png']))
  }
  const images = {}
  for(const [name,url] of Object.entries(files)) {
    const im = new Image()
    im.src=url
    await im.decode()
    images[name]=im
  }
  images.tailor=archer.prepare(images,'forest')
  const {lower,pelvis,arm,chest} = cutOutfit(images)
  images.outfit03 = {
    head:c=>oak(c,images.band),
    legs(c,r){lower(c,r.far,1,true);lower(c,r.near,0,true);pelvis(c,r,true,true)},
    chest,arm:(c,r,s)=>arm(c,r[s],s==='left'?1:0,true)
  }
  const results={}
  const cvs=document.createElement('canvas')
  cvs.width=500;cvs.height=520
  const c=cvs.getContext('2d',{willReadFrequently:true})
  const x=250,y=492
  globalThis.fitting=images
  for(const [id,modes] of Object.entries({archer:['base','bow'],mage:['base','staff','book','both']})) for(const mode of modes){
    c.clearRect(0,0,cvs.width,cvs.height)
    const kit=id==='mage'?mage.sets().mage:{...archer.defaults[id]}
    if(mode==='base'||mode==='staff')kit['left-hand']='none'
    if(mode==='base'||mode==='book')kit['right-hand']='none'
    const state={kit,hero:{x:0,y:0,side:1},targets:[],moving:false,time:0,gait:'walk',walked:0,cast:false}
    const r=id==='mage'?mage.skeleton(state,0):archer.skeleton(state,0)
    if(mode==='bow'){ r.left.elbow.x+=4; r.left.hand.x+=14 }
    if(id==='archer')archer.actor(c,images,id,kit,x,y,1,1,false,{pose:r})
    else mage.draw(c,images,id,kit,r,x,y,1,1)
    const alpha=c.getImageData(0,0,500,520).data
    let l=500,t=520,b=0,h=0
    for(let n=3;n<alpha.length;n+=4) if(alpha[n]>20){
      const i=n>>2, px=i%500,py=Math.floor(i/500)
      l=Math.min(l,px);t=Math.min(t,py);b=Math.max(b,px);h=Math.max(h,py)
    }
    if(l<2||t<2||b>497||h>517||h-t<380)throw Error('Check bounds '+id+' '+mode+' '+[l,t,b,h])
    results[id+'-'+mode]=cvs.toDataURL().split(',')[1]
  }
  cvs.width=cvs.height=256
  for(const [name,angle,w,h] of [['bow',.73,100,277],['staff',.78,98,299],['book',0,243,243]]){
    c.clearRect(0,0,256,256)
    c.save()
    c.translate(128,name==='book'?118:128)
    if(name!=='book')c.scale(-1,1)
    c.rotate(angle)
    c.drawImage(images[name],-w/2,-h/2,w,h)
    c.restore()
    results['icon-'+name]=cvs.toDataURL().split(',')[1]
  }
  return results
}
