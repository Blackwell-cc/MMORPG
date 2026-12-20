# G10.53–55 · รางวัลตั้งตัวและเรื่องหลักบทต่อ

20 ธันวาคม 2026 · เจ้าของรับหน้าตาpreviewและสั่งเชื่อมยาHPเล็ก10 MPเล็ก10 เงิน60 พร้อมทดสอบรับซ้ำไม่ได้ และให้เขียนเควสหลักต่อโดยแจกน้อยกว่าชุดตั้งตัว

| ส่วน | สาขาและผู้ถือ | ขอบเขต |
|---|---|---|
| ข้อมูล/บท/กระดาน | root Codex codex/quest-starter-rewards | data/Quest coordและtask-board ไม่แก้packages |
| server/shared | ทีม Codex codex/quest-starter-rewards-server | packages/server packages/shared และผลทดสอบ ไม่แก้client/data/Quest/board |
| หน้าจอ/บท/สมุดเควส | ทีม Codex codex/quest-starter-rewards-ui | packages/clientและหลักฐาน ใช้contract/backend ไม่แก้shared/server/data/Quest/board |
| ตรวจรวมโค้ดเกม | หัวหน้า Claude | รับDraft PRกับผลก่อนรวม ไม่deployจากรอบนี้ |

ฐานทุกสาขาจาก main dcfb5881 รักษางานNovice/อุปกรณ์/เสียง/การเริ่มเกมทั้งหมด ไม่ใช้D:/MMORPGเขียนงาน ใช้สำเนาที่ตนถือ ตรวจroot/remoteก่อนแก้ เวลาจัดเตรียมworktreeให้ใช้sparse checkoutหลีกเลี่ยงสำเนาภาพหลายGB ไดรฟ์Dเหลือไม่มาก ห้ามinstallแพ็กเกจซ้ำหรือแตะเซฟออนไลน์

เปลี่ยนเฉพาะรางวัลส่งเควสแรก แทนHP2และ8เหรียญ ไม่เพิ่มรางวัลอีกสาย EXP30 Job15เดิม เป้าสไลม์3 เก็บขายเยลลี่1 การรับประกันเยลลี่เดิม เควส2–6คงเดิม UIใช้กรอบและไอคอนเดิมตามG10.52 จัด3ช่องEXP/Job/เงินกับ2ช่องยาได้ตามภาพที่รับแล้ว

ตัวละครที่จบเควสแล้วต้องยังจบและรับซ้ำไม่ได้หลังอัปเดต ไม่แก้ledgerเดิมเพื่อแจกเพิ่มย้อนหลัง การชดเชยถ้ามีเป็นคำสั่งอีกขั้น ไม่เปิดรางวัลอัตโนมัติให้ผู้จบแล้ว

ตรวจขั้นต่ำ actualSQLite+networkถ้าเป็นไปได้: รอบแรกได้10/10/60พอดี กดซ้ำrequestเดิมและใหม่/พร้อมกัน/เข้าใหม่/ปิดเปิดserverไม่เพิ่ม;ก่อนครบไม่จ่าย;fullbagหรือtransactionล้มไม่เกิดของครึ่งชุดและกลับส่งได้ครั้งเดียว;oldcompletedไม่รับเพิ่ม;รับตอนแรก/ส่งตอนแรก/สมุด/บท/เควสถัดไปแสดงค่าตรงกัน

Rootจะsync canonicalและเอกสารตามผล ผู้ทำโค้ดแจ้งSHA/pointerให้rootรวมDraft PRเดียว ไม่รวมmainเอง ไม่ส่งข้อความนอกแชต ไม่deploy อาชีพ/เพดาน/พื้นที่ใหม่ไม่เปิดจากงานเนื้อหาG10.54

## ผลพร้อมตรวจรวม

[Draft PR #10](https://github.com/Blackwell-cc/MMORPG/pull/10) รวมserver/shared/clientกับcanonicalของรางวัลชุดใหม่แล้ว ยังไม่รวมโค้ดเกมเข้าmain ไม่deploy โค้ดbackendที่5b172dd5 client43626768 และผลทั้งสองทีมถูกรวมในสาขา codex/quest-starter-rewards-ui

- รางวัลจริงผ่านTown/Field+SQLite: รับเควส ล่า เก็บ ขาย ส่ง ได้HP10/MP10/เงินรางวัล60/EXP30/Job15 เงินขายเยลลี่2แยกจากรางวัล
- serverfocused67/67หลังcanonical+regen ผ่านrequestเดิม/ใหม่/พร้อมกัน/restart/re-entry/ก่อนครบ/fullbag/rollbackMPที่เป็นไอเทมที่สอง/ผู้จบเก่ารับเพิ่มไม่ได้ ไม่มีschemaหรือledgerใหม่
- clienttypecheck/sourcebuildและfocused38/38ผ่าน หน้ารับ/ส่ง/สมุด/คำพูดมีนาใช้rewardconstantเดียวกัน ชื่อแรกในสมุดตรงที่รับแล้ว UIใช้5ช่องเดิมภาพเดิม
- actual-client-component browserfixture12กรณี รับ/ส่ง/สมุดพร้อมส่ง/ประวัติ×1366/1920/390ผ่าน เปิด/ปิด/Eค้างไม่ส่ง ยืนยันexplicitครั้งเดียว ไม่มีpageerror ส่วนนี้ไม่ใช่browserจ่ายจริงใช้ผลnetworkSQLiteประกอบ
- fullserver807ก่อนregen: ผ่าน796 fail2 skip7 TODO2 ไม่อ้างว่าทั้งชุดผ่าน failmanifestที่sparseขาดเติมแล้วyoungleafผ่านใน67ล่าสุด อีกfailอัตราno-dropของmimicLv31ยืนยันซ้ำบนฐานdcfb5881เองได้14.3%คาด35.8% ติดตามG6.75/G6-c2 ไม่เกี่ยวการเปลี่ยนรางวัล
- sourcebuildที่sparseมีwarningpublicURLบางภาพและchunkเดิม ไม่ใช้artifactนั้นdeploy ต้องbuildกับassetsครบตามขั้นตอนทีม ปิดChrome/Viteที่เปิดเพื่อทดสอบแล้ว ไม่เปลี่ยนเสียงระบบ

[รายงานbackendและคำสั่ง](https://github.com/Blackwell-cc/MMORPG/blob/89e6b6bd6278278179a427a28f431072e7fd3881/coord/quest-starter-reward-backend-result.md) · [รายงานUI/fixture/ภาพ](https://github.com/Blackwell-cc/MMORPG/blob/89e6b6bd6278278179a427a28f431072e7fd3881/coord/starter-reward-ui/README.md)

## บทต่อที่สร้างแล้ว

G10.54 [รอยทางในป่าโพรงไม้ ตอน7–12](../data/Quest/hollowwood-story/README.md) ต่อจากรายงานเดิม54คิวหลัก+2คิวเสริม ใช้มอนเดิม20ตัวตามช่วง10–15 ไม่เฉลยว่าใครเขียนรอย ทุกตอนมีรางวัลขนาดเล็กเงิน12–24และยาแต่ละชนิด0–1ขวด ตัวเลขใหม่เป็นข้อเสนอทดสอบสมดุล ไม่อ้างว่าเจ้าของเลือกตัวเลขรายตอนแล้ว ยังไม่เปิดruntime/คลาส/เพดาน/แมพ

ตรวจข้อมูลด้วยnode data/Quest/main-story/export-dialogue.mjs --check, verify.mjs, progression-revision.verify.mjs และnode data/Quest/hollowwood-story/verify.mjs ผ่าน คง189คิวเดิมและรางวัลตอน2–6เดิม แพ็กเกจบทป่าruntimeEnabled=false และยังไม่มีtypeId/พิกัดที่ผูกกับเซิร์ฟเวอร์ จึงแยกงานG10.55ไว้ก่อน

ส่งต่อG10.53ให้Claudeตรวจรวมcanonicalกับruntime/generatedพร้อมกัน ห้ามรวมdataรางวัลหรือคิวใหม่ขึ้นmainเดี่ยว ๆ ให้testparityล้ม ส่วนเอกสาร/บทต่อที่ยังไม่เปิดruntimeเผยแพร่แยกได้ ติดตามG10.55 G10.2 G10.27 G10.39 G10.44 G18.5/G18.7 และbaselineG6.75 ไม่มีการแจกย้อนหลังหรือเปลี่ยนข้อมูลผู้เล่นจริงจากงานนี้

## ข้อเสนอปรับจำนวน · G10.56

เจ้าของขอเพิ่มระยะออกล่าหลังอ่านบทต่อ ดู [สัดส่วนเสนอใหม่](../data/Quest/quest-pacing-revision.md) ผลทดสอบG10.53ข้างต้นยังเป็นจำนวนเดิม ไม่ใช่ผลทดสอบเป้า5/10/20ใหม่ รางวัล10HP/10MP/60ไม่เปลี่ยนและเยลลี่ยังต้องรับประกันใน3ตัวแรกเมื่อเชื่อมG10.57
