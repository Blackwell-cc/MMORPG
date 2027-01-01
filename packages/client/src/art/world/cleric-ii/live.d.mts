import type { clericPaths } from "@upclass/shared/data/cleric-ii.ts";
import type { WarriorView } from "../warrior.ts";
type Point={x:number;y:number};
type Context=CanvasRenderingContext2D;
type Body={walked:number;tip?:Point;cast?:{id:string;launched?:boolean}};
export function loadPath(profile: typeof clericPaths[keyof typeof clericPaths]): Promise<{
  drawPortrait(c:Context,bits:number):boolean;
  paint(c:Context,p:WarriorView,b:Body,now:number,ms:number,moving:boolean,side:number,aim:number,calm:boolean,
    spell?: (c:Context,socket:Point)=>void, skill?:import("@upclass/shared/data/cleric-plan.ts").Id):Point|undefined;
  flight(c:Context,b:Point & {d:number;angle:number},origin:Point,age:number,calm:boolean):void;
  burst(c:Context,b:Point,angle:number,age:number,calm:boolean):void;
}>;
