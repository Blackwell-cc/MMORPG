**G9.111 · ธารน้ำแข็งมงกุฎขาว N-03** รับแล้วและผลิตจริง · [ใบส่งงานและภาพ](whitecrown-glacier.md) · โซนน้ำแข็งเต็มตัว World Map V8 พร้อมพื้นที่บอสสำรอง

**G9.110 · ช่องผาพายุเหมันต์ V3** รับแล้วและผลิตจริง · [ใบส่งงานและหลักฐาน](winterstorm-pass.md) · ใช้ชิ้นภาพแยก พื้นแยก พายุหิมะ ลานบอสสำรอง และ World Map V7

**G9.109 · พื้นรายละเอียดครบ 22 แมป (รับแล้ว 27 ธ.ค. 2026)** เจ้าของรับหลักการพื้นศาลาม่านเงาและให้ใช้กับทุกพื้นที่ ชุด Image Gen 20 วัสดุ, ไฟล์พื้นจริง ต้นฉบับ และหลักฐานทดสอบอยู่ใน [ใบส่งงาน](world-ground-detail.md) เปิดเบต้ารุ่น 443158f8 แล้ว

# UPCLASS Online · ภาพที่เลือกและไฟล์สำหรับทำงานต่อ
## Loading Screen และโลโก้ · S24 (27 ธันวาคม 2026)

**รับแล้ว 27 ธ.ค. 2026:** เจ้าของอนุมัติโลโก้ [Poster Match R3](../art/proposals/logo-reference-r3/README.md) และภาพ 02 ทุ่งใบอ่อน, 03 ป่าโพรงไม้ (รอบ 2), 04 ถ้ำผลึก, 05 ค่ายกระโจม, 06 ที่ราบอัสนีบาต (รอบ 2) ให้ลองใช้ชุดนี้ก่อน ภาพ 01 หมู่บ้านนักผจญภัยรอบแก้ไขไม่ผ่านและตัดออกจากชุด runtime · ใช้ไฟล์หมู่บ้านเก่า Loading A ที่รับก่อนหน้าเป็น fallback เมื่อยังไม่ทราบแมพหรือแมพไม่มีภาพเฉพาะ · [รายงานเชื่อมจริงและโค้ด](loading-screen-release.md) · โปรดใช้ master `packages/client/src/art/brand/upclass-online.webp` (ไบต์เดียวกับไฟล์ R3 ที่เจ้าของรับ) และเงาที่ฝังในโลโก้เดียวกันทุก UI
**อัปเดตเจ้าของ 27 ธ.ค. รอบถัดมา:** โลโก้ทองแชมเปญ R2 ยังไม่ผ่าน เพราะสี เงา และช่องไฟต่างกับโปสเตอร์ที่แนบ เจ้าของขอโฟกัสเฉพาะโลโก้ก่อน และยืนยันใช้ AI สร้างใหม่จากเรฟโดยตรง ทีมเลือก [Logo Poster Match R3](../art/proposals/logo-reference-r3/README.md) จากการเทียบ 3 แบบที่ขนาดใช้งานจริง กลุ่มพิกเซลหน้าทองครีม RGB ใกล้จุดอ้างอิง และทดลองบนหลายพื้นด้วยไฟล์เดียวกัน · รอตรวจรับ [PNG](../art/proposals/logo-reference-r3/upclass-online-poster-match.png) / [WebP](../packages/client/src/art/brand/upclass-online-poster-match.webp) · พักการแก้หรือเชื่อม Loading Screen และไม่สลับไฟล์โลโก้เกมจนกว่าจะได้ข้อเลือกใหม่

- **ยืนยันแล้ว:** เจ้าของรับภาพพื้น 02 ทุ่งใบอ่อน, 04 ถ้ำผลึก, 05 ค่ายกระโจมจาก [รอบ 1](../art/proposals/loading-screens-round1/README.md) ให้รักษาภาพเดิม ส่วน 01 ดาบงอ/หัก, 03 จุดหมายของ Archer สื่อความหมายไม่พอ, 06 ใบหน้าผิดทิศ ต้องแก้และให้เจ้าของตรวจใหม่
- **มาตรฐาน QC ภาพโปรโมตและหน้าโหลดของ UPCLASS:** ตรวจเต็มขนาดก่อนส่งทุกภาพ โดยเฉพาะแนวต่อเนื่องของด้าม–โกร่ง–ใบดาบ, สายและคันธนู, จุดจับมือ/โล่, รูปทรงอุปกรณ์, แนวตา/ใบหน้าและทิศทางลำตัว ตรวจว่าตัวละครมีจุดหมายและองค์ประกอบเล่าเรื่อง มีความหลากหลายในการวางโลโก้ ตัวละคร และจุดโฟกัสตามฉาก ห้ามส่งภาพที่พบข้อผิดพลาดดังกล่าวโดยไม่แก้
- **ยืนยันแนวสี:** เจ้าของเลือกโลโก้จาก [โปสเตอร์ Closed Beta](../art/proposals/marketing-first-post/facebook-closed-beta-50.png) สีทองแชมเปญอ่อน/ครีมและตราเขียวเข้มสำหรับสร้างโลโก้ใหม่ ใช้ [PNG โปร่งใส](../art/proposals/loading-screens-round2/brand/upclass-online-champagne.png) และ [WebP สำหรับเกม](../packages/client/src/art/brand/upclass-online-champagne.webp) ใน [ชุดภาพรอบแก้](../art/proposals/loading-screens-round2/README.md) เป็นข้อเสนอรอตรวจรับไฟล์โลโก้และเลย์เอาต์ใหม่ก่อนเปลี่ยน UI ที่ใช้จริง

## ศาลาม่านเงา · G9.95–96

เจ้าของรับ [ภาพ](../art/final/shadowveil-pavilion/selected.png) ให้สร้างและเปิดเกมจริง · [ผังจากเกม](../previews/shadowveil-pavilion/overview.jpg) · [รายละเอียดและผลตรวจ](shadowveil-pavilion.md) · codex/shadowveil-pavilion รอ Claude Code ตรวจรวม main

## ลานผาอัคนี V3 · G9.93–94

เจ้าของรับ [ภาพ V3](../art/final/embercliff-flats/selected.png) ให้สร้างฉากและเปิดเกมจริง · [ผังที่ประกอบ](../previews/embercliff-flats/overview.jpg) · [รายละเอียดและวิธีตรวจ](embercliff-flats.md) · codex/embercliff-flats รอตรวจรวม main

## แอ่งเกลือเหมันต์ V3 ป่าสนหนาว · G9.91–92

เจ้าของรับ [ภาพ V3](../art/final/frostglass-basin-v3/selected.png) ให้สร้างและเปิดเกมจริง ใช้ [ผังจริง](../previews/frostglass-forest-v3/overview.webp), [ชิ้นส่วนและผลตรวจ](frostglass-forest-v3.md) · codex/frostglass-forest-v3 รอ Claude Code ตรวจรวม main

## แอ่งเกลือเหมันต์ E-05 · G9.89–90 (ภาพเดิม)

เจ้าของรับ [ภาพคู่กับ World Map](../previews/e05-frost-concept/proposal.jpg) ให้สร้างแมปธาตุน้ำแข็งต่อจากสุสานเรือ ใช้ [ต้นฉบับ](../art/final/frostglass-basin/selected.png) และ [ภาพจากผังเกม](../previews/frostglass-basin/overview.jpg) ส่งต่อพร้อมโค้ด ประตู และวิธีตรวจใน [ใบส่งมอบ](frostglass-basin.md) บน codex/frostglass-basin รอ Claude Code ตรวจรวม ยังไม่เปิดเบต้า


## Novice B · ชุด มือ และคอที่อนุมัติแล้ว

เจ้าของรับรอยต่อคอสั้นกับปกวีตาม [ภาพเทียบ](novice-neck-proof/neck-reference.png) ที่ commit `3734878b` แล้ว ทดสอบเองผ่าน ให้ใช้ในเกมจริงโดยไม่ทดสอบซ้ำ รวมกับชุดและมือ V2 ที่รับก่อนหน้า รักษาหน้า โครง ท่า และชิ้นส่วนอื่นเดิม ใช้ชิ้นภาพ `neckCollar.png` และ `torsoWorn.png` ใน `packages/client/public/art/novice-b-items/` พร้อม source/crop/hash จาก `art/raw/novice-neck-v3/` ดู [ใบส่งรวมและงานต่อ](novice-approved-release.md) โค้ดอยู่สาขา `codex/novice-outfit-b` รอ Claude รวมเข้า main ยังไม่ยืนยันการเผยแพร่บนเซิร์ฟเวอร์ออนไลน์


**มาตรฐานส่งต่อ UI ตามคำขอเจ้าของ 16 ธ.ค. 2026** แนบโค้ดและคอมโพเนนต์ที่ใช้จริงในการทำตัวอย่าง ประกบสไตล์ ขนาดและสูตรสเกล ภาพ ไอคอน ฟอนต์ สิทธิ์ใช้งานที่เกี่ยวข้อง และวิธีทดสอบ พร้อมแยกภาพรอตรวจจากภาพที่รับแล้ว ตัวอย่าง [ชุดกิลด์](../previews/guild-window/kit/README.md) ใช้ข้อมูลจำลองโดยแยกสัญญาเชื่อมระบบ

16 ธ.ค. 2026 · Codex · `codex/approved-handoff` ฐาน `6cbcaa6` · [กระดานงาน](../task-board.md) · [ข้อมูล 18 หมวด](../data/) · [คลังภาพ](../art/) · [รายการพรีวิว](../previews/)

**ประกาศสำหรับ Claude Code และแชททีม** ก่อนเริ่มงานให้ตรวจแถวเปิดในกระดานและดูหน้าที่มีใน [ไคลเอนต์](../packages/client/src/ui/) ก่อน ใช้ภาพและโค้ดที่ตรงกับตัวเลือกด้านล่าง เมื่อเจ้าของเลือกงานใหม่ ให้ส่งภาพที่เลือกพร้อมไฟล์ต้นฉบับ โค้ดที่ทำเสร็จแล้ว วิธีทดสอบ และปรับงานต่อในกระดานรอบเดียวกัน แยกข้อเสนอที่ยังรอตรวจ เก็บงานระหว่างทำไว้กับผู้รับผิดชอบตาม [วิธีทำงานร่วมกัน](../docs/github-workflow.md)

## การสวมอุปกรณ์

20 ธ.ค. 2026 · [G7.86 ภาพสวมหมวกที่เจ้าของเลือก](g7-86-approved/) · หมวกเมจ หมวกเหล็ก และฮู้ด บน Mage, Warrior, Archer ใช้ตรวจเลเยอร์ร่วมกับผมทั้ง 18 ทรง รอภาพจากเกมจริง

## เส้นทางผู้เล่นใหม่

**ข้อตกลงล่าสุด 16 ธ.ค. 2026** รับ [วิธีเล่นและการรับเควส V110](quest-flow-v110.md) เท่านั้น คงเกมเพลย์และอินเตอร์เฟซปัจจุบันของ Claude Code เริ่มที่หมู่บ้าน สมัครกิลด์ → สวมอุปกรณ์ → ซื้อยา → ออกล่าและเก็บของ → กลับเมืองขาย → ส่งเควสที่กิลด์เป็นขั้นจบ ไม่บังคับเปิดคลัง ไม่ใช้หน้าฝึกหรือปุ่มข้ามขั้นของ V109

ภาพในตารางเป็นประวัติการเลือกแต่ละชิ้น [ธงกิลด์ A](../previews/tutorial-finish/A.jpg) เป็นแบบจบที่เคยเลือก หากใช้ให้แสดงครั้งเดียวหลังส่งเควสสำเร็จ ไม่มีการจบตอนสวมอุปกรณ์

| งาน | ภาพที่เลือก | ไฟล์ที่ใช้ต่อ | งานระบบ |
|---|---|---|---|
| G1.8 ลงทะเบียน | [A](../previews/guild-name/A.jpg) | [ตัวสร้างภาพ](../previews/guild-name/render.cjs) · [CSS](../previews/guild-name/style.css) | [G1.2](visual-handoff-guild-name.md) |
| G10.5 ล่าครั้งแรก | [B+C](../previews/first-hunt/BC.jpg) | [ตัวสร้างภาพ](../previews/first-hunt/render.cjs) · [CSS](../previews/first-hunt/style.css) | [G10.2](visual-handoff-first-hunt.md) |
| G10.6 กลับเมือง | [เก็บของ](../previews/hunt-return/01-pickup.jpg) · [ประตู](../previews/hunt-return/02-gate.jpg) · [เปิดร้าน](../previews/hunt-return/03-market.jpg) | [ฉากและ HUD](../previews/hunt-return/render.cjs) · [CSS](../previews/hunt-return/style.css) | [G10.2](visual-handoff-hunt-return.md) |
| G10.7 ในเมือง | [ขาย](../previews/town-tutorial/01-sell.jpg) · [ซื้อยา](../previews/town-tutorial/02-buy.jpg) · [สวม](../previews/town-tutorial/03-equip.jpg) | [ตัวสร้างภาพ](../previews/town-tutorial/render.cjs) · [CSS](../previews/town-tutorial/style.css) | [G10.2](visual-handoff-town-tutorial.md) |
| G10.8 จบบทสอน | [A ธงกิลด์](../previews/tutorial-finish/A.jpg) | [designs.A](../previews/tutorial-finish/render.cjs) · [CSS](../previews/tutorial-finish/style.css) · [ตรากิลด์](../art/final/quest-ui-v71/guild-crest.png) | [G10.2](visual-handoff-tutorial-finish.md) |
| G8.14 คลังอิสระ | [A](../previews/storage-ui/A.jpg) · [เปิดเอง](../previews/town-tutorial/04-deposit.jpg) | [ตัวสร้างภาพ](../previews/storage-ui/render.cjs) · [CSS](../previews/storage-ui/style.css) · [หน้าต่างเดิม](../packages/client/src/ui/storage-window.ts) | [G8.19](visual-handoff-storage.md) |
| G3.4 ฟื้นในทุ่ง | [C ผู้รักษา](../previews/field-revive/C.jpg) | [ตัวสร้างภาพ](../previews/field-revive/render.cjs) · [CSS](../previews/field-revive/style.css) | [G3.6](visual-handoff-field-revive.md) |
| G15.6 เสียง | [B แยกกลุ่ม](../previews/sound-settings/B.jpg) | [ตัวสร้างภาพ](../previews/sound-settings/render.cjs) · [CSS](../previews/sound-settings/sheet.css) | [G15.5 รวมแล้ว](visual-integration-g155.md) · [แถบย่อ G15.8](visual-handoff-sound-strip.md) |

ภาพนิ่งเป็นแบบอ้างอิง รูปที่มี HUD และตัวเลขตัวอย่างไม่ใช่ไฟล์สำหรับทับบนเกม ใช้สถานะและราคาจากเซิร์ฟเวอร์ ตรวจ [ภารกิจเดิม](../packages/shared/src/data/quests.ts) ก่อนทำ G10.2 ค่าเวลาแสดงธง 2–3 วินาที จำนวนของเริ่มต้นและรางวัลเป็นข้อเสนอ การผ่านภาพไม่เท่ากับการรวมระบบจริง

## หน้าจอและโค้ดเดิมในคลัง

| ส่วน | แบบอ้างอิง | โค้ดและทรัพยากรที่มีอยู่ |
|---|---|---|
| HUD V34 | [หน้าหลัก](../previews/field-hud/hud34.png) | [ตัวอย่าง](../previews/field-hud/compact.mjs) · [Prompt](../previews/field-hud/prompt/) · [หน้าต่างในเกม](../packages/client/src/ui/hud-windows.ts) |
| แชต A · G11.13 | [กรอบ A ใต้ Party HUD C ซ้าย](../previews/party-hud/chat-A.jpg) | [ส่งต่อ G11.4 และ G11.5](visual-handoff-auto.md#party-chat) · [ต้นฉบับ](../previews/party-hud/chat.js) · [สไตล์](../previews/party-hud/chat.css) · ผ่านเฉพาะภาพ |
| เมนูแชต · G11.14 | [เลือกชื่อ กระซิบ บล็อก รายงาน](../previews/party-hud/actions.jpg) | [รูปแบบชื่อผู้ส่ง](visual-handoff-auto.md#chat-actions) · [ต้นฉบับ](../previews/party-hud/actions.html) · G11.4–6 แยกงานระบบ |
| โปรไฟล์และการชวนจากแชต · G11.15 | [เมนูชื่อผู้เล่นทั้ง 4 ภาพ](../previews/party-hud/social.jpg) | [ส่งต่อ G11.2 G11.4 G11.16 G11.17](visual-handoff-auto.md#chat-social) · [ต้นฉบับ](../previews/party-hud/social.cjs) |
| เพื่อน A และคำขอ · G11.18 G11.20 | [รายชื่อ](../previews/party-hud/friends-A.jpg) · [คำขอ](../previews/party-hud/friends-requests.jpg) | [ข้อมูลที่แสดง](visual-handoff-auto.md#friends) · [ส่งต่อ G11.17 และ G11.19](visual-handoff-auto.md#friend-requests) · [ต้นฉบับ](../previews/party-hud/friends.cjs) · [สไตล์](../previews/party-hud/friends.css) |
| จัดการเพื่อน · G11.21 | [เมนู คนโปรด ลบเพื่อน ปลดบล็อก](../previews/party-hud/friends-actions.jpg) | [ส่งต่อ G11.5 G11.17 G11.19](visual-handoff-auto.md#friends-actions) · [ต้นฉบับ](../previews/party-hud/friends-actions.cjs) · [สไตล์](../previews/party-hud/friends-actions.css) |
| กิลด์ · G11.22 | [A หน้าหลัก](../previews/guild-window/A.jpg) · [B หน้าสมาชิก](../previews/guild-window/B.jpg) | [ส่งต่อ G11.7 และ G11.4](visual-handoff-guild-window.md) · [ต้นฉบับ](../previews/guild-window/render.cjs) · [สไตล์](../previews/guild-window/guild.css) |
| เมนูสมาชิกกิลด์ · G11.23 | [4 ภาพที่ผ่าน](../previews/guild-window/member-actions.jpg) | [ส่งต่อ G11.7 และ G11.25](visual-handoff-guild-window.md#member-actions) · [คอมโพเนนต์และวิธีส่งออก](../previews/guild-window/kit/README.md) |
| ตำแหน่งกิลด์ · G11.24 | [จัดการสิทธิ์](../previews/guild-window/roles.jpg) · [ทบทวน](../previews/guild-window/review.jpg) | [ส่งต่อ G11.25](visual-handoff-guild-window.md#roles) · [คอมโพเนนต์](../previews/guild-window/kit/GuildWindow.ts) · [ตัวจัดชุดและวิธีตรวจ](../previews/guild-window/kit/README.md) |
| ข่าวและกิจกรรมกิลด์ · G11.27 | [ประกาศ](../previews/guild-window/notices.jpg) · [กิจกรรม](../previews/guild-window/events.jpg) | [ส่งต่อ G11.7 G11.25 G11.28](visual-handoff-guild-window.md#bulletin) · [ชุด UI](../previews/guild-window/kit/README.md) |
| แบบฟอร์มกิลด์ · G11.30 | [เขียนประกาศ](../previews/guild-window/write-notice.jpg) · [สร้างกิจกรรม](../previews/guild-window/create-event.jpg) | [ผ่านแล้วและพักงานไว้เฟส 5](visual-handoff-guild-window.md#compose) · ไม่ใช่งานเฟส 1 |
| กระเป๋า อุปกรณ์ ร้าน | [กระเป๋าเดิม](../previews/inventory/README.md) · [ภาพประกอบ V97](visual-handoff-v97.md) | [กระเป๋า V88](../packages/client/src/ui/bag-v88.ts) · [ร้าน D2](../packages/client/src/ui/shop-d2.ts) · [ไอเทม V93](../art/final/items-v93/manifest.json) |
| ผังสกิล Warrior B · เส้นทางอาชีพ A | [ผัง](../previews/skills/live/preview.png) · [V109 ผ่านครบ 35 ชิ้น · ไอคอนสกิลและส่วนประกอบ UI](visual-handoff-growth-v109.md) · [เส้นทาง](../previews/skills/live/career52.png) · [ไอคอน](../previews/skills/live/icons53-3.png) | [เดโมและวิธีเปิด](../previews/skills/live/README.md) · [ผัง](../previews/skills/live/board.js) · [คลาส](../previews/skills/live/career.js) · [หน้าต่างในเกม](../packages/client/src/ui/skill-window.ts) |
| ภารกิจและสมุด B | [รับเควส](../previews/quests/live/offer.png) · [สมุด](../previews/quests/journal/journal-B.png) | [เดโม](../previews/quests/live/README.md) · [สมุด](../previews/quests/live/journal.js) · [ส่วนประกอบ V71](../art/final/quest-ui-v71/manifest.json) |
| แผนที่และมินิแมป A | [พื้นที่](../previews/maps/area/map.png) · [คลาสสิก](../previews/maps/minimap/A.png) · [ผังโลกหลัก](visual-handoff-world-atlas.md) | [โค้ดพื้นที่](../previews/maps/area/live.js) · [มินิแมป](../previews/maps/minimap/classic.js) · [หน้าต่างในเกม](../packages/client/src/ui/world-map.ts) · [ข้อมูลโลก](../data/World/default-atlas.json) |
| ทุ่งใบอ่อน B · หมู่บ้าน | [ทุ่ง](../previews/youngleaf-field/youngleaf-B.png) · [สเกลเมือง](../previews/main-town/village/scale/README.md) | [ทุ่ง V64](../art/final/meadow-v64/manifest.json) · [เมือง V69](../art/final/village-v69/manifest.json) · [NPC V81](../art/final/npc-lite-v81/portraits/manifest.json) |
| G9.27–29 · ทุ่งใบอ่อนและ World Map ที่รับแล้ว | [โลก](../previews/world-gates-patch1/patch.png) · [ทุ่ง](../previews/meadow-gate-study/meadow.jpg) · [ทางกลับเมือง](../previews/meadow-gate-study/pair.jpg) | [ส่งต่อโค้ด](visual-handoff-meadow-live.md) | G9.30 ตรวจรวม เปิดทางใต้ไปเมืองเท่านั้น |
| G9.31–32 · เจ้าของรับแบบป่าโพรงไม้ | [ต้นฉบับ](../art/final/hollowwood/approved.png) · [ภาพแยกชิ้น](../art/final/hollowwood/landmarks.png) · [ทดสอบในเกม](../previews/hollowwood/evidence/forest-map.jpg) | [ชุดโค้ดและคู่มือส่งต่อ](visual-handoff-hollowwood.md) | G9.33 ตรวจรวมต่อจาก G9.30 · เปิดเดินทดสอบเฉพาะโพรงขวา ทางใต้ยังปิด |
| G9.22 / G9.24 · ผังหลักหมู่บ้านที่รับแล้ว | [ภาพรวม](../previews/village-gates-live/four.jpg) · [บันไดออกซ้าย](../previews/village-gates-live/west-walk.jpg) | [ส่งต่อ Claude Code](visual-handoff-village-live.md) · [พิกัด](../data/Town/village-gates.json) · [ตรวจชุดภาพ](../previews/village-gates-live/check.mjs) | เจ้าของรับ 16 ธ.ค. 2026 · G9.23 ดูแลการรวมเข้าเกม เปิดเฉพาะประตูทุ่งเดิม ตัวเลขสามเขตอื่นใช้ในเดโมเท่านั้น |
| G7.34 · Warrior Character Base | [ภาพที่รับแล้ว](../previews/warrior-base-review/warrior.png) · [ต้นฉบับและวิธีตรวจ](../previews/warrior-base-review/) | เจ้าของรับสัดส่วนเป็นฐานลองชุด 18 ธ.ค. 2026 · [เสื้อ G7.35 เลือก A](../previews/traveler-tops/A.png) · G7.15 |
| G7.35 · เสื้อนักเดินทาง A | [ทรงที่เลือก](../previews/traveler-tops/A.png) · [ที่มาและวิธีตรวจ](../previews/traveler-tops/) | เจ้าของเลือกเฉพาะทรง A เมื่อ 18 ธ.ค. 2026 · [ภาพเดิม G7.36](../previews/traveler-tops/classic-full.png) · G7.15 |
| G7.37 · เสื้อนักเดินทาง A จาก Image Gen | [แนวภาพที่เลือก](../previews/traveler-tops/imagegen/traveler-a.png) · [ชิ้นเสื้อ](../previews/traveler-body-slot/traveler-a.png) | 18 ธ.ค. 2026 คงฐาน G7.34 · [เจ้าของรับภาพนิ่งสวมบน Warrior G7.38](../previews/traveler-body-slot/) · [รอตรวจท่า G7.39](../previews/traveler-motion/) · G7.15 |
| Warrior V99g | [มาตรฐานและขอบเขต](visual-handoff-v99g.md) · [วิธีผูกชุด](../skills/upclass-character-rig/SKILL.md) | [พรีวิว](../previews/warrior-play-v99g/serve.mjs) · [ที่มาโค้ดในเกม](../packages/client/src/art/world/codex/warrior-v99g/SOURCE.json) · [ชุดเปลี่ยนอุปกรณ์](../docs/23-character-equipment-standard.md) |
| มอนป่าโพรงไม้ G6.37 | [ภาพที่เลือกและขนาด V2](../data/Monster/hollowwood-shapes/field-review/compare.jpg) · [ต้นฉบับ](../data/Monster/hollowwood-shapes/field-review/atlas.png) | [ตัววาดเทียบขนาด](../data/Monster/hollowwood-shapes/field-review/render.mjs) · [ข้อมูล ค่าสู้ตัวอย่าง และไอคอนท่ารอตรวจ](../data/Monster/hollowwood-levels/) · ห้องจริง G6.25 |
| มอนบันไดป่า G6.52 | [ภาพที่รับและขนาด](../data/Monster/forest-stairs-v1/field-review/compare.jpg) · [ต้นฉบับ](../data/Monster/forest-stairs-v1/field-review/atlas.png) · กระรอกสนไฟ 80% | [ตัววาดและพิกัด](../data/Monster/forest-stairs-v1/field-review/) · [ค่าสู้ 18 ระดับผ่านแล้ว](../data/Monster/forest-stairs-v1/levels.md) · [G6.53 เมเปิลชาดและเกล็ดศิลา ผ่านทั้งสองชุด](../data/Monster/loot/forest-stairs-01/fitting/comparison.png) · [การสวมแยกส่วนและดรอป](forest-stairs-live.md) |
| มอนหอคอย G6.54 | [ขนาดผ่านทั้งหก](../data/Monster/watchtower-v1/field-review/compare.jpg) · [ต้นฉบับ](../data/Monster/watchtower-v1/concept.png) | [แผ่นภาพ](../data/Monster/watchtower-v1/field-review/atlas.png) · [พิกัด](../data/Monster/watchtower-v1/field-review/sizes.json) · [ค่าสู้ผ่านแล้ว](watchtower-monsters.md) |
| ดรอปหอคอย G6.55 | [ยามปีกชาด](../data/Monster/loot/watchtower-01/gear.jpg) · [วัสดุ](../data/Monster/loot/watchtower-01/materials.jpg) | [ไอคอนผ่านแล้ว](../data/Monster/loot/watchtower-01/icons/) · [เบต้า acc21468](tower-live.md) |
| ค่ายกระโจม G6.56 | [01 04 06](../data/Monster/caravan-camp-v1/concept.png) · [02 03 05](../data/Monster/caravan-camp-v1/revision-02.png) | [ภาพ V2 ผ่าน](../data/Monster/caravan-camp-v1/review-v2.jpg) · [ขนาดทั้งหกผ่านแล้ว](../data/Monster/caravan-camp-v1/field-review/) · [G6.57 ค่าสู้ผ่าน](../data/Monster/caravan-camp-v1/levels.md) · [G6.58 ไอคอนและเซ็ตผ่าน](../data/Monster/loot/caravan-camp-01/) · [G6.59 เปิดเบต้า](camp-live.md) |
| กังหันกลางผา G6.63 | [V1 ต้นฉบับที่เลือกทั้ง 6](../data/Monster/windmill-bluff-v1/concept.png) | [G6.65 เทียบขนาดกับ Warrior](../data/Monster/windmill-bluff-v1/field-review/) ผ่านขนาดทั้งหก · [G6.66 ค่าสู้ผ่านแล้ว](../data/Monster/windmill-bluff-v1/levels.md) · [G6.67 รับไอคอนโล่ 07 หน้าตรง](../data/Monster/loot/windmill-bluff-01/icons/wb-wall.png) · [ภาพลองสวมรอตรวจ](../data/Monster/loot/windmill-bluff-01/fitting/) |
| แผนที่โลก G6.60–64 | [การ์ดพื้นที่ล่า](hunt-atlas/camp.png) · [รายการดรอป](hunt-atlas/gear.png) | [เจ้าของรับแล้ว เปิดหน้าเว็บเบต้า](hunt-atlas.md) 69941f85 บนเซิร์ฟเวอร์เสียง f6191031 |
| ต่อสู้ มอนสเตอร์ และเอฟเฟกต์ | [เดโมการล่า](../previews/youngleaf-hunt/README.md) · [BREAK](../previews/youngleaf-break/README.md) · [ตัวอย่างต่อสู้](../previews/ring1/README.md) | [โค้ดเอฟเฟกต์](../previews/skill-vfx/effects.mjs) · [ข้อมูลมอน](../data/Monster/) · [รายการไอคอน](../art/final/youngleaf-icons-v1/manifest.json) · [งานสกิลต่อยอด](warrior-handoff-v108.md) |

[เสียงในเกมและแหล่งไฟล์](../audio/README.md) อยู่ในความดูแลของ Claude Code ตาม G16.31–33 แยกจากการอนุมัติหน้าตั้งค่าเสียง B

## ไฟล์ที่นำขึ้นเพิ่ม

- G16.8 ภาพประกอบการตรวจ V99g จากเครื่องทำงาน [คอมโบ](screens-v99g-ingame/01-combo-sheet.png) · [ดาบกวาด](screens-v99g-ingame/03-q-sweep-sheet.png) · [ม้วนหลบ](screens-v99g-ingame/05-roll-sheet.png) ใช้เทียบเฟรมเท่านั้น ไม่ยืนยันว่าเป็นผลทดสอบของ main ล่าสุด
- G15.2 [รายละเอียด HUD V95](visual-handoff-v95.md) จาก `fcacdbb` มี [PNG 14 ชิ้นและค่า SHA-256](../art/proposals/hud-v95/manifest.json) กับ [ภาพเปรียบเทียบ](screens-v95/V95-overview.png) **เลือก A หลบ** · HUD ขั้นต่ำ 50% · [ตั้งค่า A เมนูซ้าย 4 หมวด](visual-handoff-settings-50.md) · [หน้าจอ](../previews/hud-settings-50/A.jpg) · [เสียง](../previews/hud-settings-50/sound.png) · [การควบคุม](../previews/hud-settings-50/controls.png) · [การเล่น](../previews/hud-settings-50/gameplay.png) ผ่านครบทั้ง 4 หมวด ส่งต่อ G15.16 · [ช่องลัดและป้ายล็อกแบบ A ย่อตามสัดส่วน](../previews/hud-settings-50/hotbar.png) ผ่านแล้ว

## ตรวจซ้ำ

จากรากคลัง รัน `node coord/check-task-board.mjs` เพื่อตรวจยอดงาน เปิดวิธีสร้างพรีวิวจากลิงก์ในตาราง ตัวอย่างการสร้างภาพจบบทสอนคือ `node previews/tutorial-finish/render.cjs` ใช้ Node, Playwright และ Google Chrome ในเครื่อง ตรวจ 5 ขนาดจอและเขียนภาพเปรียบเทียบในโฟลเดอร์เดิม ควรทำในสาขางานของตนเอง

- **G9.112 หุบเขาศิลาหยก N-06** เจ้าของผ่านภาพและสั่งสร้างจริง · [ภาพที่รับ](../art/final/jadecrag-valley/selected.png) · [ภาพจริง](../previews/jadecrag-valley/overview.jpg) · [ไฟล์ส่งต่อ](jadecrag-valley.md)

- **G9.118 สันเขาวิหคเมฆา N-02** เจ้าของผ่านภาพและสั่งสร้างจริง · [ภาพที่รับ](../art/final/cloudwing-ridge/selected.png) · [ภาพจริง](../previews/cloudwing-ridge/overview.jpg) · [ไฟล์ส่งต่อ](cloudwing-ridge.md)

- **G9.119 หุบผาธารอรุณ N-01 V2** เจ้าของรับแบบช่องลับและแอ่งบอส · [ภาพที่รับ](../art/final/dawnsteam-gorge/selected.png) · [ฉาก V2 ที่เผยแพร่](https://github.com/Blackwell-cc/MMORPG/blob/f8f102d9/previews/dawnsteam-gorge/overview.jpg) · [ไฟล์ส่งต่อ](dawnsteam-gorge.md) · [G9.120 ฉาก V3 รอตรวจรับ](dawnsteam-gorge-v3.md)
