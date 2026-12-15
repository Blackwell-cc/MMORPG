# เทียบขนาดมอนทุ่งใบอ่อน V1 · G6.6

![ภาพเต็มในไคลเอนต์จำลอง](field.png)

![เรียงแนวพื้นเดียวกัน](line.png)

ภาพสำหรับรีวิว 15 ธันวาคม 2026 บนแผนที่จริงในพรีวิว Warrior V99g ใช้ Chrome 1366 × 768 กล้อง 0.805 ซูมหน้าจอปกติ ภาพเรียงแถวตัดจากชั้นโลกที่ความละเอียดสองเท่า ซ่อนแถบมอนแล้วคงสเกลกล้องไว้

[ข้อมูลต้นทาง](../../data/Monster/) ใช้ขนาด Warrior ยืนพักประมาณ 101 px วัดจากขอบภาพที่ความทึบครึ่งหนึ่ง สไลม์ใช้ตัววาดและขนาดของเกมประมาณ 44 px เห็ด 55 px กระต่ายถึงกระหม่อม 50 px ถึงปลายหู 89 px ปู 40 px ด้วง 55 px กอบลิน 75 px ความสูงอาจแกว่งเล็กน้อยตามท่ายืน

ทดสอบเฉพาะภาพ จัดตำแหน่งในหน่วยความจำของหน้าพรีวิว ใช้วงและเงาเดิม ทดลองขยับแถบ HP ให้พ้นตัวที่สูงกว่า ไม่มีมอนใหม่บนเซิร์ฟเวอร์หรือมินิแมพ และไม่มีการเพิ่ม AI หรือเปลี่ยนระยะชน

## จับภาพซ้ำ

ใช้ Node 24 กับ dependencies ของคลังและ Playwright ตาม previews/npc-motion-v71 พร้อม Chrome จากรากคลังเปิด `node previews/warrior-play-v99g/serve.mjs` แล้วใช้เทอร์มินัลอีกหน้ารัน `node previews/monster-scale-v1/capture.mjs` ระบุ V99G_PORT ให้ตรงกันถ้าต้องเปลี่ยนพอร์ต เลือกแพ็กเกจ Playwright ที่ติดตั้งไว้ที่อื่นได้ทาง UPCLASS_PLAYWRIGHT

[แผ่น PNG โปร่งใสสำหรับทดลอง](concepts.png) ทำด้วย image_gen ในตัวจาก [ภาพ V1 ของโครงการ](../../data/Monster/youngleaf-v1.png) อาจต่างจากต้นแบบเล็กน้อย แผ่นนี้ใช้เฉพาะห้าตัวใหม่ ขนาด 1536 × 1024 ตรวจ alpha ผ่าน ดูภาพเต็มและภาพเรียงแถวแล้ว ไม่มีตัวถูกฉากบัง

## พรอมป์ต์แยกพื้นหลัง

Background removal and character cutout only. From this exact original illustration sheet of six RPG monsters for our game, remove every environmental background, ground shadow, and all dividing lines. Keep ALL six characters exactly as they are, each entirely isolated, in IDENTICAL grid positions in a landscape 1536 x 1024 3 columns x 2 rows sheet with TRANSPARENT ALPHA everywhere else. Preserve their full silhouettes, proportions, orientations, outlines, costume, poses, colors and faces without redesign. Top row turquoise sprout slime, sleepy purple mushroom, rabbit with leaf ears. Bottom row pebble crab with crystal moss shell, brown acorn beetle, little green goblin holding wooden club. Keep every detail including rabbit ears and beetle legs. Center each in its own invisible equal square, with clear transparent gutter on every side of each character; no clipping. No ground, no shadow, NO outlines added around sticker, no frames, labels, text, grid lines, decorative elements, or checker pattern. This is a clean cutout of only the 6 existing creatures on transparent background for a game scale mockup.
