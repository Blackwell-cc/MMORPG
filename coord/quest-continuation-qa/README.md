# G10.73 · ตรวจสมุดและการเลือกเส้นทาง

ใช้คอมโพเนนต์จริง QuestBoard/openQuestOffer/MainQuestControl กับ snapshotจำลอง ไม่ใช่การเล่นล่ามอนครบในbrowserหรือออนไลน์ ผลบริการ/SQLite/SDKห้องจริงดู [ส่งต่อ](../main-quest-continuation.md)

รัน `node --import tsx coord/quest-continuation-qa/run.mjs` จากrepository root ใช้Viteพอร์ต5187เฉพาะ127.0.0.1และปิดหลังจบ Chrome headlessปิดเสียงของprocess ไม่มีการติดตั้งใหม่หรืออ่านเซฟจริง

เครื่องอื่นตั้ง `QUEST_PLAYWRIGHT_PACKAGE` เป็นpackage.jsonของเครื่องมือPlaywrightที่ติดตั้งแล้ว, `QUEST_PUBLIC_DIR` เป็นpackages/client/publicของสำเนาภาพเดิม และ `QUEST_BROWSER_CHANNEL` ถ้าไม่ใช้Chrome ค่าเริ่มต้นตรงเครื่องQAนี้ ไม่แก้packages/dependencies

[report.json](report.json) ผ่าน6รายการ: ภูมิภาค1366×768/390×844/320×740 สำรวจ390×844/1920×1080 ไม่ล้นจอ คลิกและEส่งtrack2ครั้ง ไม่มีacceptหรือสร้างยอดเอง ไม่มีpage error/HTTP error ปุ่มหยุดนำทางเดิมและรอsnapshotจากserverก่อนเปลี่ยนเควส แยกจากการทดสอบ180ข้อ

![สมุดจอคอม](journal-desktop.png)
![เลือกเส้นทางบนจอเล็ก](regional-mobile.png)
![สำรวจแมพที่ยังไม่มีมอน](survey-desktop.png)
