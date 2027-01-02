export function connect(room:unknown):void;
export interface SoulBoard {
  readonly frame:HTMLElement;
  sync(growth:unknown,opening?:boolean):void;
  outcome(ok:boolean,text?:string):void;
  resetOutcome():void;
  askReset():void;
  dismissPanel():boolean;
}
export function show(stage:HTMLElement,close:()=>void,growth:unknown,learn:(r:Record<string,number>)=>boolean,begin:((skillId:string,e:PointerEvent)=>void)|undefined,reset:import("../../ui/archer-skill-board.ts").ArcherResetDeps):SoulBoard;
export function hide():void;
export function bindScene(s:unknown):void;
export function bindBuff(...nodes:unknown[]):void;
export function ready(id:string,serverNow:number):boolean;
export function purse(serverNow:number):import("../../logic/skill-turns.ts").Purse|undefined;
export function readyAt(id:string):number;
export function attackRate(serverNow:number):number;
export function walkRate(serverNow:number):number;
export function ground(...args:unknown[]):void;
export function foreground(...args:unknown[]):void;
export function actors(...args:unknown[]):void;
