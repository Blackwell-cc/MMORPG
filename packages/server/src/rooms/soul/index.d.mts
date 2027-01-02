export function cast(room:unknown,rt:unknown,msg:unknown):"not-learned"|"busy"|"no-mp"|undefined;
export function slow(m:unknown,t:number):boolean;
export function multiplier(rt:unknown,m:unknown,h:unknown,t:number):number;
export function onHit(rt:unknown,m:unknown,h:unknown,t:number,rng:()=>number):void;
export function ward(rt:unknown,t:number,hit:unknown):void;
export function tick(this:unknown):void;
export function order(rt:unknown):{souls:number;ready:Record<string,number>;events:unknown[];units:unknown[]};
