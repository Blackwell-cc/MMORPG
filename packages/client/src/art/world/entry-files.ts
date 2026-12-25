// (G18.67 ต่อ · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ไฟล์ที่การเข้าเมืองครั้งแรกของตัวละครใหม่ขอ เรียงตามที่จอโหลดใช้
// ใช้ตอน build เท่านั้น (vite.config.ts อ่านผ่าน module runner ของ Vite ใส่ใน characters.html เป็น <meta name="upclass-town-files">)
// หน้าสร้างตัวละครดาวน์โหลดเป็นไบต์เข้าแคชของเบราว์เซอร์ระหว่างผู้เล่นตั้งชื่อ (logic/game-prefetch.ts) · หน้าเกมเจอในแคช ไม่ต้องรอเน็ต
// - ที่อยู่ต้องตรงกับที่เกมขอทุกตัวอักษร (ทาง ?v=): ภาพแมพคิดด้วย MapArt ตัวจริง (urlOf → versionedArt) จากรหัสโฟลเดอร์ชุดเดียวกับหน้าเกม
// - เฉพาะเมือง (TOWN_01 เปิดเสมอ): ตัวละครใหม่เริ่มที่เมืองข้างเจ้าหน้าที่กิลด์ (บทสอน UPCLASS_TUTORIAL) · ไม่อ้างผังแมพที่ล็อก
// - (G9.97 ต่อ) หัวรายการ: ภาพจอโหลด ภาพที่ตัวโหลดก่อนเข้าฉากขอ ฟอนต์ แล้วชุด Novice (หน้าเกมขอก่อนภาพแมพ ทุกคนเหมือนกัน)
// - ลำดับ: ของในจอ → กล่องคุย/ใบเควส → แถบรอบจอ → ที่เหลือของเมือง (ใกล้ก่อน) → ภาพของหน้าต่าง → รูปมอนในใบเควส
// ไม่ import จากหน้าสร้างตัวละคร (หน้านั้นอ่านแค่ <meta>)
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { TOWN_01 } from "@upclass/shared/data/maps.ts";
import { CAMERA_ZOOM } from "../../logic/camera-zoom.ts";
import { BOARD_URL, laterPicture } from "../ui/board-picture.ts";
import { questMonsterSheetUrl, talkPictureUrls } from "../ui/entry-pictures.ts";
import { mapPicture } from "../ui/v71-art.ts";
import { D2_CLOSE, D2_CREST, d2ArtUrls } from "../ui/v86-art.ts";
import { skillChrome, skillLock, v109Art } from "../ui/v109-art.ts";
import { MapArt } from "./map-art.ts";
import { COMBAT_FONT_URL, bootWorldArt, worldArtUrl } from "./assets.ts";
import { NOVICE_PARTS } from "./novice-outfit.mjs";
import { LOADING_PICTURE } from "../../ui/loading-picture.ts";

/**
 * (G9.97 ต่อ) ชิ้นชุด Novice ที่หน้าเกมโหลด: ตัวกรองและที่อยู่เดียวกับ images() ใน novice-outfit.mjs (ไฟล์ของ Codex ไม่แก้)
 * ดาบโล่เริ่มต้น (ชื่อขึ้นต้น starter) เป็นแผ่นแยก ไม่อยู่ในชุด · เทสต์ town-prefetch ตรวจไฟล์ของ Codex ว่ายังเหมือนนี้
 */
export function noviceOutfitUrls(): string[] {
  return NOVICE_PARTS.filter((name) => !name.startsWith("starter")).map((name) => `${import.meta.env?.BASE_URL ?? "/"}art/novice-b-items/${name}.png`);
}

/** จอที่ใช้คิดว่าอะไร "ในจอ": 1920 × 1080 ที่ซูม 100% (จอเล็กกว่า = ไฟล์แถบรอบจอบางไฟล์มาก่อน ไม่เสียอะไร) */
export const ENTRY_SCREEN = { width: 1920, height: 1080 } as const;

/** จุดเกิดของตัวละครใหม่: ข้างเจ้าหน้าที่กิลด์ (เซิร์ฟเวอร์ TownRoom.spawnPoint ตอนมาครั้งแรก ไม่นับที่สุ่ม ±8/±12) */
export function noviceSpawn(): { x: number; y: number } {
  const clerk = NPC_BY_ID.get("guild-clerk");
  return clerk ? { x: clerk.x - 111, y: clerk.y + 42 } : TOWN_01.spawn;
}

/**
 * ภาพของหน้าต่างที่จอโหลดรอ (board-picture.ts windowPicture) ที่รู้ที่อยู่ได้โดยไม่สร้างหน้าต่าง:
 * กรอบกระดาน (1.14 MB) ภาพแผนที่ของ HUD (1.16 MB · ไฟล์เดียวกับภาพพื้นรวมของเมือง) กรอบร้าน/กระเป๋า (shop-d2.ts preload) และหน้าต่างสกิล (skill-window.ts preload)
 * ไอคอนเล็กที่หน้าต่างสร้างทีหลังไม่อยู่ในรายการ (ไฟล์ละไม่กี่ kB ไม่มีรุ่น: หน้าเกมถามเซิร์ฟเวอร์ซ้ำอยู่ดี)
 */
export function windowPictureUrls(): string[] {
  const hudMap = mapPicture(TOWN_01.id);
  return [
    BOARD_URL,
    ...(hudMap ? [hudMap] : []),
    ...d2ArtUrls().filter((u) => !laterPicture(u)),
    D2_CREST, D2_CLOSE, v109Art("btn-primary"), v109Art("btn-secondary"), skillLock, ...skillChrome.map(v109Art),
  ];
}

export interface EntryFileGroups {
  /**
   * (G9.97 ต่อ) ที่หน้าเกมขอก่อนเข้าฉาก (ก่อนภาพแมพ): ภาพจอโหลด ภาพที่ตัวโหลดก่อนเข้าฉากขอ (bootWorldArt
   * ลำดับเดียวกัน: ภาพ HUD โครงตัวละคร เอฟเฟกต์ Novice ฯลฯ) และฟอนต์เลขดาเมจ · ทุกคนขอเหมือนกันไม่ขึ้นกับบัญชี
   */
  boot: string[];
  /** (G9.97 ต่อ) ชุด Novice ที่ตัวละครใหม่ทุกคนใส่ (หน้า ผม หมวก ขึ้นกับที่เลือก/สวม จึงไม่อยู่ในรายการ) */
  outfit: string[];
  view: string[];
  talk: string[];
  band: string[];
  rest: string[];
  windows: string[];
  quest: string[];
}

/** ทุกกลุ่มต่อกันตามลำดับ ไม่ซ้ำ (ไฟล์แรกที่เจอได้ที่) */
export function entryFileOrder(g: EntryFileGroups): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of [g.boot, g.outfit, g.view, g.talk, g.band, g.rest, g.windows, g.quest]) {
    for (const url of list) {
      if (seen.has(url)) continue;
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}

/** อ่านไฟล์ใน public/ (ตอน build) · ไม่มีไฟล์ = undefined */
export type ReadPublic = (path: string) => Promise<Uint8Array | undefined>;

/**
 * กลุ่มไฟล์ของการเข้าเมืองครั้งแรก · read = อ่าน manifest ของแมพจาก public/ (ตอน build ไม่มีเซิร์ฟเวอร์)
 * fetch ของที่อยู่ที่ขึ้นต้นด้วย / ระหว่างคิด = อ่านจาก read · ที่อยู่อื่นใช้ fetch เดิม · คืน fetch เดิมเสมอ
 */
export async function townEntryFiles(read: ReadPublic, screen: { width: number; height: number } = ENTRY_SCREEN): Promise<EntryFileGroups> {
  const g = globalThis as { fetch: typeof fetch };
  const real = g.fetch;
  g.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!u.startsWith("/")) return real(input, init);
    const bytes = await read(decodeURIComponent(new URL(u, "http://build.invalid").pathname));
    return bytes ? new Response(bytes as BodyInit, { status: 200 }) : new Response("", { status: 404 });
  }) as typeof fetch;
  let map: { view: string[]; band: string[]; rest: string[] };
  try {
    const size = { width: screen.width / CAMERA_ZOOM.baseScale, height: screen.height / CAMERA_ZOOM.baseScale };
    map = await MapArt.entryFiles(TOWN_01, noviceSpawn(), size);
  } finally {
    g.fetch = real;
  }
  const windows = windowPictureUrls();
  // ภาพพื้นรวมของเมือง = ภาพแผนที่ของ HUD: หน้าเกมโหลดหลังจอเปิด (MAP_PICTURE_WAIT_MS) ไปอยู่กลุ่มภาพของหน้าต่าง
  const rest = map.rest.filter((u) => !windows.includes(u));
  const boot = [LOADING_PICTURE, ...bootWorldArt(false).map(worldArtUrl), COMBAT_FONT_URL];
  return { boot, outfit: noviceOutfitUrls(), view: map.view, talk: talkPictureUrls(), band: map.band, rest, windows, quest: [questMonsterSheetUrl()] };
}
