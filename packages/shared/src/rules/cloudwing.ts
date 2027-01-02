
import type { AreaShape } from '../protocol.ts';
import {isInArea,angleTo,type Point} from './geometry.ts';
import {moveBody,type CollisionWorld} from './collision.ts';

/** G6.192 Cloudwing guards, two-beat warning shapes and collision-safe landing. */
export function cloudwingFrontFactor(elapsed:number,shield:number,facing:number,origin:Point,source:Point):number {
 return shield>0&&elapsed>=0&&elapsed<600&&Math.cos(angleTo(origin,source)-facing)>=.5-1e-9?.8:1;
}
export function cloudwingPushFactor(key:string|undefined,shield:number):number {
 return key==='cw-bell'&&shield>0?.8:1;
}
export function cloudwingLanding(world:CollisionWorld,origin:Point,facing:number,reach:number,radius:number):{point:Point;travel:number}{
 let point={x:origin.x,y:origin.y},travel=0;
 const dx=Math.cos(facing),dy=Math.sin(facing);
 while(travel<reach){
  const step=Math.min(6,reach-travel),next=moveBody(world,point.x,point.y,dx*step,dy*step,radius);
  // A cliff or prop may block the jump; keep the landing on the locked straight axis.
  if(Math.hypot(next.x-(point.x+dx*step),next.y-(point.y+dy*step))>.05)break;
  point=next;travel+=step;
 }
 return {point,travel};
}
export function cloudwingAreas(key:string,area:AreaShape,landing?:Point):[AreaShape,AreaShape]|undefined {
 if(key==='cw-wing'&&area.shape==='cone')return [area,{...area}];
 if(key==='cw-bell'&&area.shape==='circle')return [{...area,radius:115},{...area,radius:175}];
 if(key==='cw-griffin'&&area.shape==='rect'&&landing)return [area,{shape:'circle',...landing,radius:95}];
}
export function cloudwingContact(area:AreaShape,target:Point):boolean {
 return isInArea(area,target.x,target.y,0);
}
