// Run at repo root with playwright + sharp, using the exact masks from the approved fitting.
const fs=require('fs'),sharp=require('sharp'),{chromium}=require('playwright')
const dest=__dirname+'/icons/'
const id=i=>'draft-fg-'+i
const src=f=>fs.readFileSync(__dirname+'/'+f)
async function pack(){
 fs.mkdirSync(dest,{recursive:true})
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  await p.route('**/iq.png',route=>route.fulfill({contentType:'image/png',body:src('drops.png')}))
  await p.route('**/pack',route=>route.fulfill({contentType:'text/html',body:'<body>'}))
  await p.goto('http://localhost/pack')
  const fn=require('./fit/render.cjs').toString().split(' const {paintCharacter}')[0]+'return {"fg-gear":plate.toDataURL(),...Object.fromEntries(Object.entries(window.fgHands).map(([k,v])=>[k,v.src]))}}'
  const imgs=await p.evaluate('('+fn+')('+JSON.stringify({bindings:Array.from({length:5},(_,i)=>({alias:id(i)}))})+')')
  for(const [k,img] of Object.entries(imgs))fs.writeFileSync(dest+k+'.png',Buffer.from(img.split(',')[1],'base64'))
 }finally{await browser.close()}

 for(const [sheet,n] of [['gear',20]]){
  const {data,info:{width:w,height:h}}=await sharp(dest+'fg-gear.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  // Partition by connected outlines so overhanging tips stay attached to the correct sprite.
  const labels=new Int16Array(w*h),q=new Int32Array(w*h)
  for(let i=0;i<w*h;i++){
    if(!data[i*4+3])labels[i]=-1
  }
  for(let k=0;k<w*h;k++){
   if(labels[k])continue
   let l=0,r=0,x=0,y=0
   function push(i){if(labels[i]===0){labels[i]=-1;q[r++]=i}}
   push(k)
   while(l<r){const i=q[l++];x+=i%w;y+=Math.floor(i/w);push(i-1);push(i+1);push(i-w);push(i+w)}
   if(r<75)continue
   const cols=5
   const j=Math.floor(x/r/w*cols)+cols*Math.floor(y/r/h*n/cols)
   for(let i=0;i<r;i++)labels[q[i]]=j+1
  }
  for(let i=0;i<n;i++){
   const out=Buffer.from(data)
   for(let k=0;k<w*h;k++)if(labels[k]!==i+1)out[4*k+3]=0
   const img=sharp(out,{raw:{width:w,height:h,channels:4}}).trim({threshold:1})
   if(!labels.includes(i+1))throw Error("Lost "+id(i))
   await img.resize(176,176,{fit:'contain',background:'#00000000'}).webp({quality:94}).toFile(dest+id(i)+'.webp')
  }
 }
}
pack().catch(e=>{console.error(e);process.exitCode=1})