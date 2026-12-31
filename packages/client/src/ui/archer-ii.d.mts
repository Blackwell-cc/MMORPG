import type {AdvancedShot} from "@upclass/shared/data/archer-ii.ts";
export function mount(s:object):void
export function tick():void
export function stop():void
export function take():AdvancedShot|undefined
export function show():void
export function opened():boolean
export function mine():string
export function pathOf(id:string):string
export function ack(e:object):void
export function status(e:object):void
