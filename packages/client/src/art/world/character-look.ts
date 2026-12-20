import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import { alignHead, chin, Portrait, sheet, type Slot } from "../../ui/creator-art.ts";

type Context = CanvasRenderingContext2D;
export interface CharacterHead {
  key: string;
  /** A paper-doll head can supply its own hat, including an explicit bare head. */
  replacesClassHat?: boolean;
  back(c: Context): void;
  front(c: Context): void;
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
