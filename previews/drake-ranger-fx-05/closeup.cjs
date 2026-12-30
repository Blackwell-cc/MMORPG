// Reuse the approved stage and the same three drawing functions as the local client.
const path=require('node:path'),fs=require('node:fs'),cp=require('node:child_process')
const out=path.resolve(process.argv[2]||path.join(__dirname,'dist'))
cp.execFileSync(process.execPath,[path.join(__dirname,'../drake-ranger-shot-04/build.cjs'),out])
const file=path.join(out,'index.html')
let page=fs.readFileSync(file,'utf8')
function edit(a,b){
  if(!page.includes(a))throw Error(a)
  page=page.replace(a,()=>b)
}
edit('ปิดเอฟเฟกต์','แสงมังกร')
edit('CLASS  II     /     04','CLASS  II     /     05')
edit('const r=shoot(c,Math.min(800,t),drake,bits)',`
  const shotTime=Math.min(800,t)
  const r=shoot(c,shotTime,drake,bits)
  if(drake&&!swap){
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
    if(t>=194&&t<free)chargeFX(c,r,t,calm)
    if(t>=free){
      const origin=base(free,true).serving
      const speed=166*Math.PI/76
      const impact=free+(state.range-origin.x-211)/speed
      const size=compare?.49:.64
      c.save()
      c.translate(origin.x,origin.y);c.rotate(origin.a*rad);c.scale(size,size)
      muzzle(c,(t-free)/235,calm)
      c.restore()
      c.save()
      c.translate(r.arrow.x,r.arrow.y);c.rotate(r.arrow.a*rad);c.translate(211,0)
      if(t<impact)flightFX(c,(t-free)*speed,(t-free)/1000,calm)
      else if(!compare){c.scale(size,size);impactFX(c,(t-impact)/310,calm)}
      c.restore()
    }
  }`)
edit('window.review={',fs.readFileSync(path.join(__dirname,'effects.js'),'utf8')+'\nwindow.review={')
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(file,page)
