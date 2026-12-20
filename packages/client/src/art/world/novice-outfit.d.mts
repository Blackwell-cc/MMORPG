import type {outfitLayers} from "./outfit-layers.ts";
import type {Rig} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
export function noviceLayers(existing:ReturnType<typeof outfitLayers>,bits?:number,active?:boolean):ReturnType<typeof outfitLayers>;
export function noviceHands(c:CanvasRenderingContext2D,r:Pick<Rig,"left"|"right">,bits?:number):void;
export function noviceReady(bits?:number):boolean;
export function setNoviceParts(parts:Record<string,CanvasImageSource>):void;
export function itemChest(c:CanvasRenderingContext2D,r:Rig):void;
export function itemArm(c:CanvasRenderingContext2D,r:Rig,side:"left"|"right"):void;
export function itemLegs(c:CanvasRenderingContext2D,r:Rig):void;
