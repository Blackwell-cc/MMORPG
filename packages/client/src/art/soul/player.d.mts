export function connect(room:unknown):void;
export function show(stage:HTMLElement,close:()=>void,growth:unknown,learn:(r:Record<string,number>)=>boolean):void;
export function hide():void;
export function bindScene(s:unknown):void;
export function bindBuff(...nodes:unknown[]):void;
export function use(slot:string,target?:unknown):void;
export function ground(...args:unknown[]):void;
export function foreground(...args:unknown[]):void;
export function actors(...args:unknown[]):void;

export function autoState(slots:import("../../logic/hotbar-items.ts").HotbarLayout):{
  slots:import("../../logic/hotbar-items.ts").HotbarLayout;
  ranks: Record<string,number>;
  mp:number|undefined;
  busy:boolean;
  reach(id:string,checkMana?:boolean):number;
};
export function autoCast(id:string,target:{id:string;x:number;y:number}):boolean;
