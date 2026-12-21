import { parts } from "../../../../coord/g1-13-hair/round-05/parts.ts";
import bandUrl from "/art/outfit03/oakBand.png?url";
import body from "/art/v99g/rig.png?url";
import { dress } from "../art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs";
import { evaluate } from "../art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs";
import { solve, type Rig } from "../art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import { draw as drawLayers } from "../art/world/codex/mage/mage.mjs";
import { NOVICE_PARTS, setNoviceParts, noviceLayers, itemLegs } from "../art/world/novice-outfit.mjs";
import { NOVICE_LOOK_MASK } from "../art/world/novice-equipment-flags.mjs";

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
async function image(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

export const armor = () => image(body);

let noviceAssets: Promise<void> | undefined;
let creatorLegParts: Record<string, CanvasImageSource> | undefined;
let creatorSleeves: Record<"left" | "right", HTMLCanvasElement>;
const sleeveAnchors = {
  right: { shoulder: [350, 130], cuff: [116, 626] },
  left: { shoulder: [114, 130], cuff: [349, 626] },
} as const;

// A continuous standing sleeve is fitted between the same shoulder and cuff
// coordinates as the animated garment, without the overlap at the elbow.
function drawStandingSleeve(c: CanvasRenderingContext2D, rig: Rig, side: "left" | "right") {
  const {shoulder, hand} = rig[side];
  const shoulderX = shoulder.x - (side === "left" ? 5 : 0);
  const shoulderY = shoulder.y + (side === "left" ? 4 : 0);
  const {shoulder: origin, cuff} = sleeveAnchors[side];
  const sx = cuff[0] - origin[0], sy = cuff[1] - origin[1];
  const dx = hand.x - shoulderX, dy = hand.y - shoulderY;
  const scale = Math.hypot(dx, dy) / Math.hypot(sx, sy);
  c.save();
  c.translate(shoulderX, shoulderY);
  c.rotate(Math.atan2(dy, dx) - Math.atan2(sy, sx));
  c.scale(scale, scale);
  c.drawImage(creatorSleeves[side], -origin[0], -origin[1]);
  c.restore();
}

export function loadNovicePreview() {
  return noviceAssets ??= Promise.all([
    Promise.all(NOVICE_PARTS.map(async name => [name,await image(`/art/novice-b-items/${name}.png`)] as const)),
    image("/art/loading/novice-creator-sleeve-near.webp"),
    image("/art/loading/novice-creator-sleeve-far.webp"),
  ]).then(([entries, near, far]) => {
      // Skin must show through the cuff's interior, while the stitched rim
      // stays in front of the wrist. The source sprite is kept intact.
      const cuffMask = (img: HTMLImageElement, side: "left" | "right") => {
        const ctx = surface(img.width, img.height);
        ctx.drawImage(img, 0, 0);
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        const [x, y] = sleeveAnchors[side].cuff;
        ctx.ellipse(x, y, 72, 15, side === "right" ? .17 : -.19, 0, Math.PI * 2);
        ctx.fill();
        return ctx.canvas;
      };
      creatorSleeves = {right: cuffMask(near, "right"), left: cuffMask(far, "left")};
      const assets = Object.fromEntries(entries);
      setNoviceParts(assets);
      creatorLegParts = {...assets};
      for (const name of ["bootNear", "bootFar"]) {
        const boot = assets[name]!;
        const ctx = surface(boot.width, boot.height);
        ctx.drawImage(boot, 0, 0);
        // Reveal the trouser fabric inside the collar, retaining the leather rim.
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.ellipse(80, 14.5, 51, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        creatorLegParts[name] = ctx.canvas;
      }
    }).catch(error => { noviceAssets=undefined; throw error; });
}

export function drawNovicePreview(view: HTMLCanvasElement, parts: HTMLImageElement, portrait: Portrait) {
  const c = view.getContext("2d")!;
  c.clearRect(0,0,view.width,view.height);
  const pass = (...slots: Slot[]) => (ctx: CanvasRenderingContext2D) => {
    ctx.save();alignHead(ctx);
    for (const slot of slots) portrait.layer(ctx,slot);
    ctx.restore();
  };
  const customHead = {key:portrait.id,back:pass("back"),front:pass("face","crown","front","side")};
  const kit = {head:"none",body:"none",legs:"none","right-hand":"none","left-hand":"none"};
  const clothes = noviceLayers(undefined, NOVICE_LOOK_MASK, true)!;
  const gripInset = 18;
  const radians = Math.PI / 180;
  const outfit03 = {
    ...clothes,
    // Draw the far arm before the torso and both wrists beneath their cuffs.
    // Move the sword and grip together from the cuff to the center of the palm.
    arm(ctx: CanvasRenderingContext2D, rig: Rig, side: "left" | "right") {
      const arm = rig[side];
      const angle = arm.elbow.a * radians;
      const holding = side === "right";
      const inset = holding ? gripInset : 0;
      const grip = {
        ...arm.hand,
        x: arm.hand.x + inset * Math.cos(angle),
        y: arm.hand.y + inset * Math.sin(angle),
      };
      if (holding) clothes.sword?.(ctx, {...rig, right: {...arm, hand: grip}});
      ctx.save();
      ctx.translate(grip.x, grip.y);
      ctx.rotate(grip.a * radians);
      clothes.hand?.(ctx, side, holding);
      ctx.restore();
      drawStandingSleeve(ctx, rig, side);
    },
    // The grip and weapon have already been drawn at the sleeve joints.
    legs(ctx: CanvasRenderingContext2D, rig: Rig) {
      // In the standing pose, the boot collar starts slightly below the knee.
      // Preserve the sole position and leave a little more trouser fabric visible.
      const lowerCollar = (leg: Rig["near"]) => {
        const knee = {...leg.knee, y: leg.knee.y + 9};
        knee.a = Math.atan2(leg.ankle.y - knee.y, leg.ankle.x - knee.x) / radians;
        return {...leg, knee};
      };
      itemLegs(ctx, {...rig, near: lowerCollar(rig.near), far: lowerCollar(rig.far)}, creatorLegParts);
    },
    sword: undefined,
    hand() {},
  };
  const stance = solve({
    lean: -2,
    arm: [119, -29, 18],
    off: [76, 18, -4],
    near: [-53, -22, 0],
    far: [46, -24, 0],
  });
  drawLayers(c, {parts, face: blank, shield: blank, customHead, outfit03}, "warrior", kit, stance, view.width / 2, 497, 1, 1);
}
export type Slot = "back" | "crown" | "front" | "side" | "face";
type Sprites = Partial<Record<Slot, HTMLImageElement>>;
export async function sheet(female: boolean, style?: string) {
  const prefix = female ? "F" : "M";
  const urls = Object.entries(parts).filter(([id]) =>
    style ? id === prefix + "-face" || id.startsWith(style + "-") : id.startsWith(prefix),
  );
  const assets = style ? urls : [...urls, ["band", bandUrl] as const];
  return Object.fromEntries(
    await Promise.all(assets.map(async ([id, url]) => [id, await image(url)] as const)),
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
