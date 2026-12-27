export const screen: number, stride: number;
export const sets: {assassin: Record<string,string>};
export function load(src:Record<string,string>):Promise<object>;
export function pose(ms:number,distance:number,amount?:number,lean?:number):object;
export function strike(ms:number,idle:object,gust?:boolean):object;
export function whirl(ms:number,idle:object,times:number[],duration:number):object;
export function trails(idle:object):object;
export function draw(c:CanvasRenderingContext2D,img:object,kit:Record<string,string>,x:number,y:number,scale:number,face:number,r:object):void;
export function drawSlashes(c:CanvasRenderingContext2D,paths:object,ms:number,r:object,x:number,y:number,scale:number,face:number,wind?:boolean):void;
