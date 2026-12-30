type Point={x:number;y:number};
export type QueenMotion=Point & {i:number;start:number;at:number;end:number;a:number;length:number;traveled:number;marks:Point[]};
export function createQueenRig(image:HTMLImageElement):(
  ctx:CanvasRenderingContext2D,b:Point & {stride:number;stepAt:number;dx:number;dy:number},t:number,
  scene:{i:number;start:number}|undefined,cast:QueenMotion|undefined,faceRight:boolean,kick:number
)=>void;
