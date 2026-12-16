# G9.28 · ป่าเริ่มต้นฝั่งตะวันตกของทุ่งใบอ่อน

**เจ้าของรับ World Map และทุ่งใบอ่อนแล้ว** · [ชุดส่งต่อ Claude Code](visual-handoff-meadow-live.md) · โค้ดเกมรอตรวจรวม G9.30

16 ธ.ค. 2026 · Codex · codex/meadow-gate-study · ปรับภาพร่างและการเชื่อมต่อใน previews/world-gates-patch1, previews/youngleaf-gate-plan, previews/meadow-gate-study และเอกสารส่งต่อที่เกี่ยวข้อง ไม่แก้ packages

[ขยายเก้าเขต](../previews/world-gates-patch1/patch.png) · [ดูเต็มทวีป](../previews/world-gates-patch1/world.png) · [สีภาพจริง](../previews/world-gates-patch1/clean-forest.png) · [ประตูคู่](../previews/meadow-gate-study/hollow.jpg) · [เปิดผัง](../previews/world-gates-patch1/index.html)

**ยืนยันแล้ว** เจ้าของให้เปลี่ยนเขตหอดูดาวหิมะเป็นป่าต่อเนื่องกับทุ่งใบอ่อน เพื่อให้เหมาะกับมอนสเตอร์ช่วงเริ่มต้นและไม่ข้ามไปสภาพแวดล้อมหิมะเร็วเกินไป คงผังสี่ทิศและประตู 12 คู่เดิม

**รับแบบแล้ว** ชื่อป่าโพรงไม้ ใช้พุ่มไม้เขียวเข้มสลับลานหญ้ากับทางดิน มอส เฟิร์น เห็ดเล็กและต้นไม้ใหญ่ที่มีโคมสองข้างโพรงเป็นจุดสังเกต วางมอนเริ่มต้นไว้ในลานข้างเส้นทาง เว้นทางผ่านและบริเวณหน้าประตู ธาตุและระดับของมอนสเตอร์ยังไม่ได้กำหนด

- คู่ 16 ออกจากทุ่งทางตะวันตกเข้าฝั่งตะวันออกของป่าผ่านโพรงไม้ทั้งสองฝั่ง ภาพฝั่งป่าเป็นการลองจัดฉากบริเวณปากทาง ยังไม่มีพิกัดเกมฝั่งป่า
- คู่ 15 ลงใต้จากป่าไปทางเหนือของบันไดป่าผ่านช่องหินมอส รักษาทิศทางและขอบเขตเดิม
- คงสถานะล็อกของทั้งสองทางและถ้ำผาหมอก ทางใต้จากทุ่งกลับเมืองรับตำแหน่งแล้วใน [G9.27](meadow-gate-study.md) ตาม D23 ห้ามอ่านการแสดงผลในภาพเป็นสิทธิ์ข้ามห้อง

**งานต่อ** ส่งต่อให้ G9.12 จับคู่ห้องและตรวจจุดรับทั้งสองทิศ G9.13 ผูกสีล็อกและแผนที่กับเกมจริง G9.5 และ G6.3 พิจารณาลำดับพื้นที่ ธาตุ ระดับและตำแหน่งมอนก่อนทำข้อมูลเกม รอบนี้ไม่เปลี่ยนเซฟหรือรหัสเขต

## ตรวจภาพซ้ำ

ใช้ Node 24 และ Playwright ที่ติดตั้งแล้ว ตั้ง PLAYWRIGHT_DIR กับ PLAYWRIGHT_HOME ไปยัง previews/npc-motion-v71 และ CHROME_PATH ไปยัง Chrome ในเครื่อง

```
node previews/world-gates-patch1/verify.mjs --compare --export
node previews/youngleaf-gate-plan/check.mjs
node previews/meadow-gate-study/render.mjs
node coord/check-task-board.mjs
```

เปรียบเทียบเส้นและตำแหน่งกับ G9.19 ทั้งสองระยะ ตรวจ 32 กรณีบน 8 ความกว้างจอ รวมการเลือกเขตและคู่ประตู ในหน้าทุ่งตรวจการเดินถึงวงทั้งสี่และเดินกลับด้วยขอบชนร่าง ไม่มีการข้ามห้องจริง

## ภาพต้นฉบับ

ใช้ ImageGen ในตัวกับ [ภาพเดิม](../art/final/world-atlas-seams/terrain.png) เก็บ [ผลลัพธ์](../previews/world-gates-patch1/forest.png) แยกไว้และซ้อนเฉพาะเขตป่าด้วยหน้ากากขอบนุ่มใน atlas.js

Edit the provided hand-painted fantasy world map, in place. Preserve exact landscape 16:10 image framing, camera, composition, scale, all landmarks pixel-aligned. The only change is a single small north-west territory. Find the brass astronomical globe in a snowy mountain basin in the upper left quadrant, just LEFT of the great sunny green oak tree, above the stairway ruins, southwest of the dark pine hills. Remove that golden astronomical globe, every patch of snow in its basin and the snowy crags throughout that little territory, inside x=14%-39% and y=11%-40% of the canvas. Replace that entire snow basin with a seamless, inviting, temperate beginning-adventurer WOODLAND adjoining the tree meadow to its right. NO snow, no ice, no observatory and no tall jagged peaks at all in that zone. A landmark at the exact position of the removed globe: a massive wide, mossy gnarled green oak with a very clearly visible arched open HOLLOW TUNNEL between its roots facing slightly right, two tiny amber light stone lanterns flanking the entrance, cool teal and rich forest green canopy, tiny golden yellow leaf accents. Surround that hollow tree with a charming dappled sunlit grassy clearing, gentle mossy low boulders, a few small mushroom clusters, wildflowers, small mixed pines and deciduous trees. Make a winding tan dirt footpath from the hollow tree eastward into the neighboring bright meadow, and a narrower footpath south between mossy stones into the existing stairway woods. Make this low-level woodland feel organically grown and readable, with continuous undulating landscape and natural tree lines. The canopy of this NEW hollow oak is darker and bluer than the existing golden green tree in the meadow. Keep the original adjacent tree in the circular meadow, the central town, purple crystal cave, stairs, lighthouse, windmill, autumn gate and EVERYTHING ELSE unchanged. Keep remote northern mountain range along extreme top edge. Retain the original brush detail and miniature scale. No lettering, pins, borders, icons or graphic overlays. No crop, no zoom, no change of aspect ratio.
