export function cast(room:unknown,rt:unknown,msg:unknown):"not-learned"|"busy"|"no-mp"|"cooldown"|undefined;
export function duel(rt:unknown,on:boolean):void;
export function slow(m:unknown,t:number):boolean;
export function multiplier(rt:unknown,m:unknown,h:unknown,t:number):number;
export function onHit(rt:unknown,m:unknown,h:unknown,t:number,rng:()=>number):void;
export function ward(rt:unknown,t:number,hit:unknown):void;
export function tick(this:unknown):void;
export function order(rt:unknown):{r:Record<string,number>;souls:number;spent:number;ward:{hp:number;until:number}|null;edge:{until:number}|null;marks:Map<string,unknown>;ready:Record<string,number>;events:unknown[];units:unknown[]};
