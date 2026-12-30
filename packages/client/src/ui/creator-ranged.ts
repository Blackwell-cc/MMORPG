import { alignHead, type Portrait, type Slot } from "./creator-art.ts";
import { actor, defaults, prepare as tailor, rig, skeleton } from "../art/world/codex/archer/archer.mjs";
import jacket from "../art/world/codex/mage/atlas-jacket.webp?url";
import cape from "../art/world/codex/mage/atlas-sky.webp?url";
import focus from "../art/world/codex/mage/atlas-focus.webp?url";
import hunter from "../../../../previews/archer-a-rig/hunter.png?url";
import mantles from "../../../../previews/archer-a-rig/mantles.png?url";

export type DrawRanged = (view: HTMLCanvasElement, parts: HTMLImageElement, portrait: Portrait) => void;

// The name prompt can precede the world. Load only the chosen class's body,
// leave headgear off, and reuse its idle pose and tailoring across edits.
export async function prepare(job: "mage" | "archer" | "assassin" | "cleric"): Promise<DrawRanged> {
  if (job === "cleric") {
    const art = await import("../art/world/cleric-art.ts");
    await art.ready();
    return view => art.drawPortrait(view.getContext("2d")!);
  }
  if (job === "assassin") {
    const art = await import("../art/world/assassin-art.ts");
    await art.ready();
    return view => art.portrait(view.getContext("2d")!);
  }
  const urls = job === "mage" ? { "atlas-jacket": jacket, "atlas-sky": cape, "atlas-focus": focus } : { hunter, mantles };
  const layers = Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([key, url]) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return [key, image] as const;
  })));
  const kit = { ...defaults[job], head: "none" };
  const costume = tailor(layers, job === "mage" ? "robe" : "forest");
  const pose = job === "mage" ? rig(kit, { walk: false, ms: 0, distance: 0 })
    : skeleton({ kit, hero: { x: 0, y: 0, side: 1 }, targets: [], moving: false, time: 0, gait: "jog", walked: 0 }, 0);

  return (view, parts, portrait) => {
    const c = view.getContext("2d")!;
    c.clearRect(0, 0, view.width, view.height);
    c.imageSmoothingQuality = "high";
    const pass = (...slots: Slot[]) => (ctx: CanvasRenderingContext2D) => {
      ctx.save();
      alignHead(ctx);
      for (const slot of slots) portrait.layer(ctx, slot);
      ctx.restore();
    };
    const customHead = { back: pass("back"), front: pass("face", "crown", "front", "side") };
    actor(c, { ...layers, parts, tailor: costume, customHead }, job, kit, view.width / 2, 497, 1, 1, false, { pose });
  };
}
