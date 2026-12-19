// ไฟล์ภาพที่ตัววาดโลกใช้ · ไฟล์จริงอยู่ใน public/art/v62/ (คัดจาก Codex ดู manifest.json)
// เปลี่ยนภาพชุดใหม่: คัดไฟล์ใหม่ลงโฟลเดอร์รุ่นใหม่ แล้วเปลี่ยน BASE ที่นี่ที่เดียว
import type Phaser from "phaser";

const BASE = `${import.meta.env.BASE_URL}art/v62/`;
/** โฟลเดอร์ภาพทั้งหมด (ภาพที่ไม่ได้อยู่ใน v62 ระบุ base เอง) */
const ART = `${import.meta.env.BASE_URL}art/`;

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
  // Warrior V99g (G16.8): ชิ้นส่วนโครงข้อต่อ (ภาพดิบที่พรีวิวที่เจ้าของรับใช้ · sha256 ใน codex/warrior-v99g/SOURCE.json)
  // หน้าใช้ idle.png ข้างบน (ไบต์เดียวกับ art/final/warrior-v8/idle.png) · โล่หมาป่าครามใช้ไฟล์ของ V93 ที่คัดไว้แล้ว
  rig: { key: "art.warrior.rig-v99g", file: "v99g/rig.png", base: "art" },
  oakBand: { key: "art.outfit03.oakBand", file: "outfit03/oakBand.png", base: "art" },
  travelBody: { key: "art.outfit03.travelBody", file: "outfit03/travelBody.png", base: "art" },
  travelLegs: { key: "art.outfit03.travelLegs", file: "outfit03/travelLegs.png", base: "art" },
  travelAtlas: { key: "art.outfit03.travelAtlas", file: "outfit03/travelAtlas.png", base: "art" },
  trackerSword: { key: "art.warrior.tracker-sword", file: "v93-extra/tracker-sword.png", base: "art" },
  trackerShield: { key: "art.warrior.tracker-shield", file: "v93-extra/tracker-shield.png", base: "art" },
  travelerShield: { key: "art.warrior.traveler-shield", file: "v93-extra/traveler-shield.png", base: "art" },
  wolfShield: { key: "art.warrior.azure-wolf-shield", file: "v93-extra/azure-wolf-shield.png", base: "art" },
} as const;

const urlOf = (a: { file: string; base?: string }): string => ("base" in a && a.base === "art" ? ART : BASE) + a.file;

export type WorldArtName = keyof typeof WORLD_ART;
export type WorldImages = Record<WorldArtName, HTMLImageElement>;

export function preloadWorldArt(scene: Phaser.Scene): void {
  for (const a of Object.values(WORLD_ART)) {
    if (!scene.textures.exists(a.key)) scene.load.image(a.key, urlOf(a));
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
