# G6.143 · เขี้ยวเตาหลอม Lv.35 บนตัวละครทั้งห้า

31 ธ.ค. 2026 · เจ้าของรับ [ไอคอนและของดรอป G6.142](../watchtower-loot/) แล้ว ภาพสวมชุดผ่านแล้ว ต่อ [G6.147](../watchtower-loot/README.md#g6147) ในห้องแยก

![ภาพเทียบห้าอาชีพ](comparison.png)

[แมพหอคอยพร้อม HUD](field.jpg) · [หน้าต่างตัวละคร Warrior](character.jpg) · [ท่าโจมตี](attack.png) · [คทา Mage](mage-staff.png) · [คทา Cleric](cleric-staff.png) · [หน้าจอแคบ](mobile.png)

- ผู้เล่น Warrior กับบอท Mage, Archer, Assassin และ Cleric ใช้ระบบเก็บของและสวมใส่ของเกมในห้องแยก ตัวละคร Lv.35 ได้อุปกรณ์เกรด I เพื่อเทียบค่าสเตตัสโดยไม่มีออปชันสุ่ม
- รัดเกล้า เกราะ กางเกงและอาวุธหลักนับโบนัสเซ็ต 4 ชิ้น มือรองกับแหวนแยกจากจำนวนชิ้น แหวนเพิ่มตัวคูณช่วง BREAK อีก 6 จุดเปอร์เซ็นต์
- Warrior จับดาบและถือโล่บังมือรอง Archer สะพายแล่งคู่กับธนู Assassin แยกมีดแต่ละมือ Mage และ Cleric ใช้คทากับตำราร่วมกัน แหวนดูในหน้าต่างตัวละคร

## วิธีเปิดจากรากโปรเจกต์

หลังติดตั้ง dependencies เปิด PowerShell สองหน้าต่าง หน้าต่างแรกเปิด [ห้องเทียบชุดและสลับท่า](http://127.0.0.1:19654/playtest/furnace-fit.html)

```powershell
node tools/furnace-room.mjs
```

หน้าต่างที่สองเปิด [ห้องเล่นหอคอย](http://127.0.0.1:5398/) บนเครื่องเดียวกัน เลือกทีม 5 คน เฟส 1 เดินด้วย WASD แล้วคลิกบอสเพื่อเริ่มสู้ ปิดด้วย Ctrl+C เมื่อจบการทดสอบ

```powershell
$env:UPCLASS_HOLLOWWOOD="1"
$env:UPCLASS_WEST_FIELDS="1"
$env:PRACTICE_BOSS="boar"
$env:FURNACE_FIT="1"
$env:OAK_PORT="2698"
node --import tsx tools/oak-private/server.mts
```

## วิธีตรวจ

- รัน `node --import tsx --test packages/client/test/furnace-fit.test.ts` ตรวจค่าอุปกรณ์ 12 รายการเทียบข้อมูลที่อนุมัติ ช่องสวม โบนัสและการส่งข้อมูลภาพ
- ใช้ Chrome กับ Playwright หากติดตั้งภายนอกให้กำหนด `UPCLASS_PLAYWRIGHT` เป็น path ของแพ็กเกจ จากนั้นรัน `node tools/check-queen-room.mjs --furnace` ตรวจการถอดใส่ 5 ชิ้นที่เห็นบนตัวต่ออาชีพ รวม 25 กรณี ตรวจท่าทางและแนวคทา
- ขณะไม่มีคนอยู่ในห้องซ้อม ใช้ `$env:OAK_PORT="2698"` แล้วรัน `node tools/check-furnace-live.mjs` เพื่อจับภาพสนามและหน้าต่างตัวละครใหม่
- ตรวจชนิดข้อมูลและชุดทดสอบที่เกี่ยวข้องผ่าน 37 รายการ รอบนี้เปิดเฉพาะเครื่องทดสอบ เซฟจริงและเซิร์ฟเวอร์สาธารณะคงเดิม G6.147 ต่อระบบรางวัลแล้ว ตรวจ G17.3 ก่อนรอบปล่อยรวม
