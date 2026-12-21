import type {outfitLayers} from "./outfit-layers.ts";
import type {Rig} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
type Layers=NonNullable<ReturnType<typeof outfitLayers>> & {
  hand?:(c:CanvasRenderingContext2D,side?:"left"|"right",holding?:boolean)=>void;
};
export function noviceLayers(existing:ReturnType<typeof outfitLayers>,bits?:number,active?:boolean):Layers|undefined;
export function noviceReady(bits?:number,profile?:boolean):boolean;
export function setNoviceParts(parts:Record<string,CanvasImageSource>):void;
export const NOVICE_PARTS:readonly string[];
export function itemChest(c:CanvasRenderingContext2D,r:Rig):void;
export function itemArm(c:CanvasRenderingContext2D,r:Rig,side:"left"|"right",art?:Record<string, CanvasImageSource>,underCuff?:(ctx:CanvasRenderingContext2D)=>void):void;
export function itemLegs(c:CanvasRenderingContext2D,r:Rig,art?:Record<string,CanvasImageSource>):void;
