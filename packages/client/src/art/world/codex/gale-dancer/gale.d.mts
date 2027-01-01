type Context = CanvasRenderingContext2D;
type Pose = {
 x:number; y:number; size:number; side:number; ms:number; cycles:number;
 mode:"idle"|"walk"|"run"|"attack"; calm:boolean; swap:boolean;
};
export function createGale(art:object):{
 draw(c:Context,img:object,worn:Record<string,string>,options:Pose):void;
 impact(c:Context,ms:number,point:{ms:number;i:number;x:number;y:number}):void;
 beats:number[];duration:number;stride(walking:boolean):number;
};
