// ไฟล์ภาพที่ตัววาดโลกใช้ · ไฟล์จริงอยู่ใน public/art/v62/ (คัดจาก Codex ดู manifest.json)
// เปลี่ยนภาพชุดใหม่: คัดไฟล์ใหม่ลงโฟลเดอร์รุ่นใหม่ แล้วเปลี่ยน BASE ที่นี่ที่เดียว
import type Phaser from "phaser";

const BASE = `${import.meta.env?.BASE_URL ?? "/"}art/v62/`;
/** โฟลเดอร์ภาพทั้งหมด (ภาพที่ไม่ได้อยู่ใน v62 ระบุ base เอง) */
const ART = `${import.meta.env?.BASE_URL ?? "/"}art/`;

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
  // (G7.59) ชั้นบนตัวชุด 03 ไม่โหลดตอนเปิดเกม: outfit-layers.ts โหลดเองเมื่อมีตัวละครในฉากสวมชิ้นนั้น
  travelerShield: { key: "art.warrior.traveler-shield", file: "v93-extra/traveler-shield.png", base: "art" },
  wolfShield: { key: "art.warrior.azure-wolf-shield", file: "v93-extra/azure-wolf-shield.png", base: "art" },
  // (G5.85) เอฟเฟกต์สกิลมือใหม่ รวม 225 KB (วาดใน novice-fx.ts) · ทุกคนโหลดก่อนเข้าฉาก เพราะเห็นมือใหม่คนอื่นใช้ท่าได้ทันที
  noviceSlash: { key: "art.novice.fx-slash", file: "novice-fx/slash.webp", base: "art" },
  noviceShield: { key: "art.novice.fx-shield", file: "novice-fx/shield.webp", base: "art" },
  noviceShove: { key: "art.novice.fx-shove", file: "novice-fx/shove.webp", base: "art" },
  noviceBreathBack: { key: "art.novice.fx-breath-back", file: "novice-fx/breath-back.webp", base: "art" },
  noviceBreathFront: { key: "art.novice.fx-breath-front", file: "novice-fx/breath-front.webp", base: "art" },
  noviceHit: { key: "art.novice.fx-hit", file: "novice-fx/hit.webp", base: "art" },
  noviceGleam: { key: "art.novice.fx-gleam", file: "novice-fx/gleam.webp", base: "art" },
} as const;

const urlOf = (a: { file: string; base?: string }): string => ("base" in a && a.base === "art" ? ART : BASE) + a.file;

export type WorldArtName = keyof typeof WORLD_ART;
export type WorldImages = Record<WorldArtName, HTMLImageElement>;
/** (G5.85) แผ่นเอฟเฟกต์สกิลมือใหม่ */
export type NoviceFxArtName = Extract<WorldArtName, `novice${string}`>;

/**
 * (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) ภาพจากชุดนี้ที่ภาพตัวละคร (drawPortrait ของทุกอาชีพและชิ้นชุดใน outfitLayers) อ่าน
 * หน้าเลือกตัวละครโหลดเฉพาะชุดนี้ (1.7 MB) แทนทั้ง WORLD_ART (10.9 MB ราว 46 วินาทีที่ 1.6 Mbps) ภาพตัวละครหน้าตาเดิมทุกอาชีพ
 * ภาพตัวละครอ่านภาพใหม่ = เพิ่มชื่อที่นี่ ไม่อย่างนั้นเทสต์ portrait-art ไม่ผ่าน (ชิ้นที่สวมจะไม่หายเงียบ ๆ)
 */
export const PORTRAIT_ART = ["idle", "rig", "wolfShield", "travelerShield"] as const satisfies readonly WorldArtName[];
export type PortraitArtName = (typeof PORTRAIT_ART)[number];
export type PortraitImages = Pick<WorldImages, PortraitArtName>;
/** ที่อยู่ไฟล์ของภาพในชุด (ที่เดียวกับที่ฉากเกมโหลด) */
export const worldArtUrl = (name: WorldArtName): string => urlOf(WORLD_ART[name]);

/**
 * (G9.80) ?warrior=old = วาด Warrior ด้วยแผ่นภาพเดิม (กติกาเดียวกับ RIG_ON ใน warrior-rig.ts กลับด้าน)
 * ปกติวาดด้วยโครง V99g ซึ่งอ่านแค่ idle rig และโล่หมาป่าคราม
 */
export const OLD_WARRIOR: boolean = typeof location !== "undefined" && new URLSearchParams(location.search).get("warrior") === "old";
/**
 * (G9.80) แผ่นภาพ Warrior เดิม (วิ่ง ท่าตี ท่าระหว่างตี) ใช้เฉพาะ ?warrior=old · 5.06 MB ที่ 1.6 Mbps ราว 25 วินาทีของจอแรก
 * วัด 23 ธ.ค.: เข้าเกมครั้งแรก 122 วินาที ตัวโหลดก่อนเข้าฉากโหลด 13–14 MB ที่จอแรกไม่ได้ใช้ราว 9.8 MB
 */
export const OLD_WARRIOR_ART: readonly WorldArtName[] = ["run", "combo", "between"];
/**
 * (G9.80) ภาพที่ไม่โหลดตอนเปิดเกม โหลดเมื่อใช้ครั้งแรกด้วย worldPicture()
 * meadow (2.4 MB) = พื้นสำรองของแมพที่ไม่มีภาพแยกชิ้น (เมืองและทุ่งเฟส 1 มีภาพแยกชิ้นทั้งคู่ จึงไม่ได้ใช้)
 */
export const ON_DEMAND_ART: readonly WorldArtName[] = ["meadow"];

/** (G9.80) ภาพที่ตัวโหลดก่อนเข้าฉากโหลด: ทั้งหมดยกเว้นภาพที่โหลดเมื่อใช้ และแผ่นภาพ Warrior เดิม (เว้นแต่ ?warrior=old) */
export function bootWorldArt(oldWarrior: boolean = OLD_WARRIOR): WorldArtName[] {
  return (Object.keys(WORLD_ART) as WorldArtName[]).filter(
    (n) => !ON_DEMAND_ART.includes(n) && (oldWarrior || !OLD_WARRIOR_ART.includes(n)),
  );
}

/** (G9.80) โหลดพลาด: ขอใหม่ได้หลังเวลานี้ (render เรียกทุกเฟรม ไม่ขอซ้ำทุกเฟรม) */
const PICTURE_RETRY_MS = 5000;
const pictures = new Map<WorldArtName, { img: HTMLImageElement; ready: boolean; retryAt?: number }>();

/**
 * (G9.80) ภาพที่โหลดเมื่อใช้ครั้งแรก: ฉากโหลดไว้แล้วใช้ของฉาก ไม่มีก็เริ่มโหลดเองแล้วคืน undefined จนกว่าภาพจะมา
 * โหลดพลาด = undefined ต่อไปและขอใหม่หลัง PICTURE_RETRY_MS ไม่โยนข้อผิดพลาด
 */
export function worldPicture(scene: Phaser.Scene, name: WorldArtName, now: number = performance.now()): HTMLImageElement | undefined {
  const a = WORLD_ART[name];
  if (scene.textures.exists(a.key)) return scene.textures.get(a.key).getSourceImage() as HTMLImageElement;
  const have = pictures.get(name);
  if (have?.ready) return have.img;
  if (have && (have.retryAt === undefined || now < have.retryAt)) return undefined;
  const img = new Image();
  img.decoding = "async";
  const entry: { img: HTMLImageElement; ready: boolean; retryAt?: number } = { img, ready: false };
  img.onload = () => {
    entry.ready = true;
  };
  img.onerror = () => {
    entry.retryAt = performance.now() + PICTURE_RETRY_MS;
  };
  img.src = urlOf(a);
  pictures.set(name, entry);
  return undefined;
}

export function preloadWorldArt(scene: Phaser.Scene): void {
  for (const name of bootWorldArt()) {
    const a = WORLD_ART[name];
    if (!scene.textures.exists(a.key)) scene.load.image(a.key, urlOf(a));
  }
  loadCombatFont();
}

/** (G9.80) ภาพว่าง 1 × 1 แทนภาพที่ไม่ได้โหลด (วาดแล้วไม่เห็นอะไร ไม่ใช่กล่องเขียวภาพหายของ Phaser ไม่ทำให้ drawImage พัง) */
let blank: HTMLCanvasElement | undefined;
function blankImage(): HTMLImageElement {
  if (!blank) {
    blank = document.createElement("canvas");
    blank.width = 1;
    blank.height = 1;
  }
  return blank as unknown as HTMLImageElement;
}

/** ภาพต้นฉบับที่โหลดแล้ว ใช้วาดบนผืนผ้าใบ 2D (ฟังก์ชันวาดของ Codex รับภาพแบบนี้) */
export function worldImages(scene: Phaser.Scene): WorldImages {
  const out = {} as WorldImages;
  for (const [name, { key }] of Object.entries(WORLD_ART) as [WorldArtName, { key: string }][]) {
    // (G9.80) ภาพที่ไม่ได้โหลดตอนเปิดเกม (แผ่นภาพ Warrior เดิม) = ภาพว่าง ไม่ใช่ภาพหายของ Phaser
    out[name] = scene.textures.exists(key) ? (scene.textures.get(key).getSourceImage() as HTMLImageElement) : blankImage();
  }
  return out;
}

/** (G9.97 ต่อ) ไฟล์ฟอนต์เลขดาเมจ (ที่เดียวกับรายชื่อไฟล์ของเมือง entry-files.ts) */
export const COMBAT_FONT_URL = `${BASE}fonts/fredoka-combat.woff`;

/** ฟอนต์เลขดาเมจของ Codex (Fredoka ตัดเฉพาะตัวที่ใช้) ชื่อเดียวกับเดโม "Warrior Combat" */
let fontRequested = false;
function loadCombatFont(): void {
  if (fontRequested || typeof FontFace === "undefined") return;
  fontRequested = true;
  const face = new FontFace("Warrior Combat", `url(${COMBAT_FONT_URL})`);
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
