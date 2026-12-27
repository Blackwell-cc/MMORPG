type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number; a: number };
type Kit = Record<string, string>;
type Pose = import("../warrior-v99g/warrior-rig-v99/skeleton.mjs").Rig & { serving?: Point; elevation?: number };
export const defaults: { archer: Kit; mage: Kit };
type MagePose = ReturnType<typeof import("../mage/mage.mjs").skeleton>;
export function rig(kit:Kit, motion:{ walk:boolean; ms:number; distance:number }):MagePose;
export function prepare(img: object, only: string): object;
/** Without a shot the shared studio returns its normal equipment rig with gait applied. */
export function skeleton(s:{kit:Kit;moving:boolean;time:number;gait:"jog";walked:number;cast?:never}, ms:number):MagePose;
export function skeleton(s: {kit:Kit; hero:{x:number;y:number;side:number}; targets:{id:string;x:number;cy:number}[];
  moving:boolean; time:number; gait:string; walked:number; cast?:{target:string; angle?:number}}, ms:number):Pose;
export function actor(c:Ctx,img:object,id:string,kit:Kit,x:number,y:number,size:number,side:number,shadow:boolean,motion?:{pose:Pose | MagePose}):void;
export function player(c:Ctx,img:object,s:{pose:Pose;gear:Kit;k:number;side:number}):void;
export function arrow(c:Ctx,s:{arrow:Point;shot:number},white:boolean):void;
export function release(c:Ctx,ms:number,reduced:boolean,anchor:Point):void;
export function strike(c:Ctx,f:{age:number},reduced:boolean,tip:Point):void;
export function wake(c:Ctx,f:{age:number;elapsed:number},pointAt:(time:number)=>Point,origin:{x:number}):void;
