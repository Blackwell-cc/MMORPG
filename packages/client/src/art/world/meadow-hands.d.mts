import type { Rig, Joint, ArmChain } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
type Ctx = CanvasRenderingContext2D;
type ImageSet = { bow?: HTMLImageElement | undefined; staff?: HTMLImageElement | undefined; book?: HTMLImageElement | undefined };
export function focus(rig: Pick<Rig,"right"> & {projection?: number}): {x:number; y:number};
export function hug(rig: Pick<Rig,"left"|"chest">): void;
export function equipment(images: ImageSet): {
  bow?: ((ctx: Ctx, rig: {string?:{x:number}; shot:number}) => void) | undefined;
  staff?: ((ctx: Ctx) => void) | undefined;
  book?: ((ctx: Ctx, arm: ArmChain & {cover: Joint}) => void) | undefined;
};
