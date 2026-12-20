# G1.11 และ G1.13 · ห้องลองผม 05 บนโครง Warrior V99g

เจ้าของรับ [ภาพหญิงและชายรอบ 05](../../coord/g1-13-hair/round-05/) และขอให้แยกผมแบบชิ้นอุปกรณ์ คงใบหน้าระหว่างเปลี่ยนทรงและสี เจ้าของรับสีผมและฐานใบหน้าทั้งสองชุดแล้ว ขอให้เก็บรอยต่อของทรงผมตามภาพ F03 · G1-c5 → G1.15

## G1.15 · ตรวจแนวผม 20 ธ.ค. 2026

[ภาพ F03 น้ำตาลแดงในหน้าลอง](fit-F03.png) · [ภาพรวม 18 ทรง](fit-all.png) เรียง F01–09 ต่อด้วย M01–09

ปรับขอบชิ้น 57 ไฟล์ด้วยแนวผมเฉพาะทรง ยึดคางเดิม รักษาไฟล์ใบหน้าและสูตรสีเดิม เพิ่มเงาหลังหูและขมับในชิ้นผมหลัง เลี่ยงตีเส้นซ้ำที่ผมหน้าทับผมหลัง กดทรงในตารางเพื่อกลับมาใช้ชิ้นที่เข้าชุดกันหลังลองถอดหรือเปลี่ยนผมหลัง ยังเก็บสีผม สีผิว และผ้าคาดไว้

ทดสอบใน check.cjs ด้วยการไล่ค่า alpha ออกจากกลางใบหน้าทั้งสองข้างในภาพประกอบขนาดจริง ช่วง 53–165 px เหนือคาง เพื่อจับฉากลอดก่อนถึงแนวผม เว้นช่องระหว่างลอนอิสระใต้แก้มและปลายปอยที่ตั้งใจเปิดไว้ตามภาพต้นฉบับ ทดสอบสลับจากผมหลังที่เลือกเองและผมหน้าที่ถอดออกกลับสู่ทรงครบชุด ผลรับรองเฉพาะชุดมาตรฐาน 18 ทรง งานผสมชิ้นเองและหมวกปิดต้องตรวจต่อ

## ลองในเครื่อง

ที่รากโปรเจกต์ ใช้ Node, esbuild, Playwright และ Chrome หลังติดตั้ง dependencies ของทีม

```sh
node previews/creator-b/build.cjs
node previews/creator-b/check.cjs
```

เปิด try.html แบบออฟไลน์ ไม่ต้องล็อกอิน เลือก F07 แล้วกด **ดูชิ้นส่วน** เพื่อดูเปียแยกจากเสื้อ กดชื่อชิ้นเพื่อถอดหรือคืน เลือกผมหลังต่างทรงได้จากรายการใต้ปุ่ม ลอง F05 หรือ M08 กับผ้าคาดและสีเงิน กดคืนสีต้นฉบับเพื่อคืนสี ผมหลัง และถอดผ้าคาด ปุ่มสร้างในไฟล์นี้แสดงภาพสรุป ไม่มีคำขอไปเซิร์ฟเวอร์

## ส่งต่อ Claude Code

- [NameScreen](../../packages/client/src/ui/name-screen.ts) เรียก [Creator](../../packages/client/src/ui/creator-panel.ts) เมื่อเซิร์ฟเวอร์ขอชื่อ ยังคงส่งเฉพาะชื่อ ไม่มีการเปลี่ยนฐานข้อมูลหรือโปรโตคอล ตัวควบคุมตรวจแยกชั้นและผสมผมหลังเปิดเฉพาะใน try.ts
- [ชิ้นโปร่งใส 59 PNG](../../coord/g1-13-hair/round-05/parts/) ประกอบด้วยหัวเปล่า F และ M อย่างละหนึ่ง ผมหลัง ผมหน้า และผมบนอย่างละ 18 ชิ้น ปอยหน้าแยกเพิ่ม F05 F07 F08 ทั้งสามชิ้น มีทรงที่ปอยติดอยู่ในชิ้นผมหน้า ปรับผมแต่ละชิ้นที่ [meshes.mjs](../../coord/g1-13-hair/round-05/meshes.mjs) และใช้ `node coord/g1-13-hair/round-05/pack.cjs` เมื่อเปลี่ยนต้นฉบับ ไม่ต้องแพ็กซ้ำเวลาใช้ไฟล์ที่ส่งมา
- [ตัวประกอบ](../../packages/client/src/ui/creator-art.ts) ใช้คาง (282,316) บนแผ่น 464 × 440 ผูกกับ rig.neck (+21,+12) ที่สเกล 0.66 และมุมคอ ผมหลัง → ชุดจริงจาก dress → หน้า → ผมบน → ผมหน้า → เปียหรือปอย → ผ้าคาดใบโอ๊ก สีผมเปลี่ยน RGB ของช่องผมเท่านั้น สีเกาลัดใช้ต้นฉบับ หน้าฐานแยกสีผิว บันทึกค่าต้นฉบับแยกจากของสวมตาม S15 ในงานถัดไป
- ทดสอบ Chrome เทียบหน้าเต็มชิ้นและค่า alpha ของผม 18 × 10 ตรวจถอดคืนแต่ละชิ้น เปลี่ยนผมหลัง ดู EN และการจัดวาง 1366×768, 390×844, 844×390 ทดสอบวาด idle / walk / rise 4 เวลา สองทิศ มีและไม่มีผ้าคาด รวม 864 ครั้ง เป็นการตรวจเรียกวาด ไม่ได้ตรวจด้วยตาทุกเฟรม
- รอ Claude ตรวจและรวมโค้ดเกม ยังไม่ปล่อยออนไลน์ G1.12 ต่อการตรวจและเก็บรูปลักษณ์ เซฟเดิมและผู้เล่นสองเครื่อง G1.13 เก็บรอยต่อและความเข้ากันได้ของผมต่างทรงหลังเจ้าของลอง G7.86 ทดสอบหมวกปิด ฮู้ด และท่าข้ามคลาสในฉากจริง มุมเต็มตัวในหน้านี้ใช้ Warrior เท่านั้น Mage กับ Archer ใช้มุมใบหน้าร่วมขณะรอชุดตรงคลาส ไม่ควรถือว่าทรงผสมทุกคู่ผ่านแล้ว

## แหล่งภาพและคำสั่ง Image Gen

[ฉากหมู่บ้าน](village.png) จาก [หน้าที่เลือก](../../data/Interface/creator-b/approved.png)

> Clean background plate for the attached UPCLASS Online game character creation screen. Edit the supplied wide 16:9 screenshot. Remove ALL superimposed user interface including title text, language switch, name entry, buttons, all symbols and arrows, both dark green panels containing hairstyles and swatches, and remove the large foreground player character completely. Seamlessly restore the medieval European sunlit village, trees, flowerbeds, and cobblestone ground behind them. Keep the small gold UPCLASS ONLINE winged leaf logo in the extreme top left corner exactly intact including its typography. No other text. Preserve original 16:9 composition, perspective, location of the guild hall, dark leaves framing upper corners, mossy mill on left and tree right, small distant village inhabitants, stone street empty and broad in foreground, warm autumn golden light and beautifully illustrated painterly anime RPG art. No UI or foreground characters. High detail.

[ฐานศีรษะโปร่งใส](../../coord/g1-13-hair/round-05/heads.png) อิง F.png และ M.png รอบ 05 โดยใส่เฉพาะใบหน้าฐาน ส่วนทรงผมใช้ชิ้นที่อ้างพิกัดลายเส้นของทั้งสองแผ่น

> Create an actual hairless HEAD BASE sprite part for the layered paper doll of this same game, from the supplied reference sheets, with transparent alpha. Draw exactly TWO separate high resolution isolated heads, left and right, identically scaled, equal size with generous empty gap between. Wide landscape canvas. Left: take the exact female face, eyes, eyebrows and ear of the top-left female character F01 in first image. Right: the exact male face from M08 at middle of bottom row of second sheet. Reconstruct the hidden scalp under the hair as a smooth, softly shaded round bald dome. Keep the cute proportions, short chibi chin, tiny mouth, round cheek, visible left ear, original amber-brown anime oval eyes, warm light peach skin, crisp bold dark brown tapered lineart, cel shading precisely like reference. They both MUST be looking to the right in the same three-quarter view as the originals. No mirrored pose. Just two isolated floating complete bald heads, closed clean outer outline including chin. No hair whatsoever, NO bangs, no locks, no sideburns, no neck, no shoulders, no armor, no clothes, no accessories, no text, no labels, no borders, no shadows on background. Not a mockup. This is a production layer to go UNDER interchangeable hair. Keep shapes very faithful.
