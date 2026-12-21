import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import type { Cover, Hat } from "./headwear.ts";
import { TRAINING_CAP } from "../../logic/warrior-look.ts";

type Context = CanvasRenderingContext2D;
export interface CharacterHead {
  key: string;
  fit?(cover: Cover): CharacterHead;
  back(c: Context): void;
  front(c: Context): void;
}

// Resolve the local or remote head slot at draw time. A cached face can
// be worn by several actors with different headgear at the same time.
export function fittedHead(head: CharacterHead | undefined, outfit?: { headId?: string; headBack?: (c: Context) => void }, training: Hat = "steel") {
  const id = outfit?.headId;
  const cover = id === TRAINING_CAP ? training :
    id==="hw-slate-helm" || id==="hw-maple-helm" || id==="fs-ember-helm" || id==="fs-solar-helm" || id==="wt-guard-helm" || id==="cc-guard-helm" ? "hat.hw-helm" :
    id==="hw-slate-hood" || id==="hw-maple-hood" || id==="fs-ember-hood" || id==="fs-solar-hood" || id==="wt-guard-hood" || id==="cc-guard-hood" ? "hat.hw-hood" :
    id==="hw-slate-hat" || id==="hw-maple-hat" || id==="fs-ember-hat" || id==="fs-solar-hat" || id==="wt-guard-hat" || id==="cc-guard-hat" ? "hat.hw-mage" :
    id === "hat.oak-guard" || id === "hat.spore-sage" || id === "hat.ranger-leaf" || id === "ag-crest" || id === "wt-crest" || id === "wb-crest" || id === "fs-slate-helm" ? id : undefined;
  const fitted = cover && head?.fit ? head.fit(cover) : head;
  const rear = outfit?.headBack;
  if (!rear || !fitted) return fitted;
  return { ...fitted, back(c: Context) { rear(c); fitted.back(c); } };
}

async function bake(key: string): Promise<CharacterHead> {
  const style = key.slice(0, 3);
  // (G18.52) creator-art pulls the hair part PNGs through Vite; load it with the head so
  // modules that only draw (warrior-rig, mage-art, archer-art) still import under node --test.
  const [{ Portrait, sheet }, { createFitting }] = await Promise.all([
    import("../../ui/creator-art.ts"), import("./headwear.ts"),
  ]);
  const assets = await sheet(key.startsWith("F"), style);
  const portrait = new Portrait(style, assets);
  portrait.tint(Number(key[4]), Number(key[6]));
  return createFitting(key, portrait);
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
