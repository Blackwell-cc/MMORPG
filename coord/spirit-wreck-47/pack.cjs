// Run at repo root with playwright + sharp, using the exact masks from the approved fitting.
const fs=require('fs'),sharp=require('sharp'),{chromium}=require('playwright')
const dest='packages/client/public/art/moon-storm/'
const id=i=>i<5?'sw-mage-'+i:'sw-loot-'+i
const src=f=>fs.readFileSync(__dirname+'/'+f)
async function pack(){
 fs.mkdirSync(dest,{recursive:true})
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  await p.route('**/sw.png',route=>route.fulfill({contentType:'image/png',body:src('drops.png')}))
  await p.route('**/pack',route=>route.fulfill({contentType:'text/html',body:'<body>'}))
  await p.goto('http://localhost/pack')
  const fn=require('./fit/render.cjs').toString().split(' const {paintCharacter}')[0]+'return {"sw-gear":plate.toDataURL(),...Object.fromEntries(Object.entries(window.swHands).map(([k,v])=>[k,v.src]))}}'
  const imgs=await p.evaluate('('+fn+')('+JSON.stringify({bindings:Array.from({length:5},(_,i)=>({alias:id(i)}))})+')')
  for(const [k,img] of Object.entries(imgs))fs.writeFileSync(dest+k+'.png',Buffer.from(img.split(',')[1],'base64'))
 }finally{await browser.close()}
 const names=require('./profiles.json')
 for(const [sheet,n] of [['concept',6],['gear',20]]){
  const {data,info:{width:w,height:h}}=await sharp(sheet==='gear'?dest+'sw-gear.png':src(sheet+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  // Partition by connected outlines so overhanging tips stay attached to the correct sprite.
  const labels=new Int16Array(w*h),q=new Int32Array(w*h)
  for(let i=0;i<w*h;i++){
    const [r,g,b,a]=data.subarray(4*i,4*i+4)
    if(!a || (sheet!=='gear' && (r>181&&g>169&&b>152&&r-b<45 || sheet==='concept'&&r>160&&g>111&&b>77&&r>g&&g>b&&r-b<101&&r-b>40&&[445,980].some(y=>Math.abs(y-Math.floor(i/w))<21))))labels[i]=-1
  }
  if(sheet!=='gear'){
   // Keep enclosed highlights. Only remove paper connected to the page edge or an open chain link.
   for(let k=0;k<w*h;k++){
    if(labels[k]!==-1)continue
    let l=0,r=0
    function visit(i){if(labels[i]===-1){labels[i]=-2;q[r++]=i}}
    visit(k)
    while(l<r){const i=q[l++];visit(i-1);visit(i+1);visit(i-w);visit(i+w)}
    const x=k%w,y=Math.floor(k/w)
    if(r<12000 && !(sheet==='concept' && r>180 && (y<100&&x<200||x>500&&y<206||x>1200&&y>470&&y<694||x>604&&x<944&&y>475&&y<636)))
      for(let i=0;i<r;i++)labels[q[i]]=0
   }
  }
  for(let k=0;k<w*h;k++){
   if(labels[k])continue
   let l=0,r=0,x=0,y=0
   function push(i){if(labels[i]===0){labels[i]=-1;q[r++]=i}}
   push(k)
   while(l<r){const i=q[l++];x+=i%w;y+=Math.floor(i/w);push(i-1);push(i+1);push(i-w);push(i+w)}
   if(r<75)continue
   const cols=sheet==='concept'?3:sheet==='gear'?5:4
   const j=Math.floor(x/r/w*cols)+cols*Math.floor(y/r/h*n/cols)
   for(let i=0;i<r;i++)labels[q[i]]=j+1
  }
  for(let i=0;i<n;i++){
   const out=Buffer.from(data)
   for(let k=0;k<w*h;k++)if(labels[k]!==i+1)out[4*k+3]=0
   const img=sharp(out,{raw:{width:w,height:h,channels:4}}).trim({threshold:1})
   if(sheet==='concept'){
     const meta=await img.resize({height:384}).png().toFile(dest+names[i].key+'.png')
     console.log(names[i].key,meta.width)
   }
   else await img.resize(176,176,{fit:'contain',background:'#00000000'}).webp({quality:94}).toFile(dest+id(i)+'.webp')
  }
 }
}
pack().catch(e=>{console.error(e);process.exitCode=1})