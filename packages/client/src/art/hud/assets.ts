// ไฟล์ภาพ ฟอนต์ และสไตล์ของ HUD ภาพจริง · เจ้าของไฟล์: ลูกทีม ค
// ใช้ไฟล์ที่หัวหน้าคัดไว้ใน public/art/v62 (ดู manifest.json) ไม่คัดลอกหรือแก้ไฟล์ภาพเอง
import type Phaser from "phaser";
import { WORLD_ART } from "../world/assets.ts";
import { borderImage, mapPicture, QUEST_UI, questArt } from "../ui/v71-art.ts";
import { prefetchMapPictures } from "../ui/map-picture.ts";

const BASE = `${import.meta.env.BASE_URL}art/v62/`;

export interface HudAsset {
  key: string;
  url: string;
}

/** ใช้ชื่อภาพเดียวกับตัววาดโลก (WORLD_ART) ภาพที่ซ้ำกันจึงโหลดและอยู่ในการ์ดจอครั้งเดียว */
const shared = (a: { key: string; file: string }): HudAsset => ({ key: a.key, url: BASE + a.file });

export const HUD_ASSETS = {
  /** ไอคอน HUD 5×5 ของ Codex */
  icons: shared(WORLD_ART.icons),
  /** รูปหน้าตัวละครในวงกลมซ้ายบน (ต้นฉบับ V34 ใช้ idle.png ไฟล์เดียวกัน) */
  hero: shared(WORLD_ART.idle),
  /** พื้นทุ่งของ V34 ใช้เป็นภาพพื้นมินิแมปของแมพที่ยังไม่มีภาพแผนที่ของตัวเอง */
  meadow: shared(WORLD_ART.meadow),
} as const satisfies Record<string, HudAsset>;

/**
 * ภาพแผนที่ทั้งแมพของแต่ละแมพ ใช้ทั้งมินิแมปและแผนที่ใหญ่ (ปุ่ม M)
 * v71 (13 ธ.ค.): ภาพแผนที่ WebP 1920 × 1080 ของชุดที่เจ้าของอนุมัติ (public/art/v71/map/{town-01,meadow-01}.webp)
 * แทน minimap.png v64 (4.4 MB) และ v69 (5.3 MB) · มินิแมปถอดรหัสผ่าน ui/map-picture.ts ไม่ผ่านตัวโหลดของ Phaser แล้ว
 */
export function mapArt(mapId: string): HudAsset {
  const url = mapPicture(mapId);
  return url ? { key: `art.map.${mapId}.v71`, url } : HUD_ASSETS.meadow;
}

const FONT_MEDIUM = `${BASE}fonts/Prompt-Medium.ttf`;
const FONT_SEMIBOLD = `${BASE}fonts/Prompt-SemiBold.ttf`;
const STYLE_ID = "art-hud-style";

/** ใส่ฟอนต์ Prompt และสไตล์ HUD ลงหน้าเว็บครั้งเดียว */
export function ensureHudStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = hudCss();
  document.head.append(style);
}

let fontsPromise: Promise<void> | undefined;

/** โหลดฟอนต์ทั้งสองน้ำหนักก่อนวาดลง canvas (canvas ไม่สั่งโหลดฟอนต์เอง) ล้มเหลวก็ใช้ฟอนต์สำรองต่อ */
export function hudFontsReady(): Promise<void> {
  ensureHudStyle();
  fontsPromise ??= Promise.all([document.fonts.load("500 16px Prompt", "ไทย Aster 123"), document.fonts.load("600 16px Prompt", "ไทย Aster 123")]).then(
    () => undefined,
    () => undefined,
  );
  return fontsPromise;
}

/** ให้ฉากโหลดภาพพร้อมไฟล์อื่นตอน preload · ภาพแผนที่ v71 โหลดเป็นไฟล์ไว้ก่อน (ยังไม่ถอดรหัส ไม่ขึ้นการ์ดจอ) */
export function queueHudAssets(scene: Phaser.Scene): void {
  for (const a of Object.values(HUD_ASSETS)) {
    if (!scene.textures.exists(a.key)) scene.load.image(a.key, a.url);
  }
  void prefetchMapPictures();
  void hudFontsReady();
}

/**
 * ภาพสำหรับวาดลง canvas ของ HUD: ใช้ภาพที่ฉากโหลดแล้วถ้ามี
 * ถ้ายังไม่มี (ฉากไม่ได้เรียก preload) โหลดเองแล้วเรียก onLoad เมื่อพร้อม
 */
export function hudImage(scene: Phaser.Scene, asset: HudAsset, onLoad: (img: CanvasImageSource) => void): CanvasImageSource | undefined {
  if (scene.textures.exists(asset.key)) {
    const src: unknown = scene.textures.get(asset.key).getSourceImage();
    if (src instanceof HTMLImageElement || src instanceof HTMLCanvasElement || src instanceof ImageBitmap) return src;
  }
  const img = new Image();
  img.decoding = "async";
  img.onload = () => onLoad(img);
  img.src = asset.url;
  return undefined;
}

/** ตำแหน่งไอคอนใน icons.png สำหรับพื้นหลัง CSS แบบเดโมเควสของ Codex (500% 500%) */
export function iconBackground(i: number): string {
  return `${(i % 5) * 25}% ${Math.floor(i / 5) * 25}%`;
}

// สีและขนาดคัดจาก previews/maps/minimap/classic.css, previews/quests/live/style.css
// และกล่องคำอธิบาย #tip ของ previews/field-hud/compact.html (233379a)
// ขนาดในสไตล์นี้คือขนาดตอน HUD 85% บนจอ 1920×1080 ตัวคูณ --t ปรับตามขนาด HUD และจอ
function hudCss(): string {
  return `
@font-face{font-family:Prompt;font-weight:500;font-display:swap;src:url(${FONT_MEDIUM}) format("truetype")}
@font-face{font-family:Prompt;font-weight:600;font-display:swap;src:url(${FONT_SEMIBOLD}) format("truetype")}
.ahud{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1;--t:1;font:500 16px Prompt,Tahoma,sans-serif;color:#fff1ce;user-select:none;-webkit-user-select:none}
.ahud *{box-sizing:border-box}
.ahud [hidden]{display:none!important}
.ahud-anchor{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0}
.ahud-anchor>canvas{position:absolute;display:block}
.ahud-hit{position:absolute;padding:0;margin:0;background:transparent;border:0;border-radius:14%;pointer-events:auto;cursor:pointer;touch-action:manipulation}
.ahud-hit:hover,.ahud-hit:focus-visible{outline:3px solid #fff2ad;box-shadow:0 0 0 5px #1b5146}
.ahud-stride{position:absolute;display:grid;grid-template-columns:46px auto 88px;column-gap:9px;align-items:center;width:306px;height:54px;padding:2px 13px 2px 3px;pointer-events:none;white-space:nowrap;font-size:24px;line-height:1;font-weight:600;color:#fff6df;text-shadow:0 2px #150f2c;border:2px solid #e6bd7d;outline:2px solid #18232e;border-radius:15px 26px 26px 15px;background:linear-gradient(#363656,#161d33);box-shadow:0 4px 8px #11152d66}
.ahud-stride .as-art{width:45px;height:45px;border:2px solid #c3afef;border-radius:10px}
.ahud-stride strong{font-weight:600;padding-bottom:6px}
.ahud-stride-value{text-align:right;padding-bottom:6px;color:#e8e3ff;font-size:22px;font-variant-numeric:tabular-nums}
.ahud-stride i{position:absolute;left:57px;bottom:5px;right:18px;height:5px;background:#0b0f21;border-radius:4px;overflow:hidden}
.ahud-stride i:before{content:"";display:block;height:100%;background:linear-gradient(90deg,#9872ff,#f0dfff);transform:scaleX(var(--charge));transform-origin:left}
.ahud-stride[data-ready=true]{background:linear-gradient(#6749ac,#312069);border-color:#ffeaa6;box-shadow:inset 0 0 10px #deccff70,0 0 12px 2px #bda1ff}
.ahud-stride[data-ready=true] .as-art{border-color:#fff7bc}
.ahud-stride[data-ready=true] strong:before{content:"✓";color:#ffe598;margin-right:7px;font-family:system-ui,sans-serif}
.ahud-stride[data-ready=true] .ahud-stride-value{color:#ffeb9e;font-size:26px}
.ahud-stride[data-ready=true] i:before{background:linear-gradient(90deg,#fae5ab,#fff,#fae5ab)}
@media(prefers-reduced-motion:no-preference){.ahud-stride[data-ready=true]{animation:stride-ready .42s ease-out}}
@keyframes stride-ready{40%{transform:translateY(-4px) scale(1.04);filter:brightness(1.35)}}
.ahud-hit.ahud-wing{display:flex;align-items:center;gap:10px;font:600 23px/1 Prompt,Tahoma,sans-serif;padding:2px 9px 2px 3px;white-space:nowrap;color:#fff5d5;border:2px solid #ecc980;border-radius:14px 22px 14px 14px;background:linear-gradient(#424572,#21183e);box-shadow:0 0 0 2px #18232e,0 4px 8px #11152d66}
.ahud-wing .as-art{width:45px;height:45px;border:2px solid #e0c3ff;border-radius:10px}
.ahud-wing kbd{font:700 20px/1.15 system-ui;color:#3d2853;background:#ffe099;padding:1px 6px;border-radius:6px;box-shadow:0 2px #995e2c;margin-bottom:5px}
.ahud-wing strong{font-weight:600;padding-bottom:5px;text-shadow:0 2px #20133d}
.ahud-wing i{position:absolute;height:4px;bottom:5px;left:58px;right:14px;border-radius:4px;background:#16122d;overflow:hidden}
.ahud-wing i:before{content:"";display:block;height:100%;background:linear-gradient(90deg,#a889fd,#fff);transform:scaleX(var(--fill));transform-origin:left}
.ahud-wing[data-state=active]{color:white;border-color:#fff3b9;background:linear-gradient(#795aca,#432079);box-shadow:0 0 0 2px #301849,0 0 15px #eddcff}
.ahud-wing[data-state=active] i:before{background:#ffea9a}
.ahud-wing[data-state=cooldown]{filter:saturate(.4);cursor:default}
.ahud-wing[data-state=cooldown] .as-art{opacity:.55}
.ahud-tip{position:absolute;transform:translate(-50%,-100%);padding:11px 16px;background:#102b2dfc;border:2px solid #efc777;border-radius:13px;box-shadow:0 5px 16px #0006;width:max-content;font-size:17px;line-height:1.45;color:#f8efd6}
.ahud-tip strong{color:#ffe098;font-weight:600}.ahud-tip span{display:block;color:#9bf5c9}
.ahud-rail{position:absolute;top:0;right:0;width:294px;display:grid;gap:13px;transform-origin:100% 0;transition:opacity .18s ease}
.ahud-rail.ahud-near-gate:not(:hover):not(:focus-within){opacity:.14}
.ahud-mini,.ahud-card{border:2px solid #dfb463;outline:2px solid #152923;border-radius:16px 7px;box-shadow:0 5px 10px #11282275;overflow:hidden}
.ahud-mini{pointer-events:auto;cursor:pointer;touch-action:manipulation;background:linear-gradient(#255649,#12332e);color:#fff1c9;padding:0 5px 5px}
.ahud-mini-title{display:flex;align-items:center;gap:12px;padding:5px 7px 6px;font-weight:600;font-size:19px;line-height:1.55;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ahud-mini-port{position:relative;overflow:hidden;border-radius:9px;border:1px solid #102925;height:180px}
.ahud-mini-port canvas{display:block;width:278px;height:178px}
.ahud-mini-ctl{position:absolute;bottom:8px;right:8px;display:grid;gap:7px}
.ahud-mini-ctl button{pointer-events:auto;cursor:pointer;padding:0;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:2px solid #302719;background:#fff1cd;color:#2b352b;font:bold 22px Arial,sans-serif;line-height:1;box-shadow:0 2px #604a2b}
.ahud-mini-ctl button:disabled{color:#2b352b59;cursor:default}
.ahud-mini-ctl button:focus-visible{outline:3px solid #fff2ad}
.ahud-card{background:#fff1cf;color:#173b31;font-size:17px;line-height:1.55;padding:10px 13px 12px}
.ahud-card-title{display:flex;align-items:center;font-weight:600}
.ahud-card i{display:inline-block;flex:none;width:28px;height:28px;margin-right:8px;background:url(${HUD_ASSETS.icons.url}) 0 0/500% 500% no-repeat}
.ahud-card small{display:flex;gap:10px;font-size:16px;margin:5px 0 0;color:#374338}
.ahud-card small span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ahud-card small b{font-weight:600;color:#21614c}
.ahud-tracker{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:space-around;gap:2px;min-height:75px;width:100%;padding:7px 15px 8px;margin:0;border:0;background:none;text-align:left;font:500 14px/1.35 Prompt,Tahoma,sans-serif;color:#39291f;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 4px 5px #11282266)}
.ahud-tracker::before{content:"";position:absolute;inset:0;z-index:-1;border:1px solid transparent;border-image:${borderImage(questArt(QUEST_UI.tracker), QUEST_UI.tracker.nineSlice)}}
.ahud-tracker:hover{filter:drop-shadow(0 4px 5px #11282266) brightness(1.05)}
.ahud-tracker:focus-visible{outline:3px solid #fff2ad;outline-offset:2px;border-radius:10px}
.ahud-tracker-title{display:flex;align-items:center;gap:7px;font-weight:600;font-size:16px;color:#164239;white-space:nowrap;min-width:0}
.ahud-tracker-title img{width:23px;height:23px;flex:none}
.ahud-tracker-title span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.ahud-tracker-line{display:flex;align-items:center;justify-content:space-between;gap:8px;white-space:nowrap;min-width:0}
.ahud-tracker-line>span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.ahud-tracker-line b{display:flex;align-items:center;gap:3px;font-weight:600;color:#39291f;flex:none}
.ahud-tracker-line.done b{color:#1a5933}
.ahud-tracker-line b img{width:25px;height:25px;margin:-4px 0}
.ahud-notices{position:absolute;left:50%;top:0;transform:translateX(-50%);width:max-content;max-width:90%;display:grid;justify-items:center;gap:calc(7px*var(--t))}
.ahud-notice{padding:calc(5px*var(--t)) calc(16px*var(--t));background:#102b2df0;border:2px solid #efc777;border-radius:13px;box-shadow:0 5px 16px #0006;font-weight:600;font-size:calc(17px*var(--t));line-height:1.5;color:#fff1ce;text-align:center}
.ahud-notice.good{color:#9bf5c9}
.ahud-notice.warn{color:#ffae63;border-color:#ffab58}
.ahud-overlay{position:absolute;inset:0;display:grid;place-items:center;background:#06151fa6}
.ahud-dialog{max-width:90%;padding:calc(16px*var(--t)) calc(28px*var(--t));background:#102b2dfc;border:2px solid #efc777;border-radius:13px;box-shadow:0 5px 16px #0006;text-align:center;font-weight:600;font-size:calc(22px*var(--t));line-height:1.5;color:#fff1ce}
.ahud-dialog small{display:block;margin-top:calc(6px*var(--t));font-weight:500;font-size:calc(16px*var(--t));color:#9bf5c9}
.ahud-dialog-btn{pointer-events:auto;cursor:pointer;margin-top:calc(12px*var(--t));padding:calc(6px*var(--t)) calc(22px*var(--t));border-radius:9px;border:2px solid #302719;background:#fff1cd;color:#2b352b;font:600 calc(17px*var(--t)) Prompt,Tahoma,sans-serif;box-shadow:0 2px #604a2b}
.ahud-dialog-btn:focus-visible{outline:3px solid #fff2ad}
/* G11.40 (ทีม E): คำแนะนำปุ่มอยู่ชั้นล่างสุดใน .ahud (ยังอยู่เหนือภาพเกม) แผงและเมนูทุกอันทับได้ เช่นเมนูชื่อในแชต · ไม่ย้ายตำแหน่ง */
.ahud-help{position:absolute;z-index:-1;left:50%;transform:translateX(-50%);width:max-content;max-width:90%;text-align:center;white-space:pre-line;font-size:calc(14px*var(--t));line-height:1.5;color:#fff1ce;text-shadow:0 1px 2px #102b2d,0 0 5px #102b2d}
.ahud-perf{position:absolute;font-size:calc(12px*var(--t));color:#c5ded7;text-shadow:0 1px 2px #000c;white-space:nowrap}
`;
}
