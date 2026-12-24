import { parts } from "../../../../coord/g1-13-hair/round-05/parts.ts";
import bandUrl from "/art/outfit03/oakBand.png?url";
import body from "/art/v99g/rig.png?url";
import { dress } from "../art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs";
import { evaluate } from "../art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs";
import { NOVICE_PARTS, setNoviceParts } from "../art/world/novice-outfit.mjs";
import { dropPictures } from "./creator-drop.ts";

export const dyes = [
  "272331",
  "41241c",
  "623425",
  "a65233",
  "b9773e",
  "883328",
  "cb5925",
  "e69b36",
  "b39a7b",
  "bcbfca",
];
export const skin = ["ffdec5", "efb995", "d69b6a", "ae704e", "784934"];
const blank = document.createElement("canvas");
function surface(w: number, h = w) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d", { willReadFrequently: true })!;
}
// (G9.80 ต่อ 2 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) ภาพที่หน้าสร้างตัวละครขอและยังโหลดไม่เสร็จ (ไว้ยกเลิกตอนยืนยันชื่อ)
// วัดที่ 1.6 Mbps ยืนยันชื่อทันที: ผมทุกทรง หน้า พื้นหลังหมู่บ้าน ~2.6 MB ยังโหลดต่อระหว่างจอโหลดแรก แย่งเน็ตกับภาพในจอ
// หัวของผู้เล่นในเกม (sheet ที่มีทรง) ไม่อยู่ในรายการนี้: ยกเลิกไม่ได้
const creatorLoads = new Map<HTMLImageElement, string>();
let creatorStarted = 0;
/** (G18.67) ภาพของหน้าสร้างตัวละคร: กำลังโหลดกี่ไฟล์ และเริ่มโหลดไปแล้วกี่ไฟล์ (อ่านอย่างเดียว ตัวโหลดสคริปต์ล่วงหน้ารอให้ภาพเหล่านี้เสร็จก่อน) */
export const creatorLoadState = () => ({ loading: creatorLoads.size, started: creatorStarted });
async function image(url: string, creator = false) {
  const img = new Image();
  if (creator) {
    creatorLoads.set(img, url);
    creatorStarted++;
  }
  img.src = url;
  try {
    await img.decode();
  } finally {
    creatorLoads.delete(img);
  }
  return img;
}

export const armor = () => image(body, true);
/** (G9.80 ต่อ 2) ภาพของหน้าสร้างตัวละครเท่านั้น (พื้นหลังหมู่บ้าน): ยกเลิกได้ตอนยืนยันชื่อ */
export const creatorPicture = (url: string) => image(url, true);

/**
 * (G9.80 ต่อ 2) ยืนยันชื่อแล้ว: ยกเลิกภาพของหน้าสร้างตัวละครที่ยังไม่มาและตัวเราในเกมไม่ใช้
 * keep = ไฟล์ที่ตัวเราใช้ (lookUrls ของทรงที่เลือก ชุด Novice โครงตัว) · คืนไฟล์ที่ยกเลิก
 * ยกเลิก = เอา src ออก: เบราว์เซอร์เลิกขอไฟล์ที่ไม่มีใครใช้ · decode ที่รออยู่ล้มเหลว (หน้าสร้างตัวละครจับไว้แล้ว)
 */
export function dropCreatorPictures(keep: (url: string) => boolean): string[] {
  return dropPictures(creatorLoads, keep);
}

/** (G9.80 ต่อ 2) ไฟล์ของหัวทรงนี้ในเกม: หน้า + ส่วนผมของทรง (= sheet(female, style)) */
export function lookUrls(female: boolean, style: string): string[] {
  return lookParts(female, style).map(([, url]) => url);
}
function lookParts(female: boolean, style?: string) {
  const prefix = female ? "F" : "M";
  return Object.entries(parts).filter(([id]) =>
    style ? id === prefix + "-face" || id.startsWith(style + "-") : id.startsWith(prefix),
  );
}

let noviceAssets: Promise<void> | undefined;
let noviceStandingBody: HTMLImageElement;

export function loadNovicePreview() {
  return noviceAssets ??= Promise.all([
    Promise.all(NOVICE_PARTS.map(async name => [name, await image(`/art/novice-b-items/${name}.png`, true)] as const)),
    image("/art/loading/novice-creator-static-body.webp", true),
  ]).then(([entries, standingBody]) => {
    // The roster still uses the actual equipped pieces from the game.
    setNoviceParts(Object.fromEntries(entries));
    noviceStandingBody = standingBody;
  }).catch(error => { noviceAssets = undefined; throw error; });
}

export function drawNovicePreview(view: HTMLCanvasElement, portrait: Portrait) {
  const c = view.getContext("2d")!;
  const ground = 497;
  const neckX = view.width / 2;
  const bodyHeight = 284;
  const neckY = ground - bodyHeight;
  const bodyScale = bodyHeight / noviceStandingBody.height;
  c.clearRect(0, 0, view.width, view.height);
  c.imageSmoothingQuality = "high";
  // This screen uses a single illustrated body, including both hands and
  // the held item. Only the editable head and hair need compositing.
  const drawHead = (...slots: Slot[]) => {
    c.save();
    c.translate(neckX, neckY);
    alignHead(c);
    for (const slot of slots) portrait.layer(c, slot);
    c.restore();
  };
  drawHead("back");
  c.drawImage(
    noviceStandingBody,
    neckX - 371 * bodyScale,
    ground - noviceStandingBody.height * bodyScale,
    noviceStandingBody.width * bodyScale,
    noviceStandingBody.height * bodyScale,
  );
  drawHead("face", "crown", "front", "side");
}
export type Slot = "back" | "crown" | "front" | "side" | "face";
type Sprites = Partial<Record<Slot, HTMLImageElement>>;
export async function sheet(female: boolean, style?: string) {
  const urls = lookParts(female, style);
  const assets = style ? urls : [...urls, ["band", bandUrl] as const];
  // ไม่มีทรง = หน้าสร้างตัวละคร (ทุกทรง) ยกเลิกได้ · มีทรง = หัวในเกม
  return Object.fromEntries(
    await Promise.all(assets.map(async ([id, url]) => [id, await image(url, !style)] as const)),
  );
}
const rgb = (hex: string) => [0, 2, 4].map((n) => parseInt(hex.slice(n, n + 2), 16));

// Remap value to a shadow, pigment and specular ramp, preserving the dark ink.
// Chestnut is a byte-for-byte pass-through, including the original skin and eyes.
function ramp(hex: string) {
  const mid = rgb(hex);
  const rgbAt = (v: number, k: number) => {
    const m = mid[k]!;
    if (v < 128) return 12 + ((m - 12) * v) / 128;
    return m + (255 - m) * Math.pow((v - 128) / 127, 1.6) * 0.87;
  };
  return Array.from({ length: 256 }, (_, v) => [rgbAt(v, 0), rgbAt(v, 1), rgbAt(v, 2)]);
}
const colors = dyes.map(ramp);
const tones = skin.map(rgb);

type Ctx = CanvasRenderingContext2D;
export const chin = { x: 282, y: 316 };
/** One neck-to-chin transform for both the creator and animated game rigs. */
export function alignHead(c: Ctx) {
  c.translate(21, 12);
  c.scale(0.66, 0.66);
}
export const slotNames: Slot[] = ["back", "face", "front", "crown", "side"];
// Source textures are immutable. Only the requested hair slots go through
// the pigment ramp. The shared face is always resolved independently.
function pigment(img: HTMLImageElement, index: number, face: boolean) {
  if (index === (face ? 0 : 3)) return img;
  const c = surface(img.width, img.height);
  c.drawImage(img, 0, 0);
  const buf = c.getImageData(0, 0, img.width, img.height),
    a = buf.data;
  for (let j = 0; j < a.length; j += 4) {
    if (!a[j + 3]) continue;
    const r = a[j]!,
      g = a[j + 1]!,
      b = a[j + 2]!;
    if (face) {
      if (r < 160 || g < 85 || r - g < 13 || g - b < 8) continue;
      for (let k = 0; k < 3; k++) a[j + k] = (a[j + k]! * tones[index]![k]!) / tones[0]![k]!;
    } else {
      const l = Math.max(0, Math.min(255, Math.round(0.42 * r + 0.8 * g + 0.1 * b - 12)));
      const value = colors[index]![l]!;
      for (let k = 0; k < 3; k++) a[j + k] = value[k]!;
    }
  }
  c.putImageData(buf, 0, 0);
  return c.canvas;
}
type Materials = Partial<Record<Slot, HTMLImageElement | HTMLCanvasElement>>;
export class Portrait {
  readonly tile = surface(464, 440);
  private readonly textures: Sprites = {};
  private layers: Materials = {};
  private static faceCache = new WeakMap<HTMLImageElement, Map<number, HTMLImageElement | HTMLCanvasElement>>();
  private dye = -1;
  constructor(
    readonly id: string,
    private atlas: Record<string, HTMLImageElement>,
  ) {
    for (const slot of slotNames) {
      const key = (slot === "face" ? id[0] : id) + "-" + slot;
      if (atlas[key]) this.textures[slot] = atlas[key];
    }
  }
  has(slot: Slot) {
    return !!this.textures[slot];
  }
  tint(dye: number, tone: number) {
    const face = this.textures.face!;
    let cache = Portrait.faceCache.get(face);
    if (!cache) {
      cache = new Map();
      Portrait.faceCache.set(face, cache);
    }
    if (!cache.has(tone)) cache.set(tone, pigment(face, tone, true));
    this.layers.face = cache.get(tone)!;
    if (this.dye !== dye) {
      for (const slot of slotNames) {
        if (slot === "face") continue;
        const original = this.textures[slot];
        if (original) this.layers[slot] = pigment(original, dye, false);
      }
      this.dye = dye;
    }
    const c = this.tile;
    c.clearRect(0, 0, 464, 440);
    c.save();
    c.translate(chin.x, chin.y);
    this.layer(c, "back");
    this.layer(c, "face");
    this.layer(c, "crown");
    this.layer(c, "front");
    this.layer(c, "side");
    c.restore();
    return c.canvas;
  }
  part(slot: Slot) {
    return this.layers[slot];
  }
  layer(c: Ctx, slot: Slot) {
    const img = this.layers[slot];
    if (!img) return;
    if (slot === "face") {
      const f = this.id[0] === "F";
      const sx = f ? 0.373 : 0.38,
        sy = f ? 0.357 : 0.37;
      c.drawImage(img, -(f ? 512 : 508) * sx, -739 * sy, img.width * sx, img.height * sy);
    } else c.drawImage(img, -chin.x, -chin.y);
  }
  draw(
    view: HTMLCanvasElement,
    parts: HTMLImageElement,
    close: boolean,
    left: boolean,
    hidden = new Set<Slot>(),
    band = false,
    action: "idle" | "walk" | "rise" = "idle",
    time = 0,
    back: Portrait = this,
  ) {
    const c = view.getContext("2d")!;
    c.save();
    c.clearRect(0, 0, view.width, view.height);
    c.translate(view.width / 2, 0);
    c.scale(left ? -1 : 1, 1);
    c.imageSmoothingQuality = "high";
    const rig = evaluate(action, time);
    if (close) {
      c.translate(12, 363);
      c.scale(1.46, 1.46);
      c.translate(-rig.neck.x, -rig.neck.y);
    } else c.translate(0, 497);
    const head = (slot: Slot) => {
      if (hidden.has(slot)) return;
      c.save();
      c.translate(rig.neck.x, rig.neck.y);
      c.rotate((rig.neck.a * Math.PI) / 180);
      alignHead(c);
      (slot === "back" ? back : this).layer(c, slot);
      c.restore();
    };
    head("back");
    dress(c, { parts, face: blank, shield: blank }, rig, 0);
    head("face");
    head("crown");
    head("front");
    head("side");
    if (band) {
      c.save();
      c.translate(rig.neck.x, rig.neck.y);
      c.rotate((rig.neck.a * Math.PI) / 180 + 0.035);
      c.drawImage(this.atlas.band!, -119, -150, 224, 112);
      c.restore();
    }
    c.restore();
  }
}
