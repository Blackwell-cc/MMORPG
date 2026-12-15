# ที่มาภาพพื้นแผนที่โลก

16 ธ.ค. 2026 · ใช้ ImageGen ในตัวแก้ภาพอ้างอิงที่แชมป์ส่งกลับมาเป็นภาพแรก ตามค่า SHA-256 ใน [ผัง](../../art/final/world-atlas-v1/manifest.json) ภาพที่สองคือ [ทุ่งใบอ่อนในเกม](../../packages/client/public/art/v71/map/meadow-01.webp) เก็บผลเป็น [ภาพพื้น](../../art/final/world-atlas-v1/terrain.png) แล้ววางเส้นเขตและเครื่องหมายแยกใน [ตัวแสดงผัง](atlas.mjs)

## คำสั่งสร้างภาพ

```text
Use case: precise-object-edit. This is a surgical background plate edit for a layered 2D fantasy game world atlas. Image 1 is the exact edit target. Image 2 is solely a local palette reference from our first playable field. Output one edge-to-edge 16:9 image of exactly the SAME art, framing, scale and projection as Image 1, without any UI overlays.

Two very specific changes only:
1) Within the small, very bright yellow-green area JUST UPPER RIGHT of the tiny central walled town (the single oak and ring clearing at x=60%, y=38%, roughly x=53–68%, y=32–46%), replace the lemon/lime sunny grassland with the cool sheltered evergreen forest glade from Image 2. Deep jade and blue-green teal undergrowth (#15515a, #216254, #397c60), darker blue firs around the shaded edges, mossy rocks and tiny warm leaf accents. Keep the same prominent lone ancient broad-canopy oak in that same spot and a soft grey-earth curved track around it under mottled natural light. Give it rich, recognizably GREEN verdant color so it still reads as unlocked. No neon, no yellow field. Keep its exact footprint. Keep the central town in place with its orange-brown tiled roofs, plaza, round walls and paths, in normal warm full color; just temper the harsh lime yellow of grass around those houses to moss green so it blends into this woodland. ONLY these two small adjoining areas should be in full color.
2) Give me the clean painted LANDSCAPE layer for use under the original UI. Seamlessly erase every single circular gold padlock icon, the one blue player pin and ALL cream dashed boundary lines across the map, inpainting just the narrow spaces below those overlays with matching terrain. We will restore these exact overlay elements separately in game. Absolutely NO icons, borders, map lines, dotted lines, locks, badges, text, labels or UI anywhere.

Everything else should be held fixed in precise registration with Image 1. Retain all the original fine brushwork and the EXACT nearly monochrome low-saturation, subtly tinted locked terrain occupying 96% of the image. Maintain the individual snow peaks, giant forest trees, white ruins, lighthouse, telescope, purple crystal cave, amber tree arch, windmill, pink blossoms, pagodas, terraced fields, desert dunes, pyramids, tiny settlements and background in their original positions, down to the corners. No waterways, new structures, sky or ocean. Do not pan, crop, zoom, recompose or redesign. Do not bring the second image's layout, river, bridges, or camera angle into the output.
```
