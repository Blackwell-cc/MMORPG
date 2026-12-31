import type { PlayerRuntime, BaseFieldRoom } from "./FieldRoom.ts";
import type { AdvancedShot } from "@upclass/shared/data/archer-ii.ts";
import type { HitEvent } from "@upclass/shared";
export function advanced(id:unknown):boolean
export function choose(rt:PlayerRuntime,path:unknown,t:number):boolean
export function speed(rt:PlayerRuntime,t:number):number
export function buff(room:BaseFieldRoom,rt:PlayerRuntime,skill:AdvancedShot):void
export function launch(room:BaseFieldRoom,rt:PlayerRuntime,shot:object,target:object,skill:AdvancedShot):void
export function roll(rt:PlayerRuntime,h:object,t:number,m:object):{extra:number;mult:number;power:number;pen:number}
export function contact(room:BaseFieldRoom,rt:PlayerRuntime,m:object,h:object,hit:HitEvent,killed:boolean):void
