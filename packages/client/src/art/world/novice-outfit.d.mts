import type {outfitLayers} from "./outfit-layers.ts";
import type {Rig} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
type Layers=NonNullable<ReturnType<typeof outfitLayers>> & {
  hand?:(c:CanvasRenderingContext2D,side?:"left"|"right",holding?:boolean)=>void;
};
export function noviceLayers(existing:ReturnType<typeof outfitLayers>,bits?:number,active?:boolean):Layers;
export function noviceReady(bits?:number,profile?:boolean):boolean;
export function setNoviceParts(parts:Record<string,CanvasImageSource>):void;
/** (G9.97 ต่อ) ที่อยู่ชิ้นชุด Novice ที่หน้าเกมโหลด */
export function noviceOutfitUrls():string[];
export const NOVICE_PARTS:readonly string[];
export function itemChest(c:CanvasRenderingContext2D,r:Rig):void;
export function itemArm(c:CanvasRenderingContext2D,r:Rig,side:"left"|"right"):void;
export function itemLegs(c:CanvasRenderingContext2D,r:Rig):void;
