import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import { alignHead, chin, Portrait, sheet, type Slot } from "../../ui/creator-art.ts";

type Context = CanvasRenderingContext2D;
export interface CharacterHead {
  key: string;
  back(c: Context): void;
  front(c: Context): void;
}

// Openings in neck coordinates. Both passes are clipped before the chin
// transform, so the cover follows the same turn/tilt as the face. Keep the
// free ends below open brims, and tuck them behind closed ear guards.
const openings = new Map([
  ["hat.training-cap", "M-66 -112 Q-10 -164 77 -141 Q109 -74 76 -32 Q69 -12 54 8 L15 31 L-46 15Z"],
  ["fs-slate-helm", "M-74 -78 Q-14 -134 72 -109 Q104 -66 76 -30 Q71 -15 56 5 L20 24 L-47 16 Q-64 -2 -74 -78Z"],
  ["wt-crest", "M-84 -87 Q-25 -147 86 -114 L78 -60 L84 18 L-87 22Z"],
  ["atlas", "M-106 -108 Q-54 -157 89 -154 L110 -97 Q115 -60 132 -40 L130 130 H-199 V-53 Q-136 -62 -106 -108Z"],
]);
const clips = new Map<string, Path2D>();
const fits = new WeakMap<CharacterHead, Map<string, CharacterHead>>();

// A shared look can be worn by several players with different equipment.
// Wrap the passes instead of editing art or the generated class rigs.
export function fittedHead(head: CharacterHead | undefined, layers?: { headId?: string; head?: unknown }, mage = false) {
  const cover = layers?.head ? layers.headId : mage ? "atlas" : undefined;
  if (!head || !cover) return head;
  const path = openings.get(cover);
  if (!path) return head;
  let byCover = fits.get(head);
  if (!byCover) fits.set(head, (byCover = new Map()));
  const existing = byCover.get(cover);
  if (existing) return existing;
  const clip = clips.get(cover) ?? new Path2D(path);
  clips.set(cover, clip);
  const pass = (draw: CharacterHead["front"]) => (ctx: Context) => {
    ctx.save();
    ctx.clip(clip);
    draw(ctx);
    ctx.restore();
  };
  const result = { key: head.key, back: pass(head.back), front: pass(head.front) };
  byCover.set(cover, result);
  return result;
}

// Bake only the two draw passes, once per look. The neck joint and equipment
// are animated separately by each class. Never mutate the shared source art.
async function bake(key: string): Promise<CharacterHead> {
  const style = key.slice(0, 3);
  const portrait = new Portrait(style, await sheet(key.startsWith("F"), style));
  portrait.tint(Number(key[4]), Number(key[6]));
  const pass = (...slots: Slot[]) => {
    const canvas = document.createElement("canvas");
    canvas.width = portrait.tile.canvas.width;
    canvas.height = portrait.tile.canvas.height;
    const c = canvas.getContext("2d")!;
    c.translate(chin.x, chin.y);
    for (const slot of slots) portrait.layer(c, slot);
    return (ctx: Context) => {
      ctx.save();
      alignHead(ctx);
      ctx.drawImage(canvas, -chin.x, -chin.y);
      ctx.restore();
    };
  };
  return { key, back: pass("back"), front: pass("face", "crown", "front", "side") };
}

const cache = new Map<string, Promise<CharacterHead>>();
function load(key: string) {
  const pending = cache.get(key) ?? bake(key);
  cache.delete(key);
  cache.set(key, pending);
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  return pending;
}

export class CharacterLook {
  private key = "";
  private retryAt = 0;
  head?: CharacterHead;

  set(value?: string) {
    const key = value ?? "";
    if (this.key === key && (!this.retryAt || performance.now() < this.retryAt)) return;
    this.key = key;
    this.head = undefined;
    this.retryAt = 0;
    if (!isAppearance(key)) return;
    const pending = load(key);
    pending.then((head) => {
      if (this.key === key) this.head = head;
    }, () => {
      if (cache.get(key) === pending) cache.delete(key);
      if (this.key === key) this.retryAt = performance.now() + 5000;
    });
  }
}
