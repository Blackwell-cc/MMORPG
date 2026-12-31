// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) หน้าเลือกตัวละครโหลดเฉพาะ PORTRAIT_ART: ภาพตัวละครต้องไม่อ่านภาพอื่นจาก WORLD_ART
// ถ้าอ่าน ภาพนั้นไม่มีในหน้าเลือกตัวละคร ชิ้นที่สวม (มือ โล่ ชุด) จะหายเงียบ ๆ · เทสต์นี้ไม่ผ่านแทน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PORTRAIT_ART, WORLD_ART, worldArtUrl, type PortraitArtName } from "../src/art/world/assets.ts";
import { outfitLayers, type OutfitImages } from "../src/art/world/outfit-layers.ts";
import { MEADOW_HANDS, OUTFIT_03, TRACKER } from "../src/logic/warrior-look.ts";

const src = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const allowed = new Set<string>(PORTRAIT_ART);

// ชนิด: ภาพที่ outfitLayers รับ (OutfitImages) ต้องอยู่ใน PORTRAIT_ART ทุกตัว ไม่อย่างนั้น typecheck ไม่ผ่าน
type Uncovered = Exclude<keyof OutfitImages, PortraitArtName>;
const outfitCovered: [Uncovered] extends [never] ? true : false = true;

test("G18.67 portrait pictures are world pictures, at the same address the game scene loads", () => {
  assert.ok(outfitCovered);
  for (const name of PORTRAIT_ART) assert.ok(name in WORLD_ART, name);
  assert.equal(worldArtUrl("idle"), "/art/v62/warrior/idle.png");
  assert.equal(worldArtUrl("rig"), "/art/v99g/rig.png");
  assert.equal(worldArtUrl("wolfShield"), "/art/v93-extra/azure-wolf-shield.png");
  assert.equal(worldArtUrl("travelerShield"), "/art/v93-extra/traveler-shield.png");
});

test("G18.67 outfit layers read no picture outside PORTRAIT_ART, for every worn-item combination", () => {
  const read = new Set<string>();
  const images = new Proxy({} as Record<string, unknown>, {
    get(_t, key) {
      if (typeof key === "string") read.add(key);
      return key === "travelerShield" ? { complete: true, naturalWidth: 1, naturalHeight: 1, width: 1, height: 1 } : undefined;
    },
    has: (_t, key) => typeof key === "string" && allowed.has(key),
  });
  const named = [...Object.values(OUTFIT_03), ...Object.values(TRACKER), ...Object.values(MEADOW_HANDS)];
  const masks = Array.from({ length: 1 << named.length }, (_, m) => named.reduce((sum, bit, i) => (m >> i) & 1 ? sum | bit : sum, 0));
  for (const low of [0, 1, 2, 3, 5, 7, 8, 15])
    for (const mask of masks)
      for (const head of [undefined, "F01", "M04"]) {
        try { outfitLayers(images as never, mask | low, head); } catch { /* fake images can't be painted: only the names read matter */ }
      }
  for (let bit = 0; bit < 16; bit++) try { outfitLayers(images as never, 1 << bit); } catch { /* as above */ }
  assert.ok(read.has("travelerShield"), "the proxy saw the shield read (the test reaches the picture code)");
  assert.deepEqual([...read].filter((k) => !allowed.has(k)), []);
});

test("G18.67 every class portrait painter reads only PORTRAIT_ART pictures", () => {
  for (const file of ["src/art/world/mage-art.ts", "src/art/world/archer-art.ts"]) {
    const s = src(file);
    const start = s.indexOf("  drawPortrait(");
    assert.ok(start > 0, file);
    const body = s.slice(start, s.indexOf("\n  portrait()", start));
    assert.match(body, /^ {2}drawPortrait\(c: Ctx, img: PortraitImages,/, `${file}: the painter takes only the portrait pictures`);
    // img.<name of a world picture> (a lambda parameter called img reading .complete is not a picture read)
    const reads = [...body.matchAll(/\bimg\.(\w+)/g)].map((m) => m[1]!).filter((k) => k in WORLD_ART);
    assert.ok(reads.length > 0, file);
    assert.deepEqual(reads.filter((k) => !allowed.has(k)), [], file);
    // any other use of img (a cast, a spread, img[key], passing it on) could reach an unloaded picture: not allowed
    const other = [...body.matchAll(/\bimg\b(?!\s*\.\s*\w)/g)].map((m) => body.slice(Math.max(0, m.index! - 14), m.index! + 20));
    const fine = /img: PortraitImages|outfitLayers\(img,|\(img=>|every\(img=>/;
    assert.deepEqual(other.filter((x) => !fine.test(x)), [], `${file}: img is only read by name, typed, or given to outfitLayers`);
  }
});

test("G18.67 the character page loads PORTRAIT_ART, not the whole WORLD_ART", () => {
  const s = src("src/ui/character-painter.ts");
  assert.match(src("playtest/character-stages.ts"), /import \{ paintCharacter \} from "\.\.\/src\/ui\/character-painter\.ts"/, "(G11.61) the roster and the social windows share one painter");
  assert.match(s, /PORTRAIT_ART\.map\(async key=>\{\n\s+const img=new Image\(\);img\.src=worldArtUrl\(key\);/);
  assert.doesNotMatch(s, /import[^;]*\bWORLD_ART\b|\((?:Object\.\w+\()?WORLD_ART\b/, "the whole WORLD_ART is not loaded");
  assert.match(s, /drawPortrait\(c,art,/, "the roster still paints with the same painters");
});

test("G18.78 the Archer portrait waits for its own pictures however slow the line is, gives up at once when one fails, and the 12 s limit counts only after they are in", () => {
  const art = src("src/art/world/archer-art.ts");
  assert.match(art, /\.catch\(error => \{ rigFailed = true; console\.warn\("Archer animation unavailable", error\); \}\);/, "ท่า rig โหลดไม่ได้ = รู้ว่าพลาด");
  assert.match(art, /portraitPictures\(\): "loading" \| "ready" \| "failed" \{\s*if \(rigFailed\) return "failed";\s*const art = this\.textures;\s*if \(!art\) return "loading";\s*const own = \[art\.archer, art\.hunter, art\.mantles\];\s*if \(own\.some\(i => i\.complete && !i\.naturalWidth\)\) return "failed";\s*return !pendingPath && rig && own\.every\(i => i\.complete && i\.naturalWidth\) \? "ready" : "loading";/);
  // drawPortrait วาดได้เมื่อภาพชุดเดียวกันครบ (เงื่อนไขเดียวกัน)
  assert.match(art, /if \(!rig \|\| !art \|\| !\[art\.archer,art\.hunter,art\.mantles\]\.every\(img=>img\.complete && img\.naturalWidth\)\) return false;/);
  const page = src("src/ui/character-painter.ts");
  assert.match(page, /if\(archer\)\{\s*const own=archerArt\.portraitPictures\(\);\s*if\(own==="failed"\)break;\s*if\(own==="loading"\)\{\s*deadline=performance\.now\(\)\+12000;[\s\S]*?continue;\s*\}\s*\}\s*if\(performance\.now\(\)>=deadline\)break;/, "ยังโหลดอยู่ = ไม่นับเวลา");
  assert.doesNotMatch(page, /while\(performance\.now\(\)<deadline\)/, "ไม่มีเพดาน 12 วินาทีตั้งแต่เริ่มแล้ว");
});
