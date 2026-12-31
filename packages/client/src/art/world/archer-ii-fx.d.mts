type C=CanvasRenderingContext2D
export function receive(e:unknown):void
export function reset(scene:object):void
export function dragon():undefined|{body(c:C,pose:object,k:number,side:number,ms:number,casting:boolean,moving:boolean,weight:number,now:number,calm:boolean,shadow:object|null):void;muzzle(c:C,t:number,calm:boolean):void;flightFX(c:C,distance:number,age:number,calm:boolean):void;impactFX(c:C,t:number,calm:boolean):void}
export function twins(c:C,id:string,side:number,u:number,draw:()=>void):void
export function drawFX(c:C,monsters:object,players:object,calm:boolean):void
export function labels(c:C,monsters:object,time:number,calm:boolean,lowered:object):void
export function echoCaption(c:C,local:object,calm:boolean):void
