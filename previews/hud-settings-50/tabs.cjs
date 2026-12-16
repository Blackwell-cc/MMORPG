// G15.17 additional stills for the selected A layout.
module.exports=({tabs,header,keys,icon,item,volume,toggle,listen,row})=>{
 const frame=(idx,html)=>`<aside>${tabs(idx)}<div class="forest"></div></aside>
   <section>${header(idx)}${html}</section>`
 const control=(text,key)=>row(text,keys(key))
 const setting=(title,info)=>row(`<div class="pref">${title}<small>${info}</small></div>`)
 return {
  sound:frame(1,`
   <div class="banner">${icon(1)}เสียงเกม ${keys('F7')}${toggle()}</div>
   ${volume(8,'เสียงรวม',70)}
   <h3>ระดับเสียงแต่ละประเภท ${listen}</h3>
   ${volume(1,'ต่อสู้และสกิล',80)}
   ${volume(17,'ฝีเท้า',35)}
   ${volume(14,'เก็บของและเลเวลอัป',60)}
   <div class="tip">กด “ลองฟัง” เพื่อฟังเสียงประเภทที่เพิ่งปรับ</div>`),
  controls:frame(2,`
   <div class="guide">
    <article><h3>${item(17)}เคลื่อนที่และต่อสู้</h3>
     ${control('เคลื่อนที่','W A S D')}
     ${control('เดินไปยังจุดที่เลือก','คลิกขวา')}
     ${control('โจมตีปกติ','คลิกซ้าย')}
     ${control('พุ่งหลบ','Shift')}
     ${control('ใช้สกิลในช่อง 1','Q')}
    </article>
    <article><h3>${item(13)}ทางลัด</h3>
     ${control('ใช้ช่องลัด','1–8')}
     ${control('คุยกับ NPC','E')}
     ${control('เก็บของ','F')}
     ${control('เปิดแผนที่','M')}
     ${control('เปิดหรือปิดเสียง','F7')}
    </article>
   </div>
   <div class="keyhint"><img src="../../art/proposals/growth-v109/skill-sweep.png">
    <div>เปลี่ยนสกิลที่กดด้วย Q<small>ลากสกิลที่เรียนแล้วมาวางในช่อง 1 ของแถบลัด</small></div>
    ${keys('Q')}<span>หรือ</span>${keys('1')}
   </div>`),
  gameplay:frame(3,`
   <div class="field">
    <div class="tag">ตัวอย่างการต่อสู้</div>
    <div class="hero"><img class="dodge" src="../../art/proposals/hud-v95/dodge-th.png"><img class="warrior" src="../../art/final/warrior-v8/idle.png"></div>
    <div class="target"><span>สไลม์ใบอ่อน</span><img src="../../art/final/warrior-preview/slime.png"></div>
   </div>
   <h3>ข้อมูลระหว่างต่อสู้</h3>
   ${setting('แสดงชื่อมอนสเตอร์','แสดงชื่อเหนือหลอดเลือดของมอนสเตอร์ที่เลือก')}
   ${setting('วงแหวนใต้เป้าหมาย','เน้นมอนสเตอร์ที่กำลังโจมตี')}
   ${setting('แจ้งเตือนเมื่อหลบสำเร็จ','แสดงคำว่า “หลบ” เหนือตัวละครเมื่อหลบการโจมตีได้')}`)
 }
}
