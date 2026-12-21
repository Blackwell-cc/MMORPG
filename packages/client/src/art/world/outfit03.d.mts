import type { Rig, ArmChain, LegChain } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
type Ctx = CanvasRenderingContext2D;
export function oak(ctx: Ctx, image: CanvasImageSource): void;
export function cutOutfit(images: {body: CanvasImageSource; legs: CanvasImageSource; atlas: CanvasImageSource}): {
  arm(ctx: Ctx, arm: ArmChain, far: number, top: boolean, forearmWrap?: boolean): void;
  lower(ctx: Ctx, leg: LegChain, far: number, on: boolean): void;
  pelvis(ctx: Ctx, rig: Rig, bottom: boolean, top: boolean): void;
  chest(ctx: Ctx, rig: Rig): void;
};
