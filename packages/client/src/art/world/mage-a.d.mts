import type { classLayers } from "./class-costume.ts";
import type { skeleton } from "./codex/mage/mage.mjs";
type Ctx = CanvasRenderingContext2D;
type Pose = ReturnType<typeof skeleton>;
type Outfit = ReturnType<typeof classLayers>;
export function makeMageA(sheet: CanvasImageSource): {
  head(c:Ctx):void;
  back(c:Ctx,r:Pose):void;
  staff(c:Ctx,r:Pose):void;
  chest:NonNullable<Outfit["chest"]>;
  arm:NonNullable<Outfit["arm"]>;
  book:NonNullable<Outfit["book"]>;
};
