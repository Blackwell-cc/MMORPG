import type {Rig} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
export function solarIdle(r:Rig):Rig;
export function solarFiles(id:string):string[] | undefined;
export function sleeve(c:CanvasRenderingContext2D,b:Rig["right"],sun:boolean):void;
export function solarLayers<T>(layers:T,tone:number,book:unknown,skin:unknown,worn:Record<string,{id:string}>,shared:boolean):T & {solarLion?:boolean};
