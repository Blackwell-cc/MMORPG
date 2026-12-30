import type { Rig, Joint, ArmChain } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
type Ctx = CanvasRenderingContext2D;
type ImageSet = { bow?: HTMLImageElement | undefined; staff?: HTMLImageElement | undefined; book?: HTMLImageElement | undefined };
export function focus(rig: Pick<Rig,"right"> & {projection?: number}): {x:number; y:number};
export function hug(rig: Pick<Rig,"left"|"chest">): void;
export function equipment(images: ImageSet): {
  bow?: ((ctx: Ctx, rig: {string?:{x:number}; shot:number}) => void) | undefined;
  staff?: ((ctx: Ctx) => void) | undefined;
  book?: ((ctx: Ctx, arm: ArmChain & {cover: Joint}, wrap?: boolean, fabric?: readonly string[], skin?: readonly string[], bracer?: HTMLImageElement) => void) | undefined;
};

export function at(h:Joint,x:number,y:number): {x:number;y:number};
export function makeBow(img:{bow:HTMLCanvasElement|HTMLImageElement;nockX?:number},fitted?:boolean): NonNullable<ReturnType<typeof equipment>["bow"]>;
export function makeBook(img:{book:HTMLImageElement},drawCover?:(ctx:Ctx)=>void): NonNullable<ReturnType<typeof equipment>["book"]>;

export function towerCuff(ctx:Ctx):void;
