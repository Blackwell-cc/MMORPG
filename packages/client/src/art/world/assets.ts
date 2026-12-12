// ไฟล์ภาพที่ตัววาดโลกใช้ · ไฟล์จริงอยู่ใน public/art/v62/ (คัดจาก Codex ดู manifest.json)
// เปลี่ยนภาพชุดใหม่: คัดไฟล์ใหม่ลงโฟลเดอร์รุ่นใหม่ แล้วเปลี่ยน BASE ที่นี่ที่เดียว
import type Phaser from "phaser";

const BASE = `${import.meta.env.BASE_URL}art/v62/`;

export const WORLD_ART = {
  idle: { key: "art.warrior.idle", file: "warrior/idle.png" },
  run: { key: "art.warrior.run", file: "warrior/run.png" },
  shadow: { key: "art.warrior.shadow", file: "warrior/shadow.png" },
  combo: { key: "art.warrior.combo", file: "warrior/combo.png" },
  between: { key: "art.warrior.between", file: "warrior/between.png" },
  slime: { key: "art.slime", file: "slime/slime.png" },
  hitFx: { key: "art.fx.hit", file: "fx/hit-spark.png" },
  hurtFx: { key: "art.fx.hurt", file: "fx/blunt-hit.png" },
  meadow: { key: "art.ground.meadow", file: "hud/meadow.png" },
  icons: { key: "art.hud.icons", file: "hud/icons.png" },
} as const;

export type WorldArtName = keyof typeof WORLD_ART;
export type WorldImages = Record<WorldArtName, HTMLImageElement>;

export function preloadWorldArt(scene: Phaser.Scene): void {
  for (const { key, file } of Object.values(WORLD_ART)) {
    if (!scene.textures.exists(key)) scene.load.image(key, BASE + file);
  }
  loadCombatFont();
}

/** ภาพต้นฉบับที่โหลดแล้ว ใช้วาดบนผืนผ้าใบ 2D (ฟังก์ชันวาดของ Codex รับภาพแบบนี้) */
export function worldImages(scene: Phaser.Scene): WorldImages {
  const out = {} as WorldImages;
  for (const [name, { key }] of Object.entries(WORLD_ART) as [WorldArtName, { key: string }][]) {
    out[name] = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  }
  return out;
}

/** ฟอนต์เลขดาเมจของ Codex (Fredoka ตัดเฉพาะตัวที่ใช้) ชื่อเดียวกับเดโม "Warrior Combat" */
let fontRequested = false;
function loadCombatFont(): void {
  if (fontRequested || typeof FontFace === "undefined") return;
  fontRequested = true;
  const face = new FontFace("Warrior Combat", `url(${BASE}fonts/fredoka-combat.woff)`);
  document.fonts.add(face);
  void face.load().catch(() => {
    // โหลดไม่ได้ เลขดาเมจใช้ฟอนต์สำรองของเครื่องแทน เกมยังเล่นได้
  });
}

/** ตำแหน่งไอคอนในแผ่น icons.png ของ HUD (5 × 5 ช่องไม่เท่ากัน) จาก previews/field-hud/screen.mjs */
const ICON_XS = [3, 252, 503, 746, 986, 1253];
const ICON_YS = [4, 259, 515, 756, 1006, 1253];
export function iconRect(index: number): [number, number, number, number] {
  const a = index % 5;
  const b = Math.floor(index / 5);
  const sx = ICON_XS[a]!;
  const sy = ICON_YS[b]!;
  return [sx, sy, ICON_XS[a + 1]! - sx, ICON_YS[b + 1]! - sy];
}
/** ไอคอนเหรียญใน HUD (ช่อง 9) */
export const ICON_COIN = 9;
