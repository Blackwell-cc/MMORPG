type Ctx = CanvasRenderingContext2D;
type Outfit = Record<string,string>;
export const scale: number, arrive: number, destination: {x:number;y:number};
export function sets(): { mage: Outfit };
export function skeleton(s:{kit:Outfit; moving:boolean; time:number; gait:string; walked:number; cast:boolean},ms:number): import("../warrior-v99g/warrior-rig-v99/skeleton.mjs").Rig & {staffGrip?:import("../warrior-v99g/warrior-rig-v99/skeleton.mjs").Joint;projection?:number;tip?:{x:number;y:number};crystal?:unknown};
export function draw(ctx:Ctx,img:{customHead?:import("../../character-look.ts").CharacterHead;face:CanvasImageSource; parts:CanvasImageSource; shield:CanvasImageSource; shadow?:CanvasImageSource; outfit03?:ReturnType<typeof import("../../outfit-layers.ts").outfitLayers>},name:string,kit:Outfit,r:ReturnType<typeof skeleton> | import("../warrior-v99g/warrior-rig-v99/skeleton.mjs").Rig,x:number,y:number,scale:number,side:number):void;
export function charge(ctx:Ctx,r:ReturnType<typeof skeleton>,ms:number,calm:boolean):void;
export function impact(ctx:Ctx,ms:number,calm:boolean):void;
export function bolt(ctx:Ctx,b:{x:number;y:number;angle:number;d:number},calm:boolean):void;
