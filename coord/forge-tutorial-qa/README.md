# G8.44 / G10.80 · หลักฐานหน้าตีบวกและเควส

ใช้ D2Shop/BronForge/openQuestOffer/initTouchUi จริงกับกระเป๋าจำลอง ไม่ใช่การเล่นออนไลน์ ผลผ่านห้องจริงด้วยSDKอยู่ใน packages/server/test/equipment/forge-tutorial-network.test.ts

รัน `node --import tsx coord/forge-tutorial-qa/run.mjs` จากroot ใช้Chrome headlessเงียบและViteเฉพาะ127.0.0.1:5188 ปิดเองหลังจบ ไม่แตะเซฟจริง ไม่ติดตั้งdependencies

เครื่องอื่นตั้ง QUEST_PLAYWRIGHT_PACKAGE ไปที่package.jsonของPlaywrightที่ติดตั้งแล้ว และ QUEST_PUBLIC_DIR ไปที่publicภาพเต็มของrepository ใช้ภาพเดิมของเกมทั้งหมด หน้าQAต้องมีภาพUIและไอคอนวัตถุดิบตามbranchนี้

[report.json](report.json) ตรวจจอ1366×768กับ390×844: รับ/ส่งเควส, วัตถุดิบสองกลุ่มใช้หลายชนิดรวม8, กองล็อก30ไม่นับ, โอกาส100%/50เหรียญ, รายการวัตถุดิบครบไม่ถูกแถบค้างบัง, ส่งคำขออย่างเดียวไม่ลดของในclient และแสดงค่าสวมจริงของดาบดรอป8→9 มีภาพ7กรณี ไม่มีpage/HTTPerrorเมื่อไฟล์ภาพครบ

![สูตรที่บรอน](forge-desktop.png)
![รายการวัตถุดิบบนมือถือ](alternatives-mobile.png)
![หน้ารับเควส](accept-mobile.png)
![ค่าจริงของดาบดรอปก่อน–หลังตี](drop-gear-preview.png)
