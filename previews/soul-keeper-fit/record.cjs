const {join,inspect}=require('./check.cjs')
const fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const {p,b}=await join()
 try {
 await inspect(p)
 assert.ok(await p.evaluate(()=>window.sk?.loaded))
 const snap=async file=>p.screenshot({path:file+'.png'})
 const field=async file=>fs.writeFileSync(file+'.png',Buffer.from((await p.evaluate(()=>window.sk.cv.toDataURL())).split(',')[1],'base64'))
 const spawnX=await p.evaluate(()=>sk.wx)
 if(spawnX>3950&&spawnX<4610){await p.keyboard.down('KeyA');await p.waitForTimeout(Math.min(2350,(spawnX-3740)*3.8));await p.keyboard.up('KeyA')}
 await p.keyboard.down('KeyD');await p.waitForTimeout(230);await p.keyboard.up('KeyD')
 await p.waitForTimeout(1500);await snap('game')
 for (const code of ['F9','F8','F4','F6','F6','F4','F8','F9']){
  await p.keyboard.press(code);await p.waitForTimeout(110)
 }
 assert.ok(await p.evaluate(()=>Object.values(window.sk.opt).every(Boolean)))
 await p.keyboard.press('F2')
 await p.waitForTimeout(2200)
 await snap('wear')
 await p.keyboard.down('KeyD');await p.waitForTimeout(535);await snap('step');await p.keyboard.up('KeyD')
 await p.keyboard.down('KeyA');await p.waitForTimeout(765);await p.keyboard.up('KeyA')
 await p.keyboard.down('KeyD');await p.waitForTimeout(195);await p.keyboard.up('KeyD')
 await p.waitForTimeout(1250)
 await p.evaluate(async()=>{
  const cam=window.__upclassGame.scene.getScenes(true)[0].cameras.main
  cam.setZoom(3.48);cam.setFollowOffset(0,69)
 })
 await p.waitForTimeout(1250)
 await inspect(p)
 await field('idle')
 await p.evaluate(()=>{
  const chunks=window.chunks=[]
  const stream=window.sk.cv.captureStream(30)
  const recorder=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:12500000})
  recorder.ondataavailable=e=>chunks.push(e.data)
  window.stats=[]
  window.id=setInterval(()=>{const s=window.sk;stats.push([s.now,s.moving,s.face,s.wx,s.wy,s.state.wisp.x,s.state.wisp.y,s.pulse,s.r.near.ankle.x,s.r.far.ankle.x,s.m.a,s.m.f])},65)
  recorder.start(350)
 })
 await p.waitForTimeout(2580)
 for(const [key,duration,suffix] of [['KeyD',1150,'right'],['KeyA',2080,'left'],['KeyD',1040,'return']]){
    await p.keyboard.down(key);await p.waitForTimeout(610)
    await field(suffix);await p.waitForTimeout(duration-610)
    await p.keyboard.up(key);await p.waitForTimeout(suffix==='return'?1950:955)
 }
 const stats=await p.evaluate(async()=>{
   clearInterval(window.id);let finished=new Promise(r=>rec.onstop=r);rec.stop();await finished
   window.bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());return {n:bytes.length,frames:window.stats}
 })
 fs.writeFileSync('.local/track.json',JSON.stringify(stats.frames))
 const out=fs.openSync('.local/take.webm','w')
 for(let i=0;i<stats.n;i+=196608)fs.writeSync(out,Buffer.from(await p.evaluate(i=>{let str='';for(let l=i;l<i+196608;l+=8192)str+=String.fromCharCode(...bytes.subarray(l,l+8192));return btoa(str)},i),'base64'));fs.closeSync(out)
 const frames=stats.frames,walk=frames.filter(s=>s[1])
 console.log('record',stats.n,frames.length,'walk',walk.length,'faces',[...new Set(walk.map(s=>s[2]))])
 assert.ok(walk.some(s=>s[2]===-1)&&walk.some(s=>s[2]===1)&&frames.some(s=>!s[1]))
 await p.keyboard.press('F2')
 const report={tested:'Warrior',mode:'UPCLASS_PLAYTEST',idleFrames:frames.length-walk.length,walkingFrames:walk.length,seconds:frames.at(-1)[0]-frames[0][0],xRange:[Math.min(...frames.map(f=>f[3])),Math.max(...frames.map(f=>f[3]))],left:walk.some(f=>f[2]===-1),right:walk.some(f=>f[2]===1),wispRange:[Math.min(...frames.map(f=>f[6])),Math.max(...frames.map(f=>f[6]))],pulseRange:[Math.min(...frames.map(f=>f[7])),Math.max(...frames.map(f=>f[7]))]}
 fs.writeFileSync('checks.json',JSON.stringify(report,null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
