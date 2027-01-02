export function init(images:Record<string,string>):Promise<void>;
export function paint(c:CanvasRenderingContext2D,p:unknown,t:number,calm:boolean,x:number,y:number):void;
export function portrait(c:CanvasRenderingContext2D):void;
export function select(gear:Partial<Record<string,string>>):void;
export function icon(id:string):string|undefined;
