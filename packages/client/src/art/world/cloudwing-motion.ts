
import { CLOUDWING_FRAMES } from './cloudwing-frames.generated.ts';
import { UNIT } from './units.ts';

type MotionState='idle'|'move'|'attack'|'hurt'|'break'|'defeat';
type MotionMeta=(typeof CLOUDWING_FRAMES)[keyof typeof CLOUDWING_FRAMES];
export const cloudwingMotion = (key:string) => CLOUDWING_FRAMES[key as keyof typeof CLOUDWING_FRAMES] as MotionMeta|undefined;
export function cloudwingFrame(meta:MotionMeta,state:MotionState,ms:number):number {
 const row=meta.states[state],times=row.times,end=times.at(-1)!;
 const t=(state==='idle'||state==='move')&&end>0?Math.max(0,ms)%end:Math.max(0,Math.min(ms,end));
 let frame=0;
 while(frame+1<times.length&&times[frame+1]!<=t)frame++;
 return row.offset+frame;
}
export function paintCloudwing(c:CanvasRenderingContext2D,image:HTMLImageElement,meta:MotionMeta,state:MotionState,ms:number,x:number,y:number,faceRight:boolean){
 const frame=cloudwingFrame(meta,state,ms),k=1/(UNIT*meta.scale);
 c.save();c.translate(x,y);c.scale(faceRight===(meta.native===1)?1:-1,1);
 c.drawImage(image,(frame%meta.cols)*meta.cellW,Math.floor(frame/meta.cols)*meta.cellH,meta.cellW,meta.cellH,-meta.cx*k,-meta.ground*k,meta.cellW*k,meta.cellH*k);
 c.restore();
}
