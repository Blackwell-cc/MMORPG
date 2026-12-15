// PNGs are aligned snapshots for art review. New actions reuse the vector painters.
import {writeFileSync,mkdirSync} from 'node:fs'
import {createCanvas,person,source,world,actual,zoom} from './review.mjs'
import {sample,paintMage} from './mage.mjs'
import {times,keys,tips} from './motion.mjs'
const cell=[640,544],anchor=[320,520]
const px=n=>Number(n.toFixed(2))
const plate=()=>createCanvas(...cell)
function height(canvas){
  const [w,h]=cell,alpha=canvas.getContext('2d').getImageData(0,0,w,h).data
  const row=alpha.findIndex((v,i)=>i%4===3&&v>8)
  if(row<0)throw Error('Empty plate')
  return anchor[1]-Math.floor(row/(4*w))
}
const measure=canvas=>{
  const art=height(canvas)
  return {art,world:px(world*art),screen100:px(actual*art)}
}
const warrior=plate()
person(warrior.getContext('2d'),'W',...anchor,1,{shadow:false})
const manifest={
  name:'UPCLASS Online / Mage 01 / design study',status:'proposal',
  source:'Original character drawings and motion for Blackwell-cc/MMORPG. Shared project V99g joint solver. No third-party characters or art.',
  rights:'UPCLASS Online project use. PNG layers exclude the background, type, ground shadow and Warrior reference.',
  cell,frames:1,anchor,worldHeight:px(cell[1]*world),faces:'right',frameMs:[0],
  keys:{idle:0},layout:'one transparent idle PNG per layer, in draw order. Same cell and foot anchor everywhere.',
  rig:{version:'Mage proposal 1 on V99g',entry:'../../../previews/mage-class1/mage.mjs',
    units:'art px, Y down, clockwise degrees, relative to foot anchor. Screen scale = artToWorld * camera100.',
    artToWorld:world,camera100:zoom,sourceFace:'right',previewLeft:'mirror render only',
    slots:['head','body','legs','right-hand','left-hand'],visualOnly:['boots'],
    hands:'right holds focus at (0,0) of right.hand, left gestures. No item requirements or server codes.',
    localTip:tips,releaseSocket:'motion.mjs sockets().light in rig coordinates, evaluated at release before projecting',
    timeS:times,order:['start','drive','release','recoverEnd'],timingStatus:'visual study only. No hit timing.',
    motion:'../../../previews/mage-class1/motion.mjs',painter:'../../../previews/mage-class1/light.mjs'},
  measures:'Foot anchor to first row of alpha > 8. Separate from cell height. Excludes shadows.',
  warriorV99g:measure(warrior),looks:{}
}
for(const k of ['A','B','C']){
  const rest=sample(k,0),bare=plate(),all=plate()
  mkdirSync(source+k,{recursive:true})
  const draw=(page,filter)=>{
    const c=page.getContext('2d')
    c.translate(...anchor)
    paintMage(c,rest,filter)
  }
  draw(bare,name=>!['right-focus','left-focus','head'].includes(name))
  draw(all)
  const cap=plate()
  draw(cap,name=>name!=='right-focus'&&name!=='left-focus')
  const details=manifest.looks[k]={status:'proposal',body:measure(bare),withHeadwear:measure(cap),
    focusTop:measureFocus(),assembled:measure(all),layers:[],gear:rest.gear,
    restJoints:rest.rig,poseKeysS:keys[k],castSockets:times.slice(0,3).map(t=>({t,...sample(k,t).points}))}
  function measureFocus(){
    const focus=plate()
    draw(focus,name=>name==='right-focus')
    return measure(focus)
  }
  for(const {name,joint} of rest.layers){
    if(name==='left-focus'&&!rest.gear['left-hand'])continue
    const file=k+'/'+name+'.png',page=plate()
    draw(page,id=>id===name)
    writeFileSync(source+file,page.toBuffer('image/png'))
    details.layers.push({name,file,pivot:[px(joint.x+anchor[0]),px(joint.y+anchor[1])]})
  }
  writeFileSync(source+k+'.png',all.toBuffer('image/png'))
  console.log(k,details.body,details.withHeadwear,details.focusTop)
}
console.log('Warrior',manifest.warriorV99g)
writeFileSync(source+'manifest.json',JSON.stringify(manifest,(_,v)=>typeof v==='number'?Number(v.toFixed(6)):v,2)+'\n')
