import type {Rig} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import type {insetNeck} from "./outfit03.mjs";
export function fittedNeck(c:CanvasRenderingContext2D,r:Rig,neck:typeof insetNeck,tone:number,opt:{fabric:string;trim:string;depth?:number}):void;
export function staffMount(image:CanvasImageSource,fit:{angle:number;origin:number[];scale:number;split:number;top:number;bottom:number;colors:string[];jewel:number[]},at:Function):{staff(c:CanvasRenderingContext2D):void;focus(r:Pick<Rig,"right"> & {projection?:number}):{x:number;y:number}};
