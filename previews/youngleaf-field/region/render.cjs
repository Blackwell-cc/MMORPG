const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  await p.goto(pathToFileURL(__filename).href)
  await p.setContent(`<!doctype html><html lang="th"><meta charset="utf-8"><base href="${pathToFileURL(__dirname+'/').href}">
<style>
@font-face{font-family:P;src:url(../../field-hud/prompt/Prompt-SemiBold.ttf)}
*{box-sizing:border-box}body{height:100vh;margin:0;background:#21372a url(region.png) center/cover no-repeat;overflow:hidden;font:23px P;color:#fff5d9}
header,footer,.name,.title{position:absolute;border:2px solid #dfb869;box-shadow:0 0 0 2px #19251d,0 5px 14px #101c1a66;border-radius:14px 6px;background:linear-gradient(#214d42,#132e29);padding:9px 20px}
header{left:34px;top:28px;font-size:30px}header span{color:#ffdf98;margin-left:24px;font-size:20px}
.shot{position:absolute;left:496px;top:355px;width:640px;height:360px;border:3px solid #ffdd83;box-shadow:0 0 0 2px #54391c,0 0 0 2000px #132a262b,inset 0 0 0 2px #54391c}
.title{left:50%;transform:translateX(-50%);bottom:-30px;white-space:nowrap;background:#ffdf98;color:#30251b;font-size:22px}
.corner{position:absolute;width:36px;height:36px;border:7px solid #fff6d4;border-width:7px 0 0 7px;left:-5px;top:-5px}
.corner:nth-child(2){left:auto;right:-5px;transform:rotate(90deg)}
.corner:nth-child(3){top:auto;bottom:-5px;transform:rotate(270deg)}
.corner:nth-child(4){top:auto;left:auto;bottom:-5px;right:-5px;transform:rotate(180deg)}
.name{font-size:22px;transform:translateX(-50%);border-radius:9px;padding:6px 17px}
.name:before{content:'';position:absolute;left:calc(50% - 8px);top:-10px;width:14px;height:14px;transform:rotate(45deg);background:#ffda7d;border:2px solid #49351d}
footer{right:30px;bottom:26px;font-size:20px}
footer span{color:#ffda83}
</style><div class="shot"><div class="corner"></div><div class="corner"></div><div class="corner"></div><div class="corner"></div><div class="title">มุมกล้องตัวอย่าง · ลานต้นไม้สองฤดู</div></div>
<header>ทุ่งใบอ่อน<span>ผังพื้นที่เบื้องต้น</span></header>
<div class="name" style="left:218px;top:208px">ทางเข้าถ้ำ</div>
<div class="name" style="left:1656px;top:227px">ประตูเมืองหลัก</div>
<div class="name" style="left:1510px;top:752px">ทุ่งล่ามอนสเตอร์</div>
<footer><span>ขนาดสมมติ</span>　กว้าง 3 หน้าจอ × สูง 3 หน้าจอ</footer></html>`)
  await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({path:__dirname+'/scale.png'})
 }finally{await b.close()}
})()
