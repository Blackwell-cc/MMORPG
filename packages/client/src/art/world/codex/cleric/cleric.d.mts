type Point={x:number;y:number};
type Kit=Record<string,string>;
type Ctx=CanvasRenderingContext2D;
type Layers=Record<string,HTMLImageElement>;
interface Pose { right:{hand:Point} }
export const scale:number, launch:number, period:number, impactDuration:number;
export function load(sources:Record<string,string>):Promise<Layers>;
export function outfit(id:"priest"):Kit;
export function skeleton(s:{kit:Kit;time:number;walked:number;moving:boolean;moveStart:number;lean:number;cast?:{start:number;aim:number;skill?:string}},ms:number):Pose;
export function actor(c:Ctx,img:Layers,id:"priest",kit:Kit,r:Pose,x:number,y:number,k:number,dir:number):void;
export function emitter(r:Pose):Point;
export function paintLight(c:Ctx,b:{phase:"charge"}|({phase:"flight";origin:Point;angle:number;travel:number;flash:number}&Point)|({phase:"impact";angle:number;progress:number}&Point),ms:number,tip:Point|null,calm:boolean):void;
