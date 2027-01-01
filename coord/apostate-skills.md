# G5.233 · Apostate ครบชุด · 1 มกราคม 2027
Codex ทำต่อจาก a2cb77ee6 ในสาขารวมงาน Cleric codex/dawn-wings ตามผังที่เจ้าของรับ ใช้ shared/data/cleric*, server/rooms/cleric-light และ apostate, client/playtest/cleric-light และ dawn-panel, art/hud/skill-sprite, art/world/cleric* และ previews/cleric-ii-game พร้อมเทสต์ สกิล cleric.wail, grave, harvest, pact, guilt, devour, delirium, bloodmoon เพิ่มชนิดส่งผลใน cleric.light เฉพาะห้องทดลอง ไม่เปลี่ยน NPC รหัสไอเทม รุ่นฐานข้อมูล สูตรดาเมจกลางหรือเบต้า

## ทดลองเกมเต็มเฉพาะในเครื่อง
- รัน `node --import tsx previews/cleric-ii-game/apostate.mts` แล้วเปิด [Apostate](http://127.0.0.1:5588/?cleric=1&port=2858&slot=apostatefull) แยกเซฟ apostatefull รับขวด MP เล็ก 80 ใหญ่ 80 ครั้งเดียวต่อเซฟ ช่อง 8 ใช้ขวดเล็ก กด K อัปสกิล
- ชุดเริ่มต้นห้องทดลอง อัปสกิลครบ กด 4 ทำสัญญา แล้ว 1 → 2 → 1 → 3 กับฝูงซ้าย HP 10 เท่า ติดตรา 3 ขั้นแล้วดึงวิญญาณกลับตะเกียง เดินขวาเทียบกับสไลม์ปกติ กด 5 ทดสอบศัตรูสูงสุด 12 ตัว 4 ระลอกแล้วระเบิด G5.234 แยกคลื่นที่พื้นออกจากตำแหน่งดวงจันทร์ขณะลอย
- เซิร์ฟเวอร์คิดตราแยกผู้ร่ายและรอบเกิด 6 วินาที ดาเมจทุกวินาที ค่าทดลองดูดชีวิตจากการระเบิดคิดจาก HP สูงสุด 1% ต่อเป้าหมาย บวก 0.5% ต่อขั้นที่ใช้ คูณโบนัสก่อนจำกัดที่ 8% สำหรับกระชากวิญญาณและ 10% สำหรับจันทร์โลหิต
- ตรวจเกมเต็มใน Chrome กดครบ 5 ท่า ใช้ขวด MP ช่อง 8 อัปท่าใหญ่ 3 → 4 และยืนยันผลจากห้องจริง ทดสอบอัตโนมัติ 60 ข้อรวม Cleric และ Dawn Bishop มี 7 ข้อใหม่ใน `previews/cleric-ii-game/apostate.test.mts` รันด้วย `node --import tsx --test previews/cleric-ii-game/apostate.test.mts`
- ส่งต่อ G5.11 ให้หัวหน้าตรวจการรวมและสมดุลก่อนเชื่อมการเปลี่ยนอาชีพถาวร ยังไม่มีการเปิดให้ผู้เล่นจริงหรือส่งข้อมูลทดลองเข้าเบต้า
